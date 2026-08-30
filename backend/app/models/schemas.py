from typing import Any, Literal
from pydantic import BaseModel, Field


class ExtractedField(BaseModel):
    fieldName: str
    extractedValue: str
    expectedValue: str | None = None
    isMatched: bool = True
    confidenceScore: float = Field(ge=0, le=100)
    sourceExcerpt: str = ""


class VerificationResult(BaseModel):
    status: Literal["VERIFIED", "NEEDS_REVIEW", "FAILED", "PENDING", "PROCESSING"]
    score: float = Field(ge=0, le=100)
    notes: str
    source: str
    verifiedAt: str


class ComplianceCheck(BaseModel):
    key: str
    label: str
    status: Literal["VERIFIED", "NEEDS_REVIEW", "FAILED", "PENDING", "PROCESSING"]
    score: float = Field(ge=0, le=100)
    notes: str
    source: str
    verifiedAt: str
    required: bool = True


class DocumentAnalysis(BaseModel):
    documentId: str
    fileName: str
    documentType: str
    text: str
    extractedFields: list[ExtractedField]
    confidenceScore: float
    checks: list[ComplianceCheck]


class BidderVerificationRequest(BaseModel):
    bidderName: str
    tenderRequirements: list[dict[str, Any]] = []
    extractedDocuments: list[dict[str, Any]] = []
    governmentRecords: dict[str, Any] = {}


class BidderVerificationResponse(BaseModel):
    complianceScore: float
    riskLevel: Literal["LOW", "MEDIUM", "HIGH"]
    checks: list[ComplianceCheck]
    discrepancies: list[dict[str, Any]]
    missingDocuments: list[str]
    recommendation: dict[str, Any]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class AssistantRequest(BaseModel):
    messages: list[ChatMessage]
    context: dict[str, Any] = {}


class AssistantResponse(BaseModel):
    content: str
    model: str


class DecisionRequest(BaseModel):
    decision: Literal["QUALIFIED", "DISQUALIFIED", "CLARIFICATION_REQUESTED", "VERIFIED"]
    officer_id: str | None = None
    officer_name: str | None = None
    officer_department: str | None = None
    justification: str | None = ""
    notes: str | None = ""


class DecisionResponse(BaseModel):
    bidId: str
    canonicalBidId: str
    tenderId: str
    canonicalTenderId: str
    decision: str
    justification: str
    officerId: str
    officerName: str
    decisionTime: str
    decisionId: int
    auditLogId: int
    status: str = "SUCCESS"


class AuditLogItem(BaseModel):
    logId: int
    bidId: str
    canonicalBidId: str
    actorRole: str
    action: str
    actionTime: str
    details: dict[str, Any]

