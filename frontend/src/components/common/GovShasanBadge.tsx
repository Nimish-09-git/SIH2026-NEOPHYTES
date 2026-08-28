import React from 'react';
import govEmblemSvg from '../../assets/gov-emblem.svg';

export interface GovShasanBadgeProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  theme?: 'dark' | 'light';
}

/**
 * Gov. Shasan Government Emblem & Affiliation Label
 * Positioned beside ProcureAI to indicate official governance affiliation.
 */
export const GovShasanBadge: React.FC<GovShasanBadgeProps> = ({
  className = '',
  size = 'md',
  showLabel = true,
  theme = 'dark',
}) => {
  const isDark = theme === 'dark';

  const sizeDims = {
    sm: { img: 'w-6 h-6', title: 'text-[11px]', sub: 'text-[8px]' },
    md: { img: 'w-7 h-7', title: 'text-xs', sub: 'text-[9px]' },
    lg: { img: 'w-10 h-10', title: 'text-sm', sub: 'text-[10px]' },
  }[size];

  return (
    <div className={`inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
      <img
        src={govEmblemSvg}
        alt="Gov. Shasan Emblem"
        className={`${sizeDims.img} shrink-0 object-contain drop-shadow-xs`}
      />
      {showLabel && (
        <div className="leading-tight text-left">
          <span
            className={`font-bold tracking-tight block ${sizeDims.title} ${
              isDark ? 'text-slate-100' : 'text-navy-900'
            }`}
          >
            Gov. Shasan
          </span>
          <span
            className={`font-medium text-[9px] tracking-wide block ${
              isDark ? 'text-slate-300' : 'text-content-muted'
            }`}
          >
            शासन • Official
          </span>
        </div>
      )}
    </div>
  );
};
