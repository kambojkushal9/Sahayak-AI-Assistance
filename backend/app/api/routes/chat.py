"""Chat API endpoint with session persistence."""

from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.core.agent import get_agent
from app.core.database import get_database

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Process a chat message and return agent response."""
    try:
        agent = get_agent()
        db = get_database()

        # Ensure chat session exists for authenticated users
        if request.user_id:
            db.create_chat_session(
                session_id=request.session_id,
                user_id=request.user_id,
                language=request.language or "en",
                goal=request.goal or "",
            )
            # Save user message
            db.save_chat_message(request.session_id, "user", request.message)

        result = await agent.chat(
            session_id=request.session_id,
            message=request.message,
            language=request.language,
            goal=request.goal,
            user_id=request.user_id,
        )

        # Save assistant reply & update session title from first message
        if request.user_id:
            db.save_chat_message(request.session_id, "assistant", result.get("reply", ""))
            # Auto-title the session based on the user's first message
            sessions = db.get_chat_messages(request.session_id)
            if len(sessions) <= 2:  # First exchange
                title = request.message[:60] + ("..." if len(request.message) > 60 else "")
                db.update_chat_session_title(request.session_id, title)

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


@router.get("/sessions/{user_id}")
async def get_user_sessions(user_id: str):
    """Get all chat sessions for a user."""
    db = get_database()
    sessions = db.get_user_chat_sessions(user_id)
    return {"sessions": sessions}


@router.get("/messages/{session_id}")
async def get_session_messages(session_id: str):
    """Get all messages for a chat session."""
    db = get_database()
    messages = db.get_chat_messages(session_id)
    return {"messages": messages}
