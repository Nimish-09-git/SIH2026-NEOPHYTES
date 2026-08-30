export type Department = 
  | 'GeM Central Procurement Cell'
  | 'Ministry of Electronics & IT (MeitY)'
  | 'Ministry of Railways'
  | 'Ministry of Defence (MoD)'
  | 'Ministry of Health & Family Welfare'
  | 'Ministry of Road Transport & Highways'
  | 'Department of Space';

export interface OfficerProfile {
  id: string;
  username?: string;
  name: string;
  designation: string;
  department: Department;
  employeeId: string;
  email: string;
  avatarUrl?: string;
}

export type ComplianceCheckType =
  | 'PAN'
  | 'GST'
  | 'UDYAM'
  | 'INCOME_TAX'
  | 'MCA'
  | 'EPFO'
  | 'ESIC'
  | 'OEM_AUTH'
  | 'MAKE_IN_INDIA'
  | 'BLACKLISTING'
  | 'FINANCIAL_TURNOVER'
  | 'EXPERIENCE_CRITERIA';

export type ComplianceStatusType = 
  | 'VERIFIED'
  | 'NEEDS_REVIEW'
  | 'FAILED'
  | 'PENDING'
  | 'PROCESSING';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type OfficerDecisionStatus = 
  | 'PENDING_REVIEW'
  | 'QUALIFIED'
  | 'DISQUALIFIED'
  | 'CLARIFICATION_REQUESTED';

export interface VerificationStep {
  id: number;
  title: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | 'FAILED';
  timestamp?: string;
  evidenceFound?: string;
}

export interface ExtractedField {
  fieldName: string;
  extractedValue: string;
  expectedValue?: string;
  isMatched: boolean;
  confidenceScore: number;
  sourceExcerpt: string;
}

export interface BidderDocument {
  id: string;
  title: string;
  documentType: string;
  fileName: string;
  uploadDate: string;
  fileSize: string;
  verificationStatus: ComplianceStatusType;
  extractedFields: ExtractedField[];
  aiReasonForFlag?: string;
  confidenceScore: number;
  verificationSteps: VerificationStep[];
}

export interface Discrepancy {
  id: string;
  title: string;
  category: 'NAME_MISMATCH' | 'TAX_INCONSISTENCY' | 'TURNOVER_MISMATCH' | 'AUTHORIZATION_INVALID' | 'BLACKLIST_HIT' | 'LOCAL_CONTENT_DEFICIT';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  bidderProfileValue: string;
  submittedDocValue: string;
  confidenceScore: number;
  aiAssessment: string;
  recommendedAction: string;
  sourceDocument: string;
  detectedAt: string;
  isResolved?: boolean;
}

export interface RiskCategoryDetail {
  score: number; // 0 - 100
  level: RiskLevel;
  finding: string;
  impact: string;
}

export interface RiskBreakdown {
  overallLevel: RiskLevel;
  overallScore: number; // 0 - 100 (higher = riskier)
  plainExplanation: string;
  categories: {
    identityRisk: RiskCategoryDetail;
    documentRisk: RiskCategoryDetail;
    financialRisk: RiskCategoryDetail;
    eligibilityRisk: RiskCategoryDetail;
    tenderComplianceRisk: RiskCategoryDetail;
  };
}

export interface ComplianceCheckItem {
  key: ComplianceCheckType;
  label: string;
  status: ComplianceStatusType;
  score: number;
  notes: string;
  source: string;
  verifiedAt: string;
  required: boolean;
}

export interface AIRecommendation {
  status: 'ELIGIBLE_SUBJECT_TO_REVIEW' | 'RECOMMENDED_FOR_QUALIFICATION' | 'HIGH_RISK_FLAGGED_FOR_DISQUALIFICATION' | 'INCOMPLETE_SUBMISSION_REQUIRES_CLARIFICATION';
  badgeText: string;
  summary: string;
  justification: string;
  suggestedNextStep: string;
  confidence: number;
}

