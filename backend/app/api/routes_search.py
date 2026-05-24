from fastapi import APIRouter, BackgroundTasks, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..services.search_service import search, reindex_all

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
def search_archive(
    q: str = Query(..., description="Search keyword"),
    limit: int = Query(50, ge=1, le=200),
    type: str | None = Query(None, pattern="^(transcript|media|speaker|interaction)$"),
    speaker_id: str | None = Query(None),
    db: Session = Depends(get_db),
):
    if not q or not q.strip():
        raise HTTPException(status_code=400, detail="Query parameter 'q' must not be empty")
    return search(db, q.strip(), limit=limit, type_filter=type, speaker_id=speaker_id)


@router.post("/reindex")
def reindex(
    background_tasks: BackgroundTasks,
    project_id: str | None = Query(None),
    db: Session = Depends(get_db),
):
    """Rebuild FTS5 search index for all completed media files (or one project)."""
    import uuid
    task_id = str(uuid.uuid4())

    def _run():
        from ..database import SessionLocal
        bg_db = SessionLocal()
        try:
            reindex_all(bg_db, project_id)
        finally:
            bg_db.close()

    background_tasks.add_task(_run)
    return {"reindexing": True, "task_id": task_id}
