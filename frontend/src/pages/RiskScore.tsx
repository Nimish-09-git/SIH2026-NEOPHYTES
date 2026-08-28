import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { useAssistant } from '../context/AssistantContext';
import { RiskBadge } from '../components/common/RiskBadge';
import { VerifyDisqualifyModal } from '../components/common/VerifyDisqualifyModal';
import { getDepartmentLabel } from '../i18n/translations';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Sparkles,
  BadgeAlert,
  Bot,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

export const RiskScore: React.FC = () => {
  const { tenderId, bidderId } = useParams<{ tenderId: string; bidderId: string }>();
  const navigate = useNavigate();
  const { getTender, getBidder, isAuthorizedTender, currentOfficer, recordVerifyOrDisqualify, t } = useProcure();
  const { openAssistant } = useAssistant();

  const currentTenderId = tenderId || 'tender-01';
  const currentBidderId = bidderId || 'bidder-01';

  const isAuth = isAuthorizedTender(currentTenderId);
  const tender = getTender(currentTenderId);
  const bidder = getBidder(currentTenderId, currentBidderId);

  // State for Decision Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Unauthorized Access Barrier
  if (!isAuth || !tender || !bidder) {
    return (
      <div className="card-base p-8 text-center bg-white border border-red-200 rounded-2xl max-w-xl mx-auto space-y-4 my-12 shadow-md">
        <div className="w-12 h-12 rounded-full bg-red-100 text-danger flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-navy-900">Ministry Access Restricted</h2>
        <p className="text-xs text-content-muted leading-relaxed">
          You do not have authorization to view this bidder evaluation under your active session scope (<strong>{getDepartmentLabel(currentOfficer.department, t)}</strong>).
        </p>
        <button
          onClick={() => navigate('/app/tenders')}
          className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-2 font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back_to_tenders', 'Return to Tender Registry')}</span>
        </button>
      </div>
    );
  }

  const handleConfirmDecision = (decision: 'QUALIFIED' | 'DISQUALIFIED', notes: string) => {
    recordVerifyOrDisqualify(currentTenderId, currentBidderId, decision, notes);
    navigate('/app/matrix');
  };

  const riskScore = bidder.riskAnalysis.overallScore;
  const primaryCheckItems = Object.values(bidder.checks).slice(0, 6);

  const getPillarLabel = (key: string) => {
    switch (key) {
      case 'identityRisk':
        return t('pillar_identity', 'Corporate Identity Risk');
      case 'documentRisk':
        return t('pillar_document', 'Document Integrity Risk');
      case 'financialRisk':
        return t('pillar_financial', 'Financial Solvency Risk');
      case 'eligibilityRisk':
        return t('pillar_eligibility', 'Statutory Eligibility Risk');
      case 'tenderComplianceRisk':
        return t('pillar_technical', 'Tender Compliance Risk');
      default:
        return key.replace('Risk', '').replace(/([A-Z])/g, ' $1').trim();
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-12">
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
                onClick={() => navigate(`/app/tenders/${currentTenderId}/bidders`)}
                className="p-1.5 text-content-muted hover:text-navy-900 rounded-lg hover:bg-slate-100 transition-colors"
                title={t('back_to_bidders', 'Back to Bidders List (Page II)')}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                  {t('risk_score_heading', 'AI Risk Score & Verification Dossier')}
                </h1>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-primary border border-blue-200">
                  {t('page3_badge', 'Page III')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs text-content-muted pl-8 flex-wrap">
              <span>{t('col_company', 'Supplier')}: <strong className="text-navy-900">{bidder.companyName}</strong></span>
              <span>•</span>
              <span className="font-mono text-primary font-bold">{tender.gemTenderNo}</span>
              <span>•</span>
              <span className="text-slate-600">{getDepartmentLabel(tender.department, t)}</span>
            </div>
          </div>

          {/* Action Buttons: Ask AI Copilot & Next */}
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => openAssistant(`Summarize ${bidder.companyName}'s compliance findings and deficits`)}
              className="btn-secondary text-xs px-3.5 py-2.5 flex items-center gap-2 font-bold shadow-xs hover:border-primary hover:text-primary transition-all"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{t('open_assistant_btn', 'Ask AI Assistant')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="btn-primary text-xs sm:text-sm px-5 py-2.5 flex items-center gap-2 font-bold shadow-md hover:shadow-lg transition-all"
            >
              <span>{t('btn_next_verify_disqualify', 'Next: Verify / Disqualify')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Flow: Full Width Layout with Clean Section Grid */}
      <div className="space-y-6">
        {/* 1. Overall Risk Score Banner & AI Plain Explanation */}
        <div className="card-base p-6 bg-white border border-appBorder rounded-2xl shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-5 border-b border-appBorder">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
                {t('overall_risk_gauge', 'Overall Assessed Risk Score')}
              </span>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="text-4xl sm:text-5xl font-extrabold text-navy-900 font-mono">
                  {riskScore}
                  <span className="text-base font-normal text-slate-400">/100</span>
                </div>
                <RiskBadge level={bidder.riskLevel} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 min-w-[150px]">
                <span className="text-slate-500 block">{t('col_compliance_score', 'Compliance Rate')}</span>
                <strong className="text-navy-900 font-mono text-base block">{bidder.complianceScore}%</strong>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 min-w-[150px]">
                <span className="text-slate-500 block">{t('col_issues', 'Flagged Issues')}</span>
                <strong className={`font-mono text-base block ${bidder.issuesCount > 0 ? 'text-danger' : 'text-success'}`}>
                  {bidder.issuesCount} {bidder.issuesCount === 1 ? 'Deficit' : 'Deficits'}
                </strong>
              </div>

              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1 min-w-[160px]">
                <span className="text-blue-700 font-medium block">Verification State</span>
                <div className="flex items-center gap-1.5 font-bold text-navy-900">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span>{bidder.officerDecision}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Plain-Language AI Explanation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{t('why_score_given', 'AI Explainability Summary: Why this score was given')}</span>
              </div>
              <button
                onClick={() => openAssistant(`Explain in detail why ${bidder.companyName} received a risk score of ${riskScore}`)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <span>Deep Query with Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 text-xs sm:text-[13px] text-navy-950 leading-relaxed font-normal">
              {bidder.riskAnalysis.plainExplanation}
            </div>
          </div>
        </div>

        {/* 2. Side-by-Side: 5 Risk Dimensions Breakdown (Left) & Ground Truth Checks (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* 5 Risk Dimensions Breakdown */}
          <div className="card-base p-6 bg-white border border-appBorder rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-appBorder">
              <div>
                <h2 className="text-sm font-bold text-navy-900">
                  {t('five_pillars_title', '5 Risk Dimension Breakdown')}
                </h2>
                <p className="text-[11px] text-content-muted">
                  Multi-pillar risk model evaluating corporate identity, financial health, and clauses.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                5 Pillars
              </span>
            </div>

            <div className="space-y-3">
              {Object.entries(bidder.riskAnalysis.categories).map(([key, category]) => {
                return (
                  <div
                    key={key}
                    className="p-3.5 rounded-xl border border-appBorder hover:border-slate-300 transition-colors bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy-900">{getPillarLabel(key)}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {t('col_risk_score', 'Score')}: {category.score}/100
                        </span>
                        <RiskBadge level={category.level} />
                      </div>
                    </div>

                    <div className="text-xs text-slate-700">
                      <strong>{t('ai_finding', 'Finding:')}</strong> {category.finding}
                    </div>
                    <div className="text-[11px] text-content-muted">
                      <strong>{t('proc_impact', 'Impact:')}</strong> {category.impact}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Statutory Ground Truth Checks */}
          <div className="card-base p-6 bg-white border border-appBorder rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-appBorder">
              <div>
                <h2 className="text-sm font-bold text-navy-900">
                  {t('ground_truth_checks', 'Statutory Verification Ground Truth')}
                </h2>
                <p className="text-[11px] text-content-muted">
                  Direct cross-match against GST Portal, PAN records, and GeM registries.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                NIC Verified
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {primaryCheckItems.map((check) => {
                const isPass = check.status === 'VERIFIED';
                const isFail = check.status === 'FAILED';

                return (
                  <div
                    key={check.key}
                    className="p-3 rounded-xl border border-appBorder bg-surface-subtle space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-900 truncate">{check.label}</span>
                      {isPass ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-success shrink-0 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Pass
                        </span>
                      ) : isFail ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-danger shrink-0 flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          Deficit
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-warning shrink-0 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Review
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-content-muted leading-relaxed line-clamp-2">
                      {check.notes}
                    </p>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Source: {check.source}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Flagged Discrepancies (if any) */}
        {bidder.discrepancies.length > 0 && (
          <div className="card-base p-6 bg-red-50/40 border border-red-200 rounded-2xl shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-danger font-bold text-sm">
              <BadgeAlert className="w-5 h-5" />
              <span>{t('flagged_discrepancies', 'Flagged Discrepancies & Clause Deviations')}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bidder.discrepancies.map((d) => (
                <div key={d.id} className="p-4 bg-white border border-red-200 rounded-xl space-y-1.5 text-xs shadow-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-red-950 font-bold">{d.title}</strong>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-100 text-danger">
                      {d.severity}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{d.aiAssessment}</p>
                  <div className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100">
                    {t('recommended_action', 'Recommended Action')}: {d.recommendedAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Bottom Action Card linking to Decision Popup */}
        <div className="card-base p-6 bg-gradient-to-r from-[#061224] via-[#0B1F3A] to-[#1E3A8A] text-white rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg border border-white/10">
          <div className="space-y-1 text-left">
            <h3 className="font-bold text-base text-white">{t('decision_modal_title', 'Ready to finalize this evaluation?')}</h3>
            <p className="text-xs text-slate-300">
              {t('decision_modal_subtitle', 'Click Next to choose between Verify (Qualify) or Disqualify. Your decision will be logged to the Comparison Matrix.')}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openAssistant(`What is the recommended evaluation outcome for ${bidder.companyName}?`)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4 text-amber-400" />
              <span>Ask Copilot</span>
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-navy-950 font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>{t('btn_next_verify_disqualify', 'Next: Record Decision')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Verify / Disqualify Popup Modal */}
      <VerifyDisqualifyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirmDecision={handleConfirmDecision}
        bidder={bidder}
        tender={tender}
        officerName={currentOfficer.name}
      />
    </div>
  );
};
