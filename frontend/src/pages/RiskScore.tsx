import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProcure } from '../context/ProcureContext';
import { useAssistant } from '../context/AssistantContext';
import { RiskBadge } from '../components/common/RiskBadge';
import { ComplianceStatusBadge } from '../components/common/ComplianceStatus';
import { VerifyDisqualifyModal } from '../components/common/VerifyDisqualifyModal';
import { getDepartmentLabel } from '../i18n/translations';
import { getDynamicVerification } from '../lib/api';
import { DynamicVerificationResponse, RiskLevel, ComplianceStatusType } from '../types';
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
  Loader2,
  FileText,
  FileCheck,
  ChevronDown,
  ChevronUp,
  ScanText,
  Clock,
  Zap,
} from 'lucide-react';

export const RiskScore: React.FC = () => {
  const { tenderId, bidderId } = useParams<{ tenderId: string; bidderId: string }>();
  const navigate = useNavigate();
  const {
    getTender,
    getBidder,
    fetchBidderById,
    isAuthorizedTender,
    currentOfficer,
    recordVerifyOrDisqualify,
    t,
  } = useProcure();
  const { openAssistant } = useAssistant();

  const currentTenderId = tenderId || 'tender-01';
  const currentBidderId = bidderId || 'bidder-01';

  const isAuth = isAuthorizedTender(currentTenderId);
  const tender = getTender(currentTenderId);
  const bidder = getBidder(currentTenderId, currentBidderId);

  const [loading, setLoading] = useState<boolean>(!bidder);
  const [error, setError] = useState<string | null>(null);
  const [dynamicVerification, setDynamicVerification] = useState<DynamicVerificationResponse | null>(null);

  // In-flight guard to prevent duplicate/repeated requests for the same selection
  const lastFetchedKeyRef = useRef<string | null>(null);

  // Fetch bidder dossier and live dynamic verification from backend
  useEffect(() => {
    const fetchKey = `${currentTenderId}:${currentBidderId}`;
    if (lastFetchedKeyRef.current === fetchKey) {
      return;
    }
    lastFetchedKeyRef.current = fetchKey;

    let isMounted = true;

    async function loadBidderDossier() {
      if (!currentBidderId) return;
      setLoading(true);
      setError(null);
      try {
        const fetched = await fetchBidderById(currentTenderId, currentBidderId);
        if (isMounted && !fetched) {
          setError(`Bidder '${currentBidderId}' record not found.`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Backend unavailable';
        if (isMounted) {
          setError(msg);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    async function loadDynamicVerification() {
      if (!currentBidderId) return;
      try {
        const dynResult = await getDynamicVerification(currentBidderId);
        if (isMounted && dynResult) {
          setDynamicVerification(dynResult);
        }
      } catch (err: unknown) {
        console.warn(`Dynamic verification fallback triggered for '${currentBidderId}':`, err);
      }
    }

    loadBidderDossier();
    loadDynamicVerification();

    return () => {
      isMounted = false;
    };
  }, [currentTenderId, currentBidderId, fetchBidderById]);

  // State for Decision Modal & Document Collapsibles
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const toggleDocExpand = (id: string) => {
    setExpandedDocId((prev) => (prev === id ? null : id));
  };

  // Loading state while fetching dossier
  if (loading && !bidder) {
    return (
      <div className="card-base p-12 text-center bg-white border border-appBorder rounded-2xl max-w-xl mx-auto space-y-4 my-12 shadow-md animate-in fade-in">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-primary flex items-center justify-center mx-auto">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="text-lg font-bold text-navy-900">{t('loading_dossier', 'Loading Bidder Dossier...')}</h2>
        <p className="text-xs text-content-muted">
          {t('loading_dossier_desc', 'Retrieving AI risk evaluation, statutory ground truth checks, and compliance scores from backend.')}
        </p>
      </div>
    );
  }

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

  const getRequirementLabel = (code: string) => {
    switch (code) {
      case 'GST':
        return 'GST Registration';
      case 'PAN':
        return 'PAN Identification';
      case 'UDYAM':
        return 'Udyam/MSME Registration';
      case 'OEM_AUTH':
        return 'OEM Authorization Letter';
      case 'TURNOVER':
        return 'Minimum Annual Turnover';
      case 'EXPERIENCE':
        return 'Relevant Experience Criteria';
      default:
        return code.replace(/_/g, ' ');
    }
  };

  const getDiscrepancyTitle = (type: string) => {
    switch (type) {
      case 'OEM_AUTH':
        return 'Mandatory OEM Authorization Missing';
      case 'TURNOVER':
        return 'Annual Turnover Deficit';
      case 'EXPERIENCE':
        return 'Experience Criteria Deficit';
      case 'GST':
        return 'GST Statutory Deficit / Suspended';
      case 'UDYAM':
        return 'MSME / Udyam Certificate Deficit';
      case 'LOW_OCR_CONFIDENCE':
        return 'Low OCR Extraction Confidence';
      case 'NAME_MISMATCH':
        return 'Corporate Name Mismatch';
      case 'ADDRESS_MISMATCH':
        return 'Registered Address Mismatch';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  const getRecommendedAction = (type: string) => {
    switch (type) {
      case 'OEM_AUTH':
        return 'Require valid OEM Authorization letter before qualification.';
      case 'TURNOVER':
        return 'Verify financial turnover statements and CA certificate.';
      case 'EXPERIENCE':
        return 'Verify past project completion certificates and client references.';
      case 'GST':
        return 'Request clarification on GST active filing status.';
      case 'LOW_OCR_CONFIDENCE':
        return 'Conduct manual officer inspection of uploaded certificate.';
      default:
        return 'Review submitted documentation against tender requirements.';
    }
  };

  // Source of truth: Use dynamic verification when available, with fallback to stored bidder dossier
  const displayedRiskScore = dynamicVerification ? dynamicVerification.overallRiskScore : bidder.riskAnalysis.overallScore;
  const displayedRiskLevel = dynamicVerification ? dynamicVerification.riskLevel : bidder.riskLevel;
  const displayedComplianceScore = dynamicVerification ? dynamicVerification.complianceScore : bidder.complianceScore;
  const displayedIssuesCount = dynamicVerification ? dynamicVerification.issues.length : bidder.issuesCount;

  // Accurate, evidence-grounded risk explanation
  const displayedExplanation = (() => {
    if (dynamicVerification) {
      const issueCount = dynamicVerification.issues.length;
      const compScore = dynamicVerification.complianceScore;
      const passed = dynamicVerification.mandatoryRequirementsPassed;
      const total = dynamicVerification.mandatoryRequirementsTotal;
      const reqText = passed === total
        ? `All ${total} mandatory requirements passed, resulting in ${compScore}% mandatory requirement compliance.`
        : `${passed} of ${total} mandatory requirements passed (${compScore}% mandatory requirement compliance).`;

      if (issueCount === 0 && compScore === 100) {
        return `Dynamic assessment: All ${total} mandatory tender requirements passed with 100% compliance. Zero verification discrepancies or document deficits detected across statutory registries. This assessment is decision support; the Procurement Officer remains the final decision-maker.`;
      }

      // Format individual issue findings
      const findingTexts = dynamicVerification.issues.map((i) => {
        let desc = i.description.trim();
        if (!desc.endsWith('.')) desc += '.';
        return desc;
      }).join(' ');

      const findingLabel = issueCount === 1 ? '1 verification finding detected' : `${issueCount} verification findings detected`;

      return `Dynamic assessment: ${findingLabel}. ${findingTexts} ${reqText} This assessment is decision support; the Procurement Officer remains the final decision-maker.`;
    }

    // Fallback when dynamic verification is not yet loaded or offline
    const fallbackIssues = bidder.discrepancies || [];
    const totalChecks = Object.values(bidder.checks || {}).length || 6;
    const compScore = bidder.complianceScore;

    if (fallbackIssues.length === 0 && compScore === 100) {
      return `Statutory assessment: All ${totalChecks} mandatory tender requirements verified with 100% compliance. Zero discrepancies detected. This assessment is decision support; the Procurement Officer remains the final decision-maker.`;
    }

    if (fallbackIssues.length > 0) {
      const findingTexts = fallbackIssues.map((d) => {
        let text = (d.aiAssessment || d.title || '').trim();
        if (text && !text.endsWith('.')) text += '.';
        return text;
      }).filter(Boolean).join(' ');

      const findingLabel = fallbackIssues.length === 1 ? '1 verification finding recorded' : `${fallbackIssues.length} verification findings recorded`;
      return `Assessment: ${findingLabel}. ${findingTexts} Compliance evaluated at ${compScore}%. This assessment is decision support; the Procurement Officer remains the final decision-maker.`;
    }

    return `Evaluation based on submitted tender documentation with ${compScore}% compliance. This assessment is decision support; the Procurement Officer remains the final decision-maker.`;
  })();



  // 5 Pillars Breakdown mapping
  const fivePillarEntries = dynamicVerification
    ? [
        {
          key: 'identityRisk',
          label: t('pillar_identity', 'Corporate Identity Risk'),
          score: dynamicVerification.fivePillars.corporateIdentityScore,
          level: (dynamicVerification.fivePillars.corporateIdentityScore >= 90 ? 'LOW' : dynamicVerification.fivePillars.corporateIdentityScore >= 70 ? 'MEDIUM' : 'HIGH') as RiskLevel,
          finding: dynamicVerification.issues.find((i) => ['GST', 'PAN', 'NAME_MISMATCH'].includes(i.issue_type))?.description || 'Statutory corporate identity, GSTIN, PAN, and registry verified.',
          impact: 'Direct statutory baseline.',
        },
        {
          key: 'documentRisk',
          label: t('pillar_document', 'Document Integrity Risk'),
          score: dynamicVerification.fivePillars.documentIntegrityScore,
          level: (dynamicVerification.fivePillars.documentIntegrityScore >= 90 ? 'LOW' : dynamicVerification.fivePillars.documentIntegrityScore >= 70 ? 'MEDIUM' : 'HIGH') as RiskLevel,
          finding: dynamicVerification.issues.find((i) => ['LOW_OCR_CONFIDENCE', 'OEM_AUTH', 'UDYAM'].includes(i.issue_type))?.description || 'All required tender documents uploaded with valid hashes.',
          impact: 'Evidentiary authenticity.',
        },
        {
          key: 'financialRisk',
          label: t('pillar_financial', 'Financial Solvency Risk'),
          score: dynamicVerification.fivePillars.financialSolvencyScore,
          level: (dynamicVerification.fivePillars.financialSolvencyScore >= 90 ? 'LOW' : dynamicVerification.fivePillars.financialSolvencyScore >= 70 ? 'MEDIUM' : 'HIGH') as RiskLevel,
          finding: dynamicVerification.issues.find((i) => i.issue_type === 'TURNOVER')?.description || 'Annual turnover meets or exceeds mandatory tender threshold.',
          impact: 'Capacity to deliver contract.',
        },
        {
          key: 'eligibilityRisk',
          label: t('pillar_eligibility', 'Statutory Eligibility Risk'),
          score: dynamicVerification.fivePillars.statutoryEligibilityScore,
          level: (dynamicVerification.fivePillars.statutoryEligibilityScore >= 90 ? 'LOW' : dynamicVerification.fivePillars.statutoryEligibilityScore >= 70 ? 'MEDIUM' : 'HIGH') as RiskLevel,
          finding: dynamicVerification.issues.find((i) => ['GST', 'UDYAM'].includes(i.issue_type))?.description || 'Active GST status, PAN linkage, and MSME eligibility verified.',
          impact: 'Regulatory eligibility.',
        },
        {
          key: 'tenderComplianceRisk',
          label: t('pillar_technical', 'Tender Compliance Risk'),
          score: dynamicVerification.fivePillars.tenderComplianceScore,
          level: (dynamicVerification.fivePillars.tenderComplianceScore >= 90 ? 'LOW' : dynamicVerification.fivePillars.tenderComplianceScore >= 70 ? 'MEDIUM' : 'HIGH') as RiskLevel,
          finding: dynamicVerification.issues.find((i) => ['OEM_AUTH', 'EXPERIENCE'].includes(i.issue_type))?.description || 'OEM authorization and past experience criteria fully verified.',
          impact: 'Tender technical clauses.',
        },
      ]
    : Object.entries(bidder.riskAnalysis.categories).map(([key, category]) => ({
        key,
        label: getPillarLabel(key),
        score: category.score,
        level: category.level,
        finding: category.finding,
        impact: category.impact,
      }));

  // Statutory Ground Truth Items
  const primaryCheckItems = Object.values(bidder.checks).slice(0, 6);
  const statutoryCheckItems = dynamicVerification?.verificationResults && dynamicVerification.verificationResults.length > 0
    ? dynamicVerification.verificationResults.map((vr) => ({
        key: vr.requirement_code,
        label: getRequirementLabel(vr.requirement_code),
        status: (vr.result === 'PASS' ? 'VERIFIED' : (vr.result === 'FAIL' || vr.result === 'MISSING') ? 'FAILED' : 'NEEDS_REVIEW') as ComplianceStatusType,
        notes: vr.explanation,
        source: vr.verification_source.replace(/_/g, ' '),
        submittedValue: vr.submitted_value,
        verifiedValue: vr.verified_value,
      }))
    : primaryCheckItems.map((c) => ({
        key: c.key,
        label: c.label,
        status: c.status,
        notes: c.notes,
        source: c.source,
        submittedValue: null,
        verifiedValue: null,
      }));

  // Flagged Discrepancies
  const displayedDiscrepancies = dynamicVerification?.issues
    ? dynamicVerification.issues.map((iss, idx) => ({
        id: `dyn-issue-${idx}`,
        title: getDiscrepancyTitle(iss.issue_type),
        severity: iss.severity,
        aiAssessment: iss.description,
        recommendedAction: getRecommendedAction(iss.issue_type),
      }))
    : bidder.discrepancies.map((d) => ({
        id: d.id,
        title: d.title,
        severity: d.severity,
        aiAssessment: d.aiAssessment,
        recommendedAction: d.recommendedAction,
      }));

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
                {dynamicVerification && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-emerald-600" />
                    Live Dynamic Engine
                  </span>
                )}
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

      {error && (
        <div className="p-3.5 text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Notice: Backend service offline ({error}). Displaying local verification dossier.</span>
        </div>
      )}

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
                  {displayedRiskScore}
                  <span className="text-base font-normal text-slate-400">/100</span>
                </div>
                <RiskBadge level={displayedRiskLevel} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 min-w-[150px]">
                <span className="text-slate-500 block">{t('col_compliance_score', 'Compliance Rate')}</span>
                <strong className="text-navy-900 font-mono text-base block">{displayedComplianceScore}%</strong>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 min-w-[150px]">
                <span className="text-slate-500 block">{t('col_issues', 'Flagged Issues')}</span>
                <strong className={`font-mono text-base block ${displayedIssuesCount > 0 ? 'text-danger' : 'text-success'}`}>
                  {displayedIssuesCount} {displayedIssuesCount === 1 ? 'Deficit' : 'Deficits'}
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
                onClick={() => openAssistant(`Explain in detail why ${bidder.companyName} received a risk score of ${displayedRiskScore}`)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <span>Deep Query with Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 text-xs sm:text-[13px] text-navy-950 leading-relaxed font-normal">
              {displayedExplanation}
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
              {fivePillarEntries.map((category) => {
                return (
                  <div
                    key={category.key}
                    className="p-3.5 rounded-xl border border-appBorder hover:border-slate-300 transition-colors bg-slate-50/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy-900">{category.label}</span>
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
              {statutoryCheckItems.map((check) => {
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
        {displayedDiscrepancies.length > 0 && (
          <div className="card-base p-6 bg-red-50/40 border border-red-200 rounded-2xl shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-danger font-bold text-sm">
              <BadgeAlert className="w-5 h-5" />
              <span>{t('flagged_discrepancies', 'Flagged Discrepancies & Clause Deviations')}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedDiscrepancies.map((d) => (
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

        {/* 4. Submitted Verification Documents & OCR Analysis */}
        <div className="card-base p-6 bg-white border border-appBorder rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-appBorder">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <h2 className="text-sm sm:text-base font-bold text-navy-900">
                  {t('submitted_docs_title', 'Submitted Verification Documents & OCR Analysis')}
                </h2>
              </div>
              <p className="text-[11px] text-content-muted mt-0.5">
                {t('submitted_docs_desc', 'Ingested tender documents with extracted metadata, confidence scores, and verification steps.')}
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {bidder.documents?.length || 0} {bidder.documents?.length === 1 ? 'Document' : 'Documents'}
              </span>
            </div>
          </div>

          {(!bidder.documents || bidder.documents.length === 0) ? (
            <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl space-y-2">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No verification documents on record</p>
              <p className="text-[11px] text-slate-500">This bidder has no pre-ingested digital document attachments in the repository.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {bidder.documents.map((doc) => {
                const isExpanded = expandedDocId === doc.id;
                const fieldCount = doc.extractedFields?.length || 0;

                return (
                  <div
                    key={doc.id}
                    className="border border-appBorder rounded-xl overflow-hidden bg-white hover:border-slate-300 transition-all shadow-2xs"
                  >
                    {/* Document Header Bar */}
                    <div
                      onClick={() => toggleDocExpand(doc.id)}
                      className="p-4 bg-slate-50/60 hover:bg-slate-100/60 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3 select-none transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50 text-primary border border-blue-100 shrink-0 mt-0.5 sm:mt-0">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-bold text-navy-900">
                              {doc.title || doc.documentType}
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                              {doc.documentType}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                            <span className="font-mono text-slate-600">{doc.fileName}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {doc.uploadDate}
                            </span>
                            {doc.fileSize && (
                              <>
                                <span>•</span>
                                <span>{doc.fileSize}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 self-end md:self-auto shrink-0">
                        <ComplianceStatusBadge status={doc.verificationStatus} size="sm" />
                        
                        {fieldCount > 0 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-primary border border-blue-200 flex items-center gap-1">
                            <ScanText className="w-3 h-3" />
                            {fieldCount} {fieldCount === 1 ? 'OCR Field' : 'OCR Fields'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">
                            0 OCR Fields
                          </span>
                        )}

                        <div className="p-1 rounded text-slate-400 hover:text-navy-900 transition-colors">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Document Detail Body */}
                    {isExpanded && (
                      <div className="p-4 border-t border-appBorder bg-white space-y-4 animate-in slide-in-from-top-1 duration-150">
                        {/* Extracted Fields Table/Grid */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                              <ScanText className="w-3.5 h-3.5 text-primary" />
                              Extracted OCR Key-Value Fields
                            </span>
                            <span className="text-[10px] text-slate-400">Confidence Model: 95%+</span>
                          </div>

                          {fieldCount > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {doc.extractedFields.map((field, fIdx) => (
                                <div
                                  key={fIdx}
                                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1 text-xs"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-600 uppercase text-[10px] tracking-wider">
                                      {field.fieldName.replace(/_/g, ' ')}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      {field.confidenceScore}% conf
                                    </span>
                                  </div>
                                  <div className="font-mono font-bold text-navy-950 text-xs sm:text-sm truncate">
                                    {field.extractedValue || 'N/A'}
                                  </div>
                                  {field.sourceExcerpt && (
                                    <div className="text-[10px] text-slate-500 italic truncate pt-0.5 border-t border-slate-200/60">
                                      Evidence: {field.sourceExcerpt}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                              No automated key-value fields were extracted from this attachment. It is stored as standard evidentiary documentation for manual officer review.
                            </div>
                          )}
                        </div>

                        {/* Verification Steps Audit Trail */}
                        {doc.verificationSteps && doc.verificationSteps.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-slate-100">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                              Automated Ingestion & Verification Steps
                            </span>
                            <div className="flex items-center gap-3 flex-wrap text-xs">
                              {doc.verificationSteps.map((step, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] border border-slate-200"
                                >
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>{typeof step === 'string' ? step : (step.title || step.description || 'Step Completed')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 5. Bottom Action Card linking to Decision Popup */}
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
