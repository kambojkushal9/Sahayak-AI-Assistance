"""Profile extractor: uses LLM to extract structured user profile from conversation."""

import json
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from app.config import GROQ_API_KEY, LLM_MODEL, LLM_TEMPERATURE
from app.models.schemas import UserProfile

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

Return ONLY valid JSON, no explanation."""),
    ("human", "Conversation so far:\n{conversation}\n\nExtract the user profile:")
])


class ProfileExtractor:
    def __init__(self):
        self.llm = ChatGroq(
            api_key=GROQ_API_KEY,
            model=LLM_MODEL,
            temperature=0.1
        )

    def extract(self, conversation: list[dict]) -> UserProfile:
        conv_text = "\n".join([
            f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}"
            for m in conversation
        ])
        try:
            chain = EXTRACTION_PROMPT | self.llm
            response = chain.invoke({"conversation": conv_text})
            data = json.loads(response.content.strip().strip("```json").strip("```"))
            return UserProfile(**{k: v for k, v in data.items() if v is not None})
        except Exception as e:
            print(f"[ProfileExtractor] Error: {e}")
            return UserProfile()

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
