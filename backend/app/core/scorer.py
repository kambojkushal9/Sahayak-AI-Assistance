"""Hybrid Scoring Engine: ranks schemes using semantic similarity, eligibility match, and profile boosts."""

from app.config import SEMANTIC_WEIGHT, ELIGIBILITY_WEIGHT, PROFILE_BOOST_WEIGHT


# Occupation-to-category boost mapping
OCCUPATION_BOOSTS = {
    "farmer": ["agriculture", "rural", "insurance"],
    "student": ["education", "scholarship", "skill-development"],
    "self-employed": ["business", "loans", "entrepreneurship"],
    "entrepreneur": ["startup", "entrepreneurship", "loans", "business"],
    "artisan": ["artisans", "skill-development"],
    "salaried": ["pension", "insurance", "tax-saving", "investment"],
    "unemployed": ["employment", "skill-development", "rural"],
    "homemaker": ["women", "maternity", "savings"],
    "retired": ["pension", "social-security", "health"],
}

# Category-based boost for social categories
CATEGORY_BOOSTS = {
    "sc": ["sc-st", "entrepreneurship", "employment", "skill-development"],
    "st": ["sc-st", "entrepreneurship", "employment", "skill-development"],
    "obc": ["entrepreneurship", "employment"],
}

# Goal-to-category mapping
GOAL_BOOSTS = {
    "house": ["housing", "urban"],
    "education": ["education", "scholarship"],
    "job": ["employment", "skill-development"],
    "farming": ["agriculture", "rural", "insurance"],
    "health": ["health", "insurance"],
    "business": ["business", "loans", "entrepreneurship", "startup"],
    "insurance": ["insurance", "social-security", "life-insurance"],
    "pension": ["pension", "social-security", "investment"],
    "women": ["women", "maternity", "savings"],
}


class HybridScorer:
    """Ranks schemes using a weighted combination of semantic similarity, eligibility, and profile boosts."""

    def __init__(
        self,
        semantic_weight: float = None,
        eligibility_weight: float = None,
        profile_boost_weight: float = None,
    ):
        self.semantic_weight = semantic_weight or SEMANTIC_WEIGHT
        self.eligibility_weight = eligibility_weight or ELIGIBILITY_WEIGHT
        self.profile_boost_weight = profile_boost_weight or PROFILE_BOOST_WEIGHT

    def score(
        self,
        semantic_score: float,
        eligibility_score: float,
        scheme: dict,
        user_profile: dict = None,
        goal: str = None,
    ) -> dict:
        """
        Calculate final hybrid score.

        Returns dict with:
          - final_score
          - semantic_score
          - eligibility_score
          - profile_boost
          - boost_reasons (list of explanations)
        """
        profile_boost = 0.0
        boost_reasons = []

        if user_profile:
            occ_boost = self._occupation_boost(scheme, user_profile)
            state_boost = self._state_boost(scheme, user_profile)
            cat_boost = self._category_boost(scheme, user_profile)

            if occ_boost > 0:
                boost_reasons.append(f"Occupation match: +{occ_boost:.2f}")
            if state_boost > 0:
                boost_reasons.append(f"State match: +{state_boost:.2f}")
            if cat_boost > 0:
                boost_reasons.append(f"Category match: +{cat_boost:.2f}")

            profile_boost = occ_boost + state_boost + cat_boost

        # Goal-based boost
        goal_boost = 0.0
        if goal:
            goal_boost = self._goal_boost(scheme, goal)
            if goal_boost > 0:
                boost_reasons.append(f"Goal match ({goal}): +{goal_boost:.2f}")
            profile_boost += goal_boost

        # Normalize profile boost to 0-1 range
        profile_boost = min(profile_boost, 1.0)

        final_score = (
            self.semantic_weight * semantic_score
            + self.eligibility_weight * eligibility_score
            + self.profile_boost_weight * profile_boost
        )

        return {
            "final_score": round(final_score, 4),
            "semantic_score": round(semantic_score, 4),
            "eligibility_score": round(eligibility_score, 4),
            "profile_boost": round(profile_boost, 4),
            "boost_reasons": boost_reasons,
        }

    def _occupation_boost(self, scheme: dict, profile: dict) -> float:
        """Boost score if user's occupation aligns with scheme categories."""
        occupation = (profile.get("occupation") or "").lower()
        if not occupation:
            return 0.0

        boost_categories = OCCUPATION_BOOSTS.get(occupation, [])
        if not boost_categories:
            return 0.0

        scheme_categories = [c.lower() for c in scheme.get("category", [])]
        target_groups = [t.lower() for t in scheme.get("target_group", [])]

        matches = sum(
            1
            for bc in boost_categories
            if any(bc in sc for sc in scheme_categories)
            or any(bc in tg for tg in target_groups)
        )
        return min(matches * 0.25, 0.5)

    def _state_boost(self, scheme: dict, profile: dict) -> float:
        """Boost if scheme targets user's state."""
        user_state = (profile.get("state") or "").lower()
        if not user_state:
            return 0.0

        scheme_state = (scheme.get("eligibility", {}).get("state") or "all").lower()
        if scheme_state == "all":
            return 0.1  # Small boost for national schemes
        if user_state == scheme_state:
            return 0.4  # Large boost for state-specific match
        return 0.0

    def _category_boost(self, scheme: dict, profile: dict) -> float:
        """Boost if user's social category is specifically targeted."""
        user_cat = (profile.get("social_category") or "").lower()
        if not user_cat:
            return 0.0

        boost_categories = CATEGORY_BOOSTS.get(user_cat, [])
        scheme_categories = [c.lower() for c in scheme.get("category", [])]
        target_groups = [t.lower() for t in scheme.get("target_group", [])]

        # Check if scheme specifically targets this social category
        scheme_elig_cats = [
            c.lower() for c in scheme.get("eligibility", {}).get("social_category", [])
        ]
        is_targeted = len(scheme_elig_cats) > 0 and len(scheme_elig_cats) < 4  # Not "all categories"

        if is_targeted and user_cat in scheme_elig_cats:
            return 0.3

        matches = sum(
            1
            for bc in boost_categories
            if any(bc in sc for sc in scheme_categories)
            or any(bc in tg for tg in target_groups)
        )
        return min(matches * 0.15, 0.3)

    def _goal_boost(self, scheme: dict, goal: str) -> float:
        """Boost if scheme matches user's stated goal."""
        goal_lower = goal.lower()
        boost_categories = GOAL_BOOSTS.get(goal_lower, [])
        if not boost_categories:
            return 0.0

        scheme_categories = [c.lower() for c in scheme.get("category", [])]
        matches = sum(1 for bc in boost_categories if bc in scheme_categories)
        return min(matches * 0.3, 0.5)

    def rank_schemes(
        self,
        results: list[dict],
        user_profile: dict = None,
        goal: str = None,
        top_k: int = 5,
    ) -> list[dict]:
        """
        Re-rank a list of retrieval results using hybrid scoring.

        Each result should have: scheme, semantic_score, eligibility_score
        Returns sorted results with final_score added.
        """
        scored = []
        for r in results:
            score_data = self.score(
                semantic_score=r.get("semantic_score", 0.0),
                eligibility_score=r.get("eligibility_score", 0.0),
                scheme=r.get("scheme", {}),
                user_profile=user_profile,
                goal=goal,
            )
            scored.append({**r, **score_data})

        scored.sort(key=lambda x: x["final_score"], reverse=True)
        return scored[:top_k]


# Singleton
_scorer = None


def get_scorer() -> HybridScorer:
    global _scorer
    if _scorer is None:
        _scorer = HybridScorer()
    return _scorer
