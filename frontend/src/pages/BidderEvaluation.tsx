import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { RiskBadge } from '../components/common/RiskBadge';
import { DisclosureNotice } from '../components/common/DisclosureNotice';
import { getDepartmentLabel } from '../i18n/translations';
import {
  Search,
  ArrowLeft,
  Eye,
  Building2,
  Lock,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
} from 'lucide-react';
import { Bidder, RiskLevel } from '../types';

export const BidderEvaluation: React.FC = () => {
  const { tenderId } = useParams<{ tenderId: string }>();
  const navigate = useNavigate();
  const {
    getTender,
    biddersByTender,
    biddersLoading,
    biddersError,
    fetchBiddersForTender,
    isAuthorizedTender,
    currentOfficer,
    t,
  } = useProcure();

  const currentTenderId = tenderId || 'tender-01';
  const isAuth = isAuthorizedTender(currentTenderId);
  const tender = getTender(currentTenderId);
  const bidders = biddersByTender[currentTenderId] || [];

  const lastFetchedTenderIdRef = useRef<string | null>(null);

  // Fetch bidders from backend API on mount or when currentTenderId changes
  useEffect(() => {
    if (currentTenderId && isAuth) {
      if (lastFetchedTenderIdRef.current === currentTenderId) {
        return;
      }
      lastFetchedTenderIdRef.current = currentTenderId;
      fetchBiddersForTender(currentTenderId);
    }
  }, [currentTenderId, isAuth, fetchBiddersForTender]);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');

  // Filtered bidders
  const filteredBidders = useMemo(() => {
    return bidders.filter((b: Bidder) => {
      const matchesSearch =
        b.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.panNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.gstNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.registrationNo.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRisk = riskFilter === 'ALL' || b.riskLevel === riskFilter;
      return matchesSearch && matchesRisk;
    });
  }, [bidders, searchTerm, riskFilter]);

  // Unauthorized Access Barrier
  if (!isAuth || !tender) {
    return (
      <div className="card-base p-8 text-center bg-white border border-red-200 rounded-2xl max-w-xl mx-auto space-y-4 my-12 shadow-md">
        <div className="w-12 h-12 rounded-full bg-red-100 text-danger flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-navy-900">Ministry Access Restricted</h2>
        <p className="text-xs text-content-muted leading-relaxed">
          You are currently signed in under <strong>{getDepartmentLabel(currentOfficer.department, t)}</strong>. You are not authorized to view tenders assigned to another ministry.
        </p>
        <button
          onClick={() => navigate('/app/tenders')}
          className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-2 font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back_to_tenders', 'Back to Tender Registry')}</span>
        </button>
      </div>
    );
  }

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
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/app/tenders')}
                className="p-1.5 text-content-muted hover:text-navy-900 rounded-lg hover:bg-slate-100 transition-colors"
                title={t('back_to_tenders', 'Back to Tender Registry')}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                  {t('bidders_heading', 'Bidder Evaluation & Verification')}
                </h1>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  {t('page2_badge', 'Page II')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-content-muted pl-8 flex-wrap">
              <span>{t('tender_details_box', 'Tender')}: <strong className="text-navy-900">{tender.title}</strong></span>
              <span>•</span>
              <span className="font-mono font-bold text-primary">{tender.gemTenderNo}</span>
              <span>•</span>
              <span className="text-slate-600">{t('col_est_value', 'Est. Value')}: {tender.estimatedValueINR}</span>
            </div>
          </div>

          {/* Ministry Tag */}
          <div className="flex items-center gap-2 text-xs bg-slate-50 px-3.5 py-2 rounded-xl border border-appBorder shadow-xs self-start sm:self-auto">
            <Building2 className="w-4 h-4 text-primary shrink-0" />
            <div>
              <span className="text-[10px] text-content-muted uppercase font-bold block">{t('assigned_ministry_scope', 'Tender Ministry')}</span>
              <span className="font-bold text-navy-900">{getDepartmentLabel(tender.department, t)}</span>
            </div>
          </div>
        </div>
      </div>

      <DisclosureNotice variant="subtle" />

      {/* Filter and Search Bar */}
      <div className="card-base p-4 bg-white flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted" />
          <input
            type="text"
            placeholder={t('search_bidders_placeholder', 'Search submitted bidders by company name, PAN, or GSTIN...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-surface-subtle border border-appBorder rounded-lg focus:ring-2 focus:ring-primary focus:border-primary placeholder:text-content-light"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-content-muted" />
          <span className="text-xs text-content-muted font-medium">{t('filter_status_label', 'Risk Filter:')}</span>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs">
            {(['ALL', 'LOW', 'MEDIUM', 'HIGH'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setRiskFilter(lvl)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  riskFilter === lvl
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {lvl === 'ALL'
                  ? t('filter_all', 'All Bidders')
                  : lvl === 'LOW'
                  ? t('low_risk', 'Low')
                  : lvl === 'MEDIUM'
                  ? t('medium_risk', 'Medium')
                  : t('high_risk', 'High')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bidders Table List */}
      <div className="table-container bg-white border border-appBorder rounded-xl overflow-hidden shadow-sm">
        <table className="table-base">
          <thead>
            <tr>
              <th className="w-2/5">{t('col_company', 'Company / Bidder Entity')}</th>
              <th>{t('col_issues', 'Statutory Identifiers')}</th>
              <th>{t('col_compliance_score', 'Compliance Score')}</th>
              <th>{t('col_risk_level', 'Risk Level')}</th>
              <th>{t('col_decision', 'Status')}</th>
              <th className="text-right">{t('col_action', 'Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-appBorder">
            {biddersLoading && bidders.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-xs text-content-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <span>{t('loading_bidders', 'Loading participating bidders from backend...')}</span>
                  </div>
                </td>
              </tr>
            ) : filteredBidders.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-xs text-content-muted">
                  {biddersError ? (
                    <div className="space-y-1">
                      <p className="text-amber-700 font-medium">{t('backend_notice', 'Unable to reach backend bidder service')}</p>
                      <p className="text-[11px] text-content-muted">{biddersError}</p>
                    </div>
                  ) : (
                    t('no_bidders_found', 'No bidder companies found matching the current search criteria.')
                  )}
                </td>
              </tr>
            ) : (
              filteredBidders.map((bidder) => {
                const isVerified = bidder.officerDecision === 'QUALIFIED';
                const isDisqualified = bidder.officerDecision === 'DISQUALIFIED';

                return (
                  <tr
                    key={bidder.id}
                    className="hover:bg-blue-50/40 transition-colors group"
                  >
                    {/* Company Name */}
                    <td className="py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-navy-900 group-hover:text-primary transition-colors">
                            {bidder.companyName}
                          </h4>
                          <div className="text-[11px] text-content-muted font-mono mt-0.5">
                            Reg: {bidder.registrationNo}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Identifiers */}
                    <td>
                      <div className="space-y-0.5 font-mono text-[11px]">
                        <div><span className="text-slate-400">PAN:</span> <strong className="text-slate-800">{bidder.panNumber}</strong></div>
                        <div><span className="text-slate-400">GST:</span> <span className="text-slate-700">{bidder.gstNumber}</span></div>
                      </div>
                    </td>

                    {/* Compliance Score */}
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="font-bold text-xs text-navy-900">
                          {bidder.complianceScore}%
                        </div>
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              bidder.complianceScore >= 90
                                ? 'bg-emerald-500'
                                : bidder.complianceScore >= 70
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${bidder.complianceScore}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Risk Level */}
                    <td>
                      <RiskBadge level={bidder.riskLevel} />
                    </td>

                    {/* Status */}
                    <td>
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-success border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          {t('verified_status_badge', '✓ Verified')}
                        </span>
                      ) : isDisqualified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-danger border border-red-300">
                          <XCircle className="w-3 h-3" />
                          {t('disqualified_status_badge', '✕ Disqualified')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          <Clock className="w-3 h-3" />
                          {t('status_pending_review', 'Pending Review')}
                        </span>
                      )}
                    </td>

                    {/* Preview Button (Navigates directly to Page III - Risk Score) */}
                    <td className="text-right">
                      <button
                        onClick={() =>
                          navigate(`/app/tenders/${currentTenderId}/bidders/${bidder.id}/risk-score`)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-xs transition-all hover:shadow-sm"
                        title={t('btn_preview_tooltip', 'Inspect AI Risk Score & Dossier (Page III)')}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t('btn_preview_risk', 'Preview')}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