export interface Bidder {
  id: string;
  tenderId: string;
  companyName: string;
  registrationNo: string;
  panNumber: string;
  gstNumber: string;
  udyamNo: string;
  complianceScore: number; // 0 - 100%
  riskLevel: RiskLevel;
  issuesCount: number;
  verificationStatus: 'COMPLETE' | 'PARTIAL' | 'PENDING';
  officerDecision: OfficerDecisionStatus;
  decisionDate?: string;
  decisionNotes?: string;
  decisionOfficer?: string;
  clarificationComments?: string;
  checks: Record<ComplianceCheckType, ComplianceCheckItem>;
  documents: BidderDocument[];
  discrepancies: Discrepancy[];
  riskAnalysis: RiskBreakdown;
  aiRecommendation: AIRecommendation;
}

export interface TenderRequirement {
  id: string;
  title: string;
  description: string;
  isMandatory: boolean;
  category: 'STATUTORY' | 'FINANCIAL' | 'TECHNICAL' | 'POLICY';
}

export interface Tender {
  id: string;
  gemTenderNo: string;
  title: string;
  department: Department;
  category: string;
  estimatedValueINR: string;
  publishDate: string;
  closingDate: string;
  status: 'ACTIVE_EVALUATION' | 'TECHNICAL_OPEN' | 'UNDER_CLARIFICATION' | 'FINANCIAL_PENDING' | 'COMPLETED';
  biddersCount: number;
  evaluatedCount: number;
  mandatoryRequirements: TenderRequirement[];
  tenderSpecificRequirements: TenderRequirement[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  tenderId?: string;
  gemTenderNo?: string;
  bidderId?: string;
  bidderName?: string;
  actorType: 'AI_SYSTEM' | 'OFFICER' | 'SYSTEM';
  actorName: string;
  actionType: 
    | 'DOCUMENT_UPLOAD'
    | 'AI_VERIFICATION_COMPLETE'
    | 'DISCREPANCY_DETECTED'
    | 'RISK_CALCULATED'
    | 'OFFICER_REVIEW'
    | 'OFFICER_QUALIFIED'
    | 'OFFICER_DISQUALIFIED'
    | 'CLARIFICATION_SENT'
    | 'AUDIT_EXPORT';
  description: string;
  severity: 'INFO' | 'WARNING' | 'ALERT' | 'SUCCESS';
  metadata?: Record<string, string>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'ALERT' | 'INFO' | 'WARNING' | 'SUCCESS';
  tenderId?: string;
  bidderId?: string;
}

export interface ComparisonMatrixOutcome {
  id: string;
  tenderId: string;
  gemTenderNo: string;
  tenderTitle: string;
  bidderId: string;
  companyName: string;
  riskScore: number;
  riskLevel: RiskLevel;
  status: 'VERIFIED' | 'DISQUALIFIED';
  decisionDate: string;
  officerName: string;
  department: Department;
  notes?: string;
}

export interface DynamicVerificationResult {
  requirement_code: string;
  submitted_value: string | null;
  verified_value: string;
  verification_source: string;
  result: 'PASS' | 'FAIL' | 'MISSING' | 'WARN';
  explanation: string;
  confidence: number;
  severity: 'INFO' | 'MEDIUM' | 'HIGH';
  mandatory: boolean;
}

export interface DynamicIssue {
  issue_type: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
}

export interface DynamicFivePillars {
  corporateIdentityScore: number;
  documentIntegrityScore: number;
  financialSolvencyScore: number;
  statutoryEligibilityScore: number;
  tenderComplianceScore: number;
}

export interface DynamicRecommendationFacts {
  summary: string;
  recommendation: string;
  confidence: number;
  keyFindings: string[];
  complianceScore: number;
  riskLevel: RiskLevel;
  mandatoryPassed: number;
  mandatoryTotal: number;
  overallRiskScore: number;
}

export interface DynamicVerificationResponse {
  bidId: string;
  canonicalBidId: string;
  tenderId: string;
  canonicalTenderId: string;
  companyName: string;
  complianceScore: number;
  riskLevel: RiskLevel;
  overallRiskScore: number;
  mandatoryRequirementsPassed: number;
  mandatoryRequirementsTotal: number;
  verificationResults: DynamicVerificationResult[];
  issues: DynamicIssue[];
  fivePillars: DynamicFivePillars;
  riskExplanation: string;
  recommendationFacts: DynamicRecommendationFacts;
}

