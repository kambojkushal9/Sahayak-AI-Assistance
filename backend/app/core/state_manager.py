"""Agent state machine managing conversation flow."""

from app.models.schemas import AgentState, UserProfile


class StateManager:
    """Manages the agent's state transitions based on profile completeness."""

    REQUIRED_FIELDS = ["age", "income", "state", "gender", "occupation", "social_category"]
    MIN_FIELDS_FOR_SEARCH = 3

    def __init__(self):
        self.sessions: dict[str, dict] = {}

    def get_session(self, session_id: str) -> dict:
        if session_id not in self.sessions:
            self.sessions[session_id] = {
                "state": AgentState.COLLECTING_PROFILE,
                "profile": UserProfile(),
                "messages": [],
                "results": None,
                "turn_count": 0
            }
        return self.sessions[session_id]

    def determine_state(self, session: dict) -> AgentState:
        profile = session["profile"]
        missing = profile.missing_fields()
        completeness = profile.completeness_score()

        if session.get("results"):
            return AgentState.EXPLAINING_RESULTS
        if completeness >= 0.5 or session["turn_count"] >= 4:
            if session.get("results") is None:
                return AgentState.RETRIEVING_SCHEMES
        return AgentState.COLLECTING_PROFILE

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

    def add_message(self, session_id: str, role: str, content: str):
        session = self.get_session(session_id)
        session["messages"].append({"role": role, "content": content})
        if role == "user":
            session["turn_count"] += 1

    def set_results(self, session_id: str, results: dict):
        session = self.get_session(session_id)
        session["results"] = results

    def reset_session(self, session_id: str):
        if session_id in self.sessions:
            del self.sessions[session_id]


_state_manager = None

def get_state_manager() -> StateManager:
    global _state_manager
    if _state_manager is None:
        _state_manager = StateManager()
    return _state_manager
