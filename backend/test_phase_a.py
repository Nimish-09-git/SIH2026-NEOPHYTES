"""
Direct unit test for ProcureAI Phase A SQLite persistence and routers.
Does not require external testing packages.
"""

from app.db import (
    init_db,
    get_all_tenders,
    get_tender_by_id,
    get_bidders_by_tender_id,
    get_bidder_by_id,
    get_audit_logs,
    DB_PATH
)
from app.routers.tenders import list_tenders, get_tender, list_tender_bidders, get_bidder
from app.routers.health import health
from app.routers.verification import verify
from app.routers.assistant import chat
from app.models.schemas import BidderVerificationRequest, AssistantRequest, ChatMessage
from fastapi import HTTPException

def run_tests():
    print(f"=== Database Path: {DB_PATH} ===")
    
    # 1. Initialize Database
    init_db()
    print("[PASS] init_db() executed successfully.")

    # 2. Test Tenders Query
    tenders = list_tenders()
    print(f"[PASS] Found {len(tenders)} tenders in database.")
    assert len(tenders) >= 1, "Expected at least 1 tender"
    t1 = tenders[0]
    print(f"  Tender ID: {t1['id']}, gemTenderNo: {t1['gemTenderNo']}, title: {t1['title']}")
    assert "mandatoryRequirements" in t1
    assert "tenderSpecificRequirements" in t1

    # 3. Test Single Tender Fetch
    tender_obj = get_tender("tender-01")
    print(f"[PASS] get_tender('tender-01') returned: {tender_obj['title']}")
    assert tender_obj["id"] == "tender-01"

    # Test 404 on invalid tender
    try:
        get_tender("invalid-tender-xyz")
        assert False, "Should have raised HTTPException 404"
    except HTTPException as e:
        print(f"[PASS] get_tender('invalid-tender-xyz') correctly raised 404: {e.detail}")
        assert e.status_code == 404

    # 4. Test Bidders Query for Tender
    bidders = list_tender_bidders("tender-01")
    print(f"[PASS] Found {len(bidders)} bidders for tender-01.")
    assert len(bidders) >= 5, f"Expected at least 5 bidders, got {len(bidders)}"

    for idx, b in enumerate(bidders, 1):
        print(f"  [{idx}] {b['id']} | {b['companyName']} | Score: {b['complianceScore']}% | Risk: {b['riskLevel']} | Decision: {b['officerDecision']}")
        assert b["panNumber"]
        assert b["gstNumber"]
        assert b["udyamNo"]
        assert isinstance(b["checks"], dict)
        assert "PAN" in b["checks"]
        assert "GST" in b["checks"]
        assert "riskAnalysis" in b
        assert "aiRecommendation" in b

    # Test 404 on invalid tender for bidders
    try:
        list_tender_bidders("nonexistent-tender")
        assert False, "Should have raised HTTPException 404"
    except HTTPException as e:
        print(f"[PASS] list_tender_bidders('nonexistent-tender') correctly raised 404: {e.detail}")
        assert e.status_code == 404

    # 5. Test Single Bidder Fetch
    b1 = get_bidder("bidder-01")
    print(f"[PASS] get_bidder('bidder-01') returned: {b1['companyName']}")
    assert b1["id"] == "bidder-01"
    assert len(b1["documents"]) >= 2
    assert len(b1["checks"]) >= 6

    b3 = get_bidder("bidder-03")
    assert len(b3["discrepancies"]) >= 1
    print(f"[PASS] Bidder 3 has {len(b3['discrepancies'])} discrepancies loaded correctly.")

    # Test 404 on invalid bidder
    try:
        get_bidder("invalid-bidder-xyz")
        assert False, "Should have raised HTTPException 404"
    except HTTPException as e:
        print(f"[PASS] get_bidder('invalid-bidder-xyz') correctly raised 404: {e.detail}")
        assert e.status_code == 404

    # 6. Test Audit Logs
    logs = get_audit_logs()
    print(f"[PASS] Found {len(logs)} audit logs in database.")
    assert len(logs) >= 8

    # 7. Test Existing Endpoints
    h_res = health()
    print(f"[PASS] Health endpoint returned: {h_res}")
    assert h_res["status"] == "ok"

    v_res = verify(BidderVerificationRequest(
        bidderName="Test Bidder",
        tenderRequirements=[],
        extractedDocuments=[],
        governmentRecords={}
    ))
    print(f"[PASS] Verification endpoint returned complianceScore: {v_res['complianceScore']}")

    c_res = chat(AssistantRequest(
        messages=[ChatMessage(role="user", content="Hello")],
        context={}
    ))
    print(f"[PASS] Assistant chat returned response from model: {c_res['model']}")

    print("\n=======================================================")
    print(">>> ALL PHASE A PERSISTENCE & ROUTER TESTS PASSED! <<<")
    print("=======================================================")

if __name__ == "__main__":
    run_tests()
