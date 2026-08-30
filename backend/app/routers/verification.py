from fastapi import APIRouter, HTTPException
from ..models.schemas import BidderVerificationRequest, BidderVerificationResponse
from ..services.compliance_service import verify_bidder
from ..services.dynamic_verification_service import verify_bid

router = APIRouter(prefix="/api/verification", tags=["verification"])

@router.post("/bidder", response_model=BidderVerificationResponse)
def verify(request: BidderVerificationRequest):
    """Preserves legacy verification response format for backward compatibility."""
    return verify_bidder(request)

@router.post("/bid/{bid_id}/recalculate")
@router.get("/bid/{bid_id}")
def recalculate_bid_verification(bid_id: str):
    """
    Dynamically recalculates all verification rules, compliance score,
    5-pillar risk scores, and discrepancies directly from stored evidence.
    """
    try:
        return verify_bid(bid_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dynamic verification failed: {str(e)}")
