from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..services.search_service import search

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
def search_archive(
    q: str = Query(..., description="Search keyword"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    if not q or not q.strip():
        raise HTTPException(status_code=400, detail="Query parameter 'q' must not be empty")
    return search(db, q.strip(), limit=limit)
