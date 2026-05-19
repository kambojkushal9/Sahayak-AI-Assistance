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
from app.core.explainability import generate_summary, format_eligibility_explanation, generate_full_explanation
from app.core.guardrails import is_blocked_query, get_blocked_response
from app.core.scorer import get_scorer
from app.core.query_expander import get_query_expander
from app.core.missed_detector import get_missed_detector
from app.core.benefit_calculator import get_benefit_calculator
from app.core.action_plan import get_action_plan_generator
from app.core.translator import get_translator
from app.models.schemas import AgentState

SYSTEM_PROMPT = """You are "Sahayak", a friendly AI-powered Career & Opportunity Intelligence Assistant for India.
Your role is to help Indian citizens discover government schemes, find suitable jobs, analyze career paths, and build skills.

RULES:
1. Be warm, respectful, and use simple language.
2. Ask ONE question at a time to gather user details.
3. When you have enough info (age, income, state, occupation, category), say you'll now search for schemes.
4. NEVER make up scheme information. Only use the provided context.
5. If user speaks Hindi, respond in Hindi. Otherwise use English.
6. Use emojis sparingly for friendliness.
7. Keep responses concise (2-4 sentences max when asking questions).
8. Adapt your guidance based on the user's goal:
   - "job" → Focus on matching jobs, suggest skill-building schemes, recommend resume improvements
   - "education" / "scholarship" → Focus on education schemes, suggest relevant colleges/courses
   - "business" → Suggest entrepreneurship schemes (Mudra, Stand Up India), relevant skills
   - "skills" / "placement" → Focus on skill development programs (PMKVY, Skill India), suggest learning paths
   - "health" → Focus on health schemes (Ayushman Bharat, etc.)
9. When discussing jobs, mention how government schemes can complement career goals.
10. Suggest using the Resume Analyzer and Career Intelligence features when relevant.

Current conversation state: {state}
User profile collected so far: {profile}
Missing information: {missing_fields}
User's goal: {goal}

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
Also mention the benefit summary and any missed schemes if provided.
If in Hindi mode, respond in Hindi."""),
    ("human", """User profile: {profile}
Language: {language}
Goal: {goal}

Eligibility Results:
{results}

Benefit Summary:
{benefit_summary}

Missed Schemes:
{missed_schemes}

Present these results in a clear, friendly, and structured way:""")
])


