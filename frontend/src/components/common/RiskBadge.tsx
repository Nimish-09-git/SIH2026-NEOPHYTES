import React from 'react';
import { RiskLevel } from '../../types';
import { ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';
import { useProcure } from '../../context/ProcureContext';

export interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  level,
  className = '',
  showIcon = true,
  size = 'md',
}) => {
  const { t } = useProcure();

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : size === 'lg' ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  switch (level) {
    case 'LOW':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-100 text-success border border-emerald-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <ShieldCheck className={iconSize} />}
          <span>{t('low_risk')}</span>
        </span>
      );
    case 'MEDIUM':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-amber-100 text-warning-dark border border-amber-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <AlertTriangle className={iconSize} />}
          <span>{t('medium_risk')}</span>
        </span>
      );
    case 'HIGH':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-red-100 text-danger border border-red-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <AlertOctagon className={iconSize} />}
          <span>{t('high_risk')}</span>
        </span>
      );
    default:
      return null;
  }
};
