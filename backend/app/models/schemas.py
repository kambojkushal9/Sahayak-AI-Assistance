"""Pydantic models for API request/response validation."""

from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum
from datetime import datetime


# ──── Auth Models ────

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str

class LoginRequest(BaseModel):
    email: str
    password: str

class GoogleAuthRequest(BaseModel):
    id_token: str

class ForgotPasswordRequest(BaseModel):
    email: str

class VerifyOTPRequest(BaseModel):
    email: str
    otp: str

class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str

class AuthResponse(BaseModel):
    token: str
    user: dict

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    provider: str
    avatar_url: str


# ──── Core Models ────

class EligibilityStatus(str, Enum):
    ELIGIBLE = "eligible"
    NOT_ELIGIBLE = "not_eligible"
    PARTIALLY_ELIGIBLE = "partially_eligible"


class AgentState(str, Enum):
    COLLECTING_PROFILE = "collecting_profile"
    RETRIEVING_SCHEMES = "retrieving_schemes"
    EVALUATING = "evaluating"
    CHECKING_ELIGIBILITY = "checking_eligibility"
    EXPLAINING_RESULTS = "explaining_results"


class UserProfile(BaseModel):
    age: Optional[int] = None
    income: Optional[int] = None
    state: Optional[str] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    social_category: Optional[str] = None
    education: Optional[str] = None
    is_rural: Optional[bool] = None
    has_land: Optional[bool] = None
    has_bank_account: Optional[bool] = None
    marital_status: Optional[str] = None
    num_children: Optional[int] = None
    is_bpl: Optional[bool] = None
    disability: Optional[bool] = None

    def completeness_score(self) -> float:
        fields = [self.age, self.income, self.state, self.gender,
                  self.occupation, self.social_category]
        filled = sum(1 for f in fields if f is not None)
        return filled / len(fields)

    def missing_fields(self) -> list[str]:
        field_map = {
            "age": self.age, "income": self.income, "state": self.state,
            "gender": self.gender, "occupation": self.occupation,
            "social_category": self.social_category
        }
        return [k for k, v in field_map.items() if v is None]


# --- Enhanced Profile with Confidence ---

class ProfileExtraction(BaseModel):
    """Profile extraction result with confidence metadata."""
    profile: UserProfile = Field(default_factory=UserProfile)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    missing: list[str] = Field(default_factory=list)
    extraction_quality: str = "low"  # low, medium, high


# --- Benefit Calculation ---

class BenefitSummary(BaseModel):
    """Calculated benefit for a single scheme."""
    scheme_id: str
    scheme_name: str
    benefit_amount: float = 0
    benefit_type: str = "unknown"  # yearly, monthly, one_time, loan, subsidy
    projected_1yr: float = 0
    projected_3yr: float = 0
    projected_5yr: float = 0


class TotalBenefitSummary(BaseModel):
    """Aggregated benefit across all eligible schemes."""
    total_1yr: float = 0
    total_3yr: float = 0
    total_5yr: float = 0
    scheme_benefits: list[BenefitSummary] = []
    summary_text: str = ""


# --- Action Plan ---

class ActionPlan(BaseModel):
    """Generated action plan for a scheme."""
    scheme_id: str
    scheme_name: str
    steps: list[str] = []
    documents: list[str] = []
    time_estimate: str = "Unknown"
    priority: str = "medium"  # high, medium, low
    official_url: str = ""


# --- Missed Scheme ---

class MissedSchemeAlert(BaseModel):
    """Alert for a potentially missed scheme."""
    scheme_id: str
    scheme_name: str
    reason: str = ""
    potential_benefit: str = ""
    missing_fields: list[str] = []


# --- Explainability ---

class ExplainabilityResult(BaseModel):
    """Full explainability output for a scheme evaluation."""
    scheme_id: str
    scheme_name: str
    why: list[str] = []
    why_not: list[str] = []
    missing_info: list[str] = []
    confidence: float = 0.0
    eligibility_score: float = 0.0
    similarity_score: float = 0.0


# --- User/Profile System ---

class UserProfileDB(BaseModel):
    """Persistent user profile with tracking."""
    user_id: str
    profile: UserProfile = Field(default_factory=UserProfile)
    saved_schemes: list[str] = []
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class SavedScheme(BaseModel):
    """A saved scheme record."""
    user_id: str
    scheme_id: str
    scheme_name: str
    saved_at: Optional[str] = None
    status: str = "saved"  # saved, applied, viewed


class TrackingEvent(BaseModel):
    """Scheme interaction tracking."""
    user_id: str
    scheme_id: str
    action: str  # viewed, saved, applied, compared
    timestamp: Optional[str] = None


class FeedbackEntry(BaseModel):
    """User feedback for a scheme recommendation."""
    user_id: str
    scheme_id: Optional[str] = None
    rating: int = Field(ge=1, le=5)
    comment: str = ""
    timestamp: Optional[str] = None


# --- API Request/Response ---

class ChatRequest(BaseModel):
    session_id: str = Field(..., description="Unique session identifier")
    message: str = Field(..., description="User message")
    language: str = Field(default="en", description="Language: en or hi")
    goal: Optional[str] = Field(default=None, description="User goal: house, education, job, farming, health, business")
    user_id: Optional[str] = Field(default=None, description="Persistent user ID")


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    agent_state: str
    profile: Optional[UserProfile] = None
    schemes: Optional[list] = None
    suggestions: Optional[list[str]] = None
    missed_schemes: Optional[list[MissedSchemeAlert]] = None
    benefit_summary: Optional[TotalBenefitSummary] = None
    action_plans: Optional[list[ActionPlan]] = None
    explainability: Optional[list[ExplainabilityResult]] = None
    language: str = "en"


