"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import CORS_ORIGINS


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: load FAISS index and embedding model."""
    print("[*] Starting Government Scheme AI Assistant...")
    from app.core.rag import get_rag_pipeline
    rag = get_rag_pipeline()
    rag.load_index()
    print("[OK] System ready!")
    yield
    print("[*] Shutting down...")


app = FastAPI(
    title="Government Scheme Eligibility AI Assistant",
    description="AI-powered system to help Indian citizens discover and check eligibility for government schemes",
    version="1.0.0",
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

app.include_router(chat_router)
app.include_router(schemes_router)
app.include_router(eligibility_router)


@app.get("/")
async def root():
    return {
        "name": "Government Scheme AI Assistant",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "chat": "/api/chat",
            "schemes": "/api/schemes",
            "eligibility": "/api/eligibility",
            "docs": "/docs"
        }
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}
