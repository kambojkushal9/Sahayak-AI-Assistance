"""Eligibility check API endpoint (Quick Form Mode)."""

from fastapi import APIRouter
from app.models.schemas import EligibilityRequest, EligibilityResponse, UserProfile
from app.core.eligibility_engine import get_eligibility_engine
from app.core.rag import get_rag_pipeline
from app.core.explainability import format_eligibility_explanation

router = APIRouter(prefix="/api/eligibility", tags=["eligibility"])


@router.post("", response_model=EligibilityResponse)
async def check_eligibility(request: EligibilityRequest):
    """Check eligibility against all schemes based on user profile."""
    profile = UserProfile(
        age=request.age,
        income=request.income,
        state=request.state,
        gender=request.gender,
        occupation=request.occupation,
        social_category=request.social_category,
        is_rural=request.is_rural,
        has_land=request.has_land,
        has_bank_account=request.has_bank_account,
        is_bpl=request.is_bpl
    )

    engine = get_eligibility_engine()
    rag = get_rag_pipeline()
    all_schemes = rag.get_all_schemes()
    results = engine.check_all(profile, all_schemes)

    return EligibilityResponse(
        eligible=results["eligible"],
        partially_eligible=results["partially_eligible"],
        not_eligible=results["not_eligible"],
        profile_completeness=results["profile_completeness"]
    )


@router.post("/scheme/{scheme_id}")
async def check_scheme_eligibility(scheme_id: str, request: EligibilityRequest):
    """Check eligibility for a specific scheme."""
    profile = UserProfile(
        age=request.age, income=request.income, state=request.state,
        gender=request.gender, occupation=request.occupation,
        social_category=request.social_category
    )
    rag = get_rag_pipeline()
    scheme = rag.get_scheme_by_id(scheme_id)
    if not scheme:
        return {"error": "Scheme not found"}

    engine = get_eligibility_engine()
    result = engine.check_single(profile, scheme)
    return format_eligibility_explanation(result)
