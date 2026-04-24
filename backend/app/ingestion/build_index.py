"""Build FAISS index from scheme data. Run this script before starting the server."""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.rag import get_rag_pipeline


def main():
    print("=" * 60)
    print("  FAISS Index Builder")
    print("=" * 60)

    rag = get_rag_pipeline()

    print("\n[1/4] Loading scheme data...")
    schemes = rag.load_schemes()
    print(f"  Loaded {len(schemes)} schemes")

    print("\n[2/4] Building chunks...")
    chunks = rag.build_chunks()
    print(f"  Created {len(chunks)} chunks")

    print("\n[3/4] Building FAISS index...")
    rag.build_index()

    print("\n[4/4] Saving index...")
    rag.save_index()

    print("\n" + "=" * 60)
    print("  [OK] Index built successfully!")
    print(f"  Schemes: {len(schemes)}")
    print(f"  Chunks: {len(chunks)}")
    print(f"  Vector dimension: {rag.index.d}")
    print("=" * 60)


if __name__ == "__main__":
    main()
