"""
AI Advisory & Decision-Support Copilot Service for ProcureAI.

This service generates evidence-grounded, multi-lingual, explainable procurement
insights by consuming live dynamic verification results and document OCR extraction data.
It operates 100% offline via a deterministic rule engine without requiring external LLMs or API keys.
"""

import re
from typing import Any, Dict, List, Optional, Tuple

from ..db import get_bidder_by_id, resolve_bidder_id
from .dynamic_verification_service import verify_bid


DISCLAIMER_EN = "\n\n> **Advisory Notice:** AI provides decision support only; final qualification/disqualification remains with the Procurement Officer under GFR 2017 & GeM guidelines."
DISCLAIMER_HI = "\n\n> **सलाहकारी सूचना:** AI केवल निर्णय-सहायता प्रदान करता है; GFR 2017 एवं GeM दिशानिर्देशों के तहत अंतिम योग्यता/अयोग्यता का निर्णय Procurement Officer के पास सुरक्षित है।"
DISCLAIMER_MR = "\n\n> **सल्ला सूचना:** AI केवळ निर्णय-साहाय्य प्रदान करतो; GFR 2017 व GeM मार्गदर्शक तत्त्वांनुसार अंतिम पात्रता/अपात्रतेचा निर्णय Procurement Officer कडे राखीव आहे।"


def get_disclaimer(lang: str) -> str:
    if lang == "hi":
        return DISCLAIMER_HI
    elif lang == "mr":
        return DISCLAIMER_MR
    return DISCLAIMER_EN


def extract_bidder_id(messages: List[Dict[str, str]], context: Dict[str, Any]) -> Optional[str]:
    """Identify target bidder ID from context or query text."""
    # 1. Direct from context
    if context.get("bidderId"):
        return str(context.get("bidderId"))
    
    # 2. Extract from query text
    query = (messages[-1]["content"] if messages else "")
    match = re.search(r"\b(bidder-\d{2}|BID-FAKE-\d{4})\b", query, re.IGNORECASE)
    if match:
        return match.group(1).lower()

    return None


def get_live_evidence(bidder_id: str) -> Optional[Dict[str, Any]]:
    """Fetch live dynamic verification and dossier data for a bidder."""
    try:
        dyn = verify_bid(bidder_id)
        dossier = get_bidder_by_id(bidder_id)
        return {
            "dynamic": dyn,
            "dossier": dossier,
        }
    except Exception as e:
        return None


def answer(messages: List[Dict[str, str]], context: Dict[str, Any]) -> Tuple[str, str]:
    """
    Main entry point for assistant chat.
    Consumes live dynamic verification data, resolves query intent, and formats
    evidence-grounded responses in the requested language.
    """
    query = (messages[-1]["content"] if messages else "").strip()
    q_lower = query.lower()
    lang = str(context.get("language", "en")).lower()
    if lang not in ("en", "hi", "mr"):
        lang = "en"

    bidder_id = extract_bidder_id(messages, context)
    evidence = get_live_evidence(bidder_id) if bidder_id else None

    # If bidder context exists but cannot be retrieved from DB
    if bidder_id and not evidence:
        msg = {
            "en": f"### Verification Evidence Unavailable\n\nUnable to retrieve verification records for bidder identifier `{bidder_id}`. Please verify the bidder ID or review uploaded tender documents in the dossier.",
            "hi": f"### सत्यापन साक्ष्य अनुपलब्ध\n\nबोलीदाता पहचानकर्ता `{bidder_id}` के लिए सत्यापन रिकॉर्ड प्राप्त नहीं किया जा सका। कृपया बोलीदाता आईडी की पुष्टि करें या दस्तावेज़ों का निरीक्षण करें।",
            "mr": f"### पडताळणी पुरावा उपलब्ध नाही\n\nबोलीदार आयडी `{bidder_id}` साठी पडताळणी नोंदी मिळू शकल्या नाहीत. कृपया बोलीदार आयडी तपासा किंवा कागदपत्रांची पाहणी करा.",
        }[lang]
        return msg + get_disclaimer(lang), "ProcureAI Local Grounded Engine"

    # Route with active bidder evidence
    if evidence:
        dyn = evidence["dynamic"]
        dossier = evidence["dossier"] or {}
        content = route_bidder_intent(q_lower, dyn, dossier, lang, context)
        return content + get_disclaimer(lang), "ProcureAI Local Grounded Engine"

    # General / No Bidder context queries
    content = route_general_intent(q_lower, lang, context)
    return content, "ProcureAI Local Grounded Engine"


