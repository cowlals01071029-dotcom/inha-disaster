import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, Upload, X } from 'lucide-react';
import { fileToDataUrl } from '../lib/supabase';

interface CameraModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onCapture: (dataUrl: string, file?: File) => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  isOpen,
  title = '카메라로 사진 촬영',
  subtitle = '물품이나 학생증이 화면 안에 선명하게 보이도록 맞춰주세요.',
  onClose,
  onCapture,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async (mode: 'environment' | 'user') => {
    stopStream();
    setCameraError(null);
    setIsStarting(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('이 브라우저에서는 실시간 카메라 스트림을 지원하지 않습니다. 아래 파일 촬영 버튼을 이용해주세요.');
      setIsStarting(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError('카메라 권한이 거부되었거나 연결된 카메라가 없습니다. 기기 카메라 앱 또는 앨범 업로드를 이용해주세요.');
    } finally {
      setIsStarting(false);
    }
  };

  useEffect(() => {
    if (isOpen && !previewUrl) {
      void startCamera(facingMode);
    }
    return () => {
      if (!isOpen) {
        stopStream();
        setPreviewUrl(null);
        setCameraError(null);
      }
    };
  }, [isOpen, facingMode, previewUrl]);

  if (!isOpen) return null;

  const handleTakeShot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPreviewUrl(dataUrl);
    stopStream();
  };

  const handleNativeCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    stopStream();
    onCapture(dataUrl, file);
    setPreviewUrl(null);
    onClose();
  };

  const handleConfirmPreview = () => {
    if (!previewUrl) return;
    onCapture(previewUrl);
    setPreviewUrl(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[420px] overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EDE9F6] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#1D1829]">{title}</h3>
            <p className="mt-0.5 text-xs text-[#6E6781]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              setPreviewUrl(null);
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6F4FA] text-[#4C2A85] hover:bg-[#EAE2FF]"
            aria-label="카메라 닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full bg-[#15111F]">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="촬영 미리보기"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : cameraError ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <Camera className="h-6 w-6 text-[#EAE2FF]" />
              </div>
              <p className="text-sm font-medium leading-relaxed text-white/90">{cameraError}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#4C2A85] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5B339E]"
              >
                <Upload className="h-4 w-4" />
                기기 카메라 / 사진 파일 선택
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-medium text-white">
                  카메라 연결 중...
                </div>
              )}
              <div className="pointer-events-none absolute inset-4 rounded-2xl border border-white/40" />
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleNativeCapture}
        />

        <div className="flex items-center justify-between gap-3 bg-[#FAF8FE] px-5 py-4">
          {previewUrl ? (
            <>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#EDE9F6] bg-white py-3 text-sm font-semibold text-[#4C2A85]"
              >
                <RefreshCw className="h-4 w-4" />
                다시 찍기
              </button>
              <button
                type="button"
                onClick={handleConfirmPreview}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4C2A85] py-3 text-sm font-semibold text-white hover:bg-[#5B339E]"
              >
                <Check className="h-4 w-4" />
                이 사진 사용
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#EDE9F6] bg-white px-3.5 text-xs font-semibold text-[#4C2A85]"
              >
                <RefreshCw className="h-4 w-4" />
                전/후면 전환
              </button>

              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={handleTakeShot}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4C2A85] px-4 text-sm font-bold text-white shadow-md hover:bg-[#5B339E] disabled:opacity-40"
              >
                <Camera className="h-4 w-4" />
                촬영하기
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 items-center justify-center gap-1 rounded-xl border border-[#EDE9F6] bg-white px-3 text-xs font-semibold text-[#5E5772]"
              >
                <Upload className="h-4 w-4" />
                파일
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
