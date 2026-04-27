"""Missed Schemes Detector: identifies schemes the user might be eligible for but weren't shown."""

from app.models.schemas import MissedSchemeAlert, UserProfile, EligibilityStatus


class MissedDetector:
    """Detects potentially eligible schemes that weren't in the top results."""

    def detect(
        self,
        profile: UserProfile,
        all_schemes: list[dict],
        shown_scheme_ids: list[str],
        eligibility_results: dict = None,
    ) -> list[MissedSchemeAlert]:
        """
        Compare all possible schemes against shown schemes.

        Logic: missed = eligible_schemes - shown_schemes
        Uses relaxed criteria to catch edge cases.
        """
        missed = []
        shown_set = set(shown_scheme_ids)

        for scheme in all_schemes:
            sid = scheme["id"]
            if sid in shown_set:
                continue

            # Check with relaxed criteria
            match_score, reasons, missing = self._relaxed_check(profile, scheme)

            if match_score >= 0.4:  # Relaxed threshold
                benefit_text = ""
                if scheme.get("benefit_amount"):
                    amt = scheme["benefit_amount"]
                    btype = scheme.get("benefit_type", "")
                    benefit_text = f"₹{amt:,.0f} {btype}"
                elif scheme.get("benefits"):
                    benefit_text = scheme["benefits"][0] if scheme["benefits"] else ""

                missed.append(
                    MissedSchemeAlert(
                        scheme_id=sid,
                        scheme_name=scheme["name"],
                        reason="; ".join(reasons) if reasons else "Potentially eligible based on profile",
                        potential_benefit=benefit_text,
                        missing_fields=missing,
                    )
                )

        # Sort by relevance (fewer missing fields = more likely eligible)
        missed.sort(key=lambda x: len(x.missing_fields))
        return missed[:5]  # Return top 5 missed

    def _relaxed_check(self, profile: UserProfile, scheme: dict) -> tuple:
        """
        Relaxed eligibility check — more permissive than the strict engine.
        Returns (score, reasons, missing_fields).
        """
        elig = scheme.get("eligibility", {})
        score = 0
        max_score = 0
        reasons = []
        missing = []

        # Age check (relaxed: allow if missing)
        if elig.get("age"):
            max_score += 1
            if profile.age is not None:
                age_min = elig["age"].get("min", 0)
                age_max = elig["age"].get("max") or 200
                if age_min <= profile.age <= age_max:
                    score += 1
                    reasons.append(f"Age {profile.age} fits range")
            else:
                score += 0.5  # Partial credit if unknown
                missing.append("age")

        # Income check (relaxed)
        income_max = elig.get("income", {}).get("max")
        if income_max:
            max_score += 1
            if profile.income is not None:
                if profile.income <= income_max:
                    score += 1
                    reasons.append(f"Income within limit")
            else:
                score += 0.5
                missing.append("income")

        # Occupation check (relaxed)
        occ_list = elig.get("occupation", ["any"])
        if "any" not in occ_list:
            max_score += 1
            if profile.occupation:
                occ_lower = [o.lower() for o in occ_list]
                if profile.occupation.lower() in occ_lower or any(
                    o in profile.occupation.lower() for o in occ_lower
                ):
                    score += 1
                    reasons.append(f"Occupation '{profile.occupation}' matches")
            else:
                score += 0.3
                missing.append("occupation")

        # Gender check
        gender_req = elig.get("gender", "any")
        if gender_req != "any":
            max_score += 1
            if profile.gender:
                if profile.gender.lower() == gender_req.lower():
                    score += 1
                    reasons.append("Gender matches")
                else:
                    score -= 0.5  # Penalty for mismatch
            else:
                score += 0.3
                missing.append("gender")

        # Category check
        cat_list = elig.get("social_category", [])
        if cat_list:
            max_score += 1
            if profile.social_category:
                if profile.social_category.lower() in [c.lower() for c in cat_list]:
                    score += 1
                    reasons.append(f"Category '{profile.social_category}' eligible")
            else:
                score += 0.5
                missing.append("social_category")

        normalized = score / max(max_score, 1)
        return normalized, reasons, missing

    def generate_alert_message(self, missed: list[MissedSchemeAlert], language: str = "en") -> str:
        """Generate a human-readable alert about missed schemes."""
        if not missed:
            return ""

        count = len(missed)
        if language == "hi":
            msg = f"⚠️ आप {count} और योजनाओं के लिए पात्र हो सकते हैं जो आपको नहीं दिखाई गईं:\n"
            for m in missed[:3]:
                msg += f"  • {m.scheme_name}"
                if m.potential_benefit:
                    msg += f" — {m.potential_benefit}"
                msg += "\n"
        else:
            msg = f"⚠️ You may be eligible for {count} more scheme(s) not shown:\n"
            for m in missed[:3]:
                msg += f"  • {m.scheme_name}"
                if m.potential_benefit:
                    msg += f" — {m.potential_benefit}"
                msg += "\n"

        return msg.strip()


# Singleton
_detector = None


def get_missed_detector() -> MissedDetector:
    global _detector
    if _detector is None:
        _detector = MissedDetector()
    return _detector
