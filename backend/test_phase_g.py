"""
Comprehensive test suite for Phase G: Evidence-Grounded AI Assistant.
Tests intent routing, dynamic verification grounding, multilingual support,
officer disclaimers, and specific test cases for bidder-01 and bidder-03.
"""

import unittest
from app.services.assistant_service import answer
from app.routers.assistant import chat
from app.models.schemas import AssistantRequest, ChatMessage


class TestPhaseGAssistant(unittest.TestCase):

    def test_bidder_01_clean_summary(self):
        """Test bidder-01: clean summary with 100% compliance and LOW risk."""
        messages = [{"role": "user", "content": "Summarize bidder-01 compliance and risk"}]
        context = {"bidderId": "bidder-01", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertEqual(model, "ProcureAI Local Grounded Engine")
        self.assertIn("100.0%", content)
        self.assertIn("LOW RISK", content)
        self.assertIn("6 of 6 mandatory clauses", content)
        self.assertIn("Advisory Notice", content)

    def test_bidder_03_high_risk_explanation(self):
        """Test bidder-03: high risk explanation with missing OEM authorization."""
        messages = [{"role": "user", "content": "Why did bidder-03 receive high risk?"}]
        context = {"bidderId": "bidder-03", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("HIGH", content)
        self.assertIn("83.3%", content)
        self.assertIn("OEM", content)
        self.assertIn("Advisory Notice", content)

    def test_bidder_03_oem_auth_query(self):
        """Test specific OEM authorization query for bidder-03."""
        messages = [{"role": "user", "content": "Is the OEM authorization certificate valid for bidder-03?"}]
        context = {"bidderId": "bidder-03", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("OEM", content)
        self.assertIn("MISSING", content.upper())
        self.assertIn("Advisory Notice", content)

    def test_statutory_gst_pan_comparison(self):
        """Test statutory GST & PAN ground truth cross-check."""
        messages = [{"role": "user", "content": "Show GST number vs government record for bidder-01"}]
        context = {"bidderId": "bidder-01", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("GST", content)
        self.assertIn("Submitted Value", content)
        self.assertIn("Verified", content)
        self.assertIn("Advisory Notice", content)

    def test_five_pillars_breakdown(self):
        """Test 5-pillar risk breakdown query."""
        messages = [{"role": "user", "content": "Show me the 5 risk pillars breakdown for bidder-01"}]
        context = {"bidderId": "bidder-01", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("Corporate Identity", content)
        self.assertIn("Document Integrity", content)
        self.assertIn("Financial Solvency", content)
        self.assertIn("Statutory Eligibility", content)
        self.assertIn("Tender", content)
        self.assertIn("100.0/100", content)

    def test_financial_turnover_query(self):
        """Test financial solvency & turnover query for bidder-04."""
        messages = [{"role": "user", "content": "What is the annual turnover status for bidder-04?"}]
        context = {"bidderId": "bidder-04", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("Turnover", content.title())
        self.assertIn("Advisory Notice", content)

    def test_missing_documents_query(self):
        """Test document ingestion and OCR extraction query."""
        messages = [{"role": "user", "content": "Show uploaded documents and OCR extracted data"}]
        context = {"bidderId": "bidder-01", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("Submitted Verification Documents", content)
        self.assertIn("OCR", content)

    def test_multilingual_hindi(self):
        """Test assistant responds in Hindi when requested."""
        messages = [{"role": "user", "content": "बोलीदाता का सारांश दिखाएं"}]
        context = {"bidderId": "bidder-01", "language": "hi"}
        content, model = answer(messages, context)
        
        self.assertIn("अनुपालन", content)
        self.assertIn("100.0%", content)
        self.assertIn("सलाहकारी सूचना", content)

    def test_multilingual_marathi(self):
        """Test assistant responds in Marathi when requested."""
        messages = [{"role": "user", "content": "जोखीम विश्लेषण दाखवा"}]
        context = {"bidderId": "bidder-01", "language": "mr"}
        content, model = answer(messages, context)
        
        self.assertIn("अनुपालन", content)
        self.assertIn("100.0%", content)
        self.assertIn("सल्ला सूचना", content)

    def test_unavailable_evidence_handling(self):
        """Test graceful handling when bidder ID is non-existent."""
        messages = [{"role": "user", "content": "Tell me about bidder-99"}]
        context = {"bidderId": "bidder-99", "language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("Unavailable", content)

    def test_general_workflow_query(self):
        """Test general workflow guidance when no bidder is active."""
        messages = [{"role": "user", "content": "How does the evaluation workflow work?"}]
        context = {"language": "en"}
        content, model = answer(messages, context)
        
        self.assertIn("Evaluation Workflow", content)
        self.assertIn("Advisory Notice", content)

    def test_router_chat_endpoint(self):
        """Test FastAPI router /api/assistant/chat integration."""
        req = AssistantRequest(
            messages=[ChatMessage(role="user", content="Summarize compliance for bidder-01")],
            context={"bidderId": "bidder-01", "language": "en"}
        )
        res = chat(req)
        self.assertIn("100.0%", res["content"])
        self.assertEqual(res["model"], "ProcureAI Local Grounded Engine")


if __name__ == "__main__":
    unittest.main()
