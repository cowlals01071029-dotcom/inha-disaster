import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  Clock,
  GraduationCap,
  Heart,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import { INHA_DEPARTMENTS } from '../data/mockData';
import type { ItemCategory, MarketItem, NotificationItem, ScreenId } from '../types/market';

interface ScreenHomeProps {
  items: MarketItem[];
  notifications: NotificationItem[];
  isVerified: boolean;
  onSelectItem: (item: MarketItem) => void;
  onToggleLike: (itemId: string) => void;
  onNavigate: (screen: ScreenId, itemId?: string) => void;
  onMarkNotificationsRead: () => void;
}

const CAMPUS_ZONES = ['인하공전 캠퍼스', '7호관 · 공학관 중심', '본관 · 중앙도서관', '학생회관 · 정문'];

const CATEGORY_CARDS: Array<{
  id: ItemCategory;
  label: string;
  bgClass: string;
  iconColor: string;
  icon: React.ReactNode;
}> = [
  {
    id: '전공서적',
    label: '전공서적',
    bgClass: 'bg-[#F3EEFF]',
    iconColor: 'text-[#4C2A85]',
    icon: <BookOpen className="h-5 w-5" />,
  },
  {
    id: '실습기구',
    label: '실습기구',
    bgClass: 'bg-[#FEF3D6]',
    iconColor: 'text-[#C68900]',
    icon: <Wrench className="h-5 w-5" />,
  },
  {
    id: '원룸/자취',
    label: '원룸/자취',
    bgClass: 'bg-[#F3EEFF]',
    iconColor: 'text-[#5B339E]',
    icon: <MapPin className="h-5 w-5" />,
  },
  {
    id: '과잠/굿즈',
    label: '과잠/굿즈',
    bgClass: 'bg-[#FDECEC]',
    iconColor: 'text-[#D64545]',
    icon: <GraduationCap className="h-5 w-5" />,
  },
];

