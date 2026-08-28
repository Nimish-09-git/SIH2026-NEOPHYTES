import React from 'react';

export interface EmblemMarkProps {
  className?: string;
  size?: number | string;
}

/**
 * Original ProcureAI Government Procurement Authority Seal
 * Designed in the formal placement & linework tradition of national government portals (india.gov.in reference):
 * - Circular double-ring authority seal in Navy Blue on a crisp light/white field
 * - Central Verification Shield with balanced scales of procurement equity & integrity checkmark
 * - Symmetrical geometric trust nodes & stars
 * - 100% original design — contains NO real protected state emblems (no Lion Capital, no Ashoka Chakra wheel, etc.)
 */
export const EmblemMark: React.FC<EmblemMarkProps> = ({
  className = '',
  size = 36,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label="ProcureAI Official Government Procurement Seal"
    >
      {/* Outer Authority Double Ring (Crisp White Base + Deep Navy Authority Ring) */}
      <circle cx="50" cy="50" r="46" fill="#FFFFFF" stroke="#0B1F3A" strokeWidth="2.8" />
      <circle cx="50" cy="50" r="41.5" stroke="#EA580C" strokeWidth="1.2" strokeDasharray="2.5 1.5" />
      <circle cx="50" cy="50" r="37.5" fill="#F8FAFC" stroke="#0B1F3A" strokeWidth="1" />

      {/* Symmetrical Geometric Trust Stars */}
      <path
        d="M50 15 L51.2 18 L54.5 18 L51.8 20 L52.8 23 L50 21.2 L47.2 23 L48.2 20 L45.5 18 L48.8 18 Z"
        fill="#EA580C"
      />
      <path
        d="M50 85 L51.2 82 L54.5 82 L51.8 80 L52.8 77 L50 78.8 L47.2 77 L48.2 80 L45.5 82 L48.8 82 Z"
        fill="#EA580C"
      />

      {/* Perimeter Trust Nodes */}
      <circle cx="20" cy="50" r="1.6" fill="#0B1F3A" />
      <circle cx="80" cy="50" r="1.6" fill="#0B1F3A" />
      <circle cx="28" cy="28" r="1.3" fill="#0B1F3A" />
      <circle cx="72" cy="28" r="1.3" fill="#0B1F3A" />
      <circle cx="28" cy="72" r="1.3" fill="#0B1F3A" />
      <circle cx="72" cy="72" r="1.3" fill="#0B1F3A" />

      {/* Central Deep Navy Verification Shield */}
      <path
        d="M50 24 C62 24 70 29 70 38 C70 54 50 67 50 67 C50 67 30 54 30 38 C30 29 38 24 50 24 Z"
        fill="#0B1F3A"
        stroke="#1E3A8A"
        strokeWidth="1.6"
      />

      {/* Symmetrical Balanced Scales & Verification Linework */}
      <path d="M50 29 L50 56" stroke="#FF9933" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="29" r="2.2" fill="#EA580C" stroke="#FFFFFF" strokeWidth="0.8" />
      
      <path d="M37 35 L63 35" stroke="#FF9933" strokeWidth="1.8" strokeLinecap="round" />
      
      {/* Left Pan */}
      <path d="M37 35 L33 45 M37 35 L41 45" stroke="#93C5FD" strokeWidth="0.9" />
      <path d="M32 45 Q37 49 42 45 Z" fill="#EA580C" stroke="#FF9933" strokeWidth="0.8" />

      {/* Right Pan */}
      <path d="M63 35 L59 45 M63 35 L67 45" stroke="#93C5FD" strokeWidth="0.9" />
      <path d="M58 45 Q63 49 68 45 Z" fill="#EA580C" stroke="#FF9933" strokeWidth="0.8" />

      {/* Pedestal Base */}
      <path d="M42 56 L58 56" stroke="#FF9933" strokeWidth="2.2" strokeLinecap="round" />

      {/* Verification Checkmark */}
      <path
        d="M42 44 L48 50 L60 38"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark';
  showSubtitle?: boolean;
  showBadge?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  variant = 'light',
  showSubtitle = true,
  showBadge = true,
}) => {
  const getDims = () => {
    switch (size) {
      case 'sm':
        return { iconSize: 30, titleClass: 'text-sm font-extrabold', subClass: 'text-[9.5px]' };
      case 'lg':
        return { iconSize: 46, titleClass: 'text-xl font-black', subClass: 'text-xs' };
      case 'xl':
        return { iconSize: 60, titleClass: 'text-2xl font-black', subClass: 'text-sm' };
      case 'md':
      default:
        return { iconSize: 36, titleClass: 'text-base font-extrabold', subClass: 'text-[10px]' };
    }
  };

  const { iconSize, titleClass, subClass } = getDims();
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <EmblemMark size={iconSize} />
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`tracking-tight ${titleClass} ${
              isLight ? 'text-white' : 'text-navy-900'
            }`}
          >
            ProcureAI
          </span>
          {showBadge && (
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-400 text-navy-950 border border-amber-300 font-mono tracking-wide shadow-xs">
              GeM • GOV.IN
            </span>
          )}
        </div>
        {showSubtitle && (
          <p
            className={`font-medium ${subClass} tracking-wide ${
              isLight ? 'text-slate-300' : 'text-content-muted'
            }`}
          >
            AI-Powered Bid Compliance & Verification
          </p>
        )}
      </div>
    </div>
  );
};
