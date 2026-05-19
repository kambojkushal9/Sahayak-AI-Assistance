"""Career intelligence API: combined recommendations, skill gap analysis, missed opportunities."""

from fastapi import APIRouter, HTTPException
from app.core.career_engine import get_career_engine
from app.core.jobs import get_job_fetcher
from app.core.database import get_database
from app.core.rag import get_rag_pipeline
from app.models.schemas import (
    CareerRecommendationRequest, CareerRecommendationResponse,
    SkillGapRequest, SkillGapResult,
)
import json

router = APIRouter(prefix="/api/career", tags=["career"])


@router.post("/recommendations", response_model=CareerRecommendationResponse)
async def get_career_recommendations(request: CareerRecommendationRequest):
    """Get combined job + scheme recommendations with skill gap analysis."""
    try:
        engine = get_career_engine()
        fetcher = get_job_fetcher()
        db = get_database()

        # Get user skills from resume analysis
        skills = request.skills
        if not skills and request.user_id:
            analysis = db.get_resume_analysis(request.user_id)
            if analysis:
                data = json.loads(analysis.get("analysis_data", "{}"))
                skills = data.get("skills_detected", [])

        # Fetch jobs
        jobs = []
        if request.include_jobs:
            job_result = await fetcher.search_jobs(
                skills=skills,
                location=request.location,
                per_page=10,
            )
            jobs = job_result.get("jobs", [])

        # Get schemes
        schemes = []
        if request.include_schemes:
            try:
                rag = get_rag_pipeline()
                schemes = rag.get_all_schemes()[:10]
            except Exception:
                schemes = []

        # Generate combined recommendations
        combined = await engine.generate_combined_recommendations(
            jobs=jobs,
            schemes=schemes,
            user_skills=skills,
            goal=request.goal,
        )

        # Skill gap analysis
        skill_gap = None
        if skills:
            skill_gap = await engine.analyze_skill_gap(
                user_skills=skills,
                target_role=request.goal,
                job_listings=jobs,
            )

        # Missed jobs
        missed_jobs = engine.detect_missed_jobs(
            all_jobs=jobs,
            user_skills=skills,
        )

        # Generate career summary
        summary_parts = []
        if combined:
            summary_parts.append(f"Found {len(combined)} career recommendations")
        if skill_gap and skill_gap.missing_skills:
            summary_parts.append(f"with {len(skill_gap.missing_skills)} skills to develop")
        if missed_jobs:
            summary_parts.append(f"and {len(missed_jobs)} opportunities you might be missing")

        return CareerRecommendationResponse(
            combined_recommendations=combined,
            skill_gap=skill_gap,
            missed_jobs=missed_jobs,
            career_summary=". ".join(summary_parts) + "." if summary_parts else "Upload your resume to get personalized recommendations.",
        )

    except Exception as e:
        print(f"[Career Recommendation Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/skill-gap", response_model=SkillGapResult)
async def analyze_skill_gap(request: SkillGapRequest):
    """Analyze skill gap between user skills and target role/jobs."""
    try:
        engine = get_career_engine()
        fetcher = get_job_fetcher()
        db = get_database()

        # Get skills
        skills = request.resume_skills
        if not skills and request.user_id:
            analysis = db.get_resume_analysis(request.user_id)
            if analysis:
                data = json.loads(analysis.get("analysis_data", "{}"))
                skills = data.get("skills_detected", [])

        if not skills:
            raise HTTPException(status_code=400, detail="No skills provided. Upload a resume first.")

        # Get job listings for requirements
        jobs = []
        if request.target_role:
            job_result = await fetcher.search_jobs(query=request.target_role, skills=skills, per_page=5)
            jobs = job_result.get("jobs", [])

        result = await engine.analyze_skill_gap(
            user_skills=skills,
            target_role=request.target_role,
            job_listings=jobs,
        )

        return result
    except HTTPException:
        raise
    except Exception as e:
        print(f"[Skill Gap Error] {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/missed/{user_id}")
async def get_missed_opportunities(user_id: str):
    """Get missed job and scheme opportunities for a user."""
    try:
        engine = get_career_engine()
        fetcher = get_job_fetcher()
        db = get_database()

        # Get user skills
        skills = []
        analysis = db.get_resume_analysis(user_id)
        if analysis:
            data = json.loads(analysis.get("analysis_data", "{}"))
            skills = data.get("skills_detected", [])

        # Get all available jobs
        job_result = await fetcher.search_jobs(skills=skills, per_page=20)
        all_jobs = job_result.get("jobs", [])

        # Get saved jobs to exclude
        saved = db.get_saved_jobs(user_id)
        saved_ids = [j["job_id"] for j in saved]

        missed = engine.detect_missed_jobs(all_jobs, skills, saved_ids)

        return {
            "missed_jobs": [m.model_dump() for m in missed],
            "total_missed": len(missed),
            "message": f"You are missing {len(missed)} job(s) you qualify for" if missed else "No missed opportunities found",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