export const ScreenHome: React.FC<ScreenHomeProps> = ({
  items,
  notifications,
  isVerified,
  onSelectItem,
  onToggleLike,
  onNavigate,
  onMarkNotificationsRead,
}) => {
  const [selectedCampus, setSelectedCampus] = useState(CAMPUS_ZONES[0]);
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('전체');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | null>(null);
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'popular'>('latest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [showAllTimeDeals, setShowAllTimeDeals] = useState(false);

  const [notiOpen, setNotiOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [onlyNegotiable, setOnlyNegotiable] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(100000);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const timeDeals = useMemo(
    () => items.filter((item) => item.isTimeDeal && item.status === 'selling'),
    [items],
  );

  const filteredFeedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (item.isTimeDeal && !showAllTimeDeals && !q && !selectedCategory && selectedDept === '전체') {
        return false;
      }
      if (selectedDept !== '전체' && !item.department.includes(selectedDept)) {
        return false;
      }
      if (selectedCategory && item.category !== selectedCategory) {
        return false;
      }
      if (onlyNegotiable && !item.isNegotiable) {
        return false;
      }
      if (item.price > maxPrice) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.description} ${item.department} ${item.category} ${item.preferredPlaces.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.likesCount - a.likesCount);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [items, searchQuery, selectedDept, selectedCategory, onlyNegotiable, maxPrice, sortBy, showAllTimeDeals]);

  return (
    <div className="relative min-h-full bg-[#FAF8FE] pb-24">
      {/* Top Bar */}
      <div className="sticky top-0 z-20 bg-white/95 px-4 pb-3 pt-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="relative">
            <button
              type="button"
              onClick={() => setCampusMenuOpen((prev) => !prev)}
              className="flex min-h-[40px] items-center gap-1 text-lg font-extrabold tracking-tight text-[#1D1829]"
            >
              <span>{selectedCampus}</span>
              <ChevronDown className="h-4 w-4 text-[#4C2A85]" />
            </button>

            {campusMenuOpen && (
              <div className="absolute left-0 top-11 z-30 w-52 rounded-2xl border border-[#EDE9F6] bg-white p-1.5 shadow-xl">
                {CAMPUS_ZONES.map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => {
                      setSelectedCampus(zone);
                      setCampusMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold ${
                      selectedCampus === zone
                        ? 'bg-[#F3EEFF] text-[#4C2A85]'
                        : 'text-[#49425B] hover:bg-[#FAF8FE]'
                    }`}
                  >
                    <span>{zone}</span>
                    {selectedCampus === zone && <span className="h-1.5 w-1.5 rounded-full bg-[#4C2A85]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            {!isVerified && (
              <button
                type="button"
                onClick={() => onNavigate('verify')}
                className="mr-1 inline-flex items-center gap-1 rounded-full bg-[#F3EEFF] px-2.5 py-1.5 text-[11px] font-bold text-[#4C2A85] hover:bg-[#EAE2FF]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                학생 인증
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const input = document.getElementById('home-search-input');
                input?.focus();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#1D1829] hover:bg-[#F3EEFF]"
              aria-label="검색창 포커스"
            >
              <Search className="h-5 w-5" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotiOpen((prev) => !prev);
                  if (!notiOpen && unreadCount > 0) {
                    onMarkNotificationsRead();
                  }
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#1D1829] hover:bg-[#F3EEFF]"
                aria-label="알림 보기"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>

              {notiOpen && (
                <div className="absolute right-0 top-11 z-30 w-72 rounded-2xl border border-[#EDE9F6] bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-[#1D1829]">캠퍼스 알림</span>
                    <button
                      type="button"
                      onClick={() => setNotiOpen(false)}
                      className="text-[11px] text-[#6E6781]"
                    >
                      닫기
                    </button>
                  </div>
                  <div className="space-y-2">
                    {notifications.map((noti) => (
                      <button
                        key={noti.id}
                        type="button"
                        onClick={() => {
                          setNotiOpen(false);
                          onNavigate(noti.targetScreen, noti.itemId);
                        }}
                        className="w-full rounded-xl bg-[#FAF8FE] p-2.5 text-left transition hover:bg-[#F3EEFF]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1D1829]">{noti.title}</span>
                          <span className="text-[10px] text-[#7B748F]">{noti.timeLabel}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#5E5772]">{noti.body}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-2 flex items-center gap-2 rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] px-3.5 py-2 focus-within:border-[#4C2A85] focus-within:bg-white">
          <Search className="h-4 w-4 shrink-0 text-[#8C859E]" />
          <input
            id="home-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="전공서적, 실습복, 공구 검색..."
            className="w-full bg-transparent text-xs font-medium text-[#1D1829] outline-none placeholder:text-[#8C859E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#8C859E] hover:text-[#4C2A85]"
              aria-label="검색어 지우기"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
              onlyNegotiable || maxPrice < 100000
                ? 'bg-[#4C2A85] text-white'
                : 'text-[#6E6781] hover:bg-[#EAE2FF]'
            }`}
            aria-label="상세 필터"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* Live Campus Trade Ticker */}
        <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#F6F2FF] px-3 py-2 text-[11px]">
          <div className="flex items-center gap-2 truncate">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#4C2A85]" />
            <span className="truncate text-[#2D2540]">
              방금 <strong className="font-bold text-[#4C2A85]">7호관 앞</strong>에서 23학번 학우가
              거래를 완료했어요
            </span>
          </div>
          <span className="ml-2 shrink-0 text-[10px] text-[#8C859E]">3분 전</span>
        </div>
      </div>

      {/* Department Filter Chips */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto bg-white px-4 pb-3 pt-1">
        {INHA_DEPARTMENTS.map((dept) => {
          const active = selectedDept === dept;
          return (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#4C2A85] text-white shadow-xs'
                  : 'border border-[#EDE9F6] bg-white text-[#5E5772] hover:border-[#C7B7EC] hover:text-[#4C2A85]'
              }`}
            >
              {dept}
            </button>
          );
        })}
      </div>

      {/* Category 4-Grid */}
      <div className="bg-white px-4 pb-5 pt-2">
        <div className="grid grid-cols-4 gap-2.5">
          {CATEGORY_CARDS.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory((prev) => (prev === cat.id ? null : cat.id))}
                className={`flex flex-col items-center justify-center rounded-2xl border py-3 transition ${
                  active
                    ? 'border-[#4C2A85] bg-[#F3EEFF] shadow-xs'
                    : 'border-[#F1ECF9] bg-white hover:bg-[#FAF8FE]'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${cat.bgClass} ${cat.iconColor}`}
                >
                  {cat.icon}
                </div>
                <span className="mt-1.5 text-[11px] font-bold text-[#1D1829]">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Deal Section */}
      <section className="mt-2 bg-white px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-sm" aria-hidden="true">
              🔥
            </span>
            <h2 className="text-[15px] font-extrabold tracking-tight text-[#1D1829]">
              공강 시간 타임특가
            </h2>
            <span className="text-[11px] font-medium text-[#7B748F]">지금 캠퍼스 득템 찬스</span>
          </div>
          <button
            type="button"
            onClick={() => setShowAllTimeDeals((prev) => !prev)}
            className="text-xs font-bold text-[#4C2A85]"
          >
            {showAllTimeDeals ? '접기' : '더보기 >'}
          </button>
        </div>

        <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
          {timeDeals.map((deal) => (
            <button
              key={deal.id}
              type="button"
              onClick={() => onSelectItem(deal)}
              className="w-[218px] shrink-0 overflow-hidden rounded-2xl border border-[#EDE9F6] bg-white text-left shadow-2xs transition hover:border-[#C7B7EC]"
            >
              <div className="relative h-32 w-full overflow-hidden bg-[#F3EEFF]">
                <img
                  src={deal.images[0]}
                  alt={deal.title}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {deal.dealEndsLabel && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#C81E1E] px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                    <Clock className="h-3 w-3" />
                    {deal.dealEndsLabel}
                  </span>
                )}
                {deal.discountPercent && (
                  <span className="absolute bottom-2 right-2 rounded-lg bg-[#1D1829]/85 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    {deal.discountPercent}% OFF
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="text-[11px] font-bold text-[#4C2A85]">{deal.department}</p>
                <p className="mt-0.5 truncate text-xs font-bold text-[#1D1829]">{deal.title}</p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="tabular-nums text-sm font-extrabold text-[#1D1829]">
                    ₩{deal.price.toLocaleString()}
                  </span>
                  {deal.originalPrice && (
                    <span className="tabular-nums text-[11px] text-[#9A93AD] line-through">
                      ₩{deal.originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Real-time Campus Feed */}
      <section className="mt-2 bg-white px-4 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-extrabold tracking-tight text-[#1D1829]">
            실시간 캠퍼스 장터
          </h2>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSortMenuOpen((prev) => !prev)}
              className="flex items-center gap-1 text-xs font-semibold text-[#5E5772]"
            >
              <span>
                {sortBy === 'latest'
                  ? '최신순'
                  : sortBy === 'price_asc'
                    ? '낮은가격순'
                    : '인기순'}
              </span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {sortMenuOpen && (
              <div className="absolute right-0 top-7 z-20 w-28 rounded-xl border border-[#EDE9F6] bg-white p-1 shadow-lg">
                {[
                  { id: 'latest', label: '최신순' },
                  { id: 'price_asc', label: '낮은가격순' },
                  { id: 'popular', label: '인기순' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.id as 'latest' | 'price_asc' | 'popular');
                      setSortMenuOpen(false);
                    }}
                    className={`block w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold ${
                      sortBy === opt.id ? 'bg-[#F3EEFF] text-[#4C2A85]' : 'text-[#49425B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {(selectedCategory || selectedDept !== '전체' || onlyNegotiable || searchQuery) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-[#7B748F]">적용된 필터:</span>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 font-semibold text-[#4C2A85]"
              >
                {selectedCategory} ×
              </button>
            )}
            {selectedDept !== '전체' && (
              <button
                type="button"
                onClick={() => setSelectedDept('전체')}
                className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 font-semibold text-[#4C2A85]"
              >
                {selectedDept} ×
              </button>
            )}
            {onlyNegotiable && (
              <button
                type="button"
                onClick={() => setOnlyNegotiable(false)}
                className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 font-semibold text-[#4C2A85]"
              >
                가격제안 가능 ×
              </button>
            )}
          </div>
        )}

        <div className="mt-3 space-y-3">
          {filteredFeedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFD6F3] bg-[#FAF8FE] py-10 text-center">
              <p className="text-sm font-bold text-[#49425B]">조건에 맞는 물품이 없습니다.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDept('전체');
                  setSelectedCategory(null);
                  setOnlyNegotiable(false);
                  setMaxPrice(100000);
                }}
                className="mt-3 rounded-xl bg-[#4C2A85] px-4 py-2 text-xs font-bold text-white"
              >
                필터 초기화
              </button>
            </div>
          ) : (
            filteredFeedItems.map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectItem(item);
                }}
                className="flex cursor-pointer gap-3.5 rounded-2xl border border-[#EDE9F6] bg-white p-3 transition hover:border-[#C7B7EC] hover:shadow-xs"
              >
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-[#F3EEFF]">
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {item.status === 'sold' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-extrabold text-white">
                      거래완료
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLike(item.id);
                    }}
                    className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:scale-105"
                    aria-label="찜하기"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        item.isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#F3EEFF] px-2 py-0.5 text-[10px] font-bold text-[#4C2A85]">
                        <ShieldCheck className="h-3 w-3" />
                        {item.sellerDept} {item.sellerYear}
                      </span>
                      <span className="text-[11px] text-[#9A93AD]">{item.createdAtLabel}</span>
                    </div>

                    <h3 className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-[#1D1829]">
                      {item.title}
                    </h3>

                    <div className="mt-1 flex items-center gap-1 text-[11px] text-[#7B748F]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#4C2A85]" />
                      <span className="truncate">
                        {item.preferredPlaces[0] || '7호관 앞 직거래 희망'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[15px] font-extrabold text-[#1D1829]">
                        ₩{item.price.toLocaleString()}
                      </span>
                      {item.isNegotiable && (
                        <span className="rounded-md bg-[#F3EEFF] px-1.5 py-0.5 text-[10px] font-bold text-[#5B339E]">
                          가격제안 가능
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 text-[11px] text-[#7B748F]">
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Heart className="h-3 w-3" />
                        {item.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <MessageSquare className="h-3 w-3" />
                        {item.chatsCount}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Filter Modal */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
          <div className="w-full max-w-[440px] rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">장터 상세 필터</h3>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="flex items-center justify-between rounded-2xl border border-[#EDE9F6] p-3.5">
                <span className="text-xs font-bold text-[#1D1829]">가격 제안 가능 물품만 보기</span>
                <input
                  type="checkbox"
                  checked={onlyNegotiable}
                  onChange={(e) => setOnlyNegotiable(e.target.checked)}
                  className="h-4 w-4 accent-[#4C2A85]"
                />
              </label>

              <div className="rounded-2xl border border-[#EDE9F6] p-3.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>최대 가격</span>
                  <span className="tabular-nums text-[#4C2A85]">
                    {maxPrice >= 100000 ? '전체' : `₩${maxPrice.toLocaleString()} 이하`}
                  </span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={100000}
                  step={5000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="mt-3 w-full accent-[#4C2A85]"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setOnlyNegotiable(false);
                  setMaxPrice(100000);
                  setFilterOpen(false);
                }}
                className="h-11 flex-1 rounded-xl border border-[#EDE9F6] text-xs font-bold text-[#5E5772]"
              >
                초기화
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="h-11 flex-1 rounded-xl bg-[#4C2A85] text-xs font-bold text-white"
              >
                적용하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
