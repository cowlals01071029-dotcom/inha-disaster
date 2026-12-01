import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  clearLocalSupabaseConfig,
  getSupabaseConfig,
  saveSupabaseConfig,
  SUPABASE_SETUP_SQL,
  testSupabaseConnection,
} from '../lib/supabase';
import type { ConnectionStatus } from '../types/market';

interface SupabaseConfigModalProps {
  isOpen: boolean;
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
  onClose: () => void;
  onStatusUpdated: (status: ConnectionStatus, message: string) => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({
  isOpen,
  connectionStatus,
  connectionMessage,
  onClose,
  onStatusUpdated,
}) => {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [sourceLabel, setSourceLabel] = useState<'local' | 'env' | 'default'>('default');
  const [testing, setTesting] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const cfg = getSupabaseConfig();
      setUrl(cfg.url);
      setAnonKey(cfg.anonKey);
      setSourceLabel(cfg.source);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    saveSupabaseConfig(url, anonKey);
    const result = await testSupabaseConnection();
    onStatusUpdated(result.status, result.message);
    setSourceLabel('local');
    setTesting(false);
  };

  const handleReset = async () => {
    setTesting(true);
    clearLocalSupabaseConfig();
    const cfg = getSupabaseConfig();
    setUrl(cfg.url);
    setAnonKey(cfg.anonKey);
    setSourceLabel(cfg.source);
    const result = await testSupabaseConnection();
    onStatusUpdated(result.status, result.message);
    setTesting(false);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      setCopiedSql(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EDE9F6] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#4C2A85]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1D1829]">Supabase 연결 설정</h2>
              <p className="text-xs text-[#6E6781]">DB 및 market-images 스토리지 연동</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6F4FA] text-[#6E6781] hover:bg-[#EAE2FF] hover:text-[#4C2A85]"
            aria-label="설정 모달 닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSaveAndTest} className="space-y-4 p-5">
          <div
            className={`rounded-2xl border p-3.5 text-xs ${
              connectionStatus === 'connected'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-[#EAE2FF] bg-[#F6F2FF] text-[#4C2A85]'
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                현재 상태: {connectionStatus === 'connected' ? 'Supabase 실시간 연결됨' : '데모 모드 (로컬 동기화)'}
              </span>
              <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold">
                {sourceLabel === 'local'
                  ? '직접 입력값 적용 중'
                  : sourceLabel === 'env'
                    ? '환경변수 적용 중'
                    : '기본 프로젝트 연결'}
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed opacity-90">{connectionMessage}</p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#1D1829]">
              1) Supabase Project URL <span className="font-normal text-[#7B748F]">(VITE_SUPABASE_URL)</span>
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxx.supabase.co"
              className="w-full rounded-xl border border-[#EDE9F6] bg-[#FAF8FE] px-3.5 py-2.5 text-xs font-medium text-[#1D1829] outline-none transition focus:border-[#4C2A85] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#1D1829]">
              2) Supabase Anon / Public Key <span className="font-normal text-[#7B748F]">(VITE_SUPABASE_ANON_KEY)</span>
            </label>
            <textarea
              rows={2}
              required
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="sb_publishable_... 또는 eyJ..."
              className="w-full resize-none rounded-xl border border-[#EDE9F6] bg-[#FAF8FE] px-3.5 py-2.5 font-mono text-xs text-[#1D1829] outline-none transition focus:border-[#4C2A85] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={testing}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#EDE9F6] bg-white px-4 text-xs font-semibold text-[#5E5772] hover:bg-[#F6F4FA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              초기화
            </button>
            <button
              type="submit"
              disabled={testing}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4C2A85] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#5B339E] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
              {testing ? '연결 확인 중...' : '저장 및 즉시 재연결'}
            </button>
          </div>

          <div className="border-t border-[#EDE9F6] pt-3">
            <button
              type="button"
              onClick={() => setShowSql((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-xs font-bold text-[#4C2A85]"
            >
              <span>Supabase 테이블 & market-images 버킷 SQL 가이드</span>
              <span>{showSql ? '접기 ▲' : '열기 ▼'}</span>
            </button>

            {showSql && (
              <div className="mt-2.5 space-y-2">
                <p className="text-[11px] leading-relaxed text-[#6E6781]">
                  Supabase SQL Editor에서 아래 스크립트를 실행하면 <code>market_items</code>,{' '}
                  <code>chat_messages</code>, <code>student_profiles</code> 테이블과{' '}
                  <code>market-images</code> 스토리지 버킷이 즉시 생성됩니다.
                </p>
                <div className="relative rounded-xl bg-[#1D1829] p-3 text-[11px] text-[#EDE9F6]">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/25"
                  >
                    {copiedSql ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        SQL 복사
                      </>
                    )}
                  </button>
                  <pre className="max-h-44 overflow-auto pr-16 font-mono leading-relaxed">
                    {SUPABASE_SETUP_SQL}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
