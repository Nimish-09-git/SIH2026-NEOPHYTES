import React from 'react';
import { ComplianceStatusType, OfficerDecisionStatus } from '../../types';
import { CheckCircle2, AlertTriangle, XCircle, Clock, Loader2 } from 'lucide-react';
import { useProcure } from '../../context/ProcureContext';

export interface ComplianceBadgeProps {
  status: ComplianceStatusType;
  className?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const ComplianceStatusBadge: React.FC<ComplianceBadgeProps> = ({
  status,
  className = '',
  showIcon = true,
  size = 'md',
}) => {
  const { t } = useProcure();

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : size === 'lg' ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  switch (status) {
    case 'VERIFIED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-100 text-success border border-emerald-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <CheckCircle2 className={iconSize} />}
          <span>{t('verified')}</span>
        </span>
      );
    case 'NEEDS_REVIEW':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-amber-100 text-warning-dark border border-amber-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <AlertTriangle className={iconSize} />}
          <span>{t('needs_review')}</span>
        </span>
      );
    case 'FAILED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-red-100 text-danger border border-red-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <XCircle className={iconSize} />}
          <span>{t('non_compliant')}</span>
        </span>
      );
    case 'PROCESSING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-blue-100 text-primary border border-blue-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <Loader2 className={`${iconSize} animate-spin`} />}
          <span>{t('processing')}</span>
        </span>
      );
    case 'PENDING':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-content-muted border border-slate-300 ${sizeClasses} ${className}`}
        >
          {showIcon && <Clock className={iconSize} />}
          <span>{t('pending_scan')}</span>
        </span>
      );
  }
};

export interface DecisionBadgeProps {
  status: OfficerDecisionStatus;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const DecisionStatusBadge: React.FC<DecisionBadgeProps> = ({
  status,
  className = '',
  size = 'md',
}) => {
  const { t } = useProcure();

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : size === 'lg' ? 'px-4 py-1.5 text-sm' : 'px-3 py-1 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  switch (status) {
    case 'QUALIFIED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-bold bg-emerald-100 text-success border border-emerald-300 shadow-sm ${sizeClasses} ${className}`}
        >
          <CheckCircle2 className={iconSize} />
          <span>{t('qualified')}</span>
        </span>
      );
    case 'DISQUALIFIED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-bold bg-red-100 text-danger border border-red-300 shadow-sm ${sizeClasses} ${className}`}
        >
          <XCircle className={iconSize} />
          <span>{t('disqualified')}</span>
        </span>
      );
    case 'CLARIFICATION_REQUESTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-bold bg-amber-100 text-warning-dark border border-amber-300 shadow-sm ${sizeClasses} ${className}`}
        >
          <AlertTriangle className={iconSize} />
          <span>{t('clarification_sent')}</span>
        </span>
      );
    case 'PENDING_REVIEW':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-medium bg-slate-100 text-content-muted border border-slate-300 ${sizeClasses} ${className}`}
        >
          <Clock className={`${iconSize} text-slate-400`} />
          <span>{t('pending_decision')}</span>
        </span>
      );
  }
};
