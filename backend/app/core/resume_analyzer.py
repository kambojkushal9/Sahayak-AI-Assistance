"""Resume Analyzer: extracts text from PDF resumes and uses LLM to analyze skills, experience, and suggestions."""

import json
import fitz  # PyMuPDF
from datetime import datetime
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from app.config import GROQ_API_KEY, LLM_MODEL, LLM_TEMPERATURE
from app.models.schemas import ResumeAnalysisResult


RESUME_ANALYSIS_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert career advisor and resume analyst.
Analyze the following resume text and extract structured information.
You MUST respond with valid JSON only — no markdown, no explanation, no extra text.

JSON structure:
{{
    "skills_detected": ["skill1", "skill2", ...],
    "experience_summary": "brief summary of work experience",
    "education": "highest education and institution",
    "domain": "primary professional domain (e.g. IT, Finance, Engineering)",
    "years_of_experience": <number or null>,
    "job_roles_suggested": ["role1", "role2", "role3"],
    "missing_skills": ["in-demand skills the candidate should learn"],
    "improvement_suggestions": ["actionable advice to improve the resume"],
    "strength_areas": ["areas where the candidate is strong"],
    "resume_score": <float between 0.0 and 1.0 rating resume quality>
}}

Be thorough but concise. Focus on market-relevant skills."""),
    ("human", "Resume text:\n\n{resume_text}\n\nAnalyze this resume and return JSON:")
])


class ResumeAnalyzer:
    """Analyzes resumes using PDF extraction + LLM analysis."""

    def __init__(self):
        self.llm = ChatGroq(api_key=GROQ_API_KEY, model=LLM_MODEL, temperature=0.2)

    def extract_text(self, pdf_bytes: bytes) -> str:
        """Extract text from PDF bytes using PyMuPDF."""
        try:
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            text = ""
            for page in doc:
                text += page.get_text("text")
            doc.close()
            return text.strip()
        except Exception as e:
            print(f"[PDF Extract Error] {e}")
            return ""

    async def analyze(self, resume_text: str, user_id: str = "") -> ResumeAnalysisResult:
        """Analyze resume text using LLM and return structured result."""
        if not resume_text or len(resume_text) < 50:
            return ResumeAnalysisResult(
                user_id=user_id,
                improvement_suggestions=["Resume text too short or could not be extracted. Please upload a clearer PDF."],
                resume_score=0.0,
                analyzed_at=datetime.now().isoformat(),
            )

        # Truncate very long resumes
        truncated = resume_text[:6000] if len(resume_text) > 6000 else resume_text

        try:
            chain = RESUME_ANALYSIS_PROMPT | self.llm | StrOutputParser()
            raw_response = chain.invoke({"resume_text": truncated})

            # Parse JSON from LLM response
            result_data = self._parse_llm_json(raw_response)

            return ResumeAnalysisResult(
                user_id=user_id,
                skills_detected=result_data.get("skills_detected", []),
                experience_summary=result_data.get("experience_summary", ""),
                education=result_data.get("education", ""),
                domain=result_data.get("domain", ""),
                years_of_experience=result_data.get("years_of_experience"),
                job_roles_suggested=result_data.get("job_roles_suggested", []),
                missing_skills=result_data.get("missing_skills", []),
                improvement_suggestions=result_data.get("improvement_suggestions", []),
                strength_areas=result_data.get("strength_areas", []),
                resume_score=float(result_data.get("resume_score", 0.5)),
                analyzed_at=datetime.now().isoformat(),
            )

        except Exception as e:
            print(f"[Resume Analysis Error] {e}")
            return ResumeAnalysisResult(
                user_id=user_id,
                improvement_suggestions=[f"Analysis error: {str(e)}. Please try again."],
                resume_score=0.0,
                analyzed_at=datetime.now().isoformat(),
            )

    def _parse_llm_json(self, raw: str) -> dict:
        """Parse JSON from LLM response, handling markdown code blocks."""
        raw = raw.strip()

        # Remove markdown code fences
        if raw.startswith("```"):
            lines = raw.split("\n")
            # Remove first line (```json) and last line (```)
            lines = [l for l in lines if not l.strip().startswith("```")]
            raw = "\n".join(lines)

        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            # Try to find JSON in the response
            start = raw.find("{")
            end = raw.rfind("}") + 1
            if start >= 0 and end > start:
                try:
                    return json.loads(raw[start:end])
                except json.JSONDecodeError:
                    pass
            return {}

    async def analyze_pdf(self, pdf_bytes: bytes, user_id: str = "") -> ResumeAnalysisResult:
        """Full pipeline: extract text from PDF then analyze."""
        text = self.extract_text(pdf_bytes)
        return await self.analyze(text, user_id)


# Singleton
_analyzer = None


def get_resume_analyzer() -> ResumeAnalyzer:
    global _analyzer
    if _analyzer is None:
        _analyzer = ResumeAnalyzer()
    return _analyzer