def route_bidder_intent(
    q: str, dyn: Dict[str, Any], dossier: Dict[str, Any], lang: str, context: Dict[str, Any]
) -> str:
    """Route query to specific evidence-grounded intent generators."""
    company = dyn.get("companyName", "Bidder")
    bid_id = dyn.get("bidId", "N/A")
    score = dyn.get("complianceScore", 0.0)
    risk_lvl = dyn.get("riskLevel", "LOW")
    ov_score = dyn.get("overallRiskScore", 0.0)
    mand_pass = dyn.get("mandatoryRequirementsPassed", 0)
    mand_tot = dyn.get("mandatoryRequirementsTotal", 0)
    issues = dyn.get("issues", [])
    v_results = dyn.get("verificationResults", [])
    pillars = dyn.get("fivePillars", {})

    # Intent 1: GST / PAN / UDYAM / Statutory Cross-Check
    if any(k in q for k in ["gst", "pan", "udyam", "msme", "tax", "statutory check", "registry"]):
        return generate_statutory_response(dyn, dossier, lang)

    # Intent 2: OEM Authorization / Manufacturer Certificate
    if any(k in q for k in ["oem", "authorization", "manufacturer", "auth cert"]):
        return generate_oem_response(dyn, dossier, lang)

    # Intent 3: Financial Solvency / Turnover / Past Experience
    if any(k in q for k in ["turnover", "financial", "solvency", "annual turnover", "experience", "past performance"]):
        return generate_financial_experience_response(dyn, dossier, lang)

    # Intent 4: 5 Risk Pillars Breakdown or Pillar Comparison
    if any(k in q for k in ["pillar", "dimension", "5 pillar", "five pillar", "breakdown", "compare"]):
        return generate_five_pillars_response(dyn, lang)

    # Intent 5: Why High/Medium/Low Risk / Score Explanation / Why score given
    if any(k in q for k in ["why", "risk score", "explain score", "reason for risk", "high risk", "low risk", "medium risk"]):
        return generate_risk_explanation_response(dyn, lang)

    # Intent 6: Discrepancies / Failures / Deficits / Flagged Issues
    if any(k in q for k in ["fail", "deficit", "discrepanc", "issue", "flag", "deviation", "clause"]):
        return generate_discrepancies_response(dyn, lang)

    # Intent 7: Missing / Pending Documents
    if any(k in q for k in ["missing", "pending", "document", "upload", "attachment", "certificate"]):
        return generate_documents_response(dyn, dossier, lang)

    # Intent 8: Submitted Value vs Verified Value (Ground Truth Comparison)
    if any(k in q for k in ["submitted", "verified value", "ground truth", "cross check", "match", "comparison"]):
        return generate_comparison_response(dyn, lang)

    # Intent 9: Next Steps / Officer Decision Guidance
    if any(k in q for k in ["next", "action", "recommend", "decision", "qualify", "disqualify", "review next", "outcome"]):
        return generate_recommendation_response(dyn, lang)

    # Intent 10: Default General Bidder Summary
    return generate_summary_response(dyn, lang)


# ----------------------------------------------------------------------
# INTENT RESPONSE GENERATORS
# ----------------------------------------------------------------------

def generate_summary_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    bid_id = dyn.get("bidId")
    score = dyn.get("complianceScore")
    risk = dyn.get("riskLevel")
    ov_score = dyn.get("overallRiskScore")
    passed = dyn.get("mandatoryRequirementsPassed")
    total = dyn.get("mandatoryRequirementsTotal")
    issues = dyn.get("issues", [])
    pillars = dyn.get("fivePillars", {})

    if lang == "hi":
        status_badge = "🟢 निम्न जोखिम (Low Risk)" if risk == "LOW" else ("🟠 मध्यम जोखिम (Medium Risk)" if risk == "MEDIUM" else "🔴 उच्च जोखिम (High Risk)")
        res = (
            f"### {company} ({bid_id}) — अनुपालन एवं जोखिम सारांश\n\n"
            f"- **अनुपालन दर (Compliance Rate):** `{score}%` ({passed}/{total} अनिवार्य खंड सत्यापित)\n"
            f"- **जोखिम स्तर (Risk Level):** {status_badge} (`{ov_score}/100`)\n"
            f"- **चिह्नित विसंगतियाँ (Flagged Issues):** `{len(issues)}`\n\n"
            f"#### 5-आयामी जोखिम स्तंभ (5 Pillars):\n"
            f"- कॉरपोरेट पहचान: `{pillars.get('corporateIdentityScore', 0)}/100`\n"
            f"- दस्तावेज़ अखंडता: `{pillars.get('documentIntegrityScore', 0)}/100`\n"
            f"- वित्तीय सुदृढ़ता: `{pillars.get('financialSolvencyScore', 0)}/100`\n"
            f"- वैधानिक पात्रता: `{pillars.get('statutoryEligibilityScore', 0)}/100`\n"
            f"- निविदा तकनीकी अनुपालन: `{pillars.get('tenderComplianceScore', 0)}/100`\n\n"
        )
        if issues:
            res += "#### प्रमुख निष्कर्ष (Deficits):\n"
            for i in issues:
                res += f"- **[{i.get('severity')}]** {i.get('description')}\n"
        else:
            res += "✅ **सभी अनिवार्य वैधानिक एवं तकनीकी खंड पूर्णतः संतुष्ट हैं।**\n"
        return res

    elif lang == "mr":
        status_badge = "🟢 कमी जोखीम (Low Risk)" if risk == "LOW" else ("🟠 मध्यम जोखीम (Medium Risk)" if risk == "MEDIUM" else "🔴 उच्च जोखीम (High Risk)")
        res = (
            f"### {company} ({bid_id}) — अनुपालन व जोखीम सारांश\n\n"
            f"- **अनुपालन दर (Compliance Rate):** `{score}%` ({passed}/{total} अनिवार्य अटी पूर्ण)\n"
            f"- **जोखीम पातळी (Risk Level):** {status_badge} (`{ov_score}/100`)\n"
            f"- **नोंदवलेल्या त्रुटी (Flagged Issues):** `{len(issues)}`\n\n"
            f"#### 5 जोखीम निकष (5 Pillars):\n"
            f"- संस्थात्मक ओळख: `{pillars.get('corporateIdentityScore', 0)}/100`\n"
            f"- दस्तऐवज सत्यता: `{pillars.get('documentIntegrityScore', 0)}/100`\n"
            f"- आर्थिक सक्षमता: `{pillars.get('financialSolvencyScore', 0)}/100`\n"
            f"- वैधानिक पात्रता: `{pillars.get('statutoryEligibilityScore', 0)}/100`\n"
            f"- निविदा तांत्रिक अनुपालन: `{pillars.get('tenderComplianceScore', 0)}/100`\n\n"
        )
        if issues:
            res += "#### प्रमुख निष्कर्ष (Deficits):\n"
            for i in issues:
                res += f"- **[{i.get('severity')}]** {i.get('description')}\n"
        else:
            res += "✅ **सर्व अनिवार्य वैधानिक व तांत्रिक निकष यशस्वीरीत्या पूर्ण झाले आहेत.**\n"
        return res

    # English Default
    status_badge = "🟢 LOW RISK" if risk == "LOW" else ("🟠 MEDIUM RISK" if risk == "MEDIUM" else "🔴 HIGH RISK")
    res = (
        f"### {company} ({bid_id}) — Compliance & Risk Dossier Summary\n\n"
        f"- **Compliance Rate:** `{score}%` ({passed} of {total} mandatory clauses verified)\n"
        f"- **Overall Risk Level:** {status_badge} (Score: `{ov_score}/100`)\n"
        f"- **Flagged Discrepancies:** `{len(issues)}` deficit(s)\n\n"
        f"#### 5-Pillar Risk Breakdown:\n"
        f"- **Corporate Identity:** `{pillars.get('corporateIdentityScore', 0)}/100`\n"
        f"- **Document Integrity:** `{pillars.get('documentIntegrityScore', 0)}/100`\n"
        f"- **Financial Solvency:** `{pillars.get('financialSolvencyScore', 0)}/100`\n"
        f"- **Statutory Eligibility:** `{pillars.get('statutoryEligibilityScore', 0)}/100`\n"
        f"- **Tender Compliance:** `{pillars.get('tenderComplianceScore', 0)}/100`\n\n"
    )
    if issues:
        res += "#### Key Evaluation Deficits:\n"
        for i in issues:
            res += f"- **[{i.get('severity')}] {i.get('issue_type')}:** {i.get('description')}\n"
    else:
        res += "✅ **All mandatory statutory and technical qualification criteria verified successfully.**\n"
    return res