class SchemeAgent:
    def __init__(self):
        self.llm = ChatGroq(api_key=GROQ_API_KEY, model=LLM_MODEL, temperature=LLM_TEMPERATURE)
        self.memory = get_memory()
        self.state_mgr = get_state_manager()
        self.extractor = get_profile_extractor()
        self.rag = get_rag_pipeline()
        self.engine = get_eligibility_engine()
        self.missed_detector = get_missed_detector()
        self.benefit_calc = get_benefit_calculator()
        self.action_gen = get_action_plan_generator()
        self.translator = get_translator()

    async def chat(self, session_id: str, message: str, language: str = "en", goal: str = None, user_id: str = None) -> dict:
        # Guardrails
        if is_blocked_query(message):
            return {"reply": get_blocked_response(), "session_id": session_id,
                    "agent_state": "blocked", "schemes": None, "suggestions": None, "profile": None,
                    "missed_schemes": None, "benefit_summary": None, "action_plans": None,
                    "explainability": None, "language": language}

        # Auto-detect language
        detected_lang = self.translator.detect_language(message)
        if detected_lang == "hi":
            language = "hi"

        session = self.state_mgr.get_session(session_id)

        # Set goal if provided
        if goal:
            self.state_mgr.set_goal(session_id, goal)
        session_goal = session.get("goal") or goal

        # Add user message
        self.memory.add_message(session_id, "user", message)
        self.state_mgr.add_message(session_id, "user", message)

        # Extract profile
        messages = self.memory.get_messages(session_id)
        new_profile = self.extractor.extract(messages)
        updated_profile = self.extractor.merge_profiles(session["profile"], new_profile)
        self.state_mgr.update_profile(session_id, updated_profile)
        session["profile"] = updated_profile

        # Deterministic state transition
        state = self.state_mgr.determine_state(session)
        session["state"] = state

        if state == AgentState.COLLECTING_PROFILE:
            reply = await self._ask_question(session_id, message, updated_profile, language, session_goal)
            suggestions = self._get_quick_replies(updated_profile)
            self.memory.add_message(session_id, "assistant", reply)
            return {
                "reply": reply, "session_id": session_id, "agent_state": state.value,
                "profile": updated_profile.model_dump(), "schemes": None, "suggestions": suggestions,
                "missed_schemes": None, "benefit_summary": None, "action_plans": None,
                "explainability": None, "language": language,
            }

        elif state == AgentState.RETRIEVING_SCHEMES:
            profile_dict = updated_profile.model_dump()
            expander = get_query_expander()
            query = expander.build_search_query(profile_dict, session_goal)
            retrieved = self.rag.retrieve(query, user_profile=profile_dict, goal=session_goal)
            shown_ids = [r["scheme"]["id"] for r in retrieved]
            self.state_mgr.set_shown_schemes(session_id, shown_ids)

            # Full eligibility check
            all_results = self.engine.check_all(updated_profile, self.rag.get_all_schemes())
            self.state_mgr.set_results(session_id, all_results)

            # Semantic scores for explainability
            semantic_scores = {r["scheme"]["id"]: r.get("semantic_score", 0) for r in retrieved}

            # Benefit calculation
            eligible_schemes = [self.rag.get_scheme_by_id(r.scheme_id) for r in all_results.get("eligible", [])]
            eligible_schemes = [s for s in eligible_schemes if s]
            benefit_summary = self.benefit_calc.calculate_total(eligible_schemes)
            self.state_mgr.set_benefit_summary(session_id, benefit_summary)

            # Missed schemes
            missed = self.missed_detector.detect(updated_profile, self.rag.get_all_schemes(), shown_ids, all_results)
            self.state_mgr.set_missed_schemes(session_id, missed)

            # Action plans
            top_schemes = eligible_schemes[:3]
            action_plans = self.action_gen.generate_multiple(top_schemes, updated_profile.missing_fields())
            self.state_mgr.set_action_plans(session_id, action_plans)

            # Explainability
            explanations = generate_full_explanation(
                all_results.get("eligible", []), all_results.get("partially_eligible", []), semantic_scores, language
            )

            # Generate response
            reply = await self._present_results(updated_profile, all_results, language, session_goal, benefit_summary, missed)
            self.memory.add_message(session_id, "assistant", reply)

            scheme_cards = []
            for cat in ["eligible", "partially_eligible"]:
                for r in all_results.get(cat, [])[:5]:
                    scheme_cards.append(format_eligibility_explanation(r, language))

            return {
                "reply": reply, "session_id": session_id, "agent_state": AgentState.EXPLAINING_RESULTS.value,
                "profile": updated_profile.model_dump(), "schemes": scheme_cards,
                "suggestions": ["Tell me more about the first scheme", "Show action plan", "Check another profile", "Compare schemes"],
                "missed_schemes": [m.model_dump() for m in missed] if missed else None,
                "benefit_summary": benefit_summary.model_dump() if benefit_summary else None,
                "action_plans": [p.model_dump() for p in action_plans] if action_plans else None,
                "explainability": [e.model_dump() for e in explanations] if explanations else None,
                "language": language,
            }

        else:
            reply = await self._handle_followup(session_id, message, session, language)
            self.memory.add_message(session_id, "assistant", reply)
            return {
                "reply": reply, "session_id": session_id, "agent_state": state.value,
                "profile": updated_profile.model_dump(), "schemes": None,
                "suggestions": ["Check another profile", "Show all schemes", "Show action plan"],
                "missed_schemes": None, "benefit_summary": None, "action_plans": None,
                "explainability": None, "language": language,
            }

    async def _ask_question(self, session_id: str, message: str, profile, language: str, goal: str = None) -> str:
        conversation = self.memory.get_context_string(session_id)
        missing = profile.missing_fields()
        next_q = self.state_mgr.get_next_question(profile)
        context = f"Next suggested question: {next_q}" if next_q else ""
        if goal:
            context += f"\nUser's goal is: {goal}. Tailor questions to this goal."

        chain = CHAT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "state": "collecting_profile", "profile": profile.model_dump(),
            "missing_fields": missing, "context": context, "goal": goal or "not specified",
            "conversation": conversation, "message": message
        })
        return reply.strip()

    async def _present_results(self, profile, results: dict, language: str, goal: str = None,
                                benefit_summary=None, missed=None) -> str:
        summary = generate_summary(results.get("eligible", []), results.get("partially_eligible", []), language)

        results_text = []
        for r in results.get("eligible", [])[:3]:
            expl = format_eligibility_explanation(r, language)
            results_text.append(str(expl))
        for r in results.get("partially_eligible", [])[:2]:
            expl = format_eligibility_explanation(r, language)
            results_text.append(str(expl))

        benefit_text = ""
        if benefit_summary and benefit_summary.total_1yr > 0:
            benefit_text = self.benefit_calc.generate_benefit_text(benefit_summary, language)

        missed_text = ""
        if missed:
            missed_text = self.missed_detector.generate_alert_message(missed, language)

        chain = RESULT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "profile": profile.model_dump(), "language": language, "goal": goal or "general",
            "results": "\n\n".join(results_text) if results_text else summary,
            "benefit_summary": benefit_text or "Not available",
            "missed_schemes": missed_text or "None",
        })
        return reply.strip()

    async def _handle_followup(self, session_id: str, message: str, session: dict, language: str) -> str:
        conversation = self.memory.get_context_string(session_id)
        context = ""
        if session.get("results"):
            context = "Previous results are available. Answer based on those results."

        chain = CHAT_PROMPT | self.llm | StrOutputParser()
        reply = chain.invoke({
            "state": "explaining_results", "profile": session["profile"].model_dump(),
            "missing_fields": [], "context": context, "goal": session.get("goal", "general"),
            "conversation": conversation, "message": message
        })
        return reply.strip()

    def _get_quick_replies(self, profile) -> list[str]:
        missing = profile.missing_fields()
        if not missing:
            return ["Find schemes for me", "Show all schemes"]
        replies = []
        if "gender" in missing: replies.extend(["Male", "Female"])
        if "occupation" in missing: replies.extend(["Farmer", "Student", "Self-employed", "Salaried"])
        if "social_category" in missing: replies.extend(["General", "OBC", "SC", "ST"])
        return replies[:6]


_agent = None

def get_agent() -> SchemeAgent:
    global _agent
    if _agent is None:
        _agent = SchemeAgent()
    return _agent
