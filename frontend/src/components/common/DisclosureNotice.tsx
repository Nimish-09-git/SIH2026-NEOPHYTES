import React from 'react';
import { ShieldAlert, Info } from 'lucide-react';
import { useProcure } from '../../context/ProcureContext';

interface DisclosureNoticeProps {
  className?: string;
  variant?: 'subtle' | 'banner' | 'inline';
}

export const DisclosureNotice: React.FC<DisclosureNoticeProps> = ({
  className = '',
  variant = 'subtle',
}) => {
  const { t } = useProcure();

  if (variant === 'banner') {
    return (
      <div className={`p-3 text-xs text-slate-800 bg-amber-50/90 border-l-4 border-l-accent border border-amber-200 rounded-r-lg shadow-sm flex items-start gap-2.5 ${className}`}>
        <ShieldAlert className="w-4 h-4 text-warning shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-bold text-navy-900 block">
            {t('disclosure_title')}
          </span>
          <span className="text-slate-700 leading-relaxed">
            {t('disclosure_text')}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <span className={`inline-flex items-center gap-1.5 text-[11px] text-content-muted ${className}`}>
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{t('disclosure_subtle')}</span>
      </span>
    );
  }

  return (
    <div className={`flex items-center gap-2 text-xs text-slate-700 bg-slate-100/90 px-3.5 py-2 rounded-lg border border-slate-300 ${className}`}>
      <Info className="w-4 h-4 text-primary shrink-0" />
      <span>
        <strong>Notice:</strong> {t('disclosure_subtle')}
      </span>
    </div>
  );
};
