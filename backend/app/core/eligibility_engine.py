"""Rule-based eligibility scoring engine with partial eligibility and missing data handling."""

from app.models.schemas import EligibilityStatus, SchemeEligibilityResult, UserProfile


class EligibilityEngine:
    """Evaluates user eligibility against scheme criteria using deterministic rules."""

    def check_single(self, profile: UserProfile, scheme: dict) -> SchemeEligibilityResult:
        elig = scheme.get("eligibility", {})
        score = 0
        max_score = 0
        reasons_yes = []
        reasons_no = []
        missing = []
        penalty = 0.0

        # 1. Age check
        max_score += 1
        if profile.age is not None:
            age_min = elig.get("age", {}).get("min", 0)
            age_max = elig.get("age", {}).get("max")
            if profile.age >= age_min and (age_max is None or profile.age <= age_max):
                score += 1
                reasons_yes.append(f"Age {profile.age} meets requirement ({age_min}-{age_max or 'no limit'})")
            else:
                reasons_no.append(f"Age {profile.age} outside range ({age_min}-{age_max or 'no limit'})")
        else:
            missing.append("age")
            penalty += 0.2

        # 2. Income check
        income_max = elig.get("income", {}).get("max")
        if income_max:
            max_score += 1
            if profile.income is not None:
                if profile.income <= income_max:
                    score += 1
                    reasons_yes.append(f"Income ₹{profile.income:,} within limit (₹{income_max:,})")
                else:
                    reasons_no.append(f"Income ₹{profile.income:,} exceeds limit (₹{income_max:,})")
            else:
                missing.append("income")
                penalty += 0.2

        # 3. Gender check
        gender_req = elig.get("gender", "any")
        if gender_req != "any":
            max_score += 1
            if profile.gender:
                if profile.gender.lower() == gender_req.lower():
                    score += 1
                    reasons_yes.append(f"Gender '{profile.gender}' matches requirement")
                else:
                    reasons_no.append(f"Scheme requires gender: {gender_req}")
            else:
                missing.append("gender")
                penalty += 0.15

        # 4. Occupation check
        occ_list = elig.get("occupation", ["any"])
        if "any" not in occ_list:
            max_score += 1
            if profile.occupation:
                occ_lower = [o.lower() for o in occ_list]
                if profile.occupation.lower() in occ_lower or any(
                    o in profile.occupation.lower() for o in occ_lower
                ):
                    score += 1
                    reasons_yes.append(f"Occupation '{profile.occupation}' matches target group")
                else:
                    reasons_no.append(f"Scheme targets: {', '.join(occ_list)}. Your occupation: {profile.occupation}")
            else:
                missing.append("occupation")
                penalty += 0.15

        # 5. Social category check
        cat_list = elig.get("social_category", [])
        if cat_list:
            max_score += 1
            if profile.social_category:
                cat_lower = [c.lower() for c in cat_list]
                if profile.social_category.lower() in cat_lower:
                    score += 1
                    reasons_yes.append(f"Category '{profile.social_category}' is eligible")
                else:
                    reasons_no.append(f"Scheme targets categories: {', '.join(cat_list)}")
            else:
                missing.append("social_category")
                penalty += 0.1

        # 6. State check
        state_req = elig.get("state", "all")
        if state_req != "all":
            max_score += 1
            if profile.state:
                if profile.state.lower() == state_req.lower():
                    score += 1
                    reasons_yes.append(f"State '{profile.state}' is covered")
                else:
                    reasons_no.append(f"Scheme only for: {state_req}")
            else:
                missing.append("state")
                penalty += 0.1

        # Calculate status
        if max_score == 0:
            max_score = 1
        raw_ratio = score / max_score
        confidence = max(0.0, raw_ratio - penalty)

        if len(reasons_no) == 0 and len(missing) == 0:
            status = EligibilityStatus.ELIGIBLE
        elif raw_ratio >= 0.7 and len(reasons_no) == 0:
            status = EligibilityStatus.ELIGIBLE
        elif raw_ratio >= 0.4 or (len(missing) > 0 and len(reasons_no) == 0):
            status = EligibilityStatus.PARTIALLY_ELIGIBLE
        else:
            status = EligibilityStatus.NOT_ELIGIBLE

        return SchemeEligibilityResult(
            scheme_id=scheme["id"],
            scheme_name=scheme["name"],
            status=status,
            score=score,
            max_score=max_score,
            confidence=round(confidence, 2),
            reasons_eligible=reasons_yes,
            reasons_not_eligible=reasons_no,
            missing_info=missing,
            benefits=scheme.get("benefits", []),
            documents_required=scheme.get("documents_required", []),
            next_steps=scheme.get("application_process", []),
            official_url=scheme.get("official_url", ""),
            benefit_amount=scheme.get("benefit_amount"),
            benefit_type=scheme.get("benefit_type"),
        )

    def check_all(self, profile: UserProfile, schemes: list[dict]) -> dict:
        eligible = []
        partial = []
        not_eligible = []

        for scheme in schemes:
            result = self.check_single(profile, scheme)
            if result.status == EligibilityStatus.ELIGIBLE:
                eligible.append(result)
            elif result.status == EligibilityStatus.PARTIALLY_ELIGIBLE:
                partial.append(result)
            else:
                not_eligible.append(result)

        # Sort by confidence
        eligible.sort(key=lambda x: x.confidence, reverse=True)
        partial.sort(key=lambda x: x.confidence, reverse=True)

        return {
            "eligible": eligible,
            "partially_eligible": partial,
            "not_eligible": not_eligible,
            "profile_completeness": profile.completeness_score()
        }


_engine = None

def get_eligibility_engine() -> EligibilityEngine:
    global _engine
    if _engine is None:
        _engine = EligibilityEngine()
    return _engine
