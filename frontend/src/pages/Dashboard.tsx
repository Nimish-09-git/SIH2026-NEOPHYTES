import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { Tender, Bidder } from '../types';
import { getDepartmentLabel } from '../i18n/translations';
import {
  FileSpreadsheet,
  Users,
  Clock,
  ArrowRight,
  Grid3X3,
  Building2,
  BellRing,
  ChevronRight,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { DisclosureNotice } from '../components/common/DisclosureNotice';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { scopedTenders, biddersByTender, scopedOutcomes, currentOfficer, t } = useProcure();

  // Aggregate statistics scoped strictly to the current officer's ministry
  const stats = useMemo(() => {
    const totalTenders = scopedTenders.length;

    let totalBidders = 0;
    let pendingBidders = 0;
    let verifiedCount = 0;
    let disqualifiedCount = 0;

    scopedTenders.forEach((tender: Tender) => {
      const bList = biddersByTender[tender.id] || [];
      totalBidders += bList.length;
      bList.forEach((b: Bidder) => {
        if (b.officerDecision === 'PENDING_REVIEW' || b.officerDecision === 'CLARIFICATION_REQUESTED') {
          pendingBidders += 1;
        } else if (b.officerDecision === 'QUALIFIED') {
          verifiedCount += 1;
        } else if (b.officerDecision === 'DISQUALIFIED') {
          disqualifiedCount += 1;
        }
      });
    });

    return {
      totalTenders,
      totalBidders,
      pendingBidders,
      verifiedCount,
      disqualifiedCount,
    };
  }, [scopedTenders, biddersByTender]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Official Government Ticker / Flash Notice */}
      <div className="bg-white border border-appBorder rounded-lg px-3.5 py-2 flex items-center justify-between text-xs shadow-sm">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="px-2 py-0.5 rounded bg-red-100 text-danger font-bold text-[10px] uppercase tracking-wider shrink-0 flex items-center gap-1">
            <BellRing className="w-3 h-3" />
            {t('gem_alert', 'GeM Alert')}
          </span>
          <p className="text-slate-700 truncate">
            {t('flash_notice', 'Mandatory Class-I Local Supplier (minimum 50% local content) verification active under DPIIT Public Procurement Order.')}
          </p>
        </div>
        <span className="text-[11px] font-mono text-content-muted shrink-0 hidden sm:inline">
          Ref: GFR-2017 / Rule 144
        </span>
      </div>

      {/* Officer Welcome & Ministry Scoping Banner */}
      <div className="card-base p-6 bg-white border border-appBorder flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {t('authorized_session', 'Active Authorized Evaluator Workspace')}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
            {t('dashboard_title', 'Procurement Evaluation Command Center')}
          </h1>
          <div className="flex items-center gap-2 text-xs text-content-muted flex-wrap">
            <span className="font-semibold text-navy-900">{currentOfficer.name}</span>
            <span>•</span>
            <span className="flex items-center gap-1 text-primary font-bold">
              <Building2 className="w-3.5 h-3.5" />
              {getDepartmentLabel(currentOfficer.department, t)}
            </span>
            <span>•</span>
            <span className="font-mono text-slate-500">ID: {currentOfficer.employeeId}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/app/tenders')}
            className="btn-primary text-xs px-4 py-2.5 flex items-center gap-2 font-bold shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t('page1_btn', 'Open Tender Registry')}</span>
          </button>
        </div>
      </div>

      {/* 3 Core Stats Cards Container with Thin Tricolor Top Accent Line */}
      <div className="card-base bg-white/60 border border-appBorder rounded-2xl overflow-hidden shadow-xs">
        {/* Indian Tricolor Accent Top Line (3px) */}
        <div className="h-[3px] w-full grid grid-cols-3 shrink-0">
          <div className="bg-[#EA580C]"></div> {/* Saffron */}
          <div className="bg-[#FFFFFF]"></div> {/* White */}
          <div className="bg-[#16A34A]"></div> {/* Green */}
        </div>
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
            <StatCard
              title={t('total_tenders_label', 'Total Tenders')}
              value={stats.totalTenders}
              subtitle={`${t('ministry_scope_badge', 'Ministry Scope')}: ${getDepartmentLabel(currentOfficer.department, t)}`}
              icon={FileSpreadsheet}
              variant="primary"
              onClick={() => navigate('/app/tenders')}
            />
            <StatCard
              title={t('total_bidders_label', 'Total Bidders')}
              value={stats.totalBidders}
              subtitle={t('total_bidders_sub', 'Registered proposals')}
              icon={Users}
              variant="accent"
              onClick={() => navigate('/app/tenders')}
            />
            <StatCard
              title={t('pending_bidders_label', 'Pending Bidders')}
              value={stats.pendingBidders}
              subtitle={t('pending_bidders_sub', 'Awaiting decision')}
              icon={Clock}
              variant="warning"
              onClick={() => navigate('/app/tenders')}
            />
          </div>
        </div>
      </div>

      {/* Primary 2 Entry Points: Page I (Tender Registry) & Page IV (Comparison Matrix) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Entry Point 1: Tender Registry (Page I) */}
        <div
          onClick={() => navigate('/app/tenders')}
          className="card-base p-6 bg-gradient-to-br from-white to-blue-50/40 border border-blue-200/80 hover:border-primary hover:shadow-card-hover transition-all cursor-pointer group flex flex-col justify-between space-y-4"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-blue-100/80 text-primary">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-primary border border-blue-200">
                {t('page1_badge', 'Page I')}
              </span>
            </div>
            <h2 className="text-lg font-bold text-navy-900 group-hover:text-primary transition-colors">
              {t('page1_card_title', 'Page I: Tender Registry')}
            </h2>
            <p className="text-xs text-content-muted leading-relaxed">
              {t('page1_card_desc', 'Browse and select procurement tenders assigned to your ministry scope to evaluate participating bidders.')}
            </p>
          </div>

          <div className="pt-3 border-t border-blue-100 flex items-center justify-between text-xs font-bold text-primary">
            <span>{stats.totalTenders} {t('total_tenders_label', 'Active Tenders')}</span>
            <div className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              <span>{t('page1_btn', 'Open Tender Registry')}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Entry Point 2: Comparison Matrix (Page IV) */}
        <div
          onClick={() => navigate('/app/matrix')}
          className="card-base p-6 bg-gradient-to-br from-white to-emerald-50/40 border border-emerald-200/80 hover:border-success hover:shadow-card-hover transition-all cursor-pointer group flex flex-col justify-between space-y-4"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-emerald-100/80 text-success">
                <Grid3X3 className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-success border border-emerald-200">
                {t('page4_badge', 'Page IV')}
              </span>
            </div>
            <h2 className="text-lg font-bold text-navy-900 group-hover:text-success transition-colors">
              {t('page4_card_title', 'Page IV: Comparison Matrix')}
            </h2>
            <p className="text-xs text-content-muted leading-relaxed">
              {t('page4_card_desc', 'View the running outcomes log of all finalized decisions (Company Name, Risk Score, Verified or Disqualified).')}
            </p>
          </div>

          <div className="pt-3 border-t border-emerald-100 flex items-center justify-between text-xs font-bold text-success">
            <span>{scopedOutcomes.length} {t('nav_matrix', 'Recorded Outcomes')}</span>
            <div className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              <span>{t('page4_btn', 'Open Comparison Matrix')}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Ministry Tenders Quick Overview Table */}
      <div className="card-base bg-white border border-appBorder rounded-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-appBorder flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-navy-900">
              {t('recent_tenders_heading', 'Recent Tenders in Your Ministry Scope')} ({scopedTenders.length})
            </h2>
            <p className="text-xs text-content-muted">
              {t('tenders_subtitle', 'Click any tender to view submitted bidder companies (Page II).')}
            </p>
          </div>
          <button
            onClick={() => navigate('/app/tenders')}
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
          >
            <span>{t('view_all_tenders_link', 'View All Tenders')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-appBorder">
          {scopedTenders.map((tender) => {
            const bList = biddersByTender[tender.id] || [];
            return (
              <div
                key={tender.id}
                onClick={() => navigate(`/app/tenders/${tender.id}/bidders`)}
                className="p-5 hover:bg-slate-50/80 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="space-y-1.5 flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                      {tender.gemTenderNo}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {tender.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-navy-900 group-hover:text-primary transition-colors">
                    {tender.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-content-muted font-medium">
                    <span>{t('col_est_value', 'Est. Value')}: <strong className="text-navy-900">{tender.estimatedValueINR}</strong></span>
                    <span>•</span>
                    <span>{t('col_closing_date', 'Closing')}: {tender.closingDate}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-xs font-bold text-navy-900 block">{bList.length} {t('col_bidders', 'Bidders')}</span>
                    <span className="text-[11px] text-content-muted">{t('stat_total_bidders_sub', 'Submissions')}</span>
                  </div>
                  <button className="btn-secondary text-xs px-3 py-1.5 group-hover:bg-primary group-hover:text-white transition-colors">
                    {t('btn_evaluate_bidders', 'View Bidders')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <DisclosureNotice variant="subtle" />
    </div>
  );
};
