"""Enhanced dashboard API: aggregates all user data into a single response."""

from fastapi import APIRouter, HTTPException
from app.core.database import get_database
from app.core.jobs import get_job_fetcher
from app.core.career_engine import get_career_engine
import json

router = APIRouter(prefix="/api/dashboard", tags=["dashboard-enhanced"])


@router.get("/enhanced/{user_id}")
async def get_enhanced_dashboard(user_id: str):
    """Get unified dashboard data: profile, schemes, jobs, resume, missed opportunities."""
    try:
        db = get_database()

        # Profile
        profile_data = db.get_user_profile(user_id)
        profile = profile_data.get("profile") if profile_data else None

        # Saved schemes
        saved_schemes = db.get_saved_schemes(user_id)

        # Saved jobs
        saved_jobs = db.get_saved_jobs(user_id)

        # Resume analysis
        resume_analysis = None
        resume_score = 0
        user_skills = []
        analysis_raw = db.get_resume_analysis(user_id)
        if analysis_raw:
            data = json.loads(analysis_raw.get("analysis_data", "{}"))
            resume_analysis = {
                "skills_detected": data.get("skills_detected", []),
                "resume_score": data.get("resume_score", 0),
                "domain": data.get("domain", ""),
                "job_roles_suggested": data.get("job_roles_suggested", []),
                "missing_skills": data.get("missing_skills", []),
                "analyzed_at": analysis_raw.get("analyzed_at", ""),
            }
            resume_score = data.get("resume_score", 0)
            user_skills = data.get("skills_detected", [])

        # Recent checks
        recent_checks = db.get_eligibility_history(user_id) if hasattr(db, 'get_eligibility_history') else []

        # Missed opportunities count
        missed_count = 0
        try:
            fetcher = get_job_fetcher()
            engine = get_career_engine()
            if user_skills:
                job_result = await fetcher.search_jobs(skills=user_skills, per_page=15)
                all_jobs = job_result.get("jobs", [])
                saved_ids = [j.get("job_id", "") for j in saved_jobs]
                missed = engine.detect_missed_jobs(all_jobs, user_skills, saved_ids)
                missed_count = len(missed)
        except Exception:
            pass

        # Quick stats
        stats = {
            "saved_schemes": len(saved_schemes),
            "saved_jobs": len(saved_jobs),
            "resume_score": round(resume_score * 100) if resume_score <= 1 else resume_score,
            "skills_count": len(user_skills),
            "missed_opportunities": missed_count,
        }

        return {
            "user_id": user_id,
            "profile": profile,
            "saved_schemes": saved_schemes,
            "saved_jobs": saved_jobs,
            "resume_analysis": resume_analysis,
            "recent_checks": recent_checks[:5] if isinstance(recent_checks, list) else [],
            "stats": stats,
        }

    except Exception as e:
        print(f"[Enhanced Dashboard Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))
