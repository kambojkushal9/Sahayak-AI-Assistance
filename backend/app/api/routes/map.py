"""Opportunity Map API: interactive map data for jobs, schemes, colleges, and skill centers."""

from fastapi import APIRouter, Query
from app.core.opportunity_map import get_opportunity_mapper
from app.core.database import get_database
import json

router = APIRouter(prefix="/api/map", tags=["map"])


@router.get("/opportunities")
async def get_map_opportunities(
    categories: str = Query(default="job,scheme,college,skill_center", description="Comma-separated categories"),
    lat: float = Query(default=None, description="Center latitude"),
    lng: float = Query(default=None, description="Center longitude"),
    radius: float = Query(default=500, description="Radius in km"),
    user_id: str = Query(default=None, description="User ID for personalized results"),
):
    """Get geo-located opportunities for the interactive map."""
    mapper = get_opportunity_mapper()

    cat_list = [c.strip() for c in categories.split(",") if c.strip()]

    # Get user skills if user_id provided
    user_skills = []
    if user_id:
        try:
            db = get_database()
            analysis = db.get_resume_analysis(user_id)
            if analysis:
                data = json.loads(analysis.get("analysis_data", "{}"))
                user_skills = data.get("skills_detected", [])
        except Exception:
            pass

    result = await mapper.get_all_opportunities(
        categories=cat_list,
        center_lat=lat,
        center_lng=lng,
        radius_km=radius,
        user_skills=user_skills,
    )

    return result


@router.get("/categories")
async def get_map_categories():
    """Get available marker categories for filtering."""
    return {
        "categories": [
            {"id": "job", "label": "Jobs", "color": "#2997ff", "icon": "briefcase"},
            {"id": "scheme", "label": "Government Schemes", "color": "#30d158", "icon": "shield"},
            {"id": "college", "label": "Colleges & Universities", "color": "#ffd60a", "icon": "graduation-cap"},
            {"id": "skill_center", "label": "Skill Development Centers", "color": "#bf5af2", "icon": "zap"},
        ]
    }
