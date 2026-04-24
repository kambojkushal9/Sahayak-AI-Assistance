# 🇮🇳 Sahayak — Government Scheme Eligibility AI Assistant

An AI-powered system that helps Indian citizens discover and check eligibility for government schemes using **Agentic AI + RAG architecture**.

## 🏗️ Architecture

```
User → React UI → FastAPI → Agent Controller (State Machine)
                                    ↓
                    ┌───────────────┴───────────────┐
                    ↓                               ↓
              Profile Extractor              RAG Retriever (FAISS)
                    ↓                               ↓
              Structured Profile           Chunked Scheme Data
                    ↓                               ↓
                    └────→ Eligibility Engine ←──────┘
                                    ↓
                          Explainability Layer
                                    ↓
                              Response
```

## 🛠️ Tech Stack

| Layer | Technology |
|:------|:-----------|
| Frontend | React 18 + Tailwind CSS + Framer Motion |
| Backend | FastAPI (Python) |
| LLM | Groq (Llama 3.3 70B) — FREE |
| Embeddings | sentence-transformers/all-MiniLM-L6-v2 |
| Vector DB | FAISS (local) |
| Orchestration | LangChain |
| Database | SQLite |

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Free Groq API key from [console.groq.com](https://console.groq.com)

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Configure API key
copy .env.example .env
# Edit .env and add your GROQ_API_KEY

# Build FAISS index
python -m app.ingestion.build_index

# Start server
python run.py
```

Backend runs at: http://localhost:8000
API docs at: http://localhost:8000/docs

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

## 📊 Features

- **AI Chat** — Conversational assistant that gathers your profile and finds schemes
- **Quick Check** — Form-based instant eligibility check
- **20+ Schemes** — PM Kisan, PMAY, MGNREGA, Ayushman Bharat, and more
- **RAG Pipeline** — Chunked FAISS retrieval with hybrid scoring
- **Eligibility Engine** — Rule-based scoring with confidence percentages
- **Explainability** — Clear reasons for eligibility decisions
- **Voice Input** — Web Speech API support
- **Hindi/English** — Multilingual support

## 📦 API Endpoints

| Method | Endpoint | Description |
|:-------|:---------|:------------|
| POST | `/api/chat` | Chat with AI agent |
| DELETE | `/api/chat/{session_id}` | Clear session |
| GET | `/api/schemes` | List all schemes |
| GET | `/api/schemes/{id}` | Get scheme details |
| GET | `/api/schemes/categories` | List categories |
| POST | `/api/eligibility` | Check eligibility |

## 📁 Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry
│   │   ├── config.py            # Environment config
│   │   ├── api/routes/          # API endpoints
│   │   ├── core/
│   │   │   ├── agent.py         # LangChain agent
│   │   │   ├── rag.py           # FAISS RAG pipeline
│   │   │   ├── eligibility_engine.py
│   │   │   ├── profile_extractor.py
│   │   │   ├── state_manager.py
│   │   │   ├── guardrails.py
│   │   │   ├── explainability.py
│   │   │   ├── embeddings.py
│   │   │   └── memory.py
│   │   ├── data/schemes.json    # 20 scheme dataset
│   │   └── models/schemas.py    # Pydantic models
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/               # HomePage, ChatPage, SchemesPage, EligibilityPage
│   │   ├── components/          # Layout, UI components
│   │   ├── hooks/               # useChat, useAnimations
│   │   └── services/api.js      # API client
│   └── package.json
└── README.md
```
