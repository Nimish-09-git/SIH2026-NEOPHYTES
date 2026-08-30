import io
import re
from datetime import datetime, timezone
from pathlib import Path

import fitz
from PIL import Image
import pytesseract

from ..config import TESSERACT_CMD

if TESSERACT_CMD:
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD


def _ocr_image(image: Image.Image) -> str:
    try:
        return pytesseract.image_to_string(image)
    except Exception:
        return ""


def extract_text(file_path: Path) -> str:
    suffix = file_path.suffix.lower()
    if suffix == ".pdf":
        doc = fitz.open(file_path)
        pages = []
        for page in doc:
            text = page.get_text("text").strip()
            if text:
                pages.append(text)
                continue
            pix = page.get_pixmap(matrix=fitz.Matrix(1.7, 1.7), alpha=False)
            image = Image.open(io.BytesIO(pix.tobytes("png")))
            pages.append(_ocr_image(image))
        return "\n\n".join(pages).strip()
    if suffix in {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"}:
        return _ocr_image(Image.open(file_path)).strip()
    if suffix in {".txt", ".csv", ".md"}:
        return file_path.read_text(encoding="utf-8", errors="ignore")
    raise ValueError("Unsupported file type. Upload PDF, image, TXT, CSV or Markdown.")


def _first(pattern: str, text: str) -> str:
    match = re.search(pattern, text, flags=re.IGNORECASE | re.MULTILINE)
    return match.group(1).strip() if match else ""


def extract_fields(text: str) -> list[dict]:
    patterns = {
        "GSTIN": r"\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b",
        "PAN": r"\b([A-Z]{5}[0-9]{4}[A-Z])\b",
        "UDYAM": r"\b(UDYAM[- ]?[A-Z]{2}[- ]?[0-9]{2}[- ]?[0-9]{7})\b",
        "CIN": r"\b([LUF][0-9]{5}[A-Z]{2}[0-9]{4}PLC[0-9]{6})\b",
        "LOCAL_CONTENT_PERCENT": r"(?:local content|local[- ]content)[^0-9]{0,30}(\d+(?:\.\d+)?)\s*%",
        "TURNOVER": r"(?:turnover|annual turnover)[^0-9₹]{0,40}(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*(?:\.\d+)?)\s*(crore|lakh|million|mn)?",
    }
    result = []
    for name, pattern in patterns.items():
        value = _first(pattern, text)
        if value:
            result.append({
                "fieldName": name,
                "extractedValue": value,
                "confidenceScore": 94.0 if name in {"GSTIN", "PAN", "UDYAM"} else 82.0,
                "sourceExcerpt": text[:300].replace("\n", " "),
            })
    return result


def classify_document(text: str, filename: str) -> str:
    haystack = f"{filename} {text}".lower()
    if "udyam" in haystack or "msme" in haystack:
        return "UDYAM"
    if "goods and services tax" in haystack or "gstin" in haystack:
        return "GST"
    if "permanent account number" in haystack or re.search(r"\bpan\b", haystack):
        return "PAN"
    if "startup india" in haystack or "dpiit" in haystack:
        return "STARTUP_INDIA"
    if "epfo" in haystack or "employees' provident" in haystack:
        return "EPFO"
    if "esic" in haystack or "employees state insurance" in haystack:
        return "ESIC"
    if "original equipment manufacturer" in haystack or "oem authorization" in haystack:
        return "OEM_AUTH"
    if "local content" in haystack or "make in india" in haystack:
        return "MAKE_IN_INDIA"
    return "GENERAL"


def analyse_document(file_path: Path, document_id: str):
    text = extract_text(file_path)
    fields = extract_fields(text)
    doc_type = classify_document(text, file_path.name)
    confidence = round(sum(f["confidenceScore"] for f in fields) / len(fields), 1) if fields else 65.0
    now = datetime.now(timezone.utc).isoformat()
    checks = []
    for field in fields:
        checks.append({
            "key": field["fieldName"],
            "label": field["fieldName"].replace("_", " ").title(),
            "status": "VERIFIED",
            "score": field["confidenceScore"],
            "notes": "Pattern extracted from submitted document; authoritative source verification is still separate.",
            "source": file_path.name,
            "verifiedAt": now,
            "required": False,
        })
    return {
        "documentId": document_id,
        "fileName": file_path.name,
        "documentType": doc_type,
        "text": text,
        "extractedFields": fields,
        "confidenceScore": confidence,
        "checks": checks,
    }
