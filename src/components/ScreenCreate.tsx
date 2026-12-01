import React, { useRef, useState } from 'react';
import {
  Barcode,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  ImagePlus,
  Lightbulb,
  MapPin,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  BARCODE_SCAN_PRESETS,
  IMG_C_BOOK,
  IMG_CPP_TEXTBOOKS,
  INHA_DEPARTMENTS,
} from '../data/mockData';
import { fileToDataUrl, uploadMarketImage } from '../lib/supabase';
import type { ItemCategory, MarketItem, StudentProfile } from '../types/market';
import { CameraModal } from './CameraModal';

interface ScreenCreateProps {
  profile: StudentProfile;
  onPublishItem: (item: MarketItem) => Promise<void>;
}

const TIME_OPTIONS = [
  { id: '1교시 전 (08:30 ~ 09:00)', title: '1교시 전', sub: '08:30 ~ 09:00' },
  { id: '점심시간 (12:00 ~ 13:00)', title: '점심시간', sub: '12:00 ~ 13:00' },
  { id: '5교시 공강 (13:30 ~ 14:30)', title: '5교시 공강', sub: '13:30 ~ 14:30' },
  { id: '수업 종료 후 (17:30 이후 상시)', title: '수업 종료 후', sub: '17:30 이후 상시' },
];

const PLACE_OPTIONS = [
  '7호관 로비 (공학관)',
  '도서관 1층 입구',
  '학생회관 편의점 앞',
  '정문 버스정류장',
  '후문 카페거리',
];

const CATEGORY_OPTIONS: Array<{ id: ItemCategory; label: string }> = [
  { id: '전공서적', label: '전공서적/교재' },
  { id: '실습기구', label: '실습기구' },
  { id: '원룸/자취', label: '원룸/자취' },
  { id: '과잠/굿즈', label: '과잠/굿즈' },
];

