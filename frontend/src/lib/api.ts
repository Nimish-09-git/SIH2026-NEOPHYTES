/**
 * Typed API Client for ProcureAI GeM Bid Compliance Verification Platform.
 * Communicates with the FastAPI backend endpoints with fallback-safe error handling.
 */

import { Bidder, Tender, DynamicVerificationResponse } from '../types';

// Configurable backend URL with local fallback
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

/**
 * Fetch all bidders for a specific tender from the backend API.
 * Calls: GET /api/tenders/{tenderId}/bidders
 */
export async function getTenderBidders(tenderId: string): Promise<Bidder[]> {
  const url = `${API_BASE_URL}/api/tenders/${encodeURIComponent(tenderId)}/bidders`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: Bidder[] = await response.json();
  return data;
}

/**
 * Fetch all tenders from the backend API.
 * Calls: GET /api/tenders
 */
export async function getTenders(): Promise<Tender[]> {
  const url = `${API_BASE_URL}/api/tenders`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: Tender[] = await response.json();
  return data;
}

/**
 * Fetch a single tender by its ID.
 * Calls: GET /api/tenders/{tenderId}
 */
export async function getTenderById(tenderId: string): Promise<Tender> {
  const url = `${API_BASE_URL}/api/tenders/${encodeURIComponent(tenderId)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: Tender = await response.json();
  return data;
}

/**
 * Fetch a single bidder by its ID.
 * Calls: GET /api/bidders/{bidderId}
 */
export async function getBidderById(bidderId: string): Promise<Bidder> {
  const url = `${API_BASE_URL}/api/bidders/${encodeURIComponent(bidderId)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: Bidder = await response.json();
  return data;
}

/**
 * Fetch dynamic verification results for a bidder calculated from live evidence.
 * Calls: GET /api/verification/bid/{bidderId}
 */
export async function getDynamicVerification(bidderId: string): Promise<DynamicVerificationResponse> {
  const url = `${API_BASE_URL}/api/verification/bid/${encodeURIComponent(bidderId)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: DynamicVerificationResponse = await response.json();
  return data;
}

export interface BidDecisionPayload {
  decision: 'QUALIFIED' | 'DISQUALIFIED' | 'CLARIFICATION_REQUESTED' | 'VERIFIED';
  officer_id?: string;
  officer_name?: string;
  officer_department?: string;
  justification?: string;
  notes?: string;
}

export interface BidDecisionResponse {
  bidId: string;
  canonicalBidId: string;
  tenderId: string;
  canonicalTenderId: string;
  decision: string;
  justification: string;
  officerId: string;
  officerName: string;
  decisionTime: string;
  decisionId: number;
  auditLogId: number;
  status: string;
}

export interface BidAuditLogItem {
  logId: number;
  bidId: string;
  canonicalBidId: string;
  actorRole: string;
  action: string;
  actionTime: string;
  details: Record<string, any>;
}

/**
 * Persist an officer evaluation decision to the backend SQLite database.
 * Calls: POST /api/bids/{bidderId}/decision
 */
export async function recordBidDecision(
  bidderId: string,
  payload: BidDecisionPayload
): Promise<BidDecisionResponse> {
  const url = `${API_BASE_URL}/api/bids/${encodeURIComponent(bidderId)}/decision`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: BidDecisionResponse = await response.json();
  return data;
}

/**
 * Retrieve immutable audit logs for a specific bid from the backend.
 * Calls: GET /api/bids/{bidderId}/audit
 */
export async function getBidAuditLogs(bidderId: string): Promise<BidAuditLogItem[]> {
  const url = `${API_BASE_URL}/api/bids/${encodeURIComponent(bidderId)}/audit`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(message);
  }

  const data: BidAuditLogItem[] = await response.json();
  return data;
}



