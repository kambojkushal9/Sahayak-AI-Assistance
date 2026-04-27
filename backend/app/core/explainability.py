"""Explainability layer: generates human-readable explanations with full transparency."""

from app.models.schemas import SchemeEligibilityResult, EligibilityStatus, ExplainabilityResult


def format_eligibility_explanation(result: SchemeEligibilityResult, language: str = "en") -> dict:
    """Generate a structured, human-readable explanation."""
    status_emoji = {
        EligibilityStatus.ELIGIBLE: "✅",
        EligibilityStatus.PARTIALLY_ELIGIBLE: "⚠️",
        EligibilityStatus.NOT_ELIGIBLE: "❌"
    }
    status_text = {
        EligibilityStatus.ELIGIBLE: "Eligible" if language == "en" else "पात्र",
        EligibilityStatus.PARTIALLY_ELIGIBLE: "Partially Eligible" if language == "en" else "आंशिक रूप से पात्र",
        EligibilityStatus.NOT_ELIGIBLE: "Not Eligible" if language == "en" else "अपात्र"
    }

    explanation = {
        "scheme_name": result.scheme_name,
        "scheme_id": result.scheme_id,
        "status": f"{status_emoji[result.status]} {status_text[result.status]}",
        "confidence": f"{int(result.confidence * 100)}%",
        "score": f"{result.score}/{result.max_score}",
        "why_eligible": result.reasons_eligible,
        "why_not_eligible": result.reasons_not_eligible,
        "missing_info": result.missing_info,
        "benefits": result.benefits,
        "documents_required": result.documents_required,
        "next_steps": result.next_steps,
        "official_url": result.official_url,
        "benefit_amount": result.benefit_amount,
        "benefit_type": result.benefit_type,
    }
    return explanation


def build_explainability(
    result: SchemeEligibilityResult,
    semantic_score: float = 0.0,
) -> ExplainabilityResult:
    """Build full explainability output combining eligibility and similarity scores."""
    confidence = (result.confidence + semantic_score) / 2 if semantic_score > 0 else result.confidence

    return ExplainabilityResult(
        scheme_id=result.scheme_id,
        scheme_name=result.scheme_name,
        why=result.reasons_eligible,
        why_not=result.reasons_not_eligible,
        missing_info=result.missing_info,
        confidence=round(confidence, 2),
        eligibility_score=result.confidence,
        similarity_score=round(semantic_score, 2),
    )


def generate_summary(eligible: list, partial: list, language: str = "en") -> str:
    """Generate a conversational summary of results."""
    parts = []
    if language == "en":
        if eligible:
            parts.append(f"Great news! You are **eligible** for {len(eligible)} scheme(s):")
            for r in eligible[:3]:
                parts.append(f"  ✅ **{r.scheme_name}** (Confidence: {int(r.confidence * 100)}%)")
        if partial:
            parts.append(f"\nYou are **partially eligible** for {len(partial)} scheme(s):")
            for r in partial[:3]:
                parts.append(f"  ⚠️ **{r.scheme_name}** — {', '.join(r.missing_info) if r.missing_info else 'more info needed'}")
        if not eligible and not partial:
            parts.append("Based on your profile, I couldn't find matching schemes. Try providing more details.")
    else:
        if eligible:
            parts.append(f"बधाई! आप {len(eligible)} योजना(ओं) के लिए **पात्र** हैं:")
            for r in eligible[:3]:
                parts.append(f"  ✅ **{r.scheme_name}** (विश्वास: {int(r.confidence * 100)}%)")
        if partial:
            parts.append(f"\nआप {len(partial)} योजना(ओं) के लिए **आंशिक रूप से पात्र** हैं:")
            for r in partial[:3]:
                parts.append(f"  ⚠️ **{r.scheme_name}**")
    return "\n".join(parts)


def generate_full_explanation(
    eligible_results: list[SchemeEligibilityResult],
    partial_results: list[SchemeEligibilityResult],
    semantic_scores: dict = None,
    language: str = "en",
) -> list[ExplainabilityResult]:
    """Generate full explainability for all results."""
    explanations = []
    scores = semantic_scores or {}

    for r in eligible_results + partial_results:
        sem_score = scores.get(r.scheme_id, 0.0)
        explanations.append(build_explainability(r, sem_score))

    explanations.sort(key=lambda x: x.confidence, reverse=True)
    return explanations