export const ScreenCreate: React.FC<ScreenCreateProps> = ({ profile, onPublishItem }) => {
  const [images, setImages] = useState<string[]>([IMG_C_BOOK, IMG_CPP_TEXTBOOKS]);
  const [title, setTitle] = useState('C언어 콘서트 개정3판 (거의 새책, 필기 없음)');
  const [category, setCategory] = useState<ItemCategory>('전공서적');
  const [department, setDepartment] = useState('컴퓨터정보과');
  const [priceStr, setPriceStr] = useState('17,000');
  const [avgMarketPrice, setAvgMarketPrice] = useState(18000);
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [description, setDescription] = useState(
    '컴공과 1학년 전공 필수 강의에서 사용했던 교재입니다. 앞부분 1단원만 연필로 옅게 메모되어 있고, 나머지 단원은 형광펜 자국도 없는 깨끗한 상급 책입니다.',
  );
  const [selectedTimes, setSelectedTimes] = useState<string[]>([
    '1교시 전 (08:30 ~ 09:00)',
    '점심시간 (12:00 ~ 13:00)',
    '수업 종료 후 (17:30 이후 상시)',
  ]);
  const [selectedPlaces, setSelectedPlaces] = useState<string[]>([
    '7호관 로비 (공학관)',
    '도서관 1층 입구',
  ]);

  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraRef = useRef<HTMLInputElement | null>(null);

  const numericPrice = Number(priceStr.replace(/[^\d]/g, '')) || 0;

  const handlePriceInput = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      setPriceStr('');
      return;
    }
    setPriceStr(Number(digits).toLocaleString());
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingPhoto(true);
    setPhotoSheetOpen(false);
    setErrorMsg(null);

    const remainingSlots = Math.max(0, 10 - images.length);
    const chosen = files.slice(0, remainingSlots);
    const uploadedUrls: string[] = [];

    for (const file of chosen) {
      const localFallback = await fileToDataUrl(file);
      const res = await uploadMarketImage(file, 'items');
      uploadedUrls.push(res.url || localFallback);
    }

    setImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
    setUploadingPhoto(false);
    e.target.value = '';
  };

  const handleCameraCapture = async (dataUrl: string, file?: File) => {
    if (images.length >= 10) return;
    setUploadingPhoto(true);
    const res = await uploadMarketImage(file || dataUrl, 'items');
    setImages((prev) => [...prev, res.url || dataUrl].slice(0, 10));
    setUploadingPhoto(false);
  };

  const handleSetPrimaryPhoto = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const target = prev[idx];
      const rest = prev.filter((_, i) => i !== idx);
      return [target, ...rest];
    });
  };

  const handleRemovePhoto = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleTime = (id: string) => {
    setSelectedTimes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const togglePlace = (place: string) => {
    setSelectedPlaces((prev) =>
      prev.includes(place) ? prev.filter((item) => item !== place) : [...prev, place],
    );
  };

  const handleApplyBarcodePreset = (preset: (typeof BARCODE_SCAN_PRESETS)[number]) => {
    setTitle(preset.title);
    setCategory(preset.category);
    setDepartment(preset.department);
    setPriceStr(preset.price.toLocaleString());
    setAvgMarketPrice(preset.avgMarketPrice);
    setDescription(preset.description);
    setImages((prev) => (prev.includes(preset.image) ? prev : [preset.image, ...prev].slice(0, 10)));
    setBarcodeModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      setErrorMsg('사진을 1장 이상 등록해주세요.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('글 제목을 입력해주세요.');
      return;
    }
    if (numericPrice <= 0) {
      setErrorMsg('올바른 판매 가격을 입력해주세요.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const newItem: MarketItem = {
      id: `item_${Date.now()}`,
      title: title.trim(),
      description: description.trim() || '인하공전 캠퍼스 직거래 물품입니다.',
      price: numericPrice,
      originalPrice: Math.round(numericPrice * 1.8),
      avgMarketPrice,
      discountPercent: Math.min(80, Math.max(10, Math.round((1 - numericPrice / (numericPrice * 1.8)) * 100))),
      category,
      department,
      sellerId: profile.id,
      sellerName: profile.name,
      sellerDept: profile.department,
      sellerYear: profile.studentYear,
      sellerAvatar: profile.avatarUrl,
      sellerMannerScore: profile.mannerScore,
      sellerMannerGrade: profile.mannerGrade,
      sellerRepurchaseRate: profile.repurchaseRate,
      images,
      preferredTimes: selectedTimes.length > 0 ? selectedTimes : ['점심시간 (12:00 ~ 13:00)'],
      preferredPlaces: selectedPlaces.length > 0 ? selectedPlaces : ['7호관 로비 (공학관)'],
      isTimeDeal: false,
      isNegotiable,
      status: 'selling',
      conditionTags: ['교재 상태: 최상', '공강 직거래 가능', '안심에스크로 적용'],
      likesCount: 0,
      chatsCount: 0,
      createdAtLabel: '방금 전',
      createdAt: new Date().toISOString(),
      isLiked: false,
    };

    await onPublishItem(newItem);
    setSubmitting(false);
  };

  const priceRatio = Math.min(100, Math.max(20, Math.round((numericPrice / (avgMarketPrice || 18000)) * 75)));

  return (
    <form onSubmit={handleSubmit} className="min-h-full bg-[#FAF8FE] px-4 pb-24 pt-4">
      {/* Tip Banner */}
      <div className="flex items-start gap-3 rounded-2xl bg-[#F3EEFF] px-4 py-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#4C2A85] shadow-2xs">
          <Lightbulb className="h-4 w-4" />
        </div>
        <div className="text-xs leading-relaxed text-[#2D2540]">
          <p className="font-bold text-[#4C2A85]">인하공전 직거래 꿀팁</p>
          <p>
            학우 간 거래는 평균 <strong className="font-extrabold text-[#4C2A85]">18분 이내</strong>에
            첫 채팅이 시작됩니다!
          </p>
        </div>
      </div>

      {/* Photo Registration */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#1D1829]">
            사진 등록 <span className="font-medium text-[#7B748F]">(필수 1장 이상)</span>
          </span>
          <button
            type="button"
            onClick={() => setBarcodeModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAE2FF] px-3 py-1.5 text-[11px] font-bold text-[#4C2A85] hover:bg-[#DDD0FF]"
          >
            <Barcode className="h-3.5 w-3.5" />
            전공서적 바코드 스캔
          </button>
        </div>

        <div className="no-scrollbar mt-3 flex items-center gap-2.5 overflow-x-auto pb-1">
          <button
            type="button"
            disabled={images.length >= 10 || uploadingPhoto}
            onClick={() => setPhotoSheetOpen(true)}
            className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#E1D9F4] bg-white text-[#4C2A85] shadow-2xs transition hover:bg-[#F3EEFF] disabled:opacity-50"
          >
            <Camera className="h-5 w-5" />
            <span className="mt-1 text-[11px] font-extrabold tabular-nums">
              {uploadingPhoto ? '업로드..' : `${images.length}/10`}
            </span>
            <span className="text-[10px] text-[#7B748F]">대표 사진</span>
          </button>

          {images.map((imgUrl, idx) => (
            <div
              key={`${imgUrl.slice(0, 32)}_${idx}`}
              className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#EDE9F6] bg-white"
            >
              <img
                src={imgUrl}
                alt={`등록 사진 ${idx + 1}`}
                onClick={() => handleSetPrimaryPhoto(idx)}
                className="h-full w-full cursor-pointer object-cover"
                referrerPolicy="no-referrer"
              />
              {idx === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-md bg-[#4C2A85] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  대표
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemovePhoto(idx)}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
                aria-label="사진 삭제"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Hidden inputs for file/camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFilesSelected}
      />
      <input
        ref={nativeCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFilesSelected}
      />

      {/* Title */}
      <div className="mt-5">
        <label className="mb-1.5 block text-xs font-extrabold text-[#1D1829]">글 제목</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="예: C언어 콘서트 개정3판 (필기 거의 없음)"
          className="w-full rounded-2xl border border-[#EDE9F6] bg-white px-4 py-3 text-sm font-semibold text-[#1D1829] outline-none focus:border-[#4C2A85]"
        />
      </div>

      {/* Category & Department Tag */}
      <div className="mt-4">
        <label className="mb-2 block text-xs font-extrabold text-[#1D1829]">
          카테고리 및 학과 태그
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_OPTIONS.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#4C2A85] text-white'
                    : 'border border-[#EDE9F6] bg-white text-[#5E5772]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAE2FF] px-3 py-1.5 text-xs font-bold text-[#4C2A85]">
            <GraduationCap className="h-3.5 w-3.5" />
            {department}
          </span>
          <button
            type="button"
            onClick={() => setDeptModalOpen(true)}
            className="rounded-full bg-[#EFEBF7] px-3 py-1.5 text-xs font-bold text-[#49425B] hover:bg-[#E2DAF2]"
          >
            + 학과 변경
          </button>
        </div>
      </div>

      {/* Price & Market Comparison */}
      <div className="mt-5">
        <label className="mb-1.5 block text-xs font-extrabold text-[#1D1829]">판매 가격</label>
        <div className="flex items-center rounded-2xl border border-[#EDE9F6] bg-white px-4 py-3 focus-within:border-[#4C2A85]">
          <span className="mr-2 text-base font-extrabold text-[#1D1829]">₩</span>
          <input
            type="text"
            inputMode="numeric"
            value={priceStr}
            onChange={(e) => handlePriceInput(e.target.value)}
            placeholder="0"
            className="tabular-nums w-full text-base font-extrabold text-[#1D1829] outline-none"
          />
          <span className="ml-2 text-xs font-semibold text-[#7B748F]">원</span>
        </div>

        <div className="mt-2.5 rounded-2xl border border-[#EDE9F6] bg-white p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#5E5772]">최근 동일 전공서적 학우 평균 거래가:</span>
            <span className="tabular-nums font-extrabold text-[#1D1829]">
              ₩{avgMarketPrice.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEBF7]">
            <div
              className="h-full rounded-full bg-[#4C2A85] transition-all"
              style={{ width: `${priceRatio}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#F4F0FA] pt-3">
            <div>
              <p className="text-xs font-bold text-[#1D1829]">가격 제안 받기</p>
              <p className="text-[11px] text-[#7B748F]">학우들의 쿨거래 흥정 요청을 수락합니다</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isNegotiable}
              onClick={() => setIsNegotiable((prev) => !prev)}
              className={`relative h-7 w-12 rounded-full transition ${
                isNegotiable ? 'bg-[#4C2A85]' : 'bg-[#D6CEE8]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition ${
                  isNegotiable ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-extrabold text-[#1D1829]">상세 설명</label>
          <span className="tabular-nums text-[11px] font-medium text-[#7B748F]">
            {description.length} / 1,000자
          </span>
        </div>
        <textarea
          rows={4}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="교재 상태, 필기 여부, 직거래 가능 강의실 등을 자세히 적어주세요."
          className="w-full resize-none rounded-2xl border border-[#EDE9F6] bg-white p-4 text-xs leading-relaxed text-[#1D1829] outline-none focus:border-[#4C2A85]"
        />
      </div>

      {/* Preferred Time Multi-Select */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1D1829]">
            <Clock className="h-3.5 w-3.5 text-[#4C2A85]" />
            캠퍼스 직거래 희망 시간
          </span>
          <span className="text-[11px] text-[#7B748F]">복수 선택 가능</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {TIME_OPTIONS.map((t) => {
            const active = selectedTimes.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTime(t.id)}
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition ${
                  active
                    ? 'border-[#4C2A85] bg-[#4C2A85] text-white'
                    : 'border-[#EDE9F6] bg-white text-[#1D1829]'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-white/70 bg-white/15 text-white' : 'border-[#C7BFE0]'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <div>
                  <p className="text-xs font-bold">{t.title}</p>
                  <p className={`text-[10px] ${active ? 'text-white/80' : 'text-[#7B748F]'}`}>
                    {t.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Place Multi-Select */}
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1D1829]">
            <MapPin className="h-3.5 w-3.5 text-[#4C2A85]" />
            캠퍼스 안심 거래 희망 장소
          </span>
          <span className="text-[11px] font-semibold text-[#5B339E]">인기 직거래 스팟</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {PLACE_OPTIONS.map((place) => {
            const active = selectedPlaces.includes(place);
            return (
              <button
                key={place}
                type="button"
                onClick={() => togglePlace(place)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#4C2A85] text-white'
                    : 'border border-[#EDE9F6] bg-white text-[#49425B]'
                }`}
              >
                {active ? `✓ ${place}` : `+ ${place}`}
              </button>
            );
          })}
        </div>

        {/* Selected Campus Zone Visual Card */}
        <div className="mt-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#9C92B2] via-[#7A718E] to-[#3B3548] p-4 text-white shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <ShieldCheck className="h-4 w-4 text-[#EAE2FF]" />
            <span>
              선택된 캠퍼스 거래존:{' '}
              {selectedPlaces.length > 0 ? selectedPlaces.join(' & ') : '7호관 로비'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-white/85">
            안심 CCTV가 설치된 교내 안전 구역입니다.
          </p>
        </div>
      </div>

      {errorMsg && (
        <p className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-600">
          {errorMsg}
        </p>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#4C2A85] text-sm font-bold text-white shadow-lg shadow-[#4C2A85]/20 transition hover:bg-[#5B339E] disabled:opacity-60"
      >
        <CheckCircle2 className="h-4 w-4" />
        <span>{submitting ? '캠퍼스에 등록 중...' : '내 물품 캠퍼스에 등록하기'}</span>
      </button>

      <p className="mt-3 flex items-center justify-center gap-1 text-[11px] font-medium text-[#6E6781]">
        <Zap className="h-3.5 w-3.5 text-[#4C2A85]" />
        등록 시 인하공전 재학생 피드에 실시간 노출됩니다.
      </p>

      {/* Photo Source Action Sheet */}
      {photoSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
          <div className="w-full max-w-[440px] rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#DFD6F3] sm:hidden" />
            <h3 className="text-base font-bold text-[#1D1829]">물품 사진 추가</h3>
            <p className="mt-0.5 text-xs text-[#6E6781]">
              카메라로 직접 촬영하거나 앨범에서 여러 장 선택할 수 있습니다.
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setPhotoSheetOpen(false);
                  setCameraOpen(true);
                }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#4C2A85] text-sm font-bold text-white"
              >
                <Camera className="h-4 w-4" />
                실시간 카메라로 직접 촬영하기
              </button>
              <button
                type="button"
                onClick={() => nativeCameraRef.current?.click()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#F3EEFF] text-sm font-bold text-[#4C2A85]"
              >
                <Camera className="h-4 w-4" />
                모바일 기본 카메라 실행
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#EDE9F6] bg-white text-sm font-bold text-[#1D1829]"
              >
                <ImagePlus className="h-4 w-4 text-[#4C2A85]" />
                앨범 / 파일에서 여러 장 선택
              </button>
              <button
                type="button"
                onClick={() => setPhotoSheetOpen(false)}
                className="h-11 w-full rounded-xl text-xs font-semibold text-[#7B748F]"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barcode Scan Preset Modal */}
      {barcodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[420px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Barcode className="h-5 w-5 text-[#4C2A85]" />
                <h3 className="text-base font-bold text-[#1D1829]">전공서적 바코드(ISBN) 스캔</h3>
              </div>
              <button
                type="button"
                onClick={() => setBarcodeModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#6E6781]">
              인하공전 주요 전공서적을 선택하면 도서명, 평균 시세, 추천 설명이 자동으로 채워집니다.
            </p>
            <div className="mt-3.5 space-y-2.5">
              {BARCODE_SCAN_PRESETS.map((preset) => (
                <button
                  key={preset.isbn}
                  type="button"
                  onClick={() => handleApplyBarcodePreset(preset)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] p-3 text-left transition hover:border-[#4C2A85] hover:bg-[#F3EEFF]"
                >
                  <img
                    src={preset.image}
                    alt={preset.title}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] font-bold text-[#4C2A85]">
                      ISBN {preset.isbn}
                    </p>
                    <p className="truncate text-xs font-bold text-[#1D1829]">{preset.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#6E6781]">
                      추천가 ₩{preset.price.toLocaleString()} · {preset.department}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Department Picker Modal */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">학과 태그 선택</h3>
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {INHA_DEPARTMENTS.filter((d) => d !== '전체').map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDepartment(d);
                    setDeptModalOpen(false);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold ${
                    department === d
                      ? 'border-[#4C2A85] bg-[#F3EEFF] text-[#4C2A85]'
                      : 'border-[#EDE9F6] text-[#49425B]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <CameraModal
        isOpen={cameraOpen}
        title="물품 사진 직접 촬영"
        subtitle="촬영한 사진은 Supabase market-images 스토리지에 바로 업로드됩니다."
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
      />
    </form>
  );
};
