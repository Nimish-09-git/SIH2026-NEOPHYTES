import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { RiskBadge } from '../components/common/RiskBadge';
import { DisclosureNotice } from '../components/common/DisclosureNotice';
import { getDepartmentLabel } from '../i18n/translations';
import {
  Grid3X3,
  Download,
  CheckCircle2,
  XCircle,
  Search,
  Building2,
  Filter,
  FileSpreadsheet,
  Calendar,
  Users,
  Clock,
  ArrowRight,
  BarChart3,
  ShieldCheck,
} from 'lucide-react';
import { ComparisonMatrixOutcome } from '../types';

export const ComplianceMatrix: React.FC = () => {
  const navigate = useNavigate();
  const { scopedTenders, biddersByTender, scopedOutcomes, currentOfficer, t } = useProcure();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'DISQUALIFIED'>('ALL');

  // Filtered outcomes list for the table
  const filteredOutcomes = useMemo(() => {
    return scopedOutcomes.filter((outcome: ComparisonMatrixOutcome) => {
      const matchesSearch =
        outcome.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        outcome.gemTenderNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        outcome.tenderTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        outcome.officerName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' || outcome.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [scopedOutcomes, searchTerm, statusFilter]);

  // Ministry-scoped dynamic statistics
  const stats = useMemo(() => {
    const totalTenders = scopedTenders.length;
    let totalBidders = 0;
    let pendingBidders = 0;
    let verifiedBidders = 0;
    let disqualifiedBidders = 0;

    scopedTenders.forEach((tender) => {
      const bList = biddersByTender[tender.id] || [];
      totalBidders += bList.length;
      bList.forEach((b) => {
        if (b.officerDecision === 'QUALIFIED') {
          verifiedBidders += 1;
        } else if (b.officerDecision === 'DISQUALIFIED') {
          disqualifiedBidders += 1;
        } else {
          pendingBidders += 1;
        }
      });
    });

    const completionRate =
      totalBidders > 0
        ? Math.round(((verifiedBidders + disqualifiedBidders) / totalBidders) * 100)
        : 0;

    return {
      totalTenders,
      totalBidders,
      pendingBidders,
      verifiedBidders,
      disqualifiedBidders,
      completionRate,
    };
  }, [scopedTenders, biddersByTender]);

  const handleExportCSV = () => {
    if (scopedOutcomes.length === 0) return;
    const headers = [
      t('col_company_name', 'Company Name'),
      t('col_risk_score', 'Risk Score'),
      t('col_outcome_status', 'Status'),
      t('col_tender_no', 'Tender GeM No'),
      t('col_title', 'Tender Title'),
      'Decision Date',
      'Officer Name',
      t('col_department', 'Department'),
      'Notes',
    ];
    const rows = scopedOutcomes.map((o) => [
      `"${o.companyName}"`,
      o.riskScore,
      o.status === 'VERIFIED' ? t('verified_status_badge', '✓ Verified') : t('disqualified_status_badge', '✕ Disqualified'),
      `"${o.gemTenderNo}"`,
      `"${o.tenderTitle}"`,
      `"${o.decisionDate}"`,
      `"${o.officerName}"`,
      `"${getDepartmentLabel(o.department, t)}"`,
      `"${o.notes || ''}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Comparison_Matrix_Outcomes_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
              <div className="p-2 rounded-xl bg-emerald-50 text-success border border-emerald-200">
                <Grid3X3 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                    {t('matrix_heading', 'Comparison Matrix')}
                  </h1>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-success border border-emerald-200">
                    {t('page4_badge', 'Page IV (Outcomes Log)')}
                  </span>
                </div>
                <p className="text-xs text-content-muted mt-0.5">
                  {t('matrix_subtitle', 'Running ledger of formal evaluation decisions (Company Name, Risk Score, and Verified Status) scoped to your ministry.')}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              onClick={handleExportCSV}
              disabled={scopedOutcomes.length === 0}
              className="btn-secondary text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('btn_export_csv', 'Export CSV')}</span>
            </button>
            <button
              onClick={() => navigate('/app/tenders')}
              className="btn-primary text-xs flex items-center gap-1.5 font-bold shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{t('nav_tenders', 'Tender Registry')}</span>
            </button>
          </div>
        </div>
      </div>

      <DisclosureNotice variant="subtle" />

      {/* Main Two-Column Layout: Left (Comparison Matrix ~70%) | Right (Stats Panel ~30%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Comparison Matrix Table (~70% -> 8 Cols on desktop) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Search & Filter Controls */}
          <div className="card-base p-4 bg-white flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-xs border border-appBorder">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
              <input
                type="text"
                placeholder={t('search_matrix_placeholder', 'Search logged decisions by company, tender, or officer...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface-subtle border border-appBorder rounded-lg focus:ring-2 focus:ring-primary focus:border-primary placeholder:text-content-light"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-content-muted" />
              <span className="text-xs text-content-muted font-medium">{t('filter_status_label', 'Status:')}</span>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs">
                {(['ALL', 'VERIFIED', 'DISQUALIFIED'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      statusFilter === st
                        ? 'bg-white text-navy-900 shadow-xs'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {st === 'ALL'
                      ? t('filter_all', 'All')
                      : st === 'VERIFIED'
                      ? t('filter_verified', '✓ Verified')
                      : t('filter_disqualified', '✕ Disqualified')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Comparison Matrix Table */}
          <div className="table-container bg-white border border-appBorder rounded-xl overflow-hidden shadow-sm">
            <table className="table-base">
              <thead>
                <tr>
                  <th className="w-2/5">{t('col_company_name', 'Company Name')}</th>
                  <th>{t('col_risk_score', 'Risk Score')}</th>
                  <th>{t('col_outcome_status', 'Status')}</th>
                  <th>{t('col_tender_ref', 'Tender Reference')}</th>
                  <th>{t('col_officer_date', 'Officer & Date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-appBorder">
                {filteredOutcomes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-xs text-content-muted">
                      {t('no_outcomes_recorded', 'No evaluation outcomes recorded yet for this ministry scope. Complete a bidder review to populate this matrix.')}
                    </td>
                  </tr>
                ) : (
                  filteredOutcomes.map((outcome) => {
                    const isVerified = outcome.status === 'VERIFIED';
                    return (
                      <tr key={outcome.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Company Name */}
                        <td className="py-3.5">
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                                isVerified ? 'bg-emerald-50 text-success' : 'bg-red-50 text-danger'
                              }`}
                            >
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-navy-900">
                                {outcome.companyName}
                              </h4>
                              {outcome.notes && (
                                <p className="text-[11px] text-content-muted line-clamp-1 mt-0.5">
                                  {outcome.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 2. Risk Score */}
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold font-mono text-navy-900">
                              {outcome.riskScore}/100
                            </span>
                            <RiskBadge level={outcome.riskLevel} />
                          </div>
                        </td>

                        {/* 3. Status (✓ Verified or ✕ Disqualified) */}
                        <td>
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-success border border-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t('verified_status_badge', '✓ Verified')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-danger border border-red-300">
                              <XCircle className="w-3.5 h-3.5" />
                              {t('disqualified_status_badge', '✕ Disqualified')}
                            </span>
                          )}
                        </td>

                        {/* 4. Tender Reference */}
                        <td>
                          <div className="space-y-0.5">
                            <span className="font-mono text-xs font-bold text-primary block">
                              {outcome.gemTenderNo}
                            </span>
                            <span className="text-[11px] text-content-muted truncate max-w-[170px] block">
                              {outcome.tenderTitle}
                            </span>
                          </div>
                        </td>

                        {/* 5. Officer & Timestamp */}
                        <td>
                          <div className="space-y-0.5 text-xs">
                            <div className="font-semibold text-slate-800">{outcome.officerName}</div>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{outcome.decisionDate}</span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[9px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5 font-medium">
                              <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                              Saved to audit trail
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN: Ministry-Scoped Stats Panel (~30% -> 4 Cols on desktop) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="card-base p-5 bg-white border border-appBorder rounded-2xl shadow-sm space-y-5">
            {/* Panel Header */}
            <div className="border-b border-appBorder pb-3.5">
              <div className="flex items-center gap-2 text-navy-900">
                <div className="p-1.5 rounded-lg bg-blue-50 text-primary">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{t('stats_panel_title', 'Ministry Statistics')}</h3>
                  <div className="flex items-center gap-1 text-[11px] text-content-muted font-medium mt-0.5 truncate max-w-[210px]">
                    <Building2 className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate">{getDepartmentLabel(currentOfficer.department, t)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Ministry Stats Cards Grid */}
            <div className="space-y-2.5">
              {/* 1. Total Tenders */}
              <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    {t('stat_total_tenders', 'Total Tenders')}
                  </span>
                  <p className="text-[10px] text-slate-500">{t('stat_total_tenders_sub', 'Assigned procurement tenders')}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-extrabold font-mono text-navy-900">
                    {stats.totalTenders}
                  </span>
                  <div className="p-2 rounded-lg bg-blue-100 text-primary">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* 2. Total Bidders */}
              <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-100 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    {t('stat_total_bidders', 'Total Bidders')}
                  </span>
                  <p className="text-[10px] text-slate-500">{t('stat_total_bidders_sub', 'Registered supplier proposals')}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-extrabold font-mono text-navy-900">
                    {stats.totalBidders}
                  </span>
                  <div className="p-2 rounded-lg bg-orange-100 text-accent">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* 3. Pending Bidders */}
              <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-100 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                    {t('stat_pending_bidders', 'Pending Bidders')}
                  </span>
                  <p className="text-[10px] text-slate-500">{t('stat_pending_bidders_sub', 'Awaiting evaluation decision')}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-extrabold font-mono text-warning-dark">
                    {stats.pendingBidders}
                  </span>
                  <div className="p-2 rounded-lg bg-amber-100 text-warning">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* 4. Verified Bidders */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                    {t('stat_verified_bidders', 'Verified Bidders')}
                  </span>
                  <p className="text-[10px] text-slate-500">{t('stat_verified_bidders_sub', 'Qualified for contract award')}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-extrabold font-mono text-success">
                    {stats.verifiedBidders}
                  </span>
                  <div className="p-2 rounded-lg bg-emerald-100 text-success">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* 5. Disqualified Bidders */}
              <div className="p-3.5 rounded-xl bg-red-50/50 border border-red-100 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-red-800 uppercase tracking-wider block">
                    {t('stat_disqualified_bidders', 'Disqualified Bidders')}
                  </span>
                  <p className="text-[10px] text-slate-500">{t('stat_disqualified_bidders_sub', 'Non-compliant / clause breach')}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-extrabold font-mono text-danger">
                    {stats.disqualifiedBidders}
                  </span>
                  <div className="p-2 rounded-lg bg-red-100 text-danger">
                    <XCircle className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>

            {/* Ministry Evaluation Progress */}
            <div className="pt-3 border-t border-appBorder space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">{t('stat_eval_progress', 'Evaluation Progress')}</span>
                <span className="text-navy-900 font-mono font-bold">{stats.completionRate}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{
                    width: `${
                      stats.totalBidders > 0
                        ? (stats.verifiedBidders / stats.totalBidders) * 100
                        : 0
                    }%`,
                  }}
                  title={`Verified: ${stats.verifiedBidders}`}
                />
                <div
                  className="h-full bg-red-500 transition-all"
                  style={{
                    width: `${
                      stats.totalBidders > 0
                        ? (stats.disqualifiedBidders / stats.totalBidders) * 100
                        : 0
                    }%`,
                  }}
                  title={`Disqualified: ${stats.disqualifiedBidders}`}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-content-muted pt-1 font-mono">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  {stats.verifiedBidders} {t('verified_status_badge', 'Verified')}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
                  {stats.disqualifiedBidders} {t('disqualified_status_badge', 'Disqualified')}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
                  {stats.pendingBidders} {t('status_pending_review', 'Pending')}
                </span>
              </div>
            </div>

            {/* Quick Action Link */}
            <button
              onClick={() => navigate('/app/tenders')}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-appBorder text-xs font-bold text-navy-900 transition-colors flex items-center justify-center gap-2 group"
            >
              <span>{t('btn_review_ministry_tenders', 'Review Ministry Tenders')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-primary group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
