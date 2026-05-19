"""Career Engine: combines jobs + schemes, analyzes skill gaps, and detects missed opportunities."""

import json
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from app.config import GROQ_API_KEY, LLM_MODEL
from app.models.schemas import (
    CombinedRecommendation, SkillGapResult, SkillGapItem,
    MissedJobAlert, JobListing
)


SKILL_GAP_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a career advisor. Analyze the skill gap between a user's skills and target job requirements.
Return valid JSON only with this structure:
{{
    "missing_skills": [
        {{"skill": "name", "importance": "high/medium/low", "learning_resource": "resource suggestion", "estimated_time": "e.g. 2 weeks"}}
    ],
    "learning_roadmap": ["step 1", "step 2", "step 3", ...],
    "priority_skills": ["most important skill to learn first", ...]
}}"""),
    ("human", """User skills: {user_skills}
Target role: {target_role}
Job requirements from listings: {job_requirements}

Analyze the gap and return JSON:""")
])


COMBINED_REC_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a career + government opportunity advisor for India.
Given job opportunities and government schemes, create combined recommendations.
Return valid JSON only — an array of objects:
[
    {{
        "job_title": "...",
        "scheme_name": "...",
        "reason": "why this scheme helps with this job",
        "action_items": ["step 1", "step 2"]
    }}
]
Maximum 5 recommendations. Be specific and actionable."""),
    ("human", """Jobs available: {jobs}
Government schemes available: {schemes}
User skills: {skills}
User goal: {goal}

Create combined recommendations as JSON array:""")
])


