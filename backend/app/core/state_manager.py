"""Agent state machine managing conversation flow with deterministic control."""

from app.models.schemas import AgentState, UserProfile


class StateManager:
    """Manages the agent's state transitions — LLM does NOT control flow."""

    REQUIRED_FIELDS = ["age", "income", "state", "gender", "occupation", "social_category"]
    MIN_FIELDS_FOR_SEARCH = 3

    # Valid state transitions
    VALID_TRANSITIONS = {
        AgentState.COLLECTING_PROFILE: [AgentState.RETRIEVING_SCHEMES, AgentState.COLLECTING_PROFILE],
        AgentState.RETRIEVING_SCHEMES: [AgentState.EVALUATING],
        AgentState.EVALUATING: [AgentState.EXPLAINING_RESULTS],
        AgentState.EXPLAINING_RESULTS: [AgentState.COLLECTING_PROFILE, AgentState.RETRIEVING_SCHEMES, AgentState.EXPLAINING_RESULTS],
    }

    def __init__(self):
        self.sessions: dict[str, dict] = {}

    def get_session(self, session_id: str) -> dict:
        if session_id not in self.sessions:
            self.sessions[session_id] = {
                "state": AgentState.COLLECTING_PROFILE,
                "profile": UserProfile(),
                "messages": [],
                "results": None,
                "goal": None,
                "turn_count": 0,
                "shown_scheme_ids": [],
                "benefit_summary": None,
                "missed_schemes": None,
                "action_plans": None,
            }
        return self.sessions[session_id]

    def determine_state(self, session: dict) -> AgentState:
        """Deterministic state transition — no LLM involvement."""
        profile = session["profile"]
        current = session.get("state", AgentState.COLLECTING_PROFILE)
        missing = profile.missing_fields()
        completeness = profile.completeness_score()

        # If we already have results and are explaining, stay there
        if current == AgentState.EXPLAINING_RESULTS and session.get("results"):
            return AgentState.EXPLAINING_RESULTS

        # If we already have results from evaluation, explain
        if current == AgentState.EVALUATING:
            return AgentState.EXPLAINING_RESULTS

        # If enough profile data, go to retrieval
        if completeness >= 0.5 or session["turn_count"] >= 4:
            if session.get("results") is None:
                return AgentState.RETRIEVING_SCHEMES

        # Default: keep collecting
        return AgentState.COLLECTING_PROFILE

    def transition_to(self, session_id: str, new_state: AgentState) -> bool:
        """Explicitly transition to a new state with validation."""
        session = self.get_session(session_id)
        current = session["state"]
        valid = self.VALID_TRANSITIONS.get(current, [])
        if new_state in valid:
            session["state"] = new_state
            return True
        print(f"[StateManager] Invalid transition: {current} -> {new_state}")
        return False

    def get_next_question(self, profile: UserProfile) -> str | None:
        missing = profile.missing_fields()
        if not missing:
            return None
        question_map = {
            "age": "How old are you? (Please share your age)",
            "income": "What is your approximate annual family income in rupees?",
            "state": "Which state do you live in?",
            "gender": "What is your gender? (Male/Female/Other)",
            "occupation": "What is your occupation? (e.g., farmer, student, self-employed, salaried, unemployed)",
            "social_category": "Which category do you belong to? (General/OBC/SC/ST)"
        }
        field = missing[0]
        return question_map.get(field)

    def update_profile(self, session_id: str, profile: UserProfile):
        session = self.get_session(session_id)
        session["profile"] = profile

    def set_goal(self, session_id: str, goal: str):
        session = self.get_session(session_id)
        session["goal"] = goal

    def add_message(self, session_id: str, role: str, content: str):
        session = self.get_session(session_id)
        session["messages"].append({"role": role, "content": content})
        if role == "user":
            session["turn_count"] += 1

    def set_results(self, session_id: str, results: dict):
        session = self.get_session(session_id)
        session["results"] = results
        session["state"] = AgentState.EXPLAINING_RESULTS

    def set_shown_schemes(self, session_id: str, scheme_ids: list[str]):
        session = self.get_session(session_id)
        session["shown_scheme_ids"] = scheme_ids

    def set_benefit_summary(self, session_id: str, summary):
        session = self.get_session(session_id)
        session["benefit_summary"] = summary

    def set_missed_schemes(self, session_id: str, missed):
        session = self.get_session(session_id)
        session["missed_schemes"] = missed

    def set_action_plans(self, session_id: str, plans):
        session = self.get_session(session_id)
        session["action_plans"] = plans

    def reset_session(self, session_id: str):
        if session_id in self.sessions:
            del self.sessions[session_id]

    def reset_for_new_check(self, session_id: str):
        """Reset results but keep profile for re-checking."""
        session = self.get_session(session_id)
        session["results"] = None
        session["shown_scheme_ids"] = []
        session["benefit_summary"] = None
        session["missed_schemes"] = None
        session["action_plans"] = None
        session["state"] = AgentState.COLLECTING_PROFILE


_state_manager = None

def get_state_manager() -> StateManager:
    global _state_manager
    if _state_manager is None:
        _state_manager = StateManager()
    return _state_manager
