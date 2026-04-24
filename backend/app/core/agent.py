"""LangChain agent: orchestrates conversation, profile extraction, RAG retrieval, and eligibility checks."""

from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from app.config import GROQ_API_KEY, LLM_MODEL, LLM_TEMPERATURE
from app.core.memory import get_memory
from app.core.state_manager import get_state_manager
from app.core.profile_extractor import get_profile_extractor
from app.core.rag import get_rag_pipeline
from app.core.eligibility_engine import get_eligibility_engine
from app.core.explainability import generate_summary, format_eligibility_explanation
from app.core.guardrails import is_relevant_query, is_blocked_query, get_irrelevant_response, get_blocked_response
from app.models.schemas import AgentState

SYSTEM_PROMPT = """You are "Sahayak", a friendly and knowledgeable Indian Government Scheme Assistant.
Your role is to help Indian citizens discover government schemes they may be eligible for.

RULES:
1. Be warm, respectful, and use simple language.
2. Ask ONE question at a time to gather user details.
3. When you have enough info (age, income, state, occupation, category), say you'll now search for schemes.
4. NEVER make up scheme information. Only use the provided context.
5. If user speaks Hindi, respond in Hindi. Otherwise use English.
6. Use emojis sparingly for friendliness.
7. Keep responses concise (2-4 sentences max when asking questions).

Current conversation state: {state}
User profile collected so far: {profile}
Missing information: {missing_fields}

{context}"""

CHAT_PROMPT = ChatPromptTemplate.from_messages([
    ("system", SYSTEM_PROMPT),
    ("human", "{conversation}\nUser: {message}\nAssistant:")
])

RESULT_PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are Sahayak, a government scheme assistant. Present eligibility results clearly.
Use the provided eligibility data to explain results. DO NOT invent any information.
Format your response with emojis and markdown for readability.
Include scheme name, eligibility status, key reasons, benefits, and next steps.
If in Hindi mode, respond in Hindi."""),
    ("human", """User profile: {profile}
Language: {language}

Eligibility Results:
{results}

