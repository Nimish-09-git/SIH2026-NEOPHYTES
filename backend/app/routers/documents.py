from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

from ..config import UPLOAD_DIR
from ..services.ocr_service import analyse_document

router = APIRouter(prefix="/api/documents", tags=["documents"])
ALLOWED = {".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp", ".txt", ".csv", ".md"}

@router.post("/analyze")
async def analyze_document(file: UploadFile = File(...)):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED:
        raise HTTPException(status_code=400, detail="Unsupported file type")
    document_id = f"doc-{uuid4().hex[:12]}"
    destination = UPLOAD_DIR / f"{document_id}{suffix}"
    destination.write_bytes(await file.read())
    try:
        result = analyse_document(destination, document_id)
        result["storagePath"] = str(destination.relative_to(UPLOAD_DIR.parent))
        return result
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Document analysis failed: {exc}") from exc
