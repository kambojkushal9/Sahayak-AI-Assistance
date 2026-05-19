"""Job search and recommendation API endpoints."""

from fastapi import APIRouter, HTTPException, Query
from app.core.jobs import get_job_fetcher
from app.core.database import get_database
from app.models.schemas import JobSearchResponse, SaveJobRequest

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.get("", response_model=JobSearchResponse)
async def search_jobs(
    query: str = Query(default="", description="Search query"),
    skills: str = Query(default="", description="Comma-separated skills"),
    location: str = Query(default="", description="Job location"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=10, ge=1, le=50),
):
    """Search for jobs based on query, skills, and location."""
    try:
        fetcher = get_job_fetcher()
        skill_list = [s.strip() for s in skills.split(",") if s.strip()] if skills else []

        result = await fetcher.search_jobs(
            query=query,
            skills=skill_list,
            location=location or None,
            page=page,
            per_page=per_page,
        )
        return JobSearchResponse(**result)
    except Exception as e:
        print(f"[Jobs Search Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recommended/{user_id}")
async def get_recommended_jobs(user_id: str):
    """Get AI-recommended jobs based on user's resume and profile."""
    try:
        db = get_database()
        fetcher = get_job_fetcher()

        # Get user's resume analysis for skills
        analysis = db.get_resume_analysis(user_id)
        skills = []
        if analysis:
            import json
            data = json.loads(analysis.get("analysis_data", "{}"))
            skills = data.get("skills_detected", [])

        # Get user profile for location
        profile = db.get_user_profile(user_id)
        location = None
        if profile and profile.get("profile"):
            location = profile["profile"].get("state")

        result = await fetcher.search_jobs(
            query="",
            skills=skills,
            location=location,
            page=1,
            per_page=10,
        )

        # Re-rank based on profile
        if profile and profile.get("profile"):
            result["jobs"] = fetcher.match_jobs_to_profile(result["jobs"], profile["profile"])

        return JobSearchResponse(**result)
    except Exception as e:
        print(f"[Job Recommendation Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/save")
async def save_job(request: SaveJobRequest):
    """Save a job to user's dashboard."""
    try:
        db = get_database()
        db.save_job(request.user_id, request.job_id, request.title, request.company, request.apply_link)
        return {"status": "saved", "job_id": request.job_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/save/{user_id}/{job_id}")
async def remove_saved_job(user_id: str, job_id: str):
    """Remove a saved job."""
    try:
        db = get_database()
        db.remove_saved_job(user_id, job_id)
        return {"status": "removed", "job_id": job_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/saved/{user_id}")
async def get_saved_jobs(user_id: str):
    """Get all saved jobs for a user."""
    try:
        db = get_database()
        jobs = db.get_saved_jobs(user_id)
        return {"saved_jobs": jobs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
