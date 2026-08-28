export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  isError?: boolean;
  modelUsed?: string;
}

export interface AssistantContextPayload {
  officerName: string;
  officerDesignation: string;
  department: string;
  employeeId: string;
  currentRoute: string;
  tenderId?: string;
  gemTenderNo?: string;
  tenderTitle?: string;
  tenderEstimatedValue?: string;
  bidderId?: string;
  bidderName?: string;
  complianceScore?: number;
  riskLevel?: string;
  decisionStatus?: string;
  missingDocuments?: string[];
  discrepancies?: Array<{
    title: string;
    description: string;
    severity: string;
    clauseNumber: string;
  }>;
  language?: string;
}

export interface ChatRequestPayload {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: AssistantContextPayload;
}

export interface ChatResponsePayload {
  content: string;
  model?: string;
  error?: string;
}
