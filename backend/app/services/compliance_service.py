from datetime import datetime, timezone
from rapidfuzz.fuzz import ratio


def now():
    return datetime.now(timezone.utc).isoformat()


def _status(ok: bool | None):
    if ok is True:
        return "VERIFIED"
    if ok is False:
        return "FAILED"
    return "NEEDS_REVIEW"


def verify_bidder(req):
    docs = req.extractedDocuments
    gov = req.governmentRecords or {}
    checks = []
    discrepancies = []
    missing = []

    by_type = {d.get("documentType", "GENERAL"): d for d in docs}

    required_map = {
        "GST": "GST Registration",
        "UDYAM": "Udyam/MSME Registration",
        "PAN": "PAN",
    }
    for dtype, label in required_map.items():
        present = dtype in by_type
        if not present:
            missing.append(label)
        checks.append({
            "key": dtype,
            "label": label,
            "status": _status(present),
            "score": 100 if present else 0,
            "notes": "Submitted document detected." if present else "Mandatory baseline document not detected.",
            "source": "Submitted documents",
            "verifiedAt": now(),
            "required": True,
        })

    # Cross-document identifiers vs optional authoritative records.
    extracted = {}
    for doc in docs:
        for field in doc.get("extractedFields", []):
            extracted[field["fieldName"]] = field["extractedValue"]

    for key in ["GSTIN", "PAN", "UDYAM"]:
        authoritative = gov.get(key)
        submitted = extracted.get(key)
        if authoritative and submitted:
            match = str(authoritative).replace(" ", "").upper() == str(submitted).replace(" ", "").upper()
            checks.append({
                "key": f"{key}_CROSS_CHECK",
                "label": f"{key} Cross-Verification",
                "status": _status(match),
                "score": 100 if match else 0,
                "notes": "Submitted value matches supplied authoritative record." if match else f"Submitted value {submitted} differs from authoritative record {authoritative}.",
                "source": "Authoritative verification record",
                "verifiedAt": now(),
                "required": True,
            })
            if not match:
                discrepancies.append({
                    "id": f"disc-{key.lower()}",
                    "title": f"{key} mismatch",
                    "category": "TAX_INCONSISTENCY" if key in {"GSTIN", "PAN"} else "NAME_MISMATCH",
                    "severity": "HIGH",
                    "bidderProfileValue": str(authoritative),
                    "submittedDocValue": str(submitted),
                    "confidenceScore": 99,
                    "aiAssessment": "The identifier differs between submitted evidence and the supplied authoritative record.",
                    "recommendedAction": "Open source evidence and verify the legal entity before final decision.",
                    "sourceDocument": "Submitted documents",
                    "detectedAt": now(),
                    "isResolved": False,
                })

    # Local-content rule when tender provides a threshold.
    required_local = None
    for r in req.tenderRequirements:
        title = f"{r.get('title', '')} {r.get('description', '')}".lower()
        if "local content" in title:
            import re
            m = re.search(r"(\d+(?:\.\d+)?)\s*%", title)
            if m:
                required_local = float(m.group(1))
                break
    submitted_local = extracted.get("LOCAL_CONTENT_PERCENT")
    if required_local is not None:
        value = None
        try:
            value = float(submitted_local)
        except (TypeError, ValueError):
            pass
        ok = value is not None and value >= required_local
        checks.append({
            "key": "MAKE_IN_INDIA",
            "label": "Make in India / Local Content",
            "status": _status(ok),
            "score": 100 if ok else 0,
            "notes": f"Declared {value}% local content against {required_local}% required." if value is not None else "No machine-readable local content declaration detected.",
            "source": "Tender requirement + submitted declaration",
            "verifiedAt": now(),
            "required": True,
        })
        if value is None:
            missing.append("Local Content Declaration")
        elif value < required_local:
            discrepancies.append({
                "id": "disc-local-content",
                "title": "Local content below tender threshold",
                "category": "LOCAL_CONTENT_DEFICIT",
                "severity": "HIGH",
                "bidderProfileValue": f"Required {required_local}%",
                "submittedDocValue": f"Declared {value}%",
                "confidenceScore": 96,
                "aiAssessment": "The declared local-content percentage is below the tender-specific threshold.",
                "recommendedAction": "Review the declaration and tender clause before officer decision.",
                "sourceDocument": "Local content declaration",
                "detectedAt": now(),
                "isResolved": False,
            })

    # Blacklisting is deliberately treated as an authoritative-source check, not inferred from the LLM.
    blacklist = gov.get("BLACKLISTED")
    if blacklist is not None:
        checks.append({
            "key": "BLACKLISTING",
            "label": "Blacklisting / Debarment",
            "status": _status(not blacklist),
            "score": 0 if blacklist else 100,
            "notes": "Authoritative record indicates a blacklisting/debarment hit." if blacklist else "No hit in supplied authoritative verification record.",
            "source": "Authoritative verification record",
            "verifiedAt": now(),
            "required": True,
        })
        if blacklist:
            discrepancies.append({
                "id": "disc-blacklist",
                "title": "Blacklisting / debarment hit",
                "category": "BLACKLIST_HIT",
                "severity": "HIGH",
                "bidderProfileValue": "CLEAR",
                "submittedDocValue": "HIT",
                "confidenceScore": 100,
                "aiAssessment": "The supplied authoritative source reports a blacklisting/debarment hit.",
                "recommendedAction": "Escalate to the procurement officer for statutory review.",
                "sourceDocument": "Authoritative verification record",
                "detectedAt": now(),
                "isResolved": False,
            })

    scores = [c["score"] for c in checks] or [0]
    compliance = round(sum(scores) / len(scores))
    high = sum(1 for d in discrepancies if d["severity"] == "HIGH")
    if high:
        risk = "HIGH"
    elif compliance < 75 or discrepancies or missing:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    if risk == "LOW" and not missing:
        status = "RECOMMENDED_FOR_QUALIFICATION"
        badge = "Recommended for Qualification"
        summary = "No material issue was detected by the current automated checks."
    elif high:
        status = "HIGH_RISK_FLAGGED_FOR_DISQUALIFICATION"
        badge = "High Risk — Officer Review Required"
        summary = "One or more high-severity verification issues require officer review."
    else:
        status = "INCOMPLETE_SUBMISSION_REQUIRES_CLARIFICATION"
        badge = "Clarification Required"
        summary = "The submission contains missing or unresolved requirements."

    return {
        "complianceScore": compliance,
        "riskLevel": risk,
        "checks": checks,
        "discrepancies": discrepancies,
        "missingDocuments": missing,
        "recommendation": {
            "status": status,
            "badgeText": badge,
            "summary": summary,
            "justification": "The recommendation is based on explicit rule checks and supplied evidence; it is advisory only.",
            "suggestedNextStep": "Procurement Officer should review evidence and record the final decision.",
            "confidence": 91 if checks else 60,
        },
    }
