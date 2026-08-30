"""
Comprehensive automated tests for Phase E Dynamic Verification Engine.
Tests all dynamic rules, 5-pillar risk computations, numerical threshold validations,
and router endpoint compatibility.
"""

import unittest
from app.services.dynamic_verification_service import verify_bid
from app.routers.verification import recalculate_bid_verification, verify
from app.models.schemas import BidderVerificationRequest

class TestPhaseEDynamicVerification(unittest.TestCase):

    def test_bidder_01_clean_case(self):
        """Test clean bidder-01 with 100% compliance, 0 issues, low risk."""
        result = verify_bid("bidder-01")
        self.assertEqual(result["complianceScore"], 100.0)
        self.assertEqual(result["riskLevel"], "LOW")
        self.assertEqual(result["overallRiskScore"], 0.0)
        self.assertEqual(result["mandatoryRequirementsPassed"], 6)
        self.assertEqual(result["mandatoryRequirementsTotal"], 6)
        self.assertEqual(len(result["issues"]), 0)
        self.assertEqual(result["fivePillars"]["corporateIdentityScore"], 100.0)
        self.assertEqual(result["fivePillars"]["financialSolvencyScore"], 100.0)
        self.assertEqual(result["fivePillars"]["statutoryEligibilityScore"], 100.0)
        self.assertEqual(result["fivePillars"]["tenderComplianceScore"], 100.0)
        self.assertEqual(result["fivePillars"]["documentIntegrityScore"], 100.0)

    def test_bidder_03_missing_oem_auth(self):
        """Test bidder-03 with missing mandatory OEM authorization document."""
        result = verify_bid("bidder-03")
        self.assertEqual(result["complianceScore"], 83.3)
        self.assertEqual(result["riskLevel"], "HIGH")
        self.assertEqual(result["mandatoryRequirementsPassed"], 5)
        self.assertEqual(result["mandatoryRequirementsTotal"], 6)
        oem_issues = [i for i in result["issues"] if i["issue_type"] == "OEM_AUTH"]
        self.assertTrue(len(oem_issues) > 0)
        self.assertEqual(oem_issues[0]["severity"], "HIGH")
        self.assertIn("missing", oem_issues[0]["description"].lower())

    def test_bidder_08_gst_suspended_case(self):
        """Test bidder-08 with suspended GST status."""
        result = verify_bid("bidder-08")
        self.assertEqual(result["complianceScore"], 83.3)
        self.assertEqual(result["riskLevel"], "HIGH")
        gst_issues = [i for i in result["issues"] if i["issue_type"] == "GST"]
        self.assertTrue(len(gst_issues) > 0)
        self.assertIn("SUSPENDED", gst_issues[0]["description"])

    def test_bidder_04_turnover_and_experience_deficit(self):
        """Test bidder-04 with numerical turnover and experience deficit."""
        result = verify_bid("bidder-04")
        self.assertEqual(result["complianceScore"], 66.7)
        self.assertEqual(result["riskLevel"], "HIGH")
        self.assertEqual(result["mandatoryRequirementsPassed"], 4)
        self.assertEqual(result["mandatoryRequirementsTotal"], 6)
        to_issues = [i for i in result["issues"] if i["issue_type"] == "TURNOVER"]
        exp_issues = [i for i in result["issues"] if i["issue_type"] == "EXPERIENCE"]
        self.assertTrue(len(to_issues) > 0)
        self.assertTrue(len(exp_issues) > 0)

    def test_bidder_06_low_ocr_confidence(self):
        """Test bidder-06 with lower OCR confidence triggering medium-severity warning."""
        result = verify_bid("bidder-06")
        self.assertEqual(result["complianceScore"], 100.0)
        self.assertEqual(result["riskLevel"], "MEDIUM")
        ocr_issues = [i for i in result["issues"] if i["issue_type"] == "LOW_OCR_CONFIDENCE"]
        self.assertTrue(len(ocr_issues) > 0)
        self.assertEqual(ocr_issues[0]["severity"], "MEDIUM")

    def test_recalculate_router_function(self):
        """Test recalculate router endpoint function."""
        data = recalculate_bid_verification("bidder-01")
        self.assertEqual(data["complianceScore"], 100.0)
        self.assertEqual(data["riskLevel"], "LOW")
        self.assertIn("fivePillars", data)
        self.assertIn("recommendationFacts", data)
        self.assertEqual(data["bidId"], "bidder-01")
        self.assertEqual(data["canonicalBidId"], "BID-FAKE-0001")

    def test_legacy_verification_endpoint_compatibility(self):
        """Test legacy verify function remains 100% compatible."""
        req = BidderVerificationRequest(
            bidderName="Aarav Industrial Systems Pvt Ltd",
            extractedDocuments=[
                {"documentType": "GST", "extractedFields": [{"fieldName": "GSTIN", "extractedValue": "27FAKEA1001F1Z5"}]},
                {"documentType": "PAN", "extractedFields": [{"fieldName": "PAN", "extractedValue": "FAKEA1001A"}]},
                {"documentType": "UDYAM", "extractedFields": [{"fieldName": "UDYAM", "extractedValue": "UDYAM-MH-00-1000001"}]},
            ],
            governmentRecords={
                "GSTIN": "27FAKEA1001F1Z5",
                "PAN": "FAKEA1001A",
                "UDYAM": "UDYAM-MH-00-1000001",
                "BLACKLISTED": False,
            }
        )
        data = verify(req)
        self.assertEqual(data["complianceScore"], 100)
        self.assertEqual(data["riskLevel"], "LOW")
        self.assertTrue(len(data["checks"]) >= 3)
        self.assertEqual(data["recommendation"]["status"], "RECOMMENDED_FOR_QUALIFICATION")

if __name__ == "__main__":
    unittest.main()
