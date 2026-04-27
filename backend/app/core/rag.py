"""FAISS index builder and RAG retrieval pipeline with hybrid scoring and query expansion."""

import json
import pickle
import faiss
import numpy as np
from pathlib import Path
from app.config import FAISS_INDEX_DIR, SCHEMES_FILE, RAG_TOP_K, RAG_FINAL_K, SEMANTIC_WEIGHT, ELIGIBILITY_WEIGHT
from app.core.embeddings import get_embedding_service


class RAGPipeline:
    def __init__(self):
        self.index = None
        self.chunks = []
        self.scheme_data = []
        self.chunk_to_scheme = {}

    def load_schemes(self) -> list[dict]:
        with open(SCHEMES_FILE, "r", encoding="utf-8") as f:
            self.scheme_data = json.load(f)
        return self.scheme_data

    def build_chunks(self) -> list[dict]:
        """Split each scheme into typed chunks for granular retrieval."""
        self.chunks = []
        for scheme in self.scheme_data:
            sid = scheme["id"]
            # Description chunk
            self.chunks.append({
                "scheme_id": sid,
                "type": "description",
                "text": f"{scheme['name']}: {scheme['description']}",
                "scheme_name": scheme["name"]
            })
            # Eligibility chunk
            elig = scheme["eligibility"]
            elig_parts = []
            if elig.get("age", {}).get("min"):
                elig_parts.append(f"Minimum age: {elig['age']['min']}")
            if elig.get("age", {}).get("max"):
                elig_parts.append(f"Maximum age: {elig['age']['max']}")
            if elig.get("income", {}).get("max"):
                elig_parts.append(f"Maximum income: Rs {elig['income']['max']}")
            if elig.get("gender") and elig["gender"] != "any":
                elig_parts.append(f"Gender: {elig['gender']} only")
            if elig.get("occupation"):
                elig_parts.append(f"Occupation: {', '.join(elig['occupation'])}")
            if elig.get("social_category"):
                elig_parts.append(f"Categories: {', '.join(elig['social_category'])}")
            for a in elig.get("additional", []):
                elig_parts.append(a)
            elig_text = f"Eligibility for {scheme['name']}: " + ". ".join(elig_parts)
            self.chunks.append({
                "scheme_id": sid,
                "type": "eligibility",
                "text": elig_text,
                "scheme_name": scheme["name"]
            })
            # Benefits chunk
            benefits_text = f"Benefits of {scheme['name']}: " + ". ".join(scheme.get("benefits", []))
            if scheme.get("benefit_amount"):
                benefits_text += f". Benefit amount: Rs {scheme['benefit_amount']} ({scheme.get('benefit_type', 'unknown')})"
            self.chunks.append({
                "scheme_id": sid,
                "type": "benefits",
                "text": benefits_text,
                "scheme_name": scheme["name"]
            })
            # Documents + Application chunk
            docs = scheme.get("documents_required", [])
            steps = scheme.get("application_process", [])
            process_text = (
                f"How to apply for {scheme['name']}: "
                f"Documents needed: {', '.join(docs)}. "
                f"Steps: {'. '.join(steps)}"
            )
            self.chunks.append({
                "scheme_id": sid,
                "type": "application",
                "text": process_text,
                "scheme_name": scheme["name"]
            })
        # Build mapping
        for i, chunk in enumerate(self.chunks):
            self.chunk_to_scheme[i] = chunk["scheme_id"]
        return self.chunks

    def build_index(self):
        """Build FAISS index from chunks."""
        embedder = get_embedding_service()
        texts = [c["text"] for c in self.chunks]
        print(f"[RAG] Encoding {len(texts)} chunks...")
        embeddings = embedder.encode(texts)
        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatIP(dimension)
        self.index.add(embeddings)
        print(f"[RAG] FAISS index built with {self.index.ntotal} vectors")

    def save_index(self):
        FAISS_INDEX_DIR.mkdir(parents=True, exist_ok=True)
        faiss.write_index(self.index, str(FAISS_INDEX_DIR / "index.faiss"))
        with open(FAISS_INDEX_DIR / "chunks.pkl", "wb") as f:
            pickle.dump(self.chunks, f)
        with open(FAISS_INDEX_DIR / "schemes.pkl", "wb") as f:
            pickle.dump(self.scheme_data, f)
        print(f"[RAG] Index saved to {FAISS_INDEX_DIR}")

    def load_index(self):
        index_path = FAISS_INDEX_DIR / "index.faiss"
        chunks_path = FAISS_INDEX_DIR / "chunks.pkl"
        schemes_path = FAISS_INDEX_DIR / "schemes.pkl"
        if not index_path.exists():
            print("[RAG] No index found. Building from scratch...")
            self.load_schemes()
            self.build_chunks()
            self.build_index()
            self.save_index()
            return
        self.index = faiss.read_index(str(index_path))
        with open(chunks_path, "rb") as f:
            self.chunks = pickle.load(f)
        with open(schemes_path, "rb") as f:
            self.scheme_data = pickle.load(f)
        for i, chunk in enumerate(self.chunks):
            self.chunk_to_scheme[i] = chunk["scheme_id"]
        print(f"[RAG] Index loaded: {self.index.ntotal} vectors, {len(self.scheme_data)} schemes")

    def retrieve(self, query: str, k: int = None, user_profile: dict = None, goal: str = None) -> list[dict]:
        """Hybrid retrieval with query expansion and profile-aware scoring."""
        if k is None:
            k = RAG_TOP_K

        # Query expansion
        from app.core.query_expander import get_query_expander
        expander = get_query_expander()
        queries = expander.expand(
            query,
            occupation=user_profile.get("occupation") if user_profile else None,
            goal=goal,
            social_category=user_profile.get("social_category") if user_profile else None,
        )

        # Multi-query retrieval
        all_scheme_scores = {}
        all_scheme_chunks = {}
        embedder = get_embedding_service()

        for q in queries:
            query_vec = embedder.encode_query(q)
            distances, indices = self.index.search(query_vec, min(k * 2, self.index.ntotal))

            for i, idx in enumerate(indices[0]):
                if idx < 0:
                    continue
                sid = self.chunks[idx]["scheme_id"]
                score = float(distances[0][i])
                if sid not in all_scheme_scores or score > all_scheme_scores[sid]:
                    all_scheme_scores[sid] = score
                if sid not in all_scheme_chunks:
                    all_scheme_chunks[sid] = []
                chunk = self.chunks[idx]
                if chunk not in all_scheme_chunks[sid]:
                    all_scheme_chunks[sid].append(chunk)

        # Build results with hybrid scoring
        from app.core.scorer import get_scorer
        scorer = get_scorer()
        results = []

        for sid, semantic_score in all_scheme_scores.items():
            scheme = next((s for s in self.scheme_data if s["id"] == sid), None)
            if not scheme:
                continue

            elig_score = 0.0
            if user_profile:
                elig_score = self._eligibility_boost(scheme, user_profile)

            score_data = scorer.score(
                semantic_score=semantic_score,
                eligibility_score=elig_score,
                scheme=scheme,
                user_profile=user_profile,
                goal=goal,
            )

            results.append({
                "scheme": scheme,
                "semantic_score": semantic_score,
                "eligibility_score": elig_score,
                "final_score": score_data["final_score"],
                "profile_boost": score_data["profile_boost"],
                "boost_reasons": score_data["boost_reasons"],
                "matched_chunks": all_scheme_chunks.get(sid, []),
            })

        results.sort(key=lambda x: x["final_score"], reverse=True)
        return results[:RAG_FINAL_K]

    def _eligibility_boost(self, scheme: dict, profile: dict) -> float:
        """Calculate eligibility match score (0-1) for ranking boost."""
        score = 0
        checks = 0
        elig = scheme.get("eligibility", {})

        if profile.get("occupation") and elig.get("occupation"):
            checks += 1
            occ_list = elig["occupation"]
            if "any" in occ_list or profile["occupation"].lower() in [o.lower() for o in occ_list]:
                score += 1

        if profile.get("gender") and elig.get("gender"):
            checks += 1
            if elig["gender"] == "any" or elig["gender"].lower() == profile["gender"].lower():
                score += 1

        if profile.get("age") and elig.get("age"):
            checks += 1
            age_min = elig["age"].get("min", 0)
            age_max = elig["age"].get("max") or 200
            if age_min <= profile["age"] <= age_max:
                score += 1

        if profile.get("income") and elig.get("income", {}).get("max"):
            checks += 1
            if profile["income"] <= elig["income"]["max"]:
                score += 1

        if profile.get("social_category") and elig.get("social_category"):
            checks += 1
            if profile["social_category"].lower() in [c.lower() for c in elig["social_category"]]:
                score += 1

        return score / max(checks, 1)

    def get_scheme_by_id(self, scheme_id: str) -> dict | None:
        return next((s for s in self.scheme_data if s["id"] == scheme_id), None)

    def get_all_schemes(self) -> list[dict]:
        return self.scheme_data

    def search_schemes(self, query: str) -> list[dict]:
        """Simple text search across scheme names and descriptions."""
        query_lower = query.lower()
        results = []
        for s in self.scheme_data:
            text = f"{s['name']} {s['description']} {' '.join(s.get('category', []))}".lower()
            if query_lower in text:
                results.append(s)
        return results


# Singleton
_rag_pipeline = None

def get_rag_pipeline() -> RAGPipeline:
    global _rag_pipeline
    if _rag_pipeline is None:
        _rag_pipeline = RAGPipeline()
    return _rag_pipeline
