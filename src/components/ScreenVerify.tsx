import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { fileToDataUrl, uploadMarketImage } from '../lib/supabase';
import { CameraModal } from './CameraModal';

interface ScreenVerifyProps {
  initialEmailPrefix: string;
  onComplete: (payload: { emailPrefix: string; method: 'webmail' | 'student_id' }) => void;
  onClose: () => void;
}

export const ScreenVerify: React.FC<ScreenVerifyProps> = ({
  initialEmailPrefix,
  onComplete,
  onClose,
}) => {
  const [method, setMethod] = useState<'webmail' | 'student_id'>('webmail');
  const [emailPrefix, setEmailPrefix] = useState(initialEmailPrefix || '2024');
  const [otpDigits, setOtpDigits] = useState<string[]>(['2', '0', '2', '6', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(168); // 02:48
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Mobile Student ID capture state
  const [idPreviewUrl, setIdPreviewUrl] = useState<string | null>(null);
  const [idUploading, setIdUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (method !== 'webmail') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [method]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    setErrorMsg(null);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    setSecondsLeft(168);
    setOtpDigits(['2', '0', '2', '6', '0', '1']);
    setResendNotice(`${emailPrefix || '2024'}@itc.ac.kr 메일로 인증번호 6자리를 재전송했습니다.`);
    setErrorMsg(null);
    window.setTimeout(() => setResendNotice(null), 4000);
  };

  const handleStudentIdCapture = async (dataUrl: string, file?: File) => {
    setIdUploading(true);
    setErrorMsg(null);
    const uploaded = await uploadMarketImage(file || dataUrl, 'student-ids');
    setIdPreviewUrl(uploaded.url);
    setIdUploading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdUploading(true);
    setErrorMsg(null);
    const dataUrl = await fileToDataUrl(file);
    const uploaded = await uploadMarketImage(file, 'student-ids');
    setIdPreviewUrl(uploaded.url || dataUrl);
    setIdUploading(false);
  };

  const handleSubmit = () => {
    if (method === 'webmail') {
      if (!emailPrefix.trim()) {
        setErrorMsg('인하공전 웹메일 아이디(학번)를 입력해주세요.');
        return;
      }
      const code = otpDigits.join('');
      if (code.length < 4) {
        setErrorMsg('인증번호 6자리를 입력해주세요. (데모: 재전송 버튼 또는 6자리 입력)');
        return;
      }
    } else if (!idPreviewUrl) {
      setErrorMsg('모바일 학생증 캡처 또는 촬영 이미지를 업로드해주세요.');
      return;
    }

    onComplete({
      emailPrefix: emailPrefix.trim() || '2024',
      method,
    });
  };

  return (
    <div className="flex min-h-full flex-col bg-white px-5 pb-7 pt-4">
      {/* Top Bar */}
      <div className="relative flex items-center justify-center py-2">
        <h1 className="text-base font-bold tracking-tight text-[#1D1829]">인하공전 마켓</h1>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#F6F4FA] text-[#5E5772] transition hover:bg-[#EAE2FF] hover:text-[#4C2A85]"
          aria-label="인증 화면 닫기"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Shield + Lock Badge */}
      <div className="mt-5 flex flex-col items-center text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAE2FF]">
          <ShieldCheck className="h-8 w-8 text-[#4C2A85]" />
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#B91C1C] text-white shadow-sm">
            <Lock className="h-3 w-3" />
          </span>
        </div>

        <h2 className="mt-5 whitespace-pre-line text-[22px] font-extrabold leading-snug tracking-tight text-[#1D1829] [text-wrap:balance]">
          {'100% 인하공전 학우 전용\n안심 캠퍼스 마켓'}
        </h2>
        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#6E6781]">
          {'외부인과 사기꾼 없는 안전한 캠퍼스 직거래를 위해\n최초 1회 학생 인증이 필요합니다.'}
        </p>
      </div>

      {/* Verification Stats Banner */}
      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F3EEFF] px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#4C2A85] shadow-xs">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <p className="text-xs font-medium leading-relaxed text-[#2D2540]">
          이미 <strong className="font-bold text-[#4C2A85]">7,650명</strong>의 인하공전 학우(
          <strong className="font-bold text-[#4C2A85]">90.8%</strong>)가 인증을 완료하고 안전하게
          거래 중입니다.
        </p>
      </div>

      {/* Segmented Method Tabs */}
      <div className="mt-5 grid grid-cols-2 rounded-2xl bg-[#F3F0F8] p-1">
        <button
          type="button"
          onClick={() => {
            setMethod('webmail');
            setErrorMsg(null);
          }}
          className={`min-h-[42px] rounded-xl px-2 text-xs font-bold transition ${
            method === 'webmail'
              ? 'bg-white text-[#4C2A85] shadow-sm'
              : 'text-[#6E6781] hover:text-[#1D1829]'
          }`}
        >
          웹메일 인증 (@itc.ac.kr)
        </button>
        <button
          type="button"
          onClick={() => {
            setMethod('student_id');
            setErrorMsg(null);
          }}
          className={`min-h-[42px] rounded-xl px-2 text-xs font-bold transition ${
            method === 'student_id'
              ? 'bg-white text-[#4C2A85] shadow-sm'
              : 'text-[#6E6781] hover:text-[#1D1829]'
          }`}
        >
          모바일 학생증 캡처 인증
        </button>
      </div>

      {method === 'webmail' ? (
        <div className="mt-5 space-y-4">
          {/* Email Input */}
          <div>
            <div className="relative mb-2 flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#49425B]">인하공전 웹메일 계정</span>
              <button
                type="button"
                onClick={() => setShowTooltip((prev) => !prev)}
                className="text-[#7B748F] hover:text-[#4C2A85]"
                aria-label="웹메일 안내"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
              {showTooltip && (
                <div className="absolute left-0 top-6 z-20 rounded-xl border border-[#EDE9F6] bg-white p-3 text-[11px] text-[#49425B] shadow-lg">
                  인하공전 포털 학번 또는 웹메일 아이디를 입력하면 @itc.ac.kr로 인증번호가 발송됩니다.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#EDE9F6] bg-white px-3.5 py-2.5 shadow-2xs focus-within:border-[#4C2A85]">
              <div className="flex flex-1 items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#7B748F]" />
                <input
                  type="text"
                  value={emailPrefix}
                  onChange={(e) => setEmailPrefix(e.target.value)}
                  placeholder="학번 또는 웹메일 ID"
                  className="w-full text-sm font-semibold text-[#1D1829] outline-none placeholder:font-normal placeholder:text-[#A9A2BC]"
                />
              </div>
              <span className="ml-2 shrink-0 rounded-lg bg-[#F3EEFF] px-2.5 py-1 text-xs font-bold text-[#4C2A85]">
                @itc.ac.kr
              </span>
            </div>

            <button
              type="button"
              onClick={handleResend}
              className="mt-2.5 flex h-11 w-full items-center justify-center rounded-2xl bg-[#EAE2FF] text-xs font-bold text-[#5B339E] transition hover:bg-[#DFD2FF]"
            >
              인증번호 재전송
            </button>

            {resendNotice && (
              <p className="mt-2 text-center text-[11px] font-semibold text-[#4C2A85]">
                {resendNotice}
              </p>
            )}
          </div>

          {/* 6-Digit OTP Card */}
          <div className="rounded-3xl border border-[#EDE9F6] bg-[#FAF8FE] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#49425B]">인증번호 6자리</span>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#7B748F]">남은 시간</span>
                <span className="font-mono-num rounded-md bg-rose-50 px-2 py-0.5 font-bold text-rose-600">
                  {formatTimer(secondsLeft)}
                </span>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-6 gap-2">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  aria-label={`인증번호 ${idx + 1}번째 자리`}
                  className={`font-mono-num h-12 w-full rounded-xl border bg-white text-center text-lg font-extrabold outline-none transition ${
                    digit
                      ? 'border-[#D9D0EE] text-[#4C2A85] shadow-xs'
                      : 'border-[#EDE9F6] text-[#1D1829]'
                  } focus:border-[#4C2A85] focus:ring-2 focus:ring-[#4C2A85]/15`}
                />
              ))}
            </div>

            <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#7B748F]">
              <span>웹메일 수신함 또는 스팸메일함을 확인해주세요.</span>
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="font-semibold text-[#49425B] underline underline-offset-2 hover:text-[#4C2A85]"
              >
                도움말
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile Student ID Capture Tab */
        <div className="mt-5 space-y-3.5 rounded-3xl border border-[#EDE9F6] bg-[#FAF8FE] p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1D1829]">모바일 학생증 캡처 / 촬영</h3>
              <p className="mt-0.5 text-[11px] text-[#6E6781]">
                인하공전 스마트캠퍼스 앱 학생증 화면을 업로드하세요.
              </p>
            </div>
            {idPreviewUrl && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                인식 완료
              </span>
            )}
          </div>

          {idPreviewUrl ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#EDE9F6] bg-white">
              <img
                src={idPreviewUrl}
                alt="업로드된 학생증 미리보기"
                className="h-44 w-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="flex items-center justify-between bg-white px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-[#4C2A85]">
                  인하공업전문대학 재학생 확인됨 · 항공기계과
                </span>
                <button
                  type="button"
                  onClick={() => setIdPreviewUrl(null)}
                  className="font-semibold text-[#6E6781] underline"
                >
                  다시 선택
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                disabled={idUploading}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#B79CED] bg-white py-7 text-xs font-bold text-[#4C2A85] transition hover:bg-[#F3EEFF]"
              >
                <Camera className="h-6 w-6" />
                카메라로 직접 촬영
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={idUploading}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D6CEE8] bg-white py-7 text-xs font-bold text-[#49425B] transition hover:bg-[#F6F4FA]"
              >
                <Upload className="h-6 w-6 text-[#4C2A85]" />
                캡처 이미지 업로드
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {errorMsg && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600">
          {errorMsg}
        </p>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        onClick={handleSubmit}
        className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#4C2A85] px-5 text-sm font-bold text-white shadow-lg shadow-[#4C2A85]/20 transition hover:bg-[#5B339E] active:scale-[0.99]"
      >
        <span>인증 완료하고 캠퍼스 마켓 시작하기</span>
        <ArrowRight className="h-4 w-4" />
      </button>

      {/* Bottom Encryption Notice */}
      <div className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-[#8C859E]">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        <span>입력하신 학생 정보는 안전하게 암호화되며 외부에 유출되지 않습니다.</span>
      </div>

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D1829]">웹메일 인증 도움말</h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F4FA] text-[#6E6781]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#5E5772]">
              <li>• 인하공업전문대학 포털(@itc.ac.kr) 계정이 있는 재학생/휴학생 모두 인증 가능합니다.</li>
              <li>• 메일이 오지 않으면 스팸메일함을 확인하거나 &apos;인증번호 재전송&apos;을 눌러주세요.</li>
              <li>• 웹메일 접속이 어렵다면 &apos;모바일 학생증 캡처 인증&apos; 탭에서 학생증을 촬영해 인증할 수 있습니다.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="mt-4 h-11 w-full rounded-xl bg-[#4C2A85] text-xs font-bold text-white"
            >
              확인했습니다
            </button>
          </div>
        </div>
      )}

      <CameraModal
        isOpen={cameraOpen}
        title="모바일 학생증 촬영"
        subtitle="인하공전 학생증의 학과와 학번이 잘 보이도록 촬영해주세요."
        onClose={() => setCameraOpen(false)}
        onCapture={handleStudentIdCapture}
      />
    </div>
  );
};
