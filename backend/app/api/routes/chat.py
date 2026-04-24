"""Chat API endpoint."""

from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.core.agent import get_agent

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Process a chat message and return agent response."""
    try:
        agent = get_agent()
        result = await agent.chat(
            session_id=request.session_id,
            message=request.message,
            language=request.language
        )
        return ChatResponse(**result)
    except Exception as e:
        print(f"[Chat Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{session_id}")
async def clear_session(session_id: str):
    """Clear a chat session."""
    from app.core.state_manager import get_state_manager
    from app.core.memory import get_memory
    get_state_manager().reset_session(session_id)
    get_memory().clear(session_id)
    return {"status": "cleared", "session_id": session_id}
