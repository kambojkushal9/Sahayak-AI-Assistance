"""Profile extractor: uses LLM to extract structured user profile from conversation with confidence scoring."""

import json
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from app.config import GROQ_API_KEY, LLM_MODEL, LLM_TEMPERATURE
from app.models.schemas import UserProfile, ProfileExtraction

EXTRACTION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are a profile extraction assistant. Extract user details from the conversation.
Return a JSON object with ONLY the fields you can confidently extract. Use null for unknown fields.

Fields to extract:
- age (integer)
- income (annual income in rupees, integer)
- state (Indian state name)
- gender (male/female/other)
- occupation (farmer/student/self-employed/salaried/unemployed/entrepreneur/artisan/homemaker/retired)
- social_category (general/obc/sc/st)
- education (below_10th/10th_pass/12th_pass/graduate/post_graduate)
- is_rural (true/false)
- has_land (true/false)
- has_bank_account (true/false)
- marital_status (single/married/widowed/divorced)
- is_bpl (true if below poverty line, false otherwise)
- disability (true/false)
- extraction_confidence (float 0-1, how confident you are in the extraction)

Return ONLY valid JSON, no explanation."""),
    ("human", "Conversation so far:\n{conversation}\n\nExtract the user profile:")
])

# Validation ranges
VALID_AGE_RANGE = (0, 120)
VALID_INCOME_RANGE = (0, 100_000_000)
VALID_OCCUPATIONS = {"farmer", "student", "self-employed", "salaried", "unemployed", "entrepreneur", "artisan", "homemaker", "retired"}
VALID_CATEGORIES = {"general", "obc", "sc", "st"}
VALID_GENDERS = {"male", "female", "other"}


class ProfileExtractor:
    def __init__(self):
        self.llm = ChatGroq(api_key=GROQ_API_KEY, model=LLM_MODEL, temperature=0.1)

    def extract(self, conversation: list[dict]) -> UserProfile:
        conv_text = "\n".join([
            f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}"
            for m in conversation
        ])
        try:
            chain = EXTRACTION_PROMPT | self.llm
            response = chain.invoke({"conversation": conv_text})
            data = json.loads(response.content.strip().strip("```json").strip("```"))
            # Remove confidence field before creating profile
            data.pop("extraction_confidence", None)
            validated = self._validate(data)
            return UserProfile(**{k: v for k, v in validated.items() if v is not None})
        except Exception as e:
            print(f"[ProfileExtractor] Error: {e}")
            return UserProfile()

    def extract_with_confidence(self, conversation: list[dict]) -> ProfileExtraction:
        """Extract profile with confidence metadata."""
        conv_text = "\n".join([
            f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}"
            for m in conversation
        ])
        try:
            chain = EXTRACTION_PROMPT | self.llm
            response = chain.invoke({"conversation": conv_text})
            data = json.loads(response.content.strip().strip("```json").strip("```"))

            llm_confidence = data.pop("extraction_confidence", 0.5)
            validated = self._validate(data)
            profile = UserProfile(**{k: v for k, v in validated.items() if v is not None})

            # Calculate overall confidence
            filled = len([f for f in [profile.age, profile.income, profile.state,
                                       profile.gender, profile.occupation, profile.social_category] if f is not None])
            completeness_confidence = filled / 6
            overall = (llm_confidence + completeness_confidence) / 2

            quality = "high" if overall >= 0.7 else "medium" if overall >= 0.4 else "low"

            return ProfileExtraction(
                profile=profile,
                confidence=round(overall, 2),
                missing=profile.missing_fields(),
                extraction_quality=quality,
            )
        except Exception as e:
            print(f"[ProfileExtractor] Confidence extraction error: {e}")
            return ProfileExtraction()

    def _validate(self, data: dict) -> dict:
        """Validate and sanitize extracted fields."""
        result = {}
        for key, value in data.items():
            if value is None:
                result[key] = None
                continue
            if key == "age":
                try:
                    age = int(value)
                    result[key] = age if VALID_AGE_RANGE[0] <= age <= VALID_AGE_RANGE[1] else None
                except (ValueError, TypeError):
                    result[key] = None
            elif key == "income":
                try:
                    inc = int(value)
                    result[key] = inc if VALID_INCOME_RANGE[0] <= inc <= VALID_INCOME_RANGE[1] else None
                except (ValueError, TypeError):
                    result[key] = None
            elif key == "occupation":
                occ = str(value).lower().strip()
                result[key] = occ if occ in VALID_OCCUPATIONS else str(value).lower()
            elif key == "social_category":
                cat = str(value).lower().strip()
                result[key] = cat if cat in VALID_CATEGORIES else None
            elif key == "gender":
                g = str(value).lower().strip()
                result[key] = g if g in VALID_GENDERS else None
            elif key == "state":
                result[key] = str(value).strip() if value else None
            elif key in ("is_rural", "has_land", "has_bank_account", "is_bpl", "disability"):
                if isinstance(value, bool):
                    result[key] = value
                elif isinstance(value, str):
                    result[key] = value.lower() in ("true", "yes", "1", "haan", "ha")
                else:
                    result[key] = None
            else:
                result[key] = value
        return result

    def merge_profiles(self, existing: UserProfile, new: UserProfile) -> UserProfile:
        merged = existing.model_dump()
        new_data = new.model_dump()
        for key, value in new_data.items():
            if value is not None:
                merged[key] = value
        return UserProfile(**merged)


_extractor = None

def get_profile_extractor() -> ProfileExtractor:
    global _extractor
    if _extractor is None:
        _extractor = ProfileExtractor()
    return _extractor
