"""Schemes API endpoints."""

from fastapi import APIRouter, HTTPException, Query
from app.core.rag import get_rag_pipeline

router = APIRouter(prefix="/api/schemes", tags=["schemes"])


@router.get("")
async def list_schemes(
    category: str = Query(None, description="Filter by category"),
    search: str = Query(None, description="Search query")
):
    """List all schemes, optionally filtered."""
    rag = get_rag_pipeline()
    schemes = rag.get_all_schemes()

    if category:
        schemes = [s for s in schemes if category.lower() in [c.lower() for c in s.get("category", [])]]

    if search:
        search_lower = search.lower()
        schemes = [s for s in schemes if
                   search_lower in s["name"].lower() or
                   search_lower in s["description"].lower() or
                   any(search_lower in c.lower() for c in s.get("category", []))]

    return {"schemes": schemes, "total": len(schemes)}


@router.get("/categories")
async def list_categories():
    """List all unique scheme categories."""
    rag = get_rag_pipeline()
    categories = set()
    for s in rag.get_all_schemes():
        for c in s.get("category", []):
            categories.add(c)
    return {"categories": sorted(categories)}


@router.get("/{scheme_id}")
async def get_scheme(scheme_id: str):
    """Get detailed info for a specific scheme."""
    rag = get_rag_pipeline()
    scheme = rag.get_scheme_by_id(scheme_id)
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found")
    return scheme
