import React, { useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Clock,
  GraduationCap,
  Handshake,
  Heart,
  Info,
  MessageSquare,
  ShieldCheck,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { INHA_DEPARTMENTS } from '../data/mockData';
import { fileToDataUrl, uploadMarketImage } from '../lib/supabase';
import type { MarketItem, StudentProfile } from '../types/market';
import { CameraModal } from './CameraModal';

interface ScreenProfileProps {
  profile: StudentProfile;
  items: MarketItem[];
  onUpdateProfile: (next: StudentProfile) => Promise<void>;
  onSelectItem: (item: MarketItem) => void;
  onMarkSold: (itemId: string) => void;
  onOpenVerify: () => void;
}

export const ScreenProfile: React.FC<ScreenProfileProps> = ({
  profile,
  items,
  onUpdateProfile,
  onSelectItem,
  onMarkSold,
  onOpenVerify,
}) => {
  const [activeTab, setActiveTab] = useState<'selling' | 'sold' | 'liked'>('selling');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [editName, setEditName] = useState(profile.name);
  const [editDept, setEditDept] = useState(profile.department);
  const [editYear, setEditYear] = useState(profile.studentYear);
  const [editAvatar, setEditAvatar] = useState(profile.avatarUrl);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mySellingItems = items.filter(
    (it) => it.sellerId === profile.id && it.status !== 'sold',
  );
  const mySoldItems = items.filter((it) => it.sellerId === profile.id && it.status === 'sold');
  const likedItems = items.filter((it) => it.isLiked);

  const displayedList =
    activeTab === 'selling' ? mySellingItems : activeTab === 'sold' ? mySoldItems : likedItems;

  const sellingCountDisplay = mySellingItems.length;
  const soldCountDisplay = profile.totalTrades - 3 + mySoldItems.length;
  const likedCountDisplay = likedItems.length;

  const handleOpenEdit = () => {
    setEditName(profile.name);
    setEditDept(profile.department);
    setEditYear(profile.studentYear);
    setEditAvatar(profile.avatarUrl);
    setEditModalOpen(true);
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const res = await uploadMarketImage(file, 'avatars');
    setEditAvatar(res.url || dataUrl);
  };

  const handleAvatarCamera = async (dataUrl: string, file?: File) => {
    const res = await uploadMarketImage(file || dataUrl, 'avatars');
    setEditAvatar(res.url || dataUrl);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onUpdateProfile({
      ...profile,
      name: editName.trim() || profile.name,
      department: editDept,
      studentYear: editYear.trim() || profile.studentYear,
      avatarUrl: editAvatar,
    });
    setSaving(false);
    setEditModalOpen(false);
  };

  return (
    <div className="min-h-full bg-[#FAF8FE] pb-24">
      <div className="px-4 pt-4">
        {/* Top Purple Profile Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4C2A85] via-[#593398] to-[#3B1E6E] p-5 text-white shadow-lg shadow-[#4C2A85]/20">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="relative h-16 w-16 shrink-0">
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="h-full w-full rounded-2xl border-2 border-white/30 object-cover"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#4C2A85] bg-[#D4AF37] text-[#1D1829]">
                  <Check className="h-3 w-3" />
                </span>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-lg font-extrabold tracking-tight">{profile.name}</h1>
                  <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#D4AF37] text-[#1D1829]">
                    <Star className="h-2.5 w-2.5 fill-current" />
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-white/80">
                  {profile.department} · {profile.studentYear}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenEdit}
              className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              프로필 수정
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenVerify}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#4C2A85]"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              인하공전 공식인증 @itc.ac.kr
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAE2FF]/95 px-3 py-1.5 text-[11px] font-bold text-[#4C2A85]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {profile.isVerified ? '학생증 실명인증 완료 ✓' : '실명인증 진행 가능'}
            </span>
          </div>
        </div>

        {/* Manner Grade Card */}
        <div className="mt-4 rounded-3xl border border-[#EDE9F6] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-[#4C2A85]" />
              <h2 className="text-sm font-extrabold text-[#1D1829]">캠퍼스 매너학점</h2>
            </div>
            <span className="rounded-full bg-[#B98D19] px-3 py-1 text-[11px] font-extrabold text-white">
              {profile.mannerGrade} 학점 <span className="font-normal opacity-90">(상위 1%)</span>
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span className="tabular-nums text-3xl font-extrabold text-[#4C2A85]">
                {profile.mannerScore.toFixed(2)}
              </span>
              <span className="tabular-nums text-sm font-bold text-[#8C859E]">/ 4.50</span>
            </div>
            <span className="tabular-nums text-xs font-bold text-[#5E5772]">
              달성률 {profile.completionRate}%
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFEBF7]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4C2A85] via-[#6B3FA0] to-[#D4AF37]"
              style={{ width: `${Math.min(100, profile.completionRate)}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#FAF8FE] p-3 text-center">
              <Handshake className="mx-auto h-4 w-4 text-[#7B748F]" />
              <p className="mt-1.5 text-[11px] text-[#7B748F]">총 거래</p>
              <p className="mt-0.5 tabular-nums text-xs font-extrabold text-[#1D1829]">
                {profile.totalTrades}회 성사
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF8FE] p-3 text-center">
              <Heart className="mx-auto h-4 w-4 text-[#4C2A85]" />
              <p className="mt-1.5 text-[11px] text-[#7B748F]">재거래 희망률</p>
              <p className="mt-0.5 tabular-nums text-xs font-extrabold text-[#4C2A85]">
                {profile.repurchaseRate}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF8FE] p-3 text-center">
              <Clock className="mx-auto h-4 w-4 text-[#7B748F]" />
              <p className="mt-1.5 text-[11px] text-[#7B748F]">평균 응답</p>
              <p className="mt-0.5 tabular-nums text-xs font-extrabold text-[#1D1829]">
                {profile.avgResponseMinutes}분 이내
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex items-start gap-2 rounded-2xl bg-[#F6F4FA] p-3 text-[11px] leading-relaxed text-[#5E5772]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7B748F]" />
            <p>
              매너학점은 캠퍼스 학우들의 실제 상호 평가로 산출되며,{' '}
              <strong className="font-bold text-[#1D1829]">B0(3.0) 이하</strong> 시 교내 마켓
              이용이 엄격히 제한됩니다.
            </p>
          </div>
        </div>

        {/* Review Keywords */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-[#1D1829]">
              학우들이 남긴 생생 후기 키워드
            </h2>
            <button
              type="button"
              onClick={() => setReviewsModalOpen(true)}
              className="text-xs font-bold text-[#4C2A85]"
            >
              전체보기
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {profile.reviewKeywords.map((kw) => (
              <div
                key={kw.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE9F6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1D1829] shadow-2xs"
              >
                <span>{kw.emoji}</span>
                <span>{kw.label}</span>
                <span className="tabular-nums font-extrabold text-[#4C2A85]">{kw.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Profile Listings Tabs */}
        <div className="mt-6">
          <div className="grid grid-cols-3 rounded-2xl bg-[#EFEBF7] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('selling')}
              className={`min-h-[40px] rounded-xl text-xs font-bold transition ${
                activeTab === 'selling'
                  ? 'bg-white text-[#1D1829] shadow-xs'
                  : 'text-[#6E6781] hover:text-[#1D1829]'
              }`}
            >
              판매 중 ({sellingCountDisplay})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sold')}
              className={`min-h-[40px] rounded-xl text-xs font-bold transition ${
                activeTab === 'sold'
                  ? 'bg-white text-[#1D1829] shadow-xs'
                  : 'text-[#6E6781] hover:text-[#1D1829]'
              }`}
            >
              거래 완료 ({soldCountDisplay})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('liked')}
              className={`min-h-[40px] rounded-xl text-xs font-bold transition ${
                activeTab === 'liked'
                  ? 'bg-white text-[#1D1829] shadow-xs'
                  : 'text-[#6E6781] hover:text-[#1D1829]'
              }`}
            >
              찜 목록 ({likedCountDisplay})
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {displayedList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFD6F3] bg-white py-10 text-center text-xs font-semibold text-[#7B748F]">
                {activeTab === 'sold'
                  ? '최근 완료 처리된 물품 내역이 여기에 표시됩니다.'
                  : activeTab === 'liked'
                    ? '찜한 물품이 없습니다. 홈에서 하트를 눌러보세요!'
                    : '현재 판매 중인 물품이 없습니다.'}
              </div>
            ) : (
              displayedList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelectItem(item);
                  }}
                  className="flex cursor-pointer gap-3 rounded-2xl border border-[#EDE9F6] bg-white p-3 transition hover:border-[#C7B7EC]"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F3EEFF]">
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-[#4C2A85] px-1.5 py-0.5 text-[9px] font-bold text-white">
                      {item.status === 'sold' ? '거래완료' : '판매중'}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <h3 className="truncate text-xs font-extrabold text-[#1D1829]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#7B748F]">
                        {item.preferredPlaces[0] || '인하공전 7호관 로비'} · {item.createdAtLabel}
                      </p>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="tabular-nums text-sm font-extrabold text-[#1D1829]">
                        {item.price.toLocaleString()}원
                      </span>

                      <div className="flex items-center gap-2.5 text-[11px] text-[#7B748F]">
                        {activeTab === 'selling' && item.sellerId === profile.id && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMarkSold(item.id);
                            }}
                            className="rounded-lg bg-[#F3EEFF] px-2 py-1 text-[10px] font-bold text-[#4C2A85] hover:bg-[#EAE2FF]"
                          >
                            거래완료 처리
                          </button>
                        )}
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          <MessageSquare className="h-3 w-3" />
                          {item.chatsCount}
                        </span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          <Heart className="h-3 w-3" />
                          {item.likesCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-[400px] rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">학우 프로필 수정</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <img
                src={editAvatar}
                alt="프로필 아바타"
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#EAE2FF]"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-1 gap-2">
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#F3EEFF] py-2.5 text-xs font-bold text-[#4C2A85]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  카메라
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#EDE9F6] py-2.5 text-xs font-bold text-[#49425B]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  파일
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFile}
              />
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#49425B]">닉네임</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE9F6] px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-[#4C2A85]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#49425B]">소속 학과</label>
                  <select
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full rounded-xl border border-[#EDE9F6] bg-white px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#4C2A85]"
                  >
                    {INHA_DEPARTMENTS.filter((d) => d !== '전체').map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#49425B]">학번</label>
                  <input
                    type="text"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="w-full rounded-xl border border-[#EDE9F6] px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-[#4C2A85]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-5 h-12 w-full rounded-2xl bg-[#4C2A85] text-sm font-bold text-white"
            >
              {saving ? '저장 중...' : '프로필 저장'}
            </button>
          </form>
        </div>
      )}

      {/* All Reviews Modal */}
      {reviewsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[400px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">받은 거래 후기 전체</h3>
              <button
                type="button"
                onClick={() => setReviewsModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                {
                  who: '항공기계과 24학번',
                  text: '7호관 로비에서 1분도 안 늦고 나와주셔서 공강 시간에 빠르게 거래했어요!',
                },
                {
                  who: '컴퓨터정보과 22학번',
                  text: '교재 상태가 사진보다 훨씬 깨끗하고 필기 요약본까지 챙겨주셨습니다.',
                },
                {
                  who: '항공운항과 23학번',
                  text: '응답이 3분 이내로 빠르고 노쇼 방지 안심 거래까지 친절하게 진행해주셨어요.',
                },
              ].map((rev) => (
                <div key={rev.who} className="rounded-2xl bg-[#FAF8FE] p-3.5">
                  <p className="text-[11px] font-bold text-[#4C2A85]">{rev.who}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#1D1829]">{rev.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <CameraModal
        isOpen={cameraOpen}
        title="프로필 사진 촬영"
        onClose={() => setCameraOpen(false)}
        onCapture={handleAvatarCamera}
      />
    </div>
  );
};