class CareerEngine:
    """Combines job opportunities with government schemes for intelligent career guidance."""

    def __init__(self):
        self.llm = ChatGroq(api_key=GROQ_API_KEY, model=LLM_MODEL, temperature=0.3)

    async def generate_combined_recommendations(
        self,
        jobs: list[JobListing],
        schemes: list[dict],
        user_skills: list[str] = None,
        goal: str = None,
    ) -> list[CombinedRecommendation]:
        """Pair relevant jobs with government schemes using LLM."""
        if not jobs and not schemes:
            return []

        # Prepare job summaries
        job_summaries = [
            f"- {j.title} at {j.company} (match: {j.match_score})"
            for j in (jobs or [])[:5]
        ]

        # Prepare scheme summaries
        scheme_summaries = [
            f"- {s.get('name', 'Unknown')} ({', '.join(s.get('category', []))})"
            for s in (schemes or [])[:10]
        ]

        try:
            chain = COMBINED_REC_PROMPT | self.llm | StrOutputParser()
            raw = chain.invoke({
                "jobs": "\n".join(job_summaries) if job_summaries else "No jobs available",
                "schemes": "\n".join(scheme_summaries) if scheme_summaries else "No schemes available",
                "skills": ", ".join(user_skills or ["general"]),
                "goal": goal or "career growth",
            })

            recs_data = self._parse_json_array(raw)
            recommendations = []

            for i, rec in enumerate(recs_data[:5]):
                # Find matching job and scheme for scores
                job_match = next((j for j in (jobs or []) if j.title.lower() in rec.get("job_title", "").lower()), None)
                scheme_match = next((s for s in (schemes or []) if s.get("name", "").lower() in rec.get("scheme_name", "").lower()), None)

                combined_score = 0.5
                if job_match:
                    combined_score = job_match.match_score
                if scheme_match:
                    combined_score = (combined_score + 0.7) / 2

                recommendations.append(CombinedRecommendation(
                    job_title=rec.get("job_title", ""),
                    job_company=job_match.company if job_match else "",
                    job_apply_link=job_match.apply_link if job_match else "",
                    job_match_score=job_match.match_score if job_match else 0.0,
                    scheme_name=rec.get("scheme_name", ""),
                    scheme_id=scheme_match.get("id", "") if scheme_match else "",
                    reason=rec.get("reason", ""),
                    combined_score=round(combined_score, 2),
                    action_items=rec.get("action_items", []),
                ))

            return recommendations

        except Exception as e:
            print(f"[Career Engine Error] {e}")
            return self._fallback_recommendations(jobs, schemes)

    async def analyze_skill_gap(
        self,
        user_skills: list[str],
        target_role: str = None,
        job_listings: list[JobListing] = None,
    ) -> SkillGapResult:
        """Analyze the gap between user skills and job requirements."""
        if not user_skills:
            return SkillGapResult(
                learning_roadmap=["Upload your resume first to detect skills"],
                gap_percentage=100.0,
            )

        # Gather required skills from job listings
        required_skills = set()
        if job_listings:
            for job in job_listings[:5]:
                required_skills.update(job.missing_skills)
                required_skills.update(job.matched_skills)

        # Find overlap and gaps
        user_set = set(s.lower() for s in user_skills)
        required_set = set(s.lower() for s in required_skills)
        overlap = user_set & required_set
        missing = required_set - user_set

        gap_pct = (len(missing) / max(len(required_set), 1)) * 100 if required_set else 0

        # Use LLM for detailed analysis
        try:
            chain = SKILL_GAP_PROMPT | self.llm | StrOutputParser()
            raw = chain.invoke({
                "user_skills": ", ".join(user_skills),
                "target_role": target_role or "software developer",
                "job_requirements": ", ".join(required_skills) if required_skills else "general industry requirements",
            })

            data = self._parse_json(raw)

            gap_items = []
            for item in data.get("missing_skills", []):
                if isinstance(item, dict):
                    gap_items.append(SkillGapItem(
                        skill=item.get("skill", ""),
                        importance=item.get("importance", "medium"),
                        learning_resource=item.get("learning_resource", ""),
                        estimated_time=item.get("estimated_time", ""),
                    ))
                elif isinstance(item, str):
                    gap_items.append(SkillGapItem(skill=item))

            return SkillGapResult(
                user_skills=user_skills,
                required_skills=list(required_skills),
                missing_skills=gap_items,
                overlap_skills=list(overlap),
                gap_percentage=round(gap_pct, 1),
                learning_roadmap=data.get("learning_roadmap", []),
                priority_skills=data.get("priority_skills", []),
            )

        except Exception as e:
            print(f"[Skill Gap Error] {e}")
            return SkillGapResult(
                user_skills=user_skills,
                required_skills=list(required_skills),
                missing_skills=[SkillGapItem(skill=s) for s in missing],
                overlap_skills=list(overlap),
                gap_percentage=round(gap_pct, 1),
                learning_roadmap=["Learn the missing skills listed above"],
                priority_skills=list(missing)[:3],
            )

    def detect_missed_jobs(
        self,
        all_jobs: list[JobListing],
        user_skills: list[str],
        shown_job_ids: list[str] = None,
    ) -> list[MissedJobAlert]:
        """Detect jobs the user qualifies for but hasn't seen."""
        shown_set = set(shown_job_ids or [])
        missed = []

        for job in all_jobs:
            if job.job_id in shown_set:
                continue
            if job.match_score >= 0.4:
                missed.append(MissedJobAlert(
                    job_id=job.job_id,
                    title=job.title,
                    company=job.company,
                    match_score=job.match_score,
                    reason=f"Your skills match {int(job.match_score * 100)}% of requirements",
                    apply_link=job.apply_link,
                    missing_skills=job.missing_skills[:3],
                ))

        missed.sort(key=lambda m: m.match_score, reverse=True)
        return missed[:5]

    def _fallback_recommendations(
        self, jobs: list[JobListing], schemes: list[dict]
    ) -> list[CombinedRecommendation]:
        """Generate basic recommendations without LLM."""
        recs = []
        scheme_map = {
            "it": "Skill India",
            "engineering": "PMKVY",
            "business": "Mudra Yojana",
            "finance": "Stand Up India",
        }

        for job in (jobs or [])[:3]:
            category = job.category.lower() if job.category else "general"
            scheme_name = scheme_map.get(category, "Skill India")
            recs.append(CombinedRecommendation(
                job_title=job.title,
                job_company=job.company,
                job_apply_link=job.apply_link,
                job_match_score=job.match_score,
                scheme_name=scheme_name,
                reason=f"This scheme can help you build skills needed for {job.title}",
                combined_score=round(job.match_score * 0.8, 2),
                action_items=["Update your resume", f"Apply for {job.title}", f"Check {scheme_name} eligibility"],
            ))

        return recs

    def _parse_json(self, raw: str) -> dict:
        """Parse JSON from LLM response."""
        raw = raw.strip()
        if raw.startswith("```"):
            lines = raw.split("\n")
            lines = [l for l in lines if not l.strip().startswith("```")]
            raw = "\n".join(lines)
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            start = raw.find("{")
            end = raw.rfind("}") + 1
            if start >= 0 and end > start:
                try:
                    return json.loads(raw[start:end])
                except json.JSONDecodeError:
                    pass
            return {}

    def _parse_json_array(self, raw: str) -> list:
        """Parse JSON array from LLM response."""
        raw = raw.strip()
        if raw.startswith("```"):
            lines = raw.split("\n")
            lines = [l for l in lines if not l.strip().startswith("```")]
            raw = "\n".join(lines)
        try:
            result = json.loads(raw)
            return result if isinstance(result, list) else [result]
        except json.JSONDecodeError:
            start = raw.find("[")
            end = raw.rfind("]") + 1
            if start >= 0 and end > start:
                try:
                    return json.loads(raw[start:end])
                except json.JSONDecodeError:
                    pass
            return []


# Singleton
_engine = None


def get_career_engine() -> CareerEngine:
    global _engine
    if _engine is None:
        _engine = CareerEngine()
    return _engine
