"""Pydantic models for API request/response validation."""

from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class EligibilityStatus(str, Enum):
    ELIGIBLE = "eligible"
    NOT_ELIGIBLE = "not_eligible"
    PARTIALLY_ELIGIBLE = "partially_eligible"


class AgentState(str, Enum):
    COLLECTING_PROFILE = "collecting_profile"
    RETRIEVING_SCHEMES = "retrieving_schemes"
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


class ChatRequest(BaseModel):
    session_id: str = Field(..., description="Unique session identifier")
    message: str = Field(..., description="User message")
    language: str = Field(default="en", description="Language: en or hi")


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    agent_state: str
    profile: Optional[UserProfile] = None
    schemes: Optional[list] = None
    suggestions: Optional[list[str]] = None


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


class EligibilityResponse(BaseModel):
    eligible: list[SchemeEligibilityResult] = []
    partially_eligible: list[SchemeEligibilityResult] = []
    not_eligible: list[SchemeEligibilityResult] = []
    profile_completeness: float = 0.0
