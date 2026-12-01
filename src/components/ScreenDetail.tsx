import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Handshake,
  Heart,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { CAMPUS_SAFETY_ZONES } from '../data/mockData';
import type { MarketItem } from '../types/market';
import { CampusMapCard } from './CampusMapCard';

interface ScreenDetailProps {
  item: MarketItem;
  onBack: () => void;
  onToggleLike: (itemId: string) => void;
  onStartChat: (item: MarketItem, customOfferText?: string) => void;
  onOpenVerify: () => void;
}

export const ScreenDetail: React.FC<ScreenDetailProps> = ({
  item,
  onBack,
  onToggleLike,
  onStartChat,
  onOpenVerify,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedZoneId, setSelectedZoneId] = useState(CAMPUS_SAFETY_ZONES[0].id);
  const [shareToast, setShareToast] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState(
    String(Math.max(1000, Math.round(item.price * 0.9))),
  );

  const images = item.images.length > 0 ? item.images : ['/src/assets/images/calculus_textbook_desk_1796113437805.jpg'];
  const activeZone =
    CAMPUS_SAFETY_ZONES.find((z) => z.id === selectedZoneId) || CAMPUS_SAFETY_ZONES[0];

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Ignore clipboard permission errors
    }
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 2200);
  };

  const handleSendOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(offerPrice.replace(/[^\d]/g, '')) || item.price;
    setOfferModalOpen(false);
    onStartChat(
      item,
      `안녕하세요! '${item.title}' ₩${numeric.toLocaleString()}에 직거래 가격 제안 가능할까요?`,
    );
  };

  return (
    <div className="relative min-h-full bg-[#FAF8FE] pb-28">
      {/* Top Overlay Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between bg-white/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#1D1829] hover:bg-[#F3EEFF]"
          aria-label="뒤로가기"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#1D1829] hover:bg-[#F3EEFF]"
            aria-label="공유하기"
          >
            <Share2 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => onToggleLike(item.id)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#EDE9F6] bg-white px-3.5 text-xs font-extrabold text-[#1D1829] shadow-2xs transition hover:border-rose-200"
          >
            <Heart
              className={`h-4 w-4 ${
                item.isLiked ? 'fill-rose-500 text-rose-500' : 'text-[#7B748F]'
              }`}
            />
            <span className="tabular-nums">{item.likesCount}</span>
          </button>
        </div>
      </div>

      {shareToast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-[#1D1829] px-4 py-2 text-xs font-bold text-white shadow-lg">
          물품 링크가 복사되었습니다!
        </div>
      )}

      {/* Image Carousel */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1D1829]">
        <img
          src={images[slideIdx]}
          alt={item.title}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />

        <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
          <span className="rounded-full bg-[#4C2A85] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
            인하공전 공식인증
          </span>
          <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1D1829] shadow-sm">
            대면 직거래
          </span>
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev - 1 + images.length) % images.length)}
              className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs hover:bg-black/60"
              aria-label="이전 사진"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % images.length)}
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs hover:bg-black/60"
              aria-label="다음 사진"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        <div className="font-mono-num absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white">
          {slideIdx + 1} / {images.length}
        </div>
      </div>

      {/* Seller Summary Card */}
      <div className="mx-4 mt-3.5 flex items-center justify-between rounded-2xl border border-[#EDE9F6] bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 shrink-0">
            <img
              src={item.sellerAvatar}
              alt={item.sellerName}
              className="h-full w-full rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white bg-[#4C2A85] text-white">
              <Check className="h-2.5 w-2.5" />
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-[#1D1829]">{item.sellerName}</span>
              <span className="rounded-md bg-[#F3EEFF] px-2 py-0.5 text-[10px] font-bold text-[#4C2A85]">
                {item.sellerDept} {item.sellerYear}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#6E6781]">
              인하공전 학생 인증 완료 · 재거래율 {item.sellerRepurchaseRate}%
            </p>
          </div>
        </div>

        <div className="w-24 text-right">
          <div className="flex items-center justify-end gap-1 text-[11px]">
            <span className="text-[#7B748F]">매너학점</span>
            <span className="tabular-nums font-extrabold text-[#4C2A85]">
              {item.sellerMannerScore.toFixed(2)}
            </span>
            <span className="rounded bg-[#FEF3C7] px-1 py-0.5 text-[10px] font-extrabold text-[#92400E]">
              {item.sellerMannerGrade}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEBF7]">
            <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-[#4C2A85] to-[#D4AF37]" />
          </div>
        </div>
      </div>

      {/* Product Info Card */}
      <div className="mx-4 mt-3 rounded-2xl border border-[#EDE9F6] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#7B748F]">
          <span>{item.category}</span>
          <span>·</span>
          <span>{item.department}</span>
          <span>·</span>
          <span>{item.createdAtLabel}</span>
        </div>

        <h1 className="mt-2 text-lg font-extrabold leading-snug text-[#1D1829]">{item.title}</h1>

        <div className="mt-2.5 flex items-center gap-2">
          <span className="tabular-nums text-2xl font-extrabold text-[#1D1829]">
            ₩{item.price.toLocaleString()}
          </span>
          {item.discountPercent && (
            <span className="rounded-md bg-[#F3EEFF] px-2 py-0.5 text-xs font-extrabold text-[#4C2A85]">
              {item.discountPercent}% 할인
            </span>
          )}
          {item.originalPrice && (
            <span className="tabular-nums text-xs text-[#9A93AD] line-through">
              ₩{item.originalPrice.toLocaleString()}
            </span>
          )}
        </div>

        <hr className="my-3.5 border-[#F2EEF9]" />

        <p className="text-xs leading-relaxed text-[#49425B]">{item.description}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {item.conditionTags.map((tag, i) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-[#F5F2FB] px-2.5 py-1.5 text-[11px] font-semibold text-[#49425B]"
            >
              {i === 0 ? (
                <ShieldCheck className="h-3.5 w-3.5 text-[#4C2A85]" />
              ) : i === 1 ? (
                <Clock className="h-3.5 w-3.5 text-[#4C2A85]" />
              ) : (
                <Wallet className="h-3.5 w-3.5 text-[#4C2A85]" />
              )}
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Campus Safe Trading Zone Card */}
      <div className="mx-4 mt-3 rounded-2xl border border-[#EDE9F6] bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#4C2A85]" />
            <h2 className="text-xs font-extrabold text-[#1D1829]">
              인하공전 캠퍼스 안심 직거래 구역
            </h2>
          </div>
          <span className="text-[11px] font-bold text-[#4C2A85]">CCTV 설치구역</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {CAMPUS_SAFETY_ZONES.map((zone) => {
            const selected = zone.id === selectedZoneId;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelectedZoneId(zone.id)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                  selected
                    ? 'border-[#4C2A85] bg-[#4C2A85] text-white'
                    : 'border-[#EDE9F6] bg-[#FAF8FE] text-[#1D1829] hover:border-[#C7B7EC]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-2">
                  <MapPin
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      selected ? 'text-white' : 'text-[#4C2A85]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{zone.name}</p>
                    <p
                      className={`truncate text-[10px] ${
                        selected ? 'text-white/80' : 'text-[#7B748F]'
                      }`}
                    >
                      {zone.subLabel}
                    </p>
                  </div>
                </div>
                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <CampusMapCard zone={activeZone} mode="detail" />
        </div>

        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#F6F2FF] p-3 text-[11px] leading-relaxed text-[#49425B]">
          <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-[#4C2A85]" />
          <p>
            현장에서 실물 교재 상태를 꼼꼼히 확인 후 &apos;구매확정&apos;을 누를 때까지 거래
            대금이 안전하게 예치 및 보호됩니다.
          </p>
        </div>
      </div>

      {/* Verified Only Notice */}
      <button
        type="button"
        onClick={onOpenVerify}
        className="mx-4 mt-3 flex w-[calc(100%-2rem)] items-center justify-between rounded-2xl border border-[#EDE9F6] bg-white p-4 text-left shadow-2xs hover:bg-[#FAF8FE]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#4C2A85]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#1D1829]">
              인하공업전문대학 재학생 전용 거래
            </p>
            <p className="text-[11px] text-[#6E6781]">외부인 사기 거래 100% 원천 차단</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-[#8C859E]" />
      </button>

      {/* Sticky Bottom CTA */}
      <div className="sticky bottom-16 z-20 mx-auto flex max-w-[480px] items-center gap-2.5 border-t border-[#EDE9F6] bg-white/95 px-4 py-3 backdrop-blur-md">
        {item.isNegotiable && (
          <button
            type="button"
            onClick={() => setOfferModalOpen(true)}
            className="h-12 shrink-0 rounded-2xl border border-[#4C2A85] bg-white px-4 text-xs font-extrabold text-[#4C2A85] hover:bg-[#F3EEFF]"
          >
            가격 제안
          </button>
        )}
        <button
          type="button"
          onClick={() => onStartChat(item)}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#4C2A85] text-sm font-bold text-white shadow-lg shadow-[#4C2A85]/20 hover:bg-[#5B339E]"
        >
          <MessageCircle className="h-4 w-4" />
          <span>채팅으로 거래하기</span>
        </button>
      </div>

      {/* Price Offer Modal */}
      {offerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleSendOffer}
            className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">학우에게 가격 제안하기</h3>
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#6E6781]">
              현재 판매가 ₩{item.price.toLocaleString()} · 매너있는 가격을 제안해보세요.
            </p>
            <div className="mt-4 flex items-center rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] px-4 py-3">
              <span className="mr-2 font-extrabold text-[#1D1829]">₩</span>
              <input
                type="number"
                min={1000}
                step={500}
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                className="tabular-nums w-full bg-transparent text-base font-extrabold text-[#1D1829] outline-none"
              />
            </div>
            <button
              type="submit"
              className="mt-4 h-12 w-full rounded-2xl bg-[#4C2A85] text-sm font-bold text-white"
            >
              제안 채팅 보내기
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
