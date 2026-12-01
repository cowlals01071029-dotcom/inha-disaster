import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  Lock,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  Smile,
  Video,
  X,
} from 'lucide-react';
import { CAMPUS_SAFETY_ZONES } from '../data/mockData';
import { fileToDataUrl, uploadMarketImage } from '../lib/supabase';
import type {
  AppointmentProposal,
  ChatMessage,
  MarketItem,
  StudentProfile,
} from '../types/market';
import { CameraModal } from './CameraModal';
import { CampusMapCard } from './CampusMapCard';

interface ScreenChatProps {
  item: MarketItem;
  profile: StudentProfile;
  messages: ChatMessage[];
  onBack: () => void;
  onSendMessage: (msg: ChatMessage) => Promise<void>;
  onUpdateAppointment: (
    itemId: string,
    messageId: string,
    updated: AppointmentProposal,
  ) => void;
}

const QUICK_REPLIES = [
  '👍 네 알겠습니다!',
  '📍 7호관 로비 도착',
  '⏰ 5분 늦을 거 같아요',
];

const EMOJI_LIST = ['😊', '👍', '📚', '🎓', '🙏', '✨', '📍', '🤝'];

export const ScreenChat: React.FC<ScreenChatProps> = ({
  item,
  profile,
  messages,
  onBack,
  onSendMessage,
  onUpdateAppointment,
}) => {
  const [inputText, setInputText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [escrowModalOpen, setEscrowModalOpen] = useState(false);
  const [escrowSent, setEscrowSent] = useState(false);
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<{
    messageId: string;
    appt: AppointmentProposal;
  } | null>(null);
  const [editDateLabel, setEditDateLabel] = useState('');
  const [editLocation, setEditLocation] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const formatTimeLabel = () => {
    const now = new Date();
    const hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    return `${h12}:${mins} ${ampm}`;
  };

  const handleSendText = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text) return;

    if (!overrideText) setInputText('');
    setShowEmojiPicker(false);

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      itemId: item.id,
      senderId: profile.id,
      senderName: profile.name,
      text,
      messageType: 'text',
      timeLabel: formatTimeLabel(),
      createdAt: new Date().toISOString(),
      isRead: true,
    };

    await onSendMessage(newMsg);
  };

  const handleSendImage = async (dataUrl: string, file?: File) => {
    const uploaded = await uploadMarketImage(file || dataUrl, 'chat');
    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      itemId: item.id,
      senderId: profile.id,
      senderName: profile.name,
      text: '사진을 보냈습니다.',
      imageUrl: uploaded.url || dataUrl,
      messageType: 'image',
      timeLabel: formatTimeLabel(),
      createdAt: new Date().toISOString(),
      isRead: true,
    };
    await onSendMessage(newMsg);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowPlusMenu(false);
    const dataUrl = await fileToDataUrl(file);
    await handleSendImage(dataUrl, file);
    e.target.value = '';
  };

  const handleConfirmAppointment = async (messageId: string, appt: AppointmentProposal) => {
    const updated: AppointmentProposal = {
      ...appt,
      status: 'confirmed',
    };
    onUpdateAppointment(item.id, messageId, updated);
    await onSendMessage({
      id: `msg_${Date.now()}`,
      itemId: item.id,
      senderId: profile.id,
      senderName: profile.name,
      text: `✓ '${appt.dateLabel}' ${appt.locationTitle} 직거래 약속을 확정했습니다! (안심 보증금 ₩${appt.depositAmount.toLocaleString()} 예치 완료)`,
      messageType: 'text',
      timeLabel: formatTimeLabel(),
      createdAt: new Date().toISOString(),
      isRead: true,
    });
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const updated: AppointmentProposal = {
      ...rescheduleTarget.appt,
      dateLabel: editDateLabel || rescheduleTarget.appt.dateLabel,
      locationTitle: editLocation || rescheduleTarget.appt.locationTitle,
      status: 'reschedule_requested',
    };
    onUpdateAppointment(item.id, rescheduleTarget.messageId, updated);
    setRescheduleTarget(null);
    await onSendMessage({
      id: `msg_${Date.now()}`,
      itemId: item.id,
      senderId: profile.id,
      senderName: profile.name,
      text: `시간 변경 요청: '${updated.dateLabel}' · ${updated.locationTitle} 어떠신가요?`,
      messageType: 'text',
      timeLabel: formatTimeLabel(),
      createdAt: new Date().toISOString(),
      isRead: true,
    });
  };

  const handleSendNewProposal = async () => {
    setShowPlusMenu(false);
    const proposal: AppointmentProposal = {
      id: `appt_${Date.now()}`,
      dateLabel: '오늘 (수) 12:15 ~ 12:30',
      timeRange: '12:15 ~ 12:30',
      durationLabel: '15분 소요',
      locationTitle: item.preferredPlaces[0] || '인하공전 7호관 종합실습관 1층 로비 벤치',
      locationNote: '상시 보안요원 순찰 및 CCTV 밀집 안심 구역',
      safetyZoneLabel: '7호관 실시간 안전지대',
      depositAmount: 3000,
      status: 'proposed',
    };
    await onSendMessage({
      id: `msg_${Date.now()}`,
      itemId: item.id,
      senderId: 'system',
      senderName: '시스템',
      text: '공강 시간 직거래 약속 제안',
      messageType: 'appointment',
      appointmentData: proposal,
      timeLabel: formatTimeLabel(),
      createdAt: new Date().toISOString(),
      isRead: true,
    });
  };

  return (
    <div className="flex min-h-full flex-col bg-[#F6F4FA]">
      {/* Sticky Top Item Summary Header */}
      <div className="sticky top-0 z-20 border-b border-[#EDE9F6] bg-white px-4 pb-3 pt-3 shadow-2xs">
        <div className="mb-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#1D1829] hover:bg-[#F3EEFF]"
            aria-label="뒤로가기"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="text-sm font-extrabold text-[#1D1829]">{item.sellerName}</p>
            <p className="text-[11px] font-medium text-[#6E6781]">
              {item.sellerDept} {item.sellerYear} · 매너학점 {item.sellerMannerScore.toFixed(2)}
            </p>
          </div>
          <div className="w-9" />
        </div>

        {/* Item Summary Card */}
        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] p-2.5">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#1D1829]">
            <img
              src={item.images[0]}
              alt={item.title}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[9px] font-bold text-white">
              안전거래
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-[#EAE2FF] px-1.5 py-0.5 text-[10px] font-bold text-[#4C2A85]">
                {item.status === 'sold' ? '거래완료' : '판매중'}
              </span>
              <p className="truncate text-xs font-bold text-[#1D1829]">{item.title}</p>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="tabular-nums text-sm font-extrabold text-[#1D1829]">
                {item.price.toLocaleString()}원
              </span>
              <button
                type="button"
                onClick={() => setDirectionsOpen(true)}
                className="text-[11px] font-bold text-[#5B339E] underline-offset-2 hover:underline"
              >
                거래장소 미리보기 ↗
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEscrowModalOpen(true)}
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-bold transition ${
              escrowSent
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-[#F3EEFF] text-[#4C2A85] hover:bg-[#EAE2FF]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {escrowSent ? '예치 완료' : '안심 송금'}
          </button>
        </div>

        {/* Verified Info Bar */}
        <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#F3EEFF] px-3 py-2 text-[11px] text-[#4C2A85]">
          <div className="flex items-center gap-2 truncate">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-semibold">
              인하공전 학생 인증 완료 · 7호관 및 학생식당 안전거래 거점 등록
            </span>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-4 px-4 py-4">
        <div className="flex justify-center">
          <span className="rounded-full bg-[#EAE6F3] px-3 py-1 text-[11px] font-semibold text-[#6E6781]">
            2024년 10월 23일 수요일
          </span>
        </div>

        {messages.map((msg) => {
          if (msg.messageType === 'appointment' && msg.appointmentData) {
            const appt = msg.appointmentData;
            const isConfirmed = appt.status === 'confirmed';

            return (
              <div
                key={msg.id}
                className="rounded-3xl border border-[#E5DFF3] bg-white p-4 shadow-sm"
              >
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#4C2A85]" />
                    <span className="text-xs font-extrabold text-[#1D1829]">
                      공강 시간 직거래 약속 제안
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                      isConfirmed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#F3EEFF] text-[#4C2A85]'
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    {isConfirmed ? '약속 확정 완료' : '공강 일치 확인'}
                  </span>
                </div>

                {/* Time Block */}
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#FAF8FE] p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4C2A85] text-white">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-[#6E6781]">거래 희망 시간</span>
                      <span className="rounded bg-[#EAE2FF] px-1.5 py-0.5 text-[10px] font-bold text-[#4C2A85]">
                        {appt.durationLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-extrabold text-[#1D1829]">{appt.dateLabel}</p>
                  </div>
                </div>

                {/* Location Block */}
                <div className="mt-3 flex items-start gap-2 text-xs">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4C2A85]" />
                  <div>
                    <p className="font-extrabold text-[#1D1829]">{appt.locationTitle}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E6781]">
                      <Video className="h-3 w-3 text-[#8C859E]" />
                      {appt.locationNote}
                    </p>
                  </div>
                </div>

                {/* Map Preview */}
                <div className="mt-3">
                  <CampusMapCard
                    zone={CAMPUS_SAFETY_ZONES[0]}
                    mode="chat"
                    onOpenDirections={() => setDirectionsOpen(true)}
                  />
                </div>

                {/* No-Show Deposit Box */}
                <div className="mt-3 rounded-2xl bg-[#F3EEFF] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4C2A85]">
                      <Lock className="h-3.5 w-3.5" />
                      노쇼 방지 안심 보증금 시스템
                    </span>
                    <span className="tabular-nums text-xs font-extrabold text-[#4C2A85]">
                      ₩{appt.depositAmount.toLocaleString()} {isConfirmed ? '예치됨' : '동결'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#49425B]">
                    약속 시간 10분 내 미도착 시 상대방에게 위약금으로 자동 송금되며 신용 패널티가
                    부여됩니다. 거래 완료 시 즉시 100% 환급됩니다.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget({ messageId: msg.id, appt });
                      setEditDateLabel(appt.dateLabel);
                      setEditLocation(appt.locationTitle);
                    }}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#EDE9F6] bg-[#FAF8FE] text-xs font-bold text-[#49425B] hover:bg-[#EFEBF7]"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    시간 변경 요청
                  </button>
                  <button
                    type="button"
                    disabled={isConfirmed}
                    onClick={() => handleConfirmAppointment(msg.id, appt)}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white transition ${
                      isConfirmed
                        ? 'bg-emerald-600'
                        : 'bg-[#4C2A85] hover:bg-[#5B339E]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isConfirmed ? '약속 확정됨' : '약속 확정하기'}
                  </button>
                </div>
              </div>
            );
          }

          const isMine = msg.senderId === profile.id;

          if (isMine) {
            return (
              <div key={msg.id} className="flex items-end justify-end gap-2">
                <div className="text-right text-[10px] leading-tight text-[#8C859E]">
                  <p className="font-semibold text-[#5B339E]">{msg.isRead ? '읽음' : ''}</p>
                  <p>{msg.timeLabel}</p>
                </div>
                <div className="max-w-[74%] overflow-hidden rounded-2xl rounded-tr-sm bg-[#4C2A85] px-4 py-2.5 text-xs leading-relaxed text-white shadow-xs">
                  {msg.imageUrl && (
                    <img
                      src={msg.imageUrl}
                      alt="전송된 사진"
                      className="mb-2 max-h-48 w-full rounded-xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <p>{msg.text}</p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              <img
                src={msg.senderAvatar || item.sellerAvatar}
                alt={msg.senderName}
                className="h-9 w-9 shrink-0 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="max-w-[75%]">
                <div className="mb-1 flex items-center gap-1.5 text-[11px]">
                  <span className="font-bold text-[#1D1829]">{msg.senderName}</span>
                  <span className="text-[#7B748F]">
                    {msg.senderDept || item.sellerDept} {msg.senderYear || item.sellerYear}
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <div className="rounded-2xl rounded-tl-sm border border-[#EDE9F6] bg-white px-4 py-2.5 text-xs leading-relaxed text-[#1D1829] shadow-2xs">
                    {msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt="수신된 사진"
                        className="mb-2 max-h-48 w-full rounded-xl object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <p>{msg.text}</p>
                  </div>
                  <div className="shrink-0 text-[10px] leading-tight text-[#8C859E]">
                    <p className="font-semibold text-[#5B339E]">읽음 1</p>
                    <p>{msg.timeLabel}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {/* Quick Replies + Bottom Input Bar */}
      <div className="sticky bottom-16 z-20 border-t border-[#EDE9F6] bg-white px-3 pb-3 pt-2">
        {/* Quick Replies */}
        <div className="no-scrollbar mb-2 flex items-center gap-2 overflow-x-auto pb-1">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => void handleSendText(reply)}
              className="shrink-0 whitespace-nowrap rounded-full border border-[#EDE9F6] bg-[#FAF8FE] px-3 py-1.5 text-[11px] font-semibold text-[#49425B] hover:border-[#4C2A85] hover:bg-[#F3EEFF]"
            >
              {reply}
            </button>
          ))}
        </div>

        {/* Emoji Picker Popover */}
        {showEmojiPicker && (
          <div className="mb-2 flex items-center justify-between rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] px-3 py-2">
            {EMOJI_LIST.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setInputText((prev) => `${prev}${em}`)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-base hover:bg-white"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Plus Menu Popover */}
        {showPlusMenu && (
          <div className="mb-2 grid grid-cols-3 gap-2 rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] p-2">
            <button
              type="button"
              onClick={() => {
                setShowPlusMenu(false);
                setCameraOpen(true);
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-white py-2.5 text-[11px] font-bold text-[#4C2A85]"
            >
              <Camera className="h-4 w-4" />
              사진 촬영
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center gap-1 rounded-xl bg-white py-2.5 text-[11px] font-bold text-[#1D1829]"
            >
              <ImagePlus className="h-4 w-4 text-[#4C2A85]" />
              앨범 첨부
            </button>
            <button
              type="button"
              onClick={() => void handleSendNewProposal()}
              className="flex flex-col items-center gap-1 rounded-xl bg-white py-2.5 text-[11px] font-bold text-[#4C2A85]"
            >
              <Calendar className="h-4 w-4" />
              약속 제안
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSendText();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setShowPlusMenu((prev) => !prev)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F3F0F8] text-[#49425B] hover:bg-[#EAE2FF] hover:text-[#4C2A85]"
            aria-label="첨부 메뉴"
          >
            <Plus className="h-5 w-5" />
          </button>

          <div className="flex flex-1 items-center rounded-2xl border border-[#EDE9F6] bg-[#FAF8FE] px-3.5 py-2 focus-within:border-[#4C2A85] focus-within:bg-white">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="메시지를 입력하세요..."
              className="w-full bg-transparent text-xs font-medium text-[#1D1829] outline-none placeholder:text-[#9A93AD]"
            />
            <button
              type="button"
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              className="ml-2 text-[#7B748F] hover:text-[#4C2A85]"
              aria-label="이모지 선택"
            >
              <Smile className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C59B27] text-[#1D1829] shadow-sm transition hover:bg-[#B28B20]"
            aria-label="메시지 전송"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Escrow Modal */}
      {escrowModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">인하공전 안심 에스크로 송금</h3>
              <button
                type="button"
                onClick={() => setEscrowModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5E5772]">
              대면 직거래 현장에서 물품 상태를 확인한 뒤 &apos;구매 확정&apos;을 누를 때까지 판매자에게
              송금되지 않고 안전하게 보호됩니다.
            </p>
            <div className="mt-4 rounded-2xl bg-[#F3EEFF] p-3.5 text-xs">
              <div className="flex justify-between font-bold text-[#1D1829]">
                <span>물품 금액</span>
                <span className="tabular-nums">₩{item.price.toLocaleString()}</span>
              </div>
              <div className="mt-1 flex justify-between text-[#4C2A85]">
                <span>학우 안심 수수료</span>
                <span className="font-bold">무료 (0원)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEscrowSent(true);
                setEscrowModalOpen(false);
                void handleSendText(
                  `🔒 안심 에스크로 ₩${item.price.toLocaleString()} 예치를 완료했습니다. 7호관 앞에서 봬요!`,
                );
              }}
              className="mt-4 h-12 w-full rounded-2xl bg-[#4C2A85] text-sm font-bold text-white"
            >
              ₩{item.price.toLocaleString()} 안심 예치하기
            </button>
          </div>
        </div>
      )}

      {/* Directions Modal */}
      {directionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[400px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">캠퍼스 안심 거래존 길찾기</h3>
              <button
                type="button"
                onClick={() => setDirectionsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3">
              <CampusMapCard zone={CAMPUS_SAFETY_ZONES[0]} mode="detail" />
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-[#49425B]">
              <li>• 위치: 인하공전 7호관 종합실습관 1층 로비 벤치</li>
              <li>• 보안: CCTV 8대 상시 녹화 및 경비실 도보 1분 거리</li>
              <li>• 도보 소요: 중앙도서관에서 약 2분, 학생회관에서 약 3분</li>
            </ul>
            <button
              type="button"
              onClick={() => setDirectionsOpen(false)}
              className="mt-4 h-11 w-full rounded-xl bg-[#4C2A85] text-xs font-bold text-white"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleSaveReschedule}
            className="w-full max-w-[390px] rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">직거래 시간·장소 변경 요청</h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#49425B]">희망 일시</label>
                <input
                  type="text"
                  value={editDateLabel}
                  onChange={(e) => setEditDateLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE9F6] px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#4C2A85]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#49425B]">희망 장소</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE9F6] px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#4C2A85]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-4 h-11 w-full rounded-xl bg-[#4C2A85] text-xs font-bold text-white"
            >
              변경 요청 보내기
            </button>
          </form>
        </div>
      )}

      <CameraModal
        isOpen={cameraOpen}
        title="채팅방 사진 촬영"
        onClose={() => setCameraOpen(false)}
        onCapture={handleSendImage}
      />
    </div>
  );
};
