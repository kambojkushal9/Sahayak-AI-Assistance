"""Translation layer: Hindi + English support with language detection."""

import re

# Hindi Unicode range detection
DEVANAGARI_PATTERN = re.compile(r'[\u0900-\u097F]')

# Hindi keywords for detection
HINDI_KEYWORDS = [
    "mujhe", "mera", "main", "kya", "hai", "kaise", "kitna", "yojana",
    "sarkari", "paisa", "umr", "gaon", "shahar", "kisan", "padhai",
    "naukri", "ghar", "bimari", "mahila", "baccha", "aur", "ya",
    "haan", "nahi", "batao", "dikhao", "chahiye", "liye", "wala",
    "kaam", "paise", "saal", "rupaye", "kaun", "kahan", "kab",
    "namaste", "dhanyavaad", "shukriya", "madad", "zaroorat",
]

# UI Labels translation dictionary
LABELS = {
    "eligible": {"en": "Eligible", "hi": "पात्र"},
    "not_eligible": {"en": "Not Eligible", "hi": "अपात्र"},
    "partially_eligible": {"en": "Partially Eligible", "hi": "आंशिक रूप से पात्र"},
    "confidence": {"en": "Confidence", "hi": "विश्वास"},
    "benefits": {"en": "Benefits", "hi": "लाभ"},
    "documents": {"en": "Documents Required", "hi": "आवश्यक दस्तावेज"},
    "how_to_apply": {"en": "How to Apply", "hi": "आवेदन कैसे करें"},
    "age": {"en": "Age", "hi": "आयु"},
    "income": {"en": "Income", "hi": "आय"},
    "state": {"en": "State", "hi": "राज्य"},
    "gender": {"en": "Gender", "hi": "लिंग"},
    "occupation": {"en": "Occupation", "hi": "व्यवसाय"},
    "category": {"en": "Category", "hi": "श्रेणी"},
    "profile": {"en": "Your Profile", "hi": "आपकी प्रोफ़ाइल"},
    "schemes_found": {"en": "Schemes Found", "hi": "योजनाएँ मिलीं"},
    "missing_info": {"en": "Missing Information", "hi": "अनुपलब्ध जानकारी"},
    "action_plan": {"en": "Action Plan", "hi": "कार्य योजना"},
    "estimated_benefit": {"en": "Estimated Benefit", "hi": "अनुमानित लाभ"},
    "missed_schemes": {"en": "Missed Schemes", "hi": "छूटी हुई योजनाएँ"},
    "goal_house": {"en": "House", "hi": "घर"},
    "goal_education": {"en": "Education", "hi": "शिक्षा"},
    "goal_job": {"en": "Job", "hi": "नौकरी"},
    "goal_farming": {"en": "Farming", "hi": "खेती"},
    "goal_health": {"en": "Health", "hi": "स्वास्थ्य"},
    "goal_business": {"en": "Business", "hi": "व्यापार"},
}

# Status messages
STATUS_MESSAGES = {
    "collecting_profile": {
        "en": "Gathering your details...",
        "hi": "आपका विवरण एकत्र कर रहे हैं...",
    },
    "retrieving": {
        "en": "Searching schemes for you...",
        "hi": "आपके लिए योजनाएँ खोज रहे हैं...",
    },
    "evaluating": {
        "en": "Evaluating your eligibility...",
        "hi": "आपकी पात्रता का मूल्यांकन कर रहे हैं...",
    },
    "explaining": {
        "en": "Preparing your results...",
        "hi": "आपके परिणाम तैयार कर रहे हैं...",
    },
}


class Translator:
    """Handles language detection and translation for Hindi + English."""

    def detect_language(self, text: str) -> str:
        """Detect if input is Hindi or English."""
        if DEVANAGARI_PATTERN.search(text):
            return "hi"
        words = text.lower().split()
        hindi_count = sum(1 for w in words if w in HINDI_KEYWORDS)
        if hindi_count >= 2 or (len(words) <= 3 and hindi_count >= 1):
            return "hi"
        return "en"

    def get_label(self, key: str, language: str = "en") -> str:
        """Get a translated UI label."""
        return LABELS.get(key, {}).get(language, LABELS.get(key, {}).get("en", key))

    def get_status_message(self, state: str, language: str = "en") -> str:
        """Get translated status message for agent state."""
        return STATUS_MESSAGES.get(state, {}).get(language, state)

    def translate_eligibility_status(self, status: str, language: str = "en") -> str:
        """Translate eligibility status string."""
        status_map = {
            "eligible": self.get_label("eligible", language),
            "not_eligible": self.get_label("not_eligible", language),
            "partially_eligible": self.get_label("partially_eligible", language),
        }
        return status_map.get(status, status)


_translator = None
def get_translator() -> Translator:
    global _translator
    if _translator is None: _translator = Translator()
    return _translator
