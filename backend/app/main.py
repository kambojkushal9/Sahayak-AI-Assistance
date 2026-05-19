"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import CORS_ORIGINS


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: load FAISS index and embedding model."""
    print("[*] Starting Sahayak AI — Career + Opportunity Intelligence Platform...")
    from app.core.rag import get_rag_pipeline
    rag = get_rag_pipeline()
    rag.load_index()
    # Initialize database
    from app.core.database import get_database
    get_database()
    print("[OK] System ready!")
    yield
    print("[*] Shutting down...")


app = FastAPI(
    title="Sahayak AI — Career + Opportunity Intelligence Platform",
    description="AI-powered platform to discover government schemes, find jobs, analyze resumes, and plan your career",
    version="4.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
from app.api.routes.chat import router as chat_router
from app.api.routes.schemes import router as schemes_router
from app.api.routes.eligibility import router as eligibility_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.user import router as user_router
from app.api.routes.auth_routes import router as auth_router
from app.api.routes.jobs import router as jobs_router
from app.api.routes.resume import router as resume_router
from app.api.routes.career import router as career_router
from app.api.routes.map import router as map_router
from app.api.routes.dashboard_enhanced import router as dashboard_enhanced_router

app.include_router(chat_router)
app.include_router(schemes_router)
app.include_router(eligibility_router)
app.include_router(dashboard_router)
app.include_router(user_router)
app.include_router(auth_router)
app.include_router(jobs_router)
app.include_router(resume_router)
app.include_router(career_router)
app.include_router(map_router)
app.include_router(dashboard_enhanced_router)


@app.get("/")
async def root():
    return {
        "name": "Sahayak AI — Career + Opportunity Intelligence Platform",
        "version": "4.0.0",
        "status": "running",
        "endpoints": {
            "chat": "/api/chat",
            "schemes": "/api/schemes",
            "eligibility": "/api/eligibility",
            "dashboard": "/api/dashboard",
            "user": "/api/user",
            "jobs": "/api/jobs",
            "resume": "/api/resume",
            "career": "/api/career",
            "map": "/api/map",
            "dashboard_enhanced": "/api/dashboard/enhanced",
            "docs": "/docs"
        }
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "version": "4.0.0"}
