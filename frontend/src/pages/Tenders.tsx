import React from 'react';
import { useProcure } from '../context/ProcureContext';
import { TenderTable } from '../components/common/TenderTable';
import { DisclosureNotice } from '../components/common/DisclosureNotice';
import { Building2, FileSpreadsheet } from 'lucide-react';
import { getDepartmentLabel } from '../i18n/translations';

export const Tenders: React.FC = () => {
  const { scopedTenders, currentOfficer, t } = useProcure();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Title Card with Indian Tricolor Top Accent Line */}
      <div className="card-base bg-white border border-appBorder rounded-2xl overflow-hidden shadow-xs">
        <div className="h-[3px] w-full grid grid-cols-3 shrink-0">
          <div className="bg-[#EA580C]"></div> {/* Saffron */}
          <div className="bg-[#FFFFFF]"></div> {/* White */}
          <div className="bg-[#16A34A]"></div> {/* Green */}
        </div>
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-primary border border-blue-200">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                    {t('tenders_heading', 'Tender Registry')}
                  </h1>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                    {t('page1_badge', 'Page I')}
                  </span>
                </div>
                <p className="text-xs text-content-muted mt-0.5">
                  {t('tenders_subtitle', 'Central registry of public procurement tenders assigned to your ministry scope. Select a tender to evaluate submitted bidders.')}
                </p>
              </div>
            </div>
          </div>

          {/* Ministry Badge */}
          <div className="flex items-center gap-2 text-xs bg-slate-50 px-3.5 py-2 rounded-xl border border-appBorder shadow-xs self-start sm:self-auto">
            <Building2 className="w-4 h-4 text-primary shrink-0" />
            <div className="text-right">
              <span className="text-[10px] text-content-muted uppercase font-bold block">{t('assigned_ministry_scope', 'Assigned Ministry')}</span>
              <span className="font-bold text-navy-900">{getDepartmentLabel(currentOfficer.department, t)}</span>
            </div>
          </div>
        </div>
      </div>

      <DisclosureNotice variant="subtle" />

      {/* Tender Table Scoped to Officer's Ministry */}
      <TenderTable tenders={scopedTenders} mode="full" showFilters={true} />
    </div>
  );
};
