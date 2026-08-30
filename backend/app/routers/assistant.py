from fastapi import APIRouter
from ..models.schemas import AssistantRequest, AssistantResponse
from ..services.assistant_service import answer

router = APIRouter(prefix="/api/assistant", tags=["assistant"])

@router.post("/chat", response_model=AssistantResponse)
def chat(request: AssistantRequest):
    content, model = answer([m.model_dump() for m in request.messages], request.context)
    return {"content": content, "model": model}
