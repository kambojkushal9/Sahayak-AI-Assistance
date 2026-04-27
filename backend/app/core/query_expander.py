"""Query Expansion: expands user queries with synonyms and related terms for improved retrieval."""


# Static expansion dictionaries
OCCUPATION_EXPANSIONS = {
    "farmer": ["agriculture schemes", "kisan yojana", "crop insurance", "farming subsidies", "rural development"],
    "student": ["education schemes", "scholarships", "skill development", "student loans", "academic support"],
    "self-employed": ["business loans", "MUDRA yojana", "self employment schemes", "micro enterprise"],
    "entrepreneur": ["startup schemes", "business funding", "MUDRA loans", "stand up india", "PMEGP"],
    "artisan": ["vishwakarma yojana", "craftsperson schemes", "traditional trades", "handicraft support"],
    "salaried": ["pension schemes", "NPS", "tax saving", "insurance", "provident fund"],
    "unemployed": ["employment schemes", "skill training", "job guarantee", "MGNREGA", "DDU-GKY"],
    "homemaker": ["women schemes", "maternity benefits", "self help groups", "sukanya samriddhi"],
    "retired": ["pension schemes", "senior citizen schemes", "health insurance elderly"],
}

GOAL_EXPANSIONS = {
    "house": ["housing scheme", "PM Awas Yojana", "home loan subsidy", "affordable housing", "PMAY"],
    "education": ["scholarship", "education loan", "student support", "skill development", "academic funding"],
    "job": ["employment guarantee", "skill training", "placement support", "MGNREGA", "DDU-GKY", "job scheme"],
    "farming": ["farmer support", "kisan yojana", "crop insurance", "agriculture subsidy", "PM-KISAN"],
    "health": ["health insurance", "Ayushman Bharat", "medical coverage", "PMJAY", "hospital scheme"],
    "business": ["business loan", "MUDRA yojana", "startup funding", "enterprise support", "PMEGP"],
    "insurance": ["life insurance", "accident insurance", "PMSBY", "PMJJBY", "social security"],
    "pension": ["pension scheme", "Atal Pension", "NPS", "retirement benefit", "old age support"],
    "women": ["women empowerment", "maternity benefit", "girl child scheme", "sukanya samriddhi", "women entrepreneurship"],
}

CATEGORY_EXPANSIONS = {
    "sc": ["scheduled caste schemes", "SC welfare", "reservation benefits", "SC entrepreneurship"],
    "st": ["scheduled tribe schemes", "ST welfare", "tribal development", "ST entrepreneurship"],
    "obc": ["OBC welfare schemes", "backward classes support"],
    "general": ["general category schemes"],
}

KEYWORD_EXPANSIONS = {
    "loan": ["credit", "lending", "finance", "subsidy", "funding"],
    "insurance": ["coverage", "protection", "bima", "suraksha"],
    "pension": ["retirement", "old age", "social security"],
    "subsidy": ["financial assistance", "grant", "support", "benefit"],
    "health": ["medical", "hospital", "healthcare", "treatment"],
    "education": ["study", "learning", "school", "college", "university"],
    "housing": ["home", "house", "shelter", "accommodation", "awas"],
    "employment": ["job", "work", "career", "livelihood", "rojgar"],
    "women": ["female", "girl", "mahila", "lady"],
    "rural": ["village", "gram", "countryside"],
}


class QueryExpander:
    """Expands user queries with related terms for better retrieval coverage."""

    def expand(
        self,
        query: str,
        occupation: str = None,
        goal: str = None,
        social_category: str = None,
        max_expansions: int = 3,
    ) -> list[str]:
        """
        Expand a query into multiple search queries.

        Returns list of queries: [original, expanded1, expanded2, ...]
        """
        queries = [query]

        # Occupation-based expansion
        if occupation:
            occ_lower = occupation.lower()
            if occ_lower in OCCUPATION_EXPANSIONS:
                expansions = OCCUPATION_EXPANSIONS[occ_lower]
                queries.append(f"{query} {' '.join(expansions[:2])}")

        # Goal-based expansion
        if goal:
            goal_lower = goal.lower()
            if goal_lower in GOAL_EXPANSIONS:
                expansions = GOAL_EXPANSIONS[goal_lower]
                queries.append(f"{' '.join(expansions[:3])}")

        # Category-based expansion
        if social_category:
            cat_lower = social_category.lower()
            if cat_lower in CATEGORY_EXPANSIONS:
                expansions = CATEGORY_EXPANSIONS[cat_lower]
                queries.append(f"{query} {expansions[0]}")

        # Keyword-based expansion
        query_lower = query.lower()
        for keyword, synonyms in KEYWORD_EXPANSIONS.items():
            if keyword in query_lower:
                expanded = query_lower
                for syn in synonyms[:2]:
                    expanded = f"{expanded} {syn}"
                queries.append(expanded)
                break  # Only expand first matching keyword

        # Deduplicate while preserving order
        seen = set()
        unique = []
        for q in queries:
            q_normalized = q.strip().lower()
            if q_normalized not in seen:
                seen.add(q_normalized)
                unique.append(q.strip())

        return unique[:max_expansions + 1]  # original + max_expansions

    def build_search_query(self, profile: dict, goal: str = None) -> str:
        """Build an optimized search query from user profile."""
        parts = ["government schemes for"]

        if goal:
            goal_lower = goal.lower()
            if goal_lower in GOAL_EXPANSIONS:
                parts.append(GOAL_EXPANSIONS[goal_lower][0])

        if profile.get("occupation"):
            parts.append(profile["occupation"])

        if profile.get("gender") and profile["gender"].lower() != "any":
            parts.append(profile["gender"])

        if profile.get("social_category"):
            parts.append(f"{profile['social_category']} category")

        if profile.get("state"):
            parts.append(f"in {profile['state']}")

        if profile.get("age"):
            parts.append(f"age {profile['age']}")

        if profile.get("is_bpl"):
            parts.append("BPL below poverty line")

        return " ".join(parts)


# Singleton
_expander = None


def get_query_expander() -> QueryExpander:
    global _expander
    if _expander is None:
        _expander = QueryExpander()
    return _expander