class EligibilityRequest(BaseModel):
    age: Optional[int] = None
    income: Optional[int] = None
    state: Optional[str] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    social_category: Optional[str] = None
    is_rural: Optional[bool] = None
    has_land: Optional[bool] = None
    has_bank_account: Optional[bool] = None
    is_bpl: Optional[bool] = None
    goal: Optional[str] = None


class SchemeEligibilityResult(BaseModel):
    scheme_id: str
    scheme_name: str
    status: EligibilityStatus
    score: float
    max_score: int
    confidence: float
    reasons_eligible: list[str] = []
    reasons_not_eligible: list[str] = []
    missing_info: list[str] = []
    benefits: list[str] = []
    documents_required: list[str] = []
    next_steps: list[str] = []
    official_url: str = ""
    benefit_amount: Optional[float] = None
    benefit_type: Optional[str] = None


class EligibilityResponse(BaseModel):
    eligible: list[SchemeEligibilityResult] = []
    partially_eligible: list[SchemeEligibilityResult] = []
    not_eligible: list[SchemeEligibilityResult] = []
    profile_completeness: float = 0.0
    benefit_summary: Optional[TotalBenefitSummary] = None
    missed_schemes: Optional[list[MissedSchemeAlert]] = None
    action_plans: Optional[list[ActionPlan]] = None


# --- Dashboard ---

class DashboardData(BaseModel):
    """User dashboard data."""
    user_id: str
    profile: Optional[UserProfile] = None
    saved_schemes: list[SavedScheme] = []
    recent_checks: list[dict] = []
    recommendations: list[dict] = []
    total_potential_benefit: Optional[TotalBenefitSummary] = None


class SaveSchemeRequest(BaseModel):
    user_id: str
    scheme_id: str
    scheme_name: str


class FeedbackRequest(BaseModel):
    user_id: str
    scheme_id: Optional[str] = None
    rating: int = Field(ge=1, le=5)
    comment: str = ""


# ──── Job Models ────

class JobListing(BaseModel):
    """A single job listing from external API."""
    job_id: str = ""
    title: str = ""
    company: str = ""
    location: str = ""
    description: str = ""
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    salary_currency: str = "INR"
    apply_link: str = ""
    source: str = "adzuna"
    match_score: float = 0.0
    missing_skills: list[str] = []
    matched_skills: list[str] = []
    category: str = ""
    created_at: Optional[str] = None


class JobSearchRequest(BaseModel):
    query: Optional[str] = None
    skills: list[str] = []
    location: Optional[str] = None
    role: Optional[str] = None
    page: int = 1
    per_page: int = 10
    user_id: Optional[str] = None


class JobSearchResponse(BaseModel):
    jobs: list[JobListing] = []
    total: int = 0
    page: int = 1
    per_page: int = 10
    query_used: str = ""


class SaveJobRequest(BaseModel):
    user_id: str
    job_id: str
    title: str = ""
    company: str = ""
    apply_link: str = ""


# ──── Resume Models ────

class ResumeAnalysisResult(BaseModel):
    """Result from LLM resume analysis."""
    user_id: str = ""
    skills_detected: list[str] = []
    experience_summary: str = ""
    education: str = ""
    domain: str = ""
    years_of_experience: Optional[int] = None
    job_roles_suggested: list[str] = []
    missing_skills: list[str] = []
    improvement_suggestions: list[str] = []
    strength_areas: list[str] = []
    resume_score: float = 0.0
    analyzed_at: Optional[str] = None


class ResumeUploadResponse(BaseModel):
    message: str = "Resume analyzed successfully"
    analysis: ResumeAnalysisResult = Field(default_factory=ResumeAnalysisResult)


# ──── Career Intelligence Models ────

class CombinedRecommendation(BaseModel):
    """A paired job + scheme recommendation."""
    job_title: str = ""
    job_company: str = ""
    job_apply_link: str = ""
    job_match_score: float = 0.0
    scheme_name: str = ""
    scheme_id: str = ""
    reason: str = ""
    combined_score: float = 0.0
    action_items: list[str] = []


class SkillGapItem(BaseModel):
    """A single skill gap entry."""
    skill: str
    importance: str = "medium"  # high, medium, low
    learning_resource: str = ""
    estimated_time: str = ""


class SkillGapResult(BaseModel):
    """Complete skill gap analysis."""
    user_skills: list[str] = []
    required_skills: list[str] = []
    missing_skills: list[SkillGapItem] = []
    overlap_skills: list[str] = []
    gap_percentage: float = 0.0
    learning_roadmap: list[str] = []
    priority_skills: list[str] = []


class SkillGapRequest(BaseModel):
    user_id: Optional[str] = None
    resume_skills: list[str] = []
    target_role: Optional[str] = None
    target_job_ids: list[str] = []


class MissedJobAlert(BaseModel):
    """Alert for a missed job opportunity."""
    job_id: str = ""
    title: str = ""
    company: str = ""
    match_score: float = 0.0
    reason: str = ""
    apply_link: str = ""
    missing_skills: list[str] = []


class CareerRecommendationRequest(BaseModel):
    user_id: str
    include_jobs: bool = True
    include_schemes: bool = True
    skills: list[str] = []
    location: Optional[str] = None
    goal: Optional[str] = None


class CareerRecommendationResponse(BaseModel):
    combined_recommendations: list[CombinedRecommendation] = []
    skill_gap: Optional[SkillGapResult] = None
    missed_jobs: list[MissedJobAlert] = []
    missed_schemes: list[MissedSchemeAlert] = []
    total_potential_benefit: Optional[TotalBenefitSummary] = None
    career_summary: str = ""

