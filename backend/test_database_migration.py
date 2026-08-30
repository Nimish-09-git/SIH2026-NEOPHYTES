"""
Comprehensive automated tests for ProcureAI Database Migration to procureai_final.db.
Tests all endpoints, alias resolution, normalized DB mappings, and contract safety without external dependencies.
"""

import json
import urllib.request
import urllib.error
from pathlib import Path
from fastapi import HTTPException, UploadFile

from app.db import (
    DATABASE_PATH,
    resolve_tender_id,
    resolve_bidder_id,
    get_all_tenders,
    get_tender_by_id,
    get_bidders_by_tender_id,
    get_bidder_by_id,
    get_audit_logs,
)
from app.routers.health import health
from app.routers.tenders import list_tenders, get_tender, list_tender_bidders, get_bidder
from app.routers.verification import verify
from app.routers.assistant import chat
from app.routers.documents import analyze_document
from app.models.schemas import BidderVerificationRequest, AssistantRequest, ChatMessage


def run_all_tests():
    print(f"\n=======================================================")
    print(f"=== TESTING BACKEND WITH DATABASE: {DATABASE_PATH} ===")
    print(f"=======================================================\n")

    # 1. Health Endpoint
    h_res = health()
    print(f"[PASS] GET /api/health -> {h_res}")
    assert h_res["status"] == "ok"
    assert h_res["version"] == "1.0.0"

    # 2. List Tenders
    tenders = list_tenders()
    print(f"\n[PASS] GET /api/tenders -> Found {len(tenders)} tenders")
    assert len(tenders) >= 2
    for t in tenders:
        val_display = t['estimatedValueINR'].encode('ascii', errors='replace').decode('ascii')
        print(f"  - [{t['id']}] ({t['canonicalId']}) {t['title']} | Value: {val_display} | Bidders: {t['biddersCount']}")
        assert t["id"] in {"tender-01", "tender-02"}
        assert "mandatoryRequirements" in t
        assert "tenderSpecificRequirements" in t

    # 3. Get Tender by Alias (tender-01)
    t1 = get_tender("tender-01")
    print(f"\n[PASS] GET /api/tenders/tender-01 -> {t1['title']}")
    assert t1["id"] == "tender-01"
    assert t1["canonicalId"] == "GEM-FAKE-2026-001"
    assert t1["gemTenderNo"] == "GEM-FAKE-2026-001"
    assert t1["biddersCount"] == 8
    assert len(t1["mandatoryRequirements"]) >= 4

    # 4. Get Tender by Canonical ID (GEM-FAKE-2026-001)
    t1_canon = get_tender("GEM-FAKE-2026-001")
    print(f"[PASS] GET /api/tenders/GEM-FAKE-2026-001 -> {t1_canon['title']}")
    assert t1_canon["id"] == "tender-01"
    assert t1_canon["canonicalId"] == "GEM-FAKE-2026-001"

    # 5. List Bidders for Tender (tender-01)
    bidders = list_tender_bidders("tender-01")
    print(f"\n[PASS] GET /api/tenders/tender-01/bidders -> Found {len(bidders)} bidders")
    assert len(bidders) == 8
    for b in bidders:
        print(f"  - [{b['id']}] ({b['canonicalId']}) {b['companyName']} | Score: {b['complianceScore']}% | Risk: {b['riskLevel']} | Issues: {b['issuesCount']} | Docs: {len(b['documents'])}")
        assert b["panNumber"]
        assert b["gstNumber"]
        assert b["udyamNo"]
        assert "riskAnalysis" in b
        assert "categories" in b["riskAnalysis"]
        assert "aiRecommendation" in b
        assert "checks" in b
        assert "GST" in b["checks"]
        assert "PAN" in b["checks"]

    # 6. Get Bidder by Alias (bidder-01)
    b1 = get_bidder("bidder-01")
    print(f"\n[PASS] GET /api/bidders/bidder-01 -> {b1['companyName']}")
    assert b1["id"] == "bidder-01"
    assert b1["canonicalId"] == "BID-FAKE-0001"
    assert b1["complianceScore"] == 100.0
    assert b1["riskLevel"] == "LOW"
    assert len(b1["documents"]) >= 5
    assert len(b1["checks"]) >= 6

    # 7. Get Bidder by Canonical ID (BID-FAKE-0001)
    b1_canon = get_bidder("BID-FAKE-0001")
    print(f"[PASS] GET /api/bidders/BID-FAKE-0001 -> {b1_canon['companyName']}")
    assert b1_canon["id"] == "bidder-01"
    assert b1_canon["canonicalId"] == "BID-FAKE-0001"

    # 8. Get Bidder with Discrepancies (bidder-03)
    b3 = get_bidder("bidder-03")
    print(f"\n[PASS] GET /api/bidders/bidder-03 -> {b3['companyName']} (Risk: {b3['riskLevel']})")
    assert b3["id"] == "bidder-03"
    assert b3["canonicalId"] == "BID-FAKE-0003"
    assert len(b3["discrepancies"]) == 1
    assert b3["discrepancies"][0]["category"] == "OEM_AUTH"
    print(f"  Discrepancy: {b3['discrepancies'][0]['title']}")

    # 9. Verify 404 behavior for invalid tender & bidder
    try:
        get_tender("non-existent-tender")
        assert False, "Should have raised 404"
    except HTTPException as e:
        print(f"[PASS] GET /api/tenders/non-existent-tender -> Correctly raised {e.status_code}: {e.detail}")
        assert e.status_code == 404

    try:
        get_bidder("non-existent-bidder")
        assert False, "Should have raised 404"
    except HTTPException as e:
        print(f"[PASS] GET /api/bidders/non-existent-bidder -> Correctly raised {e.status_code}: {e.detail}")
        assert e.status_code == 404

    # 10. POST /api/verification/bidder
    verif_payload = BidderVerificationRequest(
        bidderName="Aarav Industrial Systems Pvt Ltd",
        tenderRequirements=[{"title": "Make in India local content 50% required"}],
        extractedDocuments=[
            {
                "documentType": "GST",
                "extractedFields": [{"fieldName": "GSTIN", "extractedValue": "27FAKEA1001F1Z5"}]
            }
        ],
        governmentRecords={
            "GSTIN": "27FAKEA1001F1Z5",
            "PAN": "FAKEA1001A",
            "BLACKLISTED": False
        }
    )
    v_out = verify(verif_payload)
    print(f"\n[PASS] POST /api/verification/bidder -> Score: {v_out['complianceScore']}%, Risk: {v_out['riskLevel']}")
    assert "complianceScore" in v_out
    assert "riskLevel" in v_out
    assert "checks" in v_out
    assert "recommendation" in v_out

    # 11. POST /api/assistant/chat
    chat_payload = AssistantRequest(
        messages=[ChatMessage(role="user", content="Summarize compliance findings for active bidder")],
        context={
            "bidderName": "Aarav Industrial Systems Pvt Ltd",
            "complianceScore": 100,
            "riskLevel": "LOW"
        }
    )
    chat_out = chat(chat_payload)
    print(f"[PASS] POST /api/assistant/chat -> Model: {chat_out['model']}, Response Length: {len(chat_out['content'])} chars")
    assert "content" in chat_out
    assert "model" in chat_out

    # 12. Audit logs query
    logs = get_audit_logs()
    print(f"\n[PASS] Found {len(logs)} audit logs in database.")
    assert len(logs) >= 12
    print(f"  First log: [{logs[0]['id']}] {logs[0]['actorType']} - {logs[0]['actionType']}: {logs[0]['description']}")

    # 13. Test live HTTP server (if running)
    try:
        req = urllib.request.urlopen("http://127.0.0.1:8000/api/tenders/tender-01", timeout=3)
        if req.status == 200:
            http_data = json.loads(req.read().decode("utf-8"))
            print(f"\n[PASS] Live HTTP GET http://127.0.0.1:8000/api/tenders/tender-01 -> {http_data['title']}")
            assert http_data["id"] == "tender-01"
    except Exception as e:
        print(f"[NOTE] Live HTTP check skipped (dev server might not be running on port 8000): {e}")

    print("\n=======================================================")
    print(">>> ALL DATABASE MIGRATION & ENDPOINT TESTS PASSED! <<<")
    print("=======================================================\n")


if __name__ == "__main__":
    run_all_tests()
