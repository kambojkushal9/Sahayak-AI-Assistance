"""Explainability layer: generates human-readable explanations for eligibility results."""

from app.models.schemas import SchemeEligibilityResult, EligibilityStatus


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
        "status": f"{status_emoji[result.status]} {status_text[result.status]}",
        "confidence": f"{int(result.confidence * 100)}%",
        "score": f"{result.score}/{result.max_score}",
        "why_eligible": result.reasons_eligible,
        "why_not_eligible": result.reasons_not_eligible,
        "missing_info": result.missing_info,
        "benefits": result.benefits,
        "documents_required": result.documents_required,
        "next_steps": result.next_steps,
        "official_url": result.official_url
    }
    return explanation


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
