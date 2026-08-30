"""
FastAPI Router for Bid Decisions and Audit Trails - ProcureAI Backend.

Exposes:
- POST /api/bids/{bid_id}/decision : Persists officer qualification/disqualification decision
- GET /api/bids/{bid_id}/audit : Retrieves immutable audit history for a bid
"""

from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException

from ..models.schemas import DecisionRequest, DecisionResponse, AuditLogItem
from ..db import save_officer_decision, get_bid_audit_logs

router = APIRouter(tags=["bids", "audit"])


@router.post("/api/bids/{bid_id}/decision", response_model=DecisionResponse)
@router.post("/api/bidders/{bid_id}/decision", response_model=DecisionResponse)
def record_decision(bid_id: str, request: DecisionRequest):
    """
    Persist an officer's statutory qualification or disqualification decision to SQLite.
    Creates an immutable audit_logs record and updates officer_decisions.
    """
    try:
        justification = request.justification or request.notes or ""
        return save_officer_decision(
            bid_id=bid_id,
            decision=request.decision,
            justification=justification,
            officer_id=request.officer_id,
            officer_name=request.officer_name,
            officer_department=request.officer_department,
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to record officer decision: {str(e)}")


@router.get("/api/bids/{bid_id}/audit", response_model=List[AuditLogItem])
@router.get("/api/bidders/{bid_id}/audit", response_model=List[AuditLogItem])
def get_audit_trail(bid_id: str):
    """
    Retrieve the chronological audit history for a given bid ID (alias or canonical).
    """
    try:
        return get_bid_audit_logs(bid_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve audit trail: {str(e)}")
