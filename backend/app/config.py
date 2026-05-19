"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Paths
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
FAISS_INDEX_DIR = DATA_DIR / "faiss_index"
SCHEMES_FILE = DATA_DIR / "schemes.json"
DB_PATH = BASE_DIR / "db" / "sessions.db"
RESUME_UPLOAD_DIR = DATA_DIR / "resumes"
RESUME_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# AI Models
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.3"))

# RAG
RAG_TOP_K = int(os.getenv("RAG_TOP_K", "10"))
RAG_FINAL_K = int(os.getenv("RAG_FINAL_K", "5"))
SEMANTIC_WEIGHT = float(os.getenv("SEMANTIC_WEIGHT", "0.6"))
ELIGIBILITY_WEIGHT = float(os.getenv("ELIGIBILITY_WEIGHT", "0.4"))
PROFILE_BOOST_WEIGHT = float(os.getenv("PROFILE_BOOST_WEIGHT", "0.2"))

# Jobs API (Adzuna)
ADZUNA_APP_ID = os.getenv("ADZUNA_APP_ID", "")
ADZUNA_APP_KEY = os.getenv("ADZUNA_APP_KEY", "")
ADZUNA_BASE_URL = os.getenv("ADZUNA_BASE_URL", "https://api.adzuna.com/v1/api")
ADZUNA_COUNTRY = os.getenv("ADZUNA_COUNTRY", "in")

# Jobs API (JSearch via RapidAPI — fallback)
JSEARCH_API_KEY = os.getenv("JSEARCH_API_KEY", "")
JSEARCH_BASE_URL = os.getenv("JSEARCH_BASE_URL", "https://jsearch.p.rapidapi.com")

# Jobs API (Remotive — remote jobs, no key needed)
REMOTIVE_ENABLED = os.getenv("REMOTIVE_ENABLED", "true").lower() == "true"

# Multilingual
TRANSLATION_ENABLED = os.getenv("TRANSLATION_ENABLED", "true").lower() == "true"
DEFAULT_LANGUAGE = os.getenv("DEFAULT_LANGUAGE", "en")

# Server
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")

# Auth
JWT_SECRET = os.getenv("JWT_SECRET", "sahayak-secret-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_DAYS = int(os.getenv("JWT_EXPIRY_DAYS", "7"))
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")

# Email (for OTP — optional, falls back to console logging)
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
