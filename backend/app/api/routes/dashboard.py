"""Dashboard API endpoints for saved schemes, history, and recommendations."""

from fastapi import APIRouter
from app.models.schemas import SaveSchemeRequest, FeedbackRequest, DashboardData
from app.core.database import get_database
from app.core.rag import get_rag_pipeline

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/{user_id}")
async def get_dashboard(user_id: str):
    """Get full dashboard data for a user."""
    db = get_database()
    profile_data = db.get_user_profile(user_id)
    saved = db.get_saved_schemes(user_id)
    history = db.get_eligibility_history(user_id, limit=5)

    return DashboardData(
        user_id=user_id,
        profile=profile_data.get("profile") if profile_data else None,
        saved_schemes=saved,
        recent_checks=history,
        recommendations=[],
    ).model_dump()


@router.post("/save-scheme")
async def save_scheme(request: SaveSchemeRequest):
    """Save a scheme for a user."""
    db = get_database()
    db.save_scheme(request.user_id, request.scheme_id, request.scheme_name)
    db.track_event(request.user_id, request.scheme_id, "saved")
    return {"status": "saved", "scheme_id": request.scheme_id}


@router.delete("/save-scheme/{user_id}/{scheme_id}")
async def remove_saved_scheme(user_id: str, scheme_id: str):
    """Remove a saved scheme."""
    db = get_database()
    db.remove_saved_scheme(user_id, scheme_id)
    return {"status": "removed", "scheme_id": scheme_id}


@router.get("/history/{user_id}")
async def get_history(user_id: str):
    """Get eligibility check history."""
    db = get_database()
    history = db.get_eligibility_history(user_id)
    return {"history": history}


@router.post("/feedback")
async def submit_feedback(request: FeedbackRequest):
    """Submit user feedback."""
    db = get_database()
    db.save_feedback(request.user_id, request.rating, request.comment, request.scheme_id)
    return {"status": "received"}


@router.post("/track/{user_id}/{scheme_id}/{action}")
async def track_scheme(user_id: str, scheme_id: str, action: str):
    """Track a scheme interaction (viewed, applied, compared)."""
    if action not in ("viewed", "saved", "applied", "compared"):
        return {"error": "Invalid action"}
    db = get_database()
    db.track_event(user_id, scheme_id, action)
    return {"status": "tracked"}