Present these results in a clear, friendly, and structured way:""")
])


class SchemeAgent:
    def __init__(self):
        self.llm = ChatGroq(
            api_key=GROQ_API_KEY,
            model=LLM_MODEL,
            temperature=LLM_TEMPERATURE
        )
        self.memory = get_memory()
        self.state_mgr = get_state_manager()
        self.extractor = get_profile_extractor()
        self.rag = get_rag_pipeline()
        self.engine = get_eligibility_engine()

    async def chat(self, session_id: str, message: str, language: str = "en") -> dict:
        # Guardrails
        if is_blocked_query(message):
            return {"reply": get_blocked_response(), "session_id": session_id,
                    "agent_state": "blocked", "schemes": None, "suggestions": None, "profile": None}

        session = self.state_mgr.get_session(session_id)

        # Add user message
        self.memory.add_message(session_id, "user", message)
        self.state_mgr.add_message(session_id, "user", message)

        # Extract profile from conversation
        messages = self.memory.get_messages(session_id)
        new_profile = self.extractor.extract(messages)
        updated_profile = self.extractor.merge_profiles(session["profile"], new_profile)
        self.state_mgr.update_profile(session_id, updated_profile)
        session["profile"] = updated_profile

        # Determine state
        state = self.state_mgr.determine_state(session)
        session["state"] = state

        if state == AgentState.COLLECTING_PROFILE:
            reply = await self._ask_question(session_id, message, updated_profile, language)
            suggestions = self._get_quick_replies(updated_profile)
            self.memory.add_message(session_id, "assistant", reply)
            return {
                "reply": reply,
                "session_id": session_id,
                "agent_state": state.value,
                "profile": updated_profile.model_dump(),
                "schemes": None,
                "suggestions": suggestions
            }

        elif state == AgentState.RETRIEVING_SCHEMES:
            # RAG retrieval + eligibility check
            profile_dict = updated_profile.model_dump()
            query = self._build_search_query(updated_profile)
            retrieved = self.rag.retrieve(query, user_profile=profile_dict)
            schemes = [r["scheme"] for r in retrieved]

            # Also check all schemes for completeness
            all_results = self.engine.check_all(updated_profile, self.rag.get_all_schemes())
            self.state_mgr.set_results(session_id, all_results)

            # Generate response
            reply = await self._present_results(updated_profile, all_results, language)
            self.memory.add_message(session_id, "assistant", reply)

            scheme_cards = []
            for cat in ["eligible", "partially_eligible"]:
                for r in all_results.get(cat, [])[:5]:
                    scheme_cards.append(format_eligibility_explanation(r, language))

            return {
                "reply": reply,
                "session_id": session_id,
                "agent_state": AgentState.EXPLAINING_RESULTS.value,
                "profile": updated_profile.model_dump(),
                "schemes": scheme_cards,
                "suggestions": ["Tell me more about the first scheme", "Check another profile", "Show all schemes"]
            }

        else:
            # Explaining/follow-up
            reply = await self._handle_followup(session_id, message, session, language)
            self.memory.add_message(session_id, "assistant", reply)
            return {
                "reply": reply,
                "session_id": session_id,
                "agent_state": state.value,
                "profile": updated_profile.model_dump(),
                "schemes": None,
                "suggestions": ["Check another profile", "Show all schemes", "Tell me about PM Kisan"]
            }

    async def _ask_question(self, session_id: str, message: str, profile, language: str) -> str:
        conversation = self.memory.get_context_string(session_id)
        missing = profile.missing_fields()
        next_q = self.state_mgr.get_next_question(profile)
        context = f"Next suggested question: {next_q}" if next_q else ""

        chain = CHAT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "state": "collecting_profile",
            "profile": profile.model_dump(),
            "missing_fields": missing,
            "context": context,
            "conversation": conversation,
            "message": message
        })
        return reply.strip()

    async def _present_results(self, profile, results: dict, language: str) -> str:
        summary = generate_summary(
            results.get("eligible", []),
            results.get("partially_eligible", []),
            language
        )

        results_text = []
        for r in results.get("eligible", [])[:3]:
            expl = format_eligibility_explanation(r, language)
            results_text.append(str(expl))
        for r in results.get("partially_eligible", [])[:2]:
            expl = format_eligibility_explanation(r, language)
            results_text.append(str(expl))

        chain = RESULT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "profile": profile.model_dump(),
            "language": language,
            "results": "\n\n".join(results_text) if results_text else summary
        })
        return reply.strip()

    async def _handle_followup(self, session_id: str, message: str, session: dict, language: str) -> str:
        conversation = self.memory.get_context_string(session_id)
        context = ""
        if session.get("results"):
            context = "Previous results are available. Answer based on those results."

        chain = CHAT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "state": "explaining_results",
            "profile": session["profile"].model_dump(),
            "missing_fields": [],
            "context": context,
            "conversation": conversation,
            "message": message
        })
        return reply.strip()

    def _build_search_query(self, profile) -> str:
        parts = ["government schemes for"]
        if profile.occupation:
            parts.append(profile.occupation)
        if profile.gender:
            parts.append(profile.gender)
        if profile.social_category:
            parts.append(f"{profile.social_category} category")
        if profile.state:
            parts.append(f"in {profile.state}")
        if profile.age:
            parts.append(f"age {profile.age}")
        return " ".join(parts)

    def _get_quick_replies(self, profile) -> list[str]:
        missing = profile.missing_fields()
        if not missing:
            return ["Find schemes for me", "Show all schemes"]
        replies = []
        if "gender" in missing:
            replies.extend(["Male", "Female"])
        if "occupation" in missing:
            replies.extend(["Farmer", "Student", "Self-employed", "Salaried"])
        if "social_category" in missing:
            replies.extend(["General", "OBC", "SC", "ST"])
        return replies[:6]


_agent = None

def get_agent() -> SchemeAgent:
    global _agent
    if _agent is None:
        _agent = SchemeAgent()
    return _agent
