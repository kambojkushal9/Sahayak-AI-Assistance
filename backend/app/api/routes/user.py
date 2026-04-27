"""User profile API endpoints for persistent profile management."""

from fastapi import APIRouter
from app.core.database import get_database
from app.models.schemas import UserProfile

router = APIRouter(prefix="/api/user", tags=["user"])


@router.post("/profile")
async def save_profile(user_id: str, profile: UserProfile):
    """Create or update a user profile."""
    db = get_database()
    db.save_user_profile(user_id, profile.model_dump())
    return {"status": "saved", "user_id": user_id}


@router.get("/profile/{user_id}")
async def get_profile(user_id: str):
    """Get a user's saved profile."""
    db = get_database()
    data = db.get_user_profile(user_id)
    if not data:
        return {"user_id": user_id, "profile": None}
    return data


@router.get("/saved-schemes/{user_id}")
async def get_saved_schemes(user_id: str):
    """Get user's saved schemes."""
    db = get_database()
    schemes = db.get_saved_schemes(user_id)
    return {"user_id": user_id, "saved_schemes": schemes}


@router.get("/tracking/{user_id}")
async def get_tracking(user_id: str):
    """Get user's scheme interaction history."""
    db = get_database()
    events = db.get_tracking_history(user_id)
    return {"user_id": user_id, "events": events}
