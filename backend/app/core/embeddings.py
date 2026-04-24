"""Singleton embedding model loader using sentence-transformers."""

import numpy as np
from functools import lru_cache
from sentence_transformers import SentenceTransformer
from app.config import EMBEDDING_MODEL


class EmbeddingService:
    _instance = None
    _model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def load(self):
        if self._model is None:
            print(f"[Embeddings] Loading model: {EMBEDDING_MODEL}...")
            self._model = SentenceTransformer(EMBEDDING_MODEL)
            print(f"[Embeddings] Model loaded. Dimension: {self._model.get_sentence_embedding_dimension()}")
        return self

    def encode(self, texts: list[str], normalize: bool = True) -> np.ndarray:
        embeddings = self._model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
        if normalize:
            import faiss
            faiss.normalize_L2(embeddings)
        return embeddings

    def encode_query(self, query: str) -> np.ndarray:
        return self.encode([query])

    @property
    def dimension(self) -> int:
        return self._model.get_sentence_embedding_dimension()


def get_embedding_service() -> EmbeddingService:
    return EmbeddingService().load()