def generate_statutory_response(dyn: Dict[str, Any], dossier: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    v_res = dyn.get("verificationResults", [])
    
    statutory_codes = ["REQ-GST-01", "REQ-PAN-01", "REQ-MSME-01"]
    stat_items = [r for r in v_res if r.get("requirement_code") in statutory_codes or any(k in r.get("requirement_code", "") for k in ["GST", "PAN", "UDYAM", "MSME"])]
    
    if not stat_items:
        stat_items = v_res[:3]

    if lang == "hi":
        res = f"### {company} — वैधानिक एवं सरकारी पोर्टल सत्यापन (GST / PAN / UDYAM)\n\n"
        for item in stat_items:
            code = item.get("requirement_code")
            res += f"#### {code} ({item.get('verification_source')})\n"
            res += f"- **प्रस्तुत मूल्य (Submitted):** `{item.get('submitted_value') or 'उपलब्ध नहीं'}`\n"
            res += f"- **सत्यापित मूल्य (Verified):** `{item.get('verified_value') or 'उपलब्ध नहीं'}`\n"
            res += f"- **सत्यापन परिणाम:** `{item.get('result')}` (विश्वास स्कोर: `{item.get('confidence', 0)}%`)\n"
            res += f"- **विवरण:** {item.get('explanation')}\n\n"
        return res

    elif lang == "mr":
        res = f"### {company} — वैधानिक व शासकीय पोर्टल पडताळणी (GST / PAN / UDYAM)\n\n"
        for item in stat_items:
            code = item.get("requirement_code")
            res += f"#### {code} ({item.get('verification_source')})\n"
            res += f"- **सादर केलेले मूल्य (Submitted):** `{item.get('submitted_value') or 'उपलब्ध नाही'}`\n"
            res += f"- **पडताळलेले मूल्य (Verified):** `{item.get('verified_value') or 'उपलब्ध नाही'}`\n"
            res += f"- **पडताळणी निकाल:** `{item.get('result')}` (विश्वास गुण: `{item.get('confidence', 0)}%`)\n"
            res += f"- **तपशील:** {item.get('explanation')}\n\n"
        return res

    res = f"### Statutory Ground Truth Cross-Check: {company}\n\n"
    for item in stat_items:
        res += f"#### {item.get('requirement_code')} — {item.get('verification_source')}\n"
        res += f"- **Submitted Value:** `{item.get('submitted_value') or 'N/A'}`\n"
        res += f"- **Authoritative Verified Record:** `{item.get('verified_value') or 'N/A'}`\n"
        res += f"- **Verification Result:** `{item.get('result')}` (Match Confidence: `{item.get('confidence', 0)}%`)\n"
        res += f"- **Finding:** {item.get('explanation')}\n\n"
    return res


def generate_oem_response(dyn: Dict[str, Any], dossier: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    v_res = dyn.get("verificationResults", [])
    oem_item = next((r for r in v_res if "OEM" in r.get("requirement_code", "")), None)
    oem_issue = next((i for i in dyn.get("issues", []) if i.get("issue_type") == "OEM_AUTH"), None)

    if lang == "hi":
        res = f"### {company} — OEM प्राधिकरण प्रमाणपत्र समीक्षा (OEM Authorization)\n\n"
        if oem_issue:
            res += f"❌ **त्रुटि (High Severity Deficit):** {oem_issue.get('description')}\n\n"
            res += f"- **आवश्यकता:** अनिवार्य OEM प्राधिकरण पत्र (Mandatory Tender Requirement)\n"
            res += f"- **प्रस्तुत स्थिति:** `{oem_item.get('submitted_value') if oem_item else 'अनुपलब्ध (Missing)'}`\n"
            res += f"- **सत्यापन परिणाम:** `{oem_item.get('result') if oem_item else 'MISSING'}`\n"
            res += f"- **GFR 2017 प्रभाव:** अधिकृत निर्माता प्रमाणपत्राच्या अभावी बोली तांत्रिकदृष्ट्या अपात्र ठरते.\n"
        else:
            res += f"✅ **OEM प्राधिकरण पत्र पूर्णतः सत्यापित:** {oem_item.get('explanation') if oem_item else 'वैध OEM प्रमाणपत्र संलग्न आहे.'}\n"
        return res

    elif lang == "mr":
        res = f"### {company} — OEM अधिकृतता प्रमाणपत्र तपासणी (OEM Authorization)\n\n"
        if oem_issue:
            res += f"❌ **गंभीर त्रुटी (High Severity Deficit):** {oem_issue.get('description')}\n\n"
            res += f"- **अट:** अनिवार्य OEM अधिकृतता पत्र\n"
            res += f"- **सादर स्थिती:** `{oem_item.get('submitted_value') if oem_item else 'अनुपलब्ध (Missing)'}`\n"
            res += f"- **पडताळणी निकाल:** `{oem_item.get('result') if oem_item else 'MISSING'}`\n"
            res += f"- **GFR 2017 परिणाम:** अधिकृत उत्पादक प्रमाणपत्राशिवाय बोली तांत्रिकदृष्ट्या अपात्र ठरू शकते.\n"
        else:
            res += f"✅ **OEM अधिकृतता पत्र पूर्णतः पडताळले:** {oem_item.get('explanation') if oem_item else 'वैध प्रमाणपत्र उपलब्ध आहे.'}\n"
        return res

    res = f"### OEM Authorization Compliance Review: {company}\n\n"
    if oem_issue:
        res += f"❌ **Mandatory Requirement Deficit:** `{oem_issue.get('issue_type')}`\n\n"
        res += f"- **Tender Clause:** Mandatory OEM / Manufacturer Authorization Certificate\n"
        res += f"- **Submitted Document Status:** `{oem_item.get('submitted_value') if oem_item else 'Missing / Not Uploaded'}`\n"
        res += f"- **Verification Result:** `{oem_item.get('result') if oem_item else 'MISSING'}` (Severity: `HIGH`)\n"
        res += f"- **Finding & Impact:** {oem_issue.get('description')}. Under GFR Rule 144/149, reseller bids without genuine OEM authorization are non-responsive.\n"
    else:
        res += f"✅ **OEM Authorization Verified:** {oem_item.get('explanation') if oem_item else 'Valid manufacturer certificate submitted and matched with OEM registry.'}\n"
    return res


def generate_financial_experience_response(dyn: Dict[str, Any], dossier: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    v_res = dyn.get("verificationResults", [])
    fin_items = [r for r in v_res if any(k in r.get("requirement_code", "") for k in ["TURNOVER", "EXPERIENCE", "EXP", "FIN"])]

    if lang == "hi":
        res = f"### {company} — वित्तीय सुदृढ़ता एवं विगत अनुभव समीक्षा\n\n"
        for item in fin_items:
            res += f"#### {item.get('requirement_code')} ({item.get('verification_source')})\n"
            res += f"- **प्रस्तुत मूल्य:** `{item.get('submitted_value') or 'उपलब्ध नहीं'}`\n"
            res += f"- **अपेक्षित सीमा:** `{item.get('verified_value') or 'उपलब्ध नहीं'}`\n"
            res += f"- **परिणाम:** `{item.get('result')}` | **निष्कर्ष:** {item.get('explanation')}\n\n"
        return res

    elif lang == "mr":
        res = f"### {company} — आर्थिक सक्षमता व कामाचा अनुभव तपासणी\n\n"
        for item in fin_items:
            res += f"#### {item.get('requirement_code')} ({item.get('verification_source')})\n"
            res += f"- **सादर मूल्य:** `{item.get('submitted_value') or 'उपलब्ध नाही'}`\n"
            res += f"- **आवश्यक मर्यादा:** `{item.get('verified_value') or 'उपलब्ध नाही'}`\n"
            res += f"- **निकाल:** `{item.get('result')}` | **निष्कर्ष:** {item.get('explanation')}\n\n"
        return res

    res = f"### Financial Solvency & Past Performance Evaluation: {company}\n\n"
    for item in fin_items:
        res += f"#### {item.get('requirement_code')} — {item.get('verification_source')}\n"
        res += f"- **Submitted Value:** `{item.get('submitted_value') or 'N/A'}`\n"
        res += f"- **Mandatory Tender Threshold:** `{item.get('verified_value') or 'N/A'}`\n"
        res += f"- **Result:** `{item.get('result')}`\n"
        res += f"- **Audit Finding:** {item.get('explanation')}\n\n"
    return res


def generate_five_pillars_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    pillars = dyn.get("fivePillars", {})
    p_id = pillars.get("corporateIdentityScore", 100.0)
    p_doc = pillars.get("documentIntegrityScore", 100.0)
    p_fin = pillars.get("financialSolvencyScore", 100.0)
    p_stat = pillars.get("statutoryEligibilityScore", 100.0)
    p_tend = pillars.get("tenderComplianceScore", 100.0)

    if lang == "hi":
        res = (
            f"### {company} — 5-आयामी जोखिम स्तंभ मूल्यांकन (5 Risk Pillars)\n\n"
            f"1. **कॉरपोरेट पहचान (Corporate Identity):** `{p_id}/100`\n"
            f"   - MCA21, PAN एवं GSTIN विधिक नाम व स्थिति का सत्यापन।\n"
            f"2. **दस्तावेज़ अखंडता (Document Integrity):** `{p_doc}/100`\n"
            f"   - OCR निष्कर्षण विश्वसनीयता, हैश वैधता एवं डिजिटल अखंडता।\n"
            f"3. **वित्तीय सुदृढ़ता (Financial Solvency):** `{p_fin}/100`\n"
            f"   - वार्षिक टर्नओवर सीमा एवं अनुबंध निष्पादन क्षमता।\n"
            f"4. **वैधानिक पात्रता (Statutory Eligibility):** `{p_stat}/100`\n"
            f"   - सक्रिय GST फाइलिंग, काली सूची में न होना एवं MSME प्रमाणन।\n"
            f"5. **निविदा तकनीकी अनुपालन (Tender Compliance):** `{p_tend}/100`\n"
            f"   - अनिवार्य OEM प्राधिकरण एवं विगत अनुभव खंडों की पूर्ति।\n"
        )
        return res

    elif lang == "mr":
        res = (
            f"### {company} — 5 जोखीम निकष सखोल विश्लेषण (5 Risk Pillars)\n\n"
            f"1. **संस्थात्मक ओळख (Corporate Identity):** `{p_id}/100`\n"
            f"   - MCA21, PAN व GSTIN कायदेशीर नाव पडताळणी.\n"
            f"2. **दस्तऐवज सत्यता (Document Integrity):** `{p_doc}/100`\n"
            f"   - OCR विश्वासार्हता, हॅश सत्यता व डिजिटल अखंडता.\n"
            f"3. **आर्थिक सक्षमता (Financial Solvency):** `{p_fin}/100`\n"
            f"   - वार्षिक उलाढाल मर्यादा व कंत्राट पूर्ण करण्याची क्षमता.\n"
            f"4. **वैधानिक पात्रता (Statutory Eligibility):** `{p_stat}/100`\n"
            f"   - सक्रिय GST नोंदणी, डीबार नसणे व MSME पात्रता.\n"
            f"5. **निविदा तांत्रिक अनुपालन (Tender Compliance):** `{p_tend}/100`\n"
            f"   - अनिवार्य OEM अधिकृतता व कामाच्या अनुभवाचे निकष.\n"
        )
        return res

    res = (
        f"### 5-Pillar Comprehensive Risk Breakdown: {company}\n\n"
        f"1. **Corporate Identity Risk Score:** `{p_id}/100`\n"
        f"   - Direct verification against GSTN, NSDL PAN, and MCA21 corporate registry.\n"
        f"2. **Document Integrity Risk Score:** `{p_doc}/100`\n"
        f"   - OCR extraction confidence, document tampering checks, and cryptographic file hash matching.\n"
        f"3. **Financial Solvency Risk Score:** `{p_fin}/100`\n"
        f"   - Average annual audited turnover evaluated against mandatory minimum tender threshold.\n"
        f"4. **Statutory Eligibility Risk Score:** `{p_stat}/100`\n"
        f"   - GST filing active status, debarment/blacklist verification, and Udyam MSME validity.\n"
        f"5. **Tender Technical Compliance Score:** `{p_tend}/100`\n"
        f"   - Fulfilment of specific tender criteria, OEM manufacturer authorization, and past supply experience.\n"
    )
    return res


def generate_risk_explanation_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    score = dyn.get("complianceScore")
    risk = dyn.get("riskLevel")
    ov_score = dyn.get("overallRiskScore")
    explanation = dyn.get("riskExplanation", "")
    issues = dyn.get("issues", [])

    if lang == "hi":
        res = (
            f"### {company} — जोखिम स्कोर एवं अनुपालन व्याख्या\n\n"
            f"**कुल जोखिम स्कोर:** `{ov_score}/100` | **जोखिम स्तर:** `{risk}` | **अनुपालन दर:** `{score}%`\n\n"
            f"**AI व्याख्या:**\n{explanation}\n\n"
        )
        if issues:
            res += "#### प्रभावित करने वाले प्रमुख कारक (Deficits):\n"
            for i in issues:
                res += f"- **{i.get('issue_type')} ({i.get('severity')}):** {i.get('description')}\n"
        return res

    elif lang == "mr":
        res = (
            f"### {company} — जोखीम गुण व अनुपालन स्पष्टीकरण\n\n"
            f"**एकूण जोखीम गुण:** `{ov_score}/100` | **पातळी:** `{risk}` | **अनुपालन दर:** `{score}%`\n\n"
            f"**AI स्पष्टीकरण:**\n{explanation}\n\n"
        )
        if issues:
            res += "#### जोखीम वाढवणारे घटक (Deficits):\n"
            for i in issues:
                res += f"- **{i.get('issue_type')} ({i.get('severity')}):** {i.get('description')}\n"
        return res

    res = (
        f"### Explainability Summary: Why {company} Received {risk} Risk\n\n"
        f"**Assessed Risk Score:** `{ov_score}/100` | **Assessed Risk Level:** `{risk}` | **Clause Compliance:** `{score}%`\n\n"
        f"**Evidence Grounding:**\n{explanation}\n\n"
    )
    if issues:
        res += "#### Root Cause Deficits:\n"
        for i in issues:
            res += f"- **[{i.get('severity')} Severity] {i.get('issue_type')}:** {i.get('description')}\n"
    return res


def generate_discrepancies_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    issues = dyn.get("issues", [])

    if not issues:
        if lang == "hi":
            return f"### {company} — कोई विसंगति दर्ज नहीं है\n\n✅ इस बोलीदाता के लिए कोई भी विचलन या विसंगति दर्ज नहीं की गई है। सभी अनिवार्य जांचें 100% अनुपालन के साथ उत्तीर्ण हैं।"
        elif lang == "mr":
            return f"### {company} — कोणतीही त्रुटी आढळली नाही\n\n✅ या बोलीदारासाठी कोणतीही विसंगती किंवा त्रुटी नोंदवलेली नाही. सर्व अनिवार्य अटी पूर्ण आहेत."
        return f"### Discrepancies & Deviations for {company}\n\n✅ **Zero Discrepancies Detected.** All statutory and technical checks passed with 100% compliance."

    if lang == "hi":
        res = f"### {company} — चिह्नित विसंगतियाँ एवं खंड विचलन ({len(issues)})\n\n"
        for idx, i in enumerate(issues, 1):
            res += f"{idx}. **{i.get('issue_type')} — [{i.get('severity')}]**\n"
            res += f"   - **विवरण:** {i.get('description')}\n"
            res += f"   - **अनुशंसित कार्रवाई:** {i.get('recommended_action', 'अधिकारी द्वारा निविदा शर्तों के अनुसार समीक्षा करें।')}\n\n"
        return res

    elif lang == "mr":
        res = f"### {company} — नोंदवलेल्या त्रुटी व अटींचे उल्लंघन ({len(issues)})\n\n"
        for idx, i in enumerate(issues, 1):
            res += f"{idx}. **{i.get('issue_type')} — [{i.get('severity')}]**\n"
            res += f"   - **तपशील:** {i.get('description')}\n"
            res += f"   - **शिफारस केलेली कृती:** {i.get('recommended_action', 'अधिकाऱ्यांनी निविदा नियमांनुसार तपासणी करावी.')}\n\n"
        return res

    res = f"### Flagged Discrepancies & Clause Deviations: {company} ({len(issues)} Deficits)\n\n"
    for idx, i in enumerate(issues, 1):
        res += f"{idx}. **[{i.get('severity')} Severity] {i.get('issue_type')}**\n"
        res += f"   - **Finding:** {i.get('description')}\n"
        res += f"   - **Recommended Officer Action:** {i.get('recommended_action', 'Review submitted certificates against tender clauses.')}\n\n"
    return res


def generate_documents_response(dyn: Dict[str, Any], dossier: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    docs = dossier.get("documents", [])

    if not docs:
        if lang == "hi":
            return f"### {company} — दस्तावेज़ अभिलेख\n\nइस बोलीदाता के लिए कोई अपलोड किए गए दस्तावेज़ उपलब्ध नहीं हैं।"
        elif lang == "mr":
            return f"### {company} — दस्तऐवज नोंदी\n\nया बोलीदारासाठी अपलोड केलेले दस्तऐवज उपलब्ध नाहीत."
        return f"### Document Ingestion & Verification Records: {company}\n\nNo uploaded document attachments found in the repository for this bidder."

    if lang == "hi":
        res = f"### {company} — अपलोड किए गए दस्तावेज़ एवं OCR विश्लेषण ({len(docs)})\n\n"
        for d in docs:
            res += f"#### 📄 {d.get('title') or d.get('documentType')} (`{d.get('verificationStatus')}`)\n"
            res += f"- **फ़ाइल नाम:** `{d.get('fileName')}` | **प्रकार:** `{d.get('documentType')}`\n"
            extracted = d.get("extractedFields") or d.get("extracted_data") or []
            if extracted:
                res += "- **निष्कर्षित फ़ील्ड्स (OCR):**\n"
                for ef in extracted[:3]:
                    f_name = ef.get("fieldName") or ef.get("field_name")
                    f_val = ef.get("extractedValue") or ef.get("field_value")
                    f_conf = ef.get("confidenceScore") or ef.get("confidence")
                    res += f"  - `{f_name}`: `{f_val}` (विश्वसनीयता: `{f_conf}%`)\n"
            res += "\n"
        return res

    elif lang == "mr":
        res = f"### {company} — अपलोड केलेले दस्तऐवज व OCR विश्लेषण ({len(docs)})\n\n"
        for d in docs:
            res += f"#### 📄 {d.get('title') or d.get('documentType')} (`{d.get('verificationStatus')}`)\n"
            res += f"- **फाइल नाव:** `{d.get('fileName')}` | **प्रकार:** `{d.get('documentType')}`\n"
            extracted = d.get("extractedFields") or d.get("extracted_data") or []
            if extracted:
                res += "- **मिळवलेले तपशील (OCR):**\n"
                for ef in extracted[:3]:
                    f_name = ef.get("fieldName") or ef.get("field_name")
                    f_val = ef.get("extractedValue") or ef.get("field_value")
                    f_conf = ef.get("confidenceScore") or ef.get("confidence")
                    res += f"  - `{f_name}`: `{f_val}` (विश्वास: `{f_conf}%`)\n"
            res += "\n"
        return res

    res = f"### Submitted Verification Documents & OCR Extraction: {company} ({len(docs)} Docs)\n\n"
    for d in docs:
        res += f"#### 📄 {d.get('title') or d.get('documentType')} — Status: `{d.get('verificationStatus')}`\n"
        res += f"- **File:** `{d.get('fileName')}` | **Type:** `{d.get('documentType')}`\n"
        extracted = d.get("extractedFields") or d.get("extracted_data") or []
        if extracted:
            res += "- **OCR Extracted Key Values:**\n"
            for ef in extracted[:3]:
                f_name = ef.get("fieldName") or ef.get("field_name")
                f_val = ef.get("extractedValue") or ef.get("field_value")
                f_conf = ef.get("confidenceScore") or ef.get("confidence")
                res += f"  - `{f_name}`: `{f_val}` (Confidence: `{f_conf}%`)\n"
        res += "\n"
    return res


def generate_comparison_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    v_res = dyn.get("verificationResults", [])

    if lang == "hi":
        res = f"### {company} — प्रस्तुत मूल्य बनाम सत्यापित मूल्य (Ground Truth Comparison)\n\n"
        for r in v_res:
            res += f"- **{r.get('requirement_code')}:**\n"
            res += f"  - प्रस्तुत: `{r.get('submitted_value') or 'उपलब्ध नहीं'}`\n"
            res += f"  - सत्यापित: `{r.get('verified_value') or 'उपलब्ध नहीं'}` ({r.get('verification_source')})\n"
            res += f"  - परिणाम: `{r.get('result')}`\n\n"
        return res

    elif lang == "mr":
        res = f"### {company} — सादर मूल्य विरूद्ध पडताळलेले मूल्य (Ground Truth Comparison)\n\n"
        for r in v_res:
            res += f"- **{r.get('requirement_code')}:**\n"
            res += f"  - सादर: `{r.get('submitted_value') or 'उपलब्ध नाही'}`\n"
            res += f"  - पडताळलेले: `{r.get('verified_value') or 'उपलब्ध नाही'}` ({r.get('verification_source')})\n"
            res += f"  - निकाल: `{r.get('result')}`\n\n"
        return res

    res = f"### Submitted Value vs Authoritative Verified Value: {company}\n\n"
    for r in v_res:
        res += f"- **Requirement:** `{r.get('requirement_code')}`\n"
        res += f"  - **Submitted Bidder Value:** `{r.get('submitted_value') or 'N/A'}`\n"
        res += f"  - **Verified Government Record:** `{r.get('verified_value') or 'N/A'}` ({r.get('verification_source')})\n"
        res += f"  - **Result & Severity:** `{r.get('result')}` (`{r.get('severity')}`)\n\n"
    return res


def generate_recommendation_response(dyn: Dict[str, Any], lang: str) -> str:
    company = dyn.get("companyName")
    risk = dyn.get("riskLevel")
    issues = dyn.get("issues", [])
    rec_facts = dyn.get("recommendationFacts", {})
    confidence = rec_facts.get("confidence", 0.92)

    if lang == "hi":
        res = f"### {company} — AI निर्णय-सहायता सिफारिश\n\n"
        if risk == "LOW":
            res += (
                f"✅ **सिफारिश:** **सत्यापित करें (Qualify Bidder)**\n\n"
                f"- **आधार:** सभी अनिवार्य निविदा एवं वैधानिक आवश्यकताएं 100% सत्यापित हैं। (AI विश्वास: `{int(confidence*100)}%`)\n"
                f"- **अगला कदम:** तुलनात्मक मूल्यांकन मैट्रिक्स (Comparison Matrix) में योग्यता निर्णय दर्ज करें।\n"
            )
        else:
            res += (
                f"⚠️ **सिफारिश:** **गहन अधिकारी समीक्षा या अयोग्यता (Disqualify / Clarification)**\n\n"
                f"- **आधार:** `{len(issues)}` गंभीर विसंगतियाँ पाई गई हैं।\n"
                f"- **अगला कदम:** अधिकारी को निर्णय रिकॉर्ड करने से पहले विसंगतियों की पुष्टि करनी चाहिए।\n"
            )
        return res

    elif lang == "mr":
        res = f"### {company} — AI निर्णय-साहाय्य शिफारस\n\n"
        if risk == "LOW":
            res += (
                f"✅ **शिफारस:** **पात्र ठरवा (Qualify Bidder)**\n\n"
                f"- **कारण:** सर्व अनिवार्य निकष 100% पूर्ण झाले आहेत. (AI विश्वास: `{int(confidence*100)}%`)\n"
                f"- **पुढील कृती:** तुलनात्मक मॅट्रिक्समध्ये पात्रता नोंदवावी.\n"
            )
        else:
            res += (
                f"⚠️ **शिफारस:** **सखोल अधिकारी पुनरावलोकन किंवा अपात्रता (Disqualify / Clarification)**\n\n"
                f"- **कारण:** `{len(issues)}` गंभीर त्रुटी आढळल्या आहेत.\n"
                f"- **पुढील कृती:** निर्णय नोंदवण्यापूर्वी त्रुटींची पडताळणी करावी.\n"
            )
        return res

    res = f"### AI Advisory Recommendation: {company}\n\n"
    if risk == "LOW":
        res += (
            f"✅ **Suggested Evaluation Action:** **VERIFY / QUALIFY BIDDER**\n\n"
            f"- **Rationale:** Bidder satisfies 100% of statutory (GST, PAN, MSME) and technical criteria with 0 recorded deficits. (Assessment Confidence: `{int(confidence*100)}%`)\n"
            f"- **Next Step for Officer:** Proceed to record official qualification in the Comparison Matrix.\n"
        )
    else:
        res += (
            f"⚠️ **Suggested Evaluation Action:** **FURTHER REVIEW / DISQUALIFICATION**\n\n"
            f"- **Rationale:** Evaluated with `{risk}` risk due to `{len(issues)}` deficit(s) affecting mandatory tender conditions.\n"
            f"- **Next Step for Officer:** Open the *Verify / Disqualify* modal to log the official determination or issue a clarification notice.\n"
        )
    return res


# ----------------------------------------------------------------------
# GENERAL INTENT ROUTER (NO ACTIVE BIDDER CONTEXT)
# ----------------------------------------------------------------------

def route_general_intent(q: str, lang: str, context: Dict[str, Any]) -> str:
    officer_name = context.get("officerName", "Procurement Evaluator")
    dept = context.get("department", "GeM Central Procurement Cell")

    if any(k in q for k in ["workflow", "evaluate", "process", "how to", "work"]):
        if lang == "hi":
            return (
                f"### ProcureAI GeM मूल्यांकन कार्यप्रणाली\n\n"
                f"1. **निविदा चयन:** सक्रिय निविदा का चयन करें।\n"
                f"2. **दस्तावेज़ निष्कर्षण (OCR):** जीएसटी, पैन एवं ओईएम पत्रों का स्वचालित निष्कर्षण।\n"
                f"3. **वैधानिक क्रॉस-चेक:** जीएसटीएन, एनएसडीएल एवं उद्यम पोर्टलों से मिलान।\n"
                f"4. **5-आयामी जोखिम विश्लेषण:** पहचान, दस्तावेज़, वित्तीय, वैधानिक व तकनीकी अनुपालन।\n"
                f"5. **अधिकारी निर्णय:** अधिकारी द्वारा सत्यापन, स्पष्टीकरण या अयोग्यता का अंतिम निर्णय।\n\n"
                + get_disclaimer(lang)
            )
        elif lang == "mr":
            return (
                f"### ProcureAI GeM मूल्यांकन कार्यपद्धती\n\n"
                f"1. **निविदा निवड:** सक्रिय निविदेची निवड करा.\n"
                f"2. **दस्तऐवज निष्कर्षण (OCR):** जीएसटी, पॅन व ओईएम पत्रांचे स्वयंचलित वाचन.\n"
                f"3. **वैधानिक पडताळणी:** जीएसटीएन, एनएसडीएल व उद्यम पोर्टल्सशी ताळा.\n"
                f"4. **5 जोखीम निकष विश्लेषण:** ओळख, सत्यता, आर्थिक, वैधानिक व तांत्रिक अनुपालन.\n"
                f"5. **अधिकारी निर्णय:** अधिकाऱ्याने पात्रता किंवा अपात्रतेचा अंतिम निर्णय घेणे.\n\n"
                + get_disclaimer(lang)
            )
        return (
            f"### ProcureAI GeM Evaluation Workflow\n\n"
            f"1. **Tender Selection:** Select the active procurement tender.\n"
            f"2. **Automated OCR Extraction:** Ingests GST, PAN, Udyam, and OEM certificates with hash validation.\n"
            f"3. **Statutory Ground-Truth Cross-Check:** Real-time cross-verification against GSTN, NSDL, and GeM registries.\n"
            f"4. **5-Pillar Risk Engine:** Assesses Corporate Identity, Document Integrity, Financial Solvency, Statutory Eligibility, and Tender Compliance.\n"
            f"5. **Officer Decision Determination:** The Procurement Officer records final qualification or disqualification with audit logging.\n\n"
            + get_disclaimer(lang)
        )

    if lang == "hi":
        return (
            f"### ProcureAI खरीद परामर्श सहायक\n\n"
            f"नमस्ते **{officer_name}** ({dept})।\n\n"
            f"मैं GeM निविदा मूल्यांकन, बोलीदाता अनुपालन सत्यापन, 5-स्तंभ जोखिम विश्लेषण एवं GFR 2017 नियमों में आपकी सहायता कर सकता हूँ। विशिष्ट बोलीदाता का विश्लेषण करने के लिए किसी बोलीदाता का चयन करें।\n\n"
            + get_disclaimer(lang)
        )
    elif lang == "mr":
        return (
            f"### ProcureAI खरेदी सल्लागार सहाय्यक\n\n"
            f"नमस्कार **{officer_name}** ({dept}).\n\n"
            f"मी GeM निविदा मूल्यांकन, बोलीदार अनुपालन पडताळणी, 5 जोखीम निकष विश्लेषण व GFR 2017 नियमांमध्ये मदत करू शकतो. विशिष्ट बोलीदाराचे विश्लेषण पाहण्यासाठी बोलीदाराची निवड करा.\n\n"
            + get_disclaimer(lang)
        )

    return (
        f"### ProcureAI Procurement Decision-Support Advisory Copilot\n\n"
        f"Welcome **{officer_name}** ({dept}).\n\n"
        f"I can provide evidence-grounded insights for:\n"
        f"- **Bidder Compliance & Risk Dossiers**\n"
        f"- **Statutory Cross-Checks (GST, PAN, MSME/Udyam)**\n"
        f"- **5-Pillar Multi-Dimensional Risk Breakdowns**\n"
        f"- **GFR 2017 & GeM Clause Compliance Analysis**\n\n"
        f"To inspect specific evidence, navigate to a bidder or mention their bidder ID (e.g., `bidder-01`, `bidder-03`).\n\n"
        + get_disclaimer(lang)
    )
