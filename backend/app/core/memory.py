"""Conversation memory management per session."""


class ConversationMemory:
    """Simple in-memory conversation store keyed by session ID."""

    def __init__(self, max_messages: int = 20):
        self.sessions: dict[str, list[dict]] = {}
        self.max_messages = max_messages

    def get_messages(self, session_id: str) -> list[dict]:
        return self.sessions.get(session_id, [])

    def add_message(self, session_id: str, role: str, content: str):
        if session_id not in self.sessions:
            self.sessions[session_id] = []
        self.sessions[session_id].append({"role": role, "content": content})
        # Keep only last N messages
        if len(self.sessions[session_id]) > self.max_messages:
            self.sessions[session_id] = self.sessions[session_id][-self.max_messages:]

    def get_context_string(self, session_id: str) -> str:
        messages = self.get_messages(session_id)
        return "\n".join([
            f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}"
            for m in messages
        ])

    def clear(self, session_id: str):
        self.sessions.pop(session_id, None)


_memory = None

def get_memory() -> ConversationMemory:
    global _memory
    if _memory is None:
        _memory = ConversationMemory()
    return _memory
