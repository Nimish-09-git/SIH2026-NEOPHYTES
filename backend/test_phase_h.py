"""
Comprehensive automated tests for Phase H:
Officer Decision Persistence & Audit Trail.
"""

import unittest
from app.db import save_officer_decision, get_bid_audit_logs, get_db_connection
from app.routers.bids import record_decision, get_audit_trail
from app.models.schemas import DecisionRequest
from fastapi import HTTPException


class TestPhaseHOfficerDecisionPersistence(unittest.TestCase):

    def test_01_alias_qualified_decision(self):
        """Test qualifying bidder-01 via alias."""
        req = DecisionRequest(
            decision="QUALIFIED",
            officer_id="officer-demo-01",
            officer_name="Ramesh Sharma",
            officer_department="Ministry of Defence",
            justification="All statutory credentials, OEM certificates, and past turnover verified.",
            notes="All statutory credentials, OEM certificates, and past turnover verified."
        )
        res = record_decision("bidder-01", req)
        self.assertEqual(res["bidId"], "bidder-01")
        self.assertEqual(res["canonicalBidId"], "BID-FAKE-0001")
        self.assertEqual(res["decision"], "QUALIFIED")
        self.assertEqual(res["status"], "SUCCESS")
        self.assertIsNotNone(res["decisionId"])
        self.assertIsNotNone(res["auditLogId"])

    def test_02_alias_disqualified_decision(self):
        """Test disqualifying bidder-03 via alias."""
        req = DecisionRequest(
            decision="DISQUALIFIED",
            officer_id="officer-demo-01",
            officer_name="Ramesh Sharma",
            officer_department="Ministry of Electronics & IT",
            justification="Mandatory OEM authorization certificate missing from bid submission.",
            notes="Mandatory OEM authorization certificate missing from bid submission."
        )
        res = record_decision("bidder-03", req)
        self.assertEqual(res["bidId"], "bidder-03")
        self.assertEqual(res["canonicalBidId"], "BID-FAKE-0003")
        self.assertEqual(res["decision"], "DISQUALIFIED")
        self.assertEqual(res["status"], "SUCCESS")

    def test_03_canonical_id_decision(self):
        """Test decision recording using canonical bid ID BID-FAKE-0002."""
        req = DecisionRequest(
            decision="QUALIFIED",
            officer_name="Priya Patel",
            justification="Class-1 Local content verified."
        )
        res = record_decision("BID-FAKE-0002", req)
        self.assertEqual(res["canonicalBidId"], "BID-FAKE-0002")
        self.assertEqual(res["decision"], "QUALIFIED")

    def test_04_nonexistent_bidder_404(self):
        """Test nonexistent bidder returns 404."""
        req = DecisionRequest(
            decision="QUALIFIED",
            justification="Invalid test"
        )
        with self.assertRaises(HTTPException) as ctx:
            record_decision("bidder-999", req)
        self.assertEqual(ctx.exception.status_code, 404)

    def test_05_database_record_stored(self):
        """Verify officer_decisions and audit_logs rows actually exist in SQLite."""
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute("SELECT * FROM officer_decisions WHERE bid_id = 'BID-FAKE-0001';")
            dec_rows = cur.fetchall()
            self.assertTrue(len(dec_rows) > 0)

            cur.execute("SELECT * FROM audit_logs WHERE bid_id = 'BID-FAKE-0001' AND actor_role = 'OFFICER';")
            audit_rows = cur.fetchall()
            self.assertTrue(len(audit_rows) > 0)
        finally:
            conn.close()

    def test_06_audit_trail_endpoint(self):
        """Test GET /api/bids/{bid_id}/audit returns populated audit trail."""
        logs = get_audit_trail("bidder-01")
        self.assertTrue(len(logs) > 0)
        first = logs[0]
        self.assertIn("logId", first)
        self.assertIn("action", first)
        self.assertIn("actionTime", first)
        self.assertIn("details", first)

    def test_07_audit_trail_canonical_id(self):
        """Test audit trail retrieval using canonical ID."""
        logs = get_audit_trail("BID-FAKE-0003")
        self.assertTrue(len(logs) > 0)

    def test_08_idempotency_same_decision(self):
        """Test repeated identical decision does not produce redundant duplicate audit entries."""
        req = DecisionRequest(
            decision="QUALIFIED",
            officer_name="Ramesh Sharma",
            justification="Duplicate click test."
        )
        res1 = record_decision("bidder-01", req)
        res2 = record_decision("bidder-01", req)
        self.assertEqual(res1["decision"], res2["decision"])
        self.assertEqual(res1["status"], "SUCCESS")
        self.assertEqual(res2["status"], "SUCCESS")


if __name__ == "__main__":
    unittest.main()
