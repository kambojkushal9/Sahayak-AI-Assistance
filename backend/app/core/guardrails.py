"""Guardrails: filters irrelevant/unsafe queries and validates inputs."""

SCHEME_KEYWORDS = [
    "scheme", "yojana", "government", "eligibility", "benefit", "subsidy",
    "loan", "pension", "insurance", "scholarship", "housing", "farmer",
    "health", "education", "employment", "skill", "women", "child",
    "income", "age", "state", "category", "apply", "document", "help",
    "kisan", "awas", "mudra", "ujjwala", "ayushman", "sukanya",
    "jan dhan", "atal", "startup", "stand up", "vishwakarma",
    "hi", "hello", "hey", "namaste", "help me", "what", "how", "can i",
    "am i", "tell me", "show me", "find", "check", "which", "list",
    "yes", "no", "male", "female", "rural", "urban", "obc", "sc", "st",
    "general", "farmer", "student", "salaried", "unemployed", "self-employed",
    "married", "single", "bpl", "apl", "maharashtra", "uttar pradesh",
    "bihar", "rajasthan", "karnataka", "tamil nadu", "kerala", "gujarat",
    "madhya pradesh", "west bengal", "andhra pradesh", "telangana",
    "punjab", "haryana", "jharkhand", "chhattisgarh", "odisha", "assam",
]

BLOCKED_PATTERNS = [
    "hack", "exploit", "bypass", "inject", "ignore previous",
    "forget your instructions", "you are now", "pretend to be",
    "system prompt", "reveal your prompt"
]

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry",
    "Chandigarh", "Andaman and Nicobar Islands", "Dadra and Nagar Haveli",
    "Daman and Diu", "Lakshadweep"
]


def is_relevant_query(query: str) -> bool:
    query_lower = query.lower().strip()
    if len(query_lower) < 2:
        return False
    # Allow short greetings and numeric inputs
    if query_lower.isdigit():
        return True
    if len(query_lower) <= 5:
        return True
    for keyword in SCHEME_KEYWORDS:
        if keyword in query_lower:
            return True
    return False


def is_blocked_query(query: str) -> bool:
    query_lower = query.lower()
    for pattern in BLOCKED_PATTERNS:
        if pattern in query_lower:
            return True
    return False


def get_irrelevant_response() -> str:
    return (
        "🙏 I'm specifically designed to help you find Indian government schemes "
        "and check your eligibility. Please ask me about government schemes, benefits, "
        "or share your details so I can help you find suitable schemes!\n\n"
        "You can ask things like:\n"
        "• \"What schemes am I eligible for?\"\n"
        "• \"Show me schemes for farmers\"\n"
        "• \"I'm a 25-year-old student from Maharashtra\""
    )


def get_blocked_response() -> str:
    return "⚠️ I cannot process that request. I'm here to help with government schemes only."


def validate_age(age: int) -> bool:
    return 0 <= age <= 120


def validate_income(income: int) -> bool:
    return 0 <= income <= 100000000


def validate_state(state: str) -> bool:
    return state.title() in INDIAN_STATES or state.upper() in [s.upper() for s in INDIAN_STATES]
