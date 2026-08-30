from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["system"])

@router.get("/health")
def health():
    return {"status": "ok", "service": "ProcureAI Backend", "version": "1.0.0"}
