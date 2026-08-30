"""
FastAPI Router for Tenders and Bidders - ProcureAI Backend.

This module exposes the following endpoints:
1. GET /api/tenders : Returns all tenders.
2. GET /api/tenders/{tender_id} : Returns a specific tender by its ID.
3. GET /api/tenders/{tender_id}/bidders : Returns all bidders for a given tender.
4. GET /api/bidders/{bidder_id} : Returns full details of a specific bidder.

All endpoints return JSON responses structured to match the frontend TypeScript types.
"""

from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException

from ..db import (
    get_all_tenders,
    get_tender_by_id,
    get_bidders_by_tender_id,
    get_bidder_by_id,
)

# Router instance for tender and bidder queries
router = APIRouter(tags=["tenders", "bidders"])


@router.get("/api/tenders", response_model=List[Dict[str, Any]])
def list_tenders():
    """
    Retrieve all published and active tenders in the system.
    Returns a list of tender summaries matching the frontend Tender type.
    """
    try:
        return get_all_tenders()
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch tenders from database: {exc}"
        ) from exc


@router.get("/api/tenders/{tender_id}", response_model=Dict[str, Any])
def get_tender(tender_id: str):
    """
    Retrieve full details for a single tender by its unique ID (e.g., 'tender-01').
    Returns 404 if the tender does not exist.
    """
    tender = get_tender_by_id(tender_id)
    if not tender:
        raise HTTPException(
            status_code=404,
            detail=f"Tender with ID '{tender_id}' was not found."
        )
    return tender


@router.get("/api/tenders/{tender_id}/bidders", response_model=List[Dict[str, Any]])
def list_tender_bidders(tender_id: str):
    """
    Retrieve all participating bidders for a specific tender, including their
    compliance scores, verification checks, uploaded documents, and flagged discrepancies.
    Returns 404 if the tender ID is not found.
    """
    # Verify that the tender exists first
    tender = get_tender_by_id(tender_id)
    if not tender:
        raise HTTPException(
            status_code=404,
            detail=f"Tender with ID '{tender_id}' was not found."
        )

    return get_bidders_by_tender_id(tender_id)


@router.get("/api/bidders/{bidder_id}", response_model=Dict[str, Any])
def get_bidder(bidder_id: str):
    """
    Retrieve a specific bidder by ID (e.g., 'bidder-01'), including all compliance checks,
    documents, extracted fields, discrepancies, and AI recommendations.
    Returns 404 if the bidder is not found.
    """
    bidder = get_bidder_by_id(bidder_id)
    if not bidder:
        raise HTTPException(
            status_code=404,
            detail=f"Bidder with ID '{bidder_id}' was not found."
        )
    return bidder
