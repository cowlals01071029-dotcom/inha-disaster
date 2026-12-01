import React from 'react';
import { Navigation, ShieldCheck } from 'lucide-react';
import type { CampusSafetyZone } from '../types/market';

interface CampusMapCardProps {
  zone: CampusSafetyZone;
  mode?: 'detail' | 'chat';
  onOpenDirections?: () => void;
}

export const CampusMapCard: React.FC<CampusMapCardProps> = ({
  zone,
  mode = 'detail',
  onOpenDirections,
}) => {
  return (
    <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-[#E5DFF3] bg-[#E8EEF6]">
      {/* Stylized Inha Technical College Campus Map */}
      <svg
        viewBox="0 0 400 180"
        className="h-full w-full object-cover"
        aria-label="인하공전 캠퍼스 안심 거래 지도"
      >
        <defs>
          <linearGradient id="campusGrass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCE8DF" />
            <stop offset="100%" stopColor="#CFE0D5" />
          </linearGradient>
          <linearGradient id="campusRoad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F5F7FB" />
            <stop offset="100%" stopColor="#E9EEF6" />
          </linearGradient>
        </defs>

        <rect width="400" height="180" fill="url(#campusGrass)" />

        {/* Campus roads */}
        <path d="M0 118 Q180 96 400 112" stroke="url(#campusRoad)" strokeWidth="22" fill="none" />
        <path d="M135 0 L155 180" stroke="#F4F6FA" strokeWidth="14" fill="none" />
        <path d="M265 0 L248 180" stroke="#F4F6FA" strokeWidth="12" fill="none" />
        <path d="M40 52 L360 44" stroke="#E8EDF5" strokeWidth="10" fill="none" />

        {/* Campus buildings */}
        <g fill="#FFFFFF" stroke="#CFD8E8" strokeWidth="1.5">
          <rect x="64" y="64" width="60" height="34" rx="5" />
          <rect x="165" y="72" width="76" height="40" rx="6" fill="#F8F5FF" stroke="#B79CED" />
          <rect x="234" y="24" width="68" height="32" rx="5" />
          <rect x="42" y="128" width="54" height="28" rx="5" />
          <rect x="284" y="122" width="74" height="34" rx="5" />
        </g>

        {/* Building labels */}
        <g fontSize="8" fontWeight="700" fill="#5D6477" textAnchor="middle">
          <text x="94" y="84">학생회관</text>
          <text x="203" y="95" fill="#4C2A85">제7호관 (공학관)</text>
          <text x="268" y="43">중앙도서관</text>
          <text x="69" y="145">인하공전 정문</text>
          <text x="321" y="142">종합실습관</text>
        </g>

        {/* Safety zone radius */}
        <circle
          cx={(zone.pinX / 100) * 400}
          cy={(zone.pinY / 100) * 180}
          r="26"
          fill="#4C2A85"
          fillOpacity="0.16"
        />
        <circle
          cx={(zone.pinX / 100) * 400}
          cy={(zone.pinY / 100) * 180}
          r="9"
          fill="#4C2A85"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
      </svg>

      {mode === 'detail' ? (
        <>
          <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#1D1829]/85 px-3 py-1 text-[11px] font-semibold text-white shadow-md backdrop-blur-sm">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-400 align-middle" />
            {zone.recommendText}
          </div>
          <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#1D1829] shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4C2A85]" />
            실시간 캠퍼스 보안 순찰 구역
          </div>
        </>
      ) : (
        <>
          <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#4C2A85] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#4C2A85]" />
            {zone.name} 실시간 안전지대
          </div>
          <button
            type="button"
            onClick={onOpenDirections}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#1D1829] shadow-md hover:bg-[#F3EEFF] hover:text-[#4C2A85]"
          >
            <Navigation className="h-3.5 w-3.5 text-[#4C2A85]" />
            길찾기
          </button>
        </>
      )}
    </div>
  );
};
