"""Resume upload and analysis API endpoints."""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from app.core.resume_analyzer import get_resume_analyzer
from app.core.database import get_database
from app.models.schemas import ResumeUploadResponse, ResumeAnalysisResult
import json
from datetime import datetime

router = APIRouter(prefix="/api/resume", tags=["resume"])


@router.post("/analyze", response_model=ResumeUploadResponse)
async def analyze_resume(
    file: UploadFile = File(..., description="PDF resume file"),
    user_id: str = Form(default="", description="User ID for caching results"),
):
    """Upload and analyze a PDF resume using AI."""
    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    # Check file size (max 10MB)
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Maximum 10MB.")

    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded")

    try:
        analyzer = get_resume_analyzer()
        result = await analyzer.analyze_pdf(contents, user_id)

        # Cache results in database if user_id provided
        if user_id:
            db = get_database()
            db.save_resume_analysis(user_id, result.model_dump())

        return ResumeUploadResponse(
            message="Resume analyzed successfully",
            analysis=result,
        )
    except Exception as e:
        print(f"[Resume Upload Error] {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@router.get("/results/{user_id}", response_model=ResumeAnalysisResult)
async def get_resume_results(user_id: str):
    """Get cached resume analysis results for a user."""
    try:
        db = get_database()
        analysis = db.get_resume_analysis(user_id)

        if not analysis:
            raise HTTPException(status_code=404, detail="No resume analysis found. Upload a resume first.")

        data = json.loads(analysis.get("analysis_data", "{}"))
        data["user_id"] = user_id
        data["analyzed_at"] = analysis.get("analyzed_at", "")
        return ResumeAnalysisResult(**data)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
