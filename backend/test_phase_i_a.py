"""
Automated Test Suite for Phase I-A:
Enhanced Dynamic Verification using only database evidence.
"""

import unittest
import sqlite3
from app.services.dynamic_verification_service import verify_bid, GST_STATE_CODES
from app.db import get_db_connection


class TestPhaseIEnhancedDynamicVerification(unittest.TestCase):

    def test_01_bidder01_clean(self):
        """Test Case 1: bidder-01 has 0 issues, 100% compliance, and positive margins."""
        res = verify_bid("bidder-01")
        self.assertEqual(res["complianceScore"], 100.0)
        self.assertEqual(res["riskLevel"], "LOW")
        self.assertEqual(res["overallRiskScore"], 0.0)
        self.assertEqual(len(res["issues"]), 0)

        # Check turnover & experience margins
        to_res = next(r for r in res["verificationResults"] if r["requirement_code"] == "TURNOVER")
        self.assertEqual(to_res["actual_value"], 15000000.0)
        self.assertEqual(to_res["required_value"], 10000000.0)
        self.assertEqual(to_res["margin"], 5000000.0)
        self.assertEqual(to_res["margin_percent"], 50.0)
        self.assertIn("+INR 5,000,000 (+50.0%)", to_res["margin_display"])

        exp_res = next(r for r in res["verificationResults"] if r["requirement_code"] == "EXPERIENCE")
        self.assertEqual(exp_res["actual_value"], 5.0)
        self.assertEqual(exp_res["required_value"], 3.0)
        self.assertEqual(exp_res["margin"], 2.0)
        self.assertEqual(exp_res["margin_percent"], 66.7)
        self.assertIn("+2 years (+66.7%)", exp_res["margin_display"])

    def test_02_bidder04_name_turnover_experience_issues(self):
        """Test Case 2: bidder-04 has NAME_MISMATCH, turnover deficit, and experience deficit."""
        res = verify_bid("bidder-04")
        self.assertEqual(res["riskLevel"], "HIGH")
        self.assertEqual(res["complianceScore"], 66.7)
        self.assertEqual(res["overallRiskScore"], 40.7)

        issue_types = [i["issue_type"] for i in res["issues"]]
        self.assertIn("NAME_MISMATCH", issue_types)
        self.assertIn("TURNOVER", issue_types)
        self.assertIn("EXPERIENCE", issue_types)

        # Check negative margins
        to_res = next(r for r in res["verificationResults"] if r["requirement_code"] == "TURNOVER")
        self.assertEqual(to_res["margin"], -1000000.0)
        self.assertEqual(to_res["margin_percent"], -10.0)

        exp_res = next(r for r in res["verificationResults"] if r["requirement_code"] == "EXPERIENCE")
        self.assertEqual(exp_res["margin"], -1.0)
        self.assertEqual(exp_res["margin_percent"], -33.3)

    def test_03_bidder06_low_ocr_confidence(self):
        """Test Case 3: bidder-06 detects low OCR confidence (0.68)."""
        res = verify_bid("bidder-06")
        self.assertEqual(res["complianceScore"], 100.0)
        self.assertEqual(res["riskLevel"], "MEDIUM")
        self.assertEqual(res["overallRiskScore"], 1.4)

        ocr_issues = [i for i in res["issues"] if i["issue_type"] == "LOW_OCR_CONFIDENCE"]
        self.assertTrue(len(ocr_issues) > 0)
        self.assertAlmostEqual(ocr_issues[0]["confidence"], 0.68, places=2)
        self.assertEqual(res["fivePillars"]["documentIntegrityScore"], 93.0)

    def test_04_bidder11_address_mismatch(self):
        """Test Case 4: bidder-11 detects ADDRESS_MISMATCH with synthetic government address."""
        res = verify_bid("bidder-11")
        self.assertEqual(res["complianceScore"], 100.0)
        self.assertEqual(res["riskLevel"], "MEDIUM")

        addr_issues = [i for i in res["issues"] if i["issue_type"] == "ADDRESS_MISMATCH"]
        self.assertTrue(len(addr_issues) > 0)
        self.assertEqual(addr_issues[0]["severity"], "LOW")
        self.assertIn("Old Synthetic Industrial Area", addr_issues[0]["government_value"])
        self.assertEqual(res["fivePillars"]["corporateIdentityScore"], 97.0)

    def test_05_bidder08_suspended_gst(self):
        """Test Case 5: bidder-08 flags suspended GST status."""
        res = verify_bid("bidder-08")
        self.assertEqual(res["riskLevel"], "HIGH")
        gst_issues = [i for i in res["issues"] if i["issue_type"] == "GST"]
        self.assertTrue(len(gst_issues) > 0)
        self.assertEqual(gst_issues[0]["severity"], "HIGH")
        self.assertIn("SUSPENDED", gst_issues[0]["description"])

    def test_06_duplicate_document_hash(self):
        """Test Case 6: Document hash duplicate detection across bids."""
        # Use an in-memory or temporary connection without modifying disk database
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            # Find document hash of bidder-01's first doc
            cur.execute("SELECT file_hash, file_name FROM documents WHERE bid_id='BID-FAKE-0001' LIMIT 1;")
            row = cur.fetchone()
            doc_hash = row["file_hash"]

            # Check that bidder-01 has no duplicate hash right now
            res_clean = verify_bid("bidder-01", conn=conn)
            self.assertFalse(any(i["issue_type"] == "DUPLICATE_DOCUMENT_HASH" for i in res_clean["issues"]))

            # Temporarily simulate a duplicate in another bid within a transaction that rolls back
            cur.execute(
                "INSERT INTO documents (bid_id, document_type, file_name, upload_date, document_status, file_hash) VALUES (?, ?, ?, ?, ?, ?);",
                ("BID-FAKE-0002", "TEST_DOC", "duplicate_test.pdf", "2026-08-29", "UPLOADED", doc_hash),
            )
            res_dup = verify_bid("bidder-01", conn=conn)
            dup_issues = [i for i in res_dup["issues"] if i["issue_type"] == "DUPLICATE_DOCUMENT_HASH"]
            self.assertTrue(len(dup_issues) > 0)
            self.assertEqual(dup_issues[0]["severity"], "MEDIUM")
            self.assertIn("BID-FAKE-0002", dup_issues[0]["matching_bids"])
        finally:
            conn.rollback()
            conn.close()

    def test_07_gst_jurisdiction_mismatch(self):
        """Test Case 7: GST State Code / Jurisdiction cross-check."""
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            # Temporarily change company state in transaction to trigger jurisdiction check
            cur.execute("UPDATE companies SET state = 'Gujarat' WHERE company_id = (SELECT company_id FROM bids WHERE bid_id='BID-FAKE-0001');")
            res = verify_bid("bidder-01", conn=conn)
            jur_issues = [i for i in res["issues"] if i["issue_type"] == "GST_JURISDICTION_MISMATCH"]
            self.assertTrue(len(jur_issues) > 0)
            self.assertEqual(jur_issues[0]["severity"], "MEDIUM")
            self.assertEqual(jur_issues[0]["metadata"]["gstStateCode"], "27")
            self.assertEqual(jur_issues[0]["metadata"]["inferredState"], "Maharashtra")
        finally:
            conn.rollback()
            conn.close()


if __name__ == "__main__":
    unittest.main()
