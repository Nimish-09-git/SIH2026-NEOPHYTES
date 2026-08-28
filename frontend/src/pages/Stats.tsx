import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { getDepartmentLabel } from '../i18n/translations';
import { DisclosureNotice } from '../components/common/DisclosureNotice';
import {
  BarChart3,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  FileSpreadsheet,
  PieChart as PieChartIcon,
  ArrowRight,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';

const COLORS = {
  verified: '#16A34A', // Success green
  disqualified: '#DC2626', // Danger red
  pending: '#D97706', // Warning orange
};

export const Stats: React.FC = () => {
  const navigate = useNavigate();
  const { scopedTenders, biddersByTender, currentOfficer, t } = useProcure();

  // Aggregate ministry-scoped metrics in real-time from the shared dataset
  const stats = useMemo(() => {
    let totalBidders = 0;
    let verifiedCount = 0;
    let disqualifiedCount = 0;
    let pendingCount = 0;

    const tenderBreakdownData = scopedTenders.map((tender) => {
      const bList = biddersByTender[tender.id] || [];
      let tVerified = 0;
      let tDisqualified = 0;
      let tPending = 0;

      bList.forEach((b) => {
        totalBidders += 1;
        if (b.officerDecision === 'QUALIFIED') {
          verifiedCount += 1;
          tVerified += 1;
        } else if (b.officerDecision === 'DISQUALIFIED') {
          disqualifiedCount += 1;
          tDisqualified += 1;
        } else {
          pendingCount += 1;
          tPending += 1;
        }
      });

      const totalInTender = bList.length;

      return {
        tenderId: tender.id,
        gemTenderNo: tender.gemTenderNo,
        title: tender.title,
        category: tender.category,
        total: totalInTender,
        verified: tVerified,
        disqualified: tDisqualified,
        pending: tPending,
      };
    });

    const evaluatedTotal = verifiedCount + disqualifiedCount;
    const completionRate =
      totalBidders > 0 ? Math.round((evaluatedTotal / totalBidders) * 100) : 0;

    // Distribution Data for Donut Chart
    const pieData = [
      {
        name: t('stat_verified_label', 'Verified'),
        value: verifiedCount,
        color: COLORS.verified,
      },
      {
        name: t('stat_disqualified_label', 'Disqualified'),
        value: disqualifiedCount,
        color: COLORS.disqualified,
      },
      {
        name: t('stat_pending_label', 'Pending'),
        value: pendingCount,
        color: COLORS.pending,
      },
    ].filter((item) => item.value > 0 || totalBidders === 0);

    return {
      totalTenders: scopedTenders.length,
      totalBidders,
      verifiedCount,
      disqualifiedCount,
      pendingCount,
      evaluatedTotal,
      completionRate,
      pieData,
      tenderBreakdownData,
    };
  }, [scopedTenders, biddersByTender, t]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-12">
      {/* 1. Page Title & Ministry Scope Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-appBorder">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-primary border border-blue-200">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                  {t('stats_heading', 'Evaluation Statistics')}
                </h1>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  {t('stats_badge', 'Analytics Overview')}
                </span>
              </div>
              <p className="text-xs text-content-muted mt-0.5">
                {t('stats_subtitle', 'Ministry-wide visual breakdown and real-time distribution of bidder evaluation decisions.')}
              </p>
            </div>
          </div>
        </div>

        {/* Assigned Ministry Badge */}
        <div className="flex items-center gap-2.5 text-xs bg-white px-4 py-2 rounded-xl border border-appBorder shadow-xs self-start sm:self-auto">
          <Building2 className="w-4 h-4 text-primary shrink-0" />
          <div className="text-right">
            <span className="text-[10px] text-content-muted uppercase font-bold block">
              {t('assigned_ministry_scope', 'Assigned Ministry')}
            </span>
            <span className="font-bold text-navy-900">
              {getDepartmentLabel(currentOfficer.department, t)}
            </span>
          </div>
        </div>
      </div>

      <DisclosureNotice variant="subtle" />

      {/* 2. Element A — Stat Cards Row (Top of Page: 4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Bidders */}
        <div className="card-base p-5 bg-white border border-appBorder rounded-2xl shadow-sm space-y-2 hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('stat_bidders_evaluated', 'Total Bidders')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-primary flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold font-mono text-navy-900">
              {stats.totalBidders}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {stats.totalTenders} Tenders
            </span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>Evaluated Decisions</span>
            <strong className="text-navy-900">{stats.evaluatedTotal}</strong>
          </div>
        </div>

        {/* Card 2: Total Verified */}
        <div className="card-base p-5 bg-gradient-to-b from-white to-emerald-50/30 border border-emerald-200 rounded-2xl shadow-sm space-y-2 hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              {t('stat_verified_label', 'Total Verified')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-success flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold font-mono text-success">
              {stats.verifiedCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              {stats.totalBidders > 0
                ? `${Math.round((stats.verifiedCount / stats.totalBidders) * 100)}%`
                : '0%'}
            </span>
          </div>
          <div className="text-[11px] text-emerald-800 font-medium flex items-center justify-between pt-2 border-t border-emerald-100">
            <span>✓ Qualified for Award</span>
            <span className="font-mono font-bold">{stats.verifiedCount}/{stats.totalBidders}</span>
          </div>
        </div>

        {/* Card 3: Total Disqualified */}
        <div className="card-base p-5 bg-gradient-to-b from-white to-red-50/30 border border-red-200 rounded-2xl shadow-sm space-y-2 hover:border-red-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-800 uppercase tracking-wider">
              {t('stat_disqualified_label', 'Total Disqualified')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-red-100 text-danger flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold font-mono text-danger">
              {stats.disqualifiedCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300">
              {stats.totalBidders > 0
                ? `${Math.round((stats.disqualifiedCount / stats.totalBidders) * 100)}%`
                : '0%'}
            </span>
          </div>
          <div className="text-[11px] text-red-800 font-medium flex items-center justify-between pt-2 border-t border-red-100">
            <span>✕ Clause Non-compliant</span>
            <span className="font-mono font-bold">{stats.disqualifiedCount}/{stats.totalBidders}</span>
          </div>
        </div>

        {/* Card 4: Pending (bidders with no decision yet) */}
        <div className="card-base p-5 bg-gradient-to-b from-white to-amber-50/30 border border-amber-200 rounded-2xl shadow-sm space-y-2 hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              {t('stat_pending_label', 'Pending')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-warning flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl sm:text-4xl font-extrabold font-mono text-warning-dark">
              {stats.pendingCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
              {stats.totalBidders > 0
                ? `${Math.round((stats.pendingCount / stats.totalBidders) * 100)}%`
                : '0%'}
            </span>
          </div>
          <div className="text-[11px] text-amber-800 font-medium flex items-center justify-between pt-2 border-t border-amber-100">
            <span>⏳ Awaiting Decision</span>
            <span className="font-mono font-bold">{stats.pendingCount}/{stats.totalBidders}</span>
          </div>
        </div>
      </div>

      {/* 3. Main Section: Donut Chart on Left | Data Table on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Element B — Donut / Pie Chart ("Overall Outcome Breakdown") (5 Cols) */}
        <div className="lg:col-span-5 card-base p-6 bg-white border border-appBorder rounded-2xl shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between pb-3 border-b border-appBorder">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 text-primary">
                  <PieChartIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-navy-900">
                    {t('overall_outcome_breakdown', 'Overall Outcome Breakdown')}
                  </h2>
                  <p className="text-[11px] text-content-muted">
                    Proportion of verified, disqualified, and pending proposals.
                  </p>
                </div>
              </div>
            </div>

            {/* Rendered SVG Donut Chart (Recharts) */}
            <div className="h-60 w-full relative flex items-center justify-center pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <RechartsTooltip
                    formatter={(val: number, name: string) => [
                      `${val} Proposals (${stats.totalBidders > 0 ? Math.round((val / stats.totalBidders) * 100) : 0}%)`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#0B1F3A',
                      borderColor: '#1D3B68',
                      borderRadius: '12px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                    }}
                    itemStyle={{ color: '#FFFFFF' }}
                  />
                  <Pie
                    data={stats.pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={3} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Large Centered Metric Inside Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-3xl font-black font-mono text-navy-900 leading-none">
                  {stats.completionRate}%
                </span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
                  Decided
                </span>
              </div>
            </div>
          </div>

          {/* Chart Legend with Counts & Percentages */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-appBorder text-center">
            {/* Verified Segment Legend */}
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-900">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block shrink-0" />
                <span className="truncate">{t('stat_verified_label', 'Verified')}</span>
              </div>
              <div className="text-base font-black font-mono text-success mt-1">
                {stats.verifiedCount}
              </div>
              <span className="text-[10px] font-semibold text-emerald-700 font-mono">
                {stats.totalBidders > 0 ? Math.round((stats.verifiedCount / stats.totalBidders) * 100) : 0}%
              </span>
            </div>

            {/* Disqualified Segment Legend */}
            <div className="p-2.5 rounded-xl bg-red-50/70 border border-red-200">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-red-900">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block shrink-0" />
                <span className="truncate">{t('stat_disqualified_label', 'Disqualified')}</span>
              </div>
              <div className="text-base font-black font-mono text-danger mt-1">
                {stats.disqualifiedCount}
              </div>
              <span className="text-[10px] font-semibold text-red-700 font-mono">
                {stats.totalBidders > 0 ? Math.round((stats.disqualifiedCount / stats.totalBidders) * 100) : 0}%
              </span>
            </div>

            {/* Pending Segment Legend */}
            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-900">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block shrink-0" />
                <span className="truncate">{t('stat_pending_label', 'Pending')}</span>
              </div>
              <div className="text-base font-black font-mono text-warning-dark mt-1">
                {stats.pendingCount}
              </div>
              <span className="text-[10px] font-semibold text-amber-700 font-mono">
                {stats.totalBidders > 0 ? Math.round((stats.pendingCount / stats.totalBidders) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

        {/* Right: Element C — Data Table ("Breakdown by Tender") (7 Cols) */}
        <div className="lg:col-span-7 card-base bg-white border border-appBorder rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
          <div>
            {/* Table Header Row */}
            <div className="p-5 border-b border-appBorder flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-50 text-primary">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-navy-900">
                    {t('breakdown_by_tender_title', 'Breakdown by Tender')}
                  </h2>
                  <p className="text-[11px] text-content-muted">
                    Evaluation outcomes across assigned procurement tenders.
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate('/app/matrix')}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0"
              >
                <span>{t('nav_matrix', 'Matrix')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Real HTML <table> with exact 5 columns and visible borders */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-appBorder bg-slate-100/90 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4 sm:px-5 border-r border-appBorder/60">{t('col_tender_name', 'Tender Name')}</th>
                    <th className="py-3.5 px-3 text-center border-r border-appBorder/60">{t('col_total_bidders', 'Total Bidders')}</th>
                    <th className="py-3.5 px-3 text-center border-r border-appBorder/60">{t('col_verified', 'Verified')}</th>
                    <th className="py-3.5 px-3 text-center border-r border-appBorder/60">{t('col_disqualified', 'Disqualified')}</th>
                    <th className="py-3.5 px-3 text-center pr-4 sm:pr-5">{t('col_pending', 'Pending')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-appBorder">
                  {stats.tenderBreakdownData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No tenders found under the active ministry scope.
                      </td>
                    </tr>
                  ) : (
                    stats.tenderBreakdownData.map((tender) => (
                      <tr
                        key={tender.tenderId}
                        onClick={() => navigate(`/app/tenders/${tender.tenderId}/bidders`)}
                        className="hover:bg-blue-50/40 transition-colors group cursor-pointer"
                        title="Click to view tender bidder evaluation"
                      >
                        {/* Column 1: Tender Name */}
                        <td className="py-3.5 px-4 sm:px-5 border-r border-appBorder/60 max-w-[240px]">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-primary bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 text-[10px]">
                                {tender.gemTenderNo}
                              </span>
                            </div>
                            <p className="font-bold text-navy-900 text-xs truncate group-hover:text-primary transition-colors">
                              {tender.title}
                            </p>
                          </div>
                        </td>

                        {/* Column 2: Total Bidders */}
                        <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                          <span className="font-mono font-bold text-sm text-navy-900">
                            {tender.total}
                          </span>
                        </td>

                        {/* Column 3: Verified */}
                        <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 min-w-[34px]">
                            ✓ {tender.verified}
                          </span>
                        </td>

                        {/* Column 4: Disqualified */}
                        <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-xs px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300 min-w-[34px]">
                            ✕ {tender.disqualified}
                          </span>
                        </td>

                        {/* Column 5: Pending */}
                        <td className="py-3.5 px-3 text-center pr-4 sm:pr-5">
                          <span className="inline-flex items-center justify-center font-mono font-bold text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 min-w-[34px]">
                            ⏳ {tender.pending}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

                {/* 7. Totals Row at the Bottom (Summing each column across all tenders) */}
                {stats.tenderBreakdownData.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-900">
                      <td className="py-3.5 px-4 sm:px-5 border-r border-appBorder/60 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold">{t('total_summary_row', 'Total (All Tenders)')}</span>
                          <span className="text-[10px] font-normal text-slate-500 font-mono">
                            ({stats.totalTenders} Tenders)
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                        <span className="font-mono font-extrabold text-sm text-navy-950">
                          {stats.totalBidders}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                        <span className="inline-flex items-center justify-center font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 border border-emerald-400 min-w-[34px]">
                          ✓ {stats.verifiedCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center border-r border-appBorder/60">
                        <span className="inline-flex items-center justify-center font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-red-200 text-red-900 border border-red-400 min-w-[34px]">
                          ✕ {stats.disqualifiedCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center pr-4 sm:pr-5">
                        <span className="inline-flex items-center justify-center font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-400 min-w-[34px]">
                          ⏳ {stats.pendingCount}
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Table Footer Helper */}
          <div className="p-3 bg-slate-50 border-t border-appBorder flex items-center justify-between text-[11px] text-content-muted">
            <span>Click any tender row to view its bidder list.</span>
            <button
              onClick={() => navigate('/app/tenders')}
              className="font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>{t('nav_tenders', 'Tender Registry')}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
