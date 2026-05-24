from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.media import MediaFile
from ..services.scanner import scan_directory

router = APIRouter(prefix="/api/media", tags=["media"])


class ScanRequest(BaseModel):
    project_id: str
    directory: str


@router.get("")
def list_media(project_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(MediaFile)
    if project_id:
        q = q.filter_by(project_id=project_id)
    return q.all()


@router.get("/{media_id}")
def get_media(media_id: str, db: Session = Depends(get_db)):
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")
    return media


@router.post("/scan")
def scan_media(body: ScanRequest, db: Session = Depends(get_db)):
    try:
        counts = scan_directory(db, body.project_id, body.directory)
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"result": "ok", "counts": counts}


# TODO Phase 2: POST /api/media/process — trigger full pipeline
# TODO Phase 2: POST /api/media/{media_id}/reprocess
# TODO Phase 2: GET  /api/media/{media_id}/transcript
# TODO Phase 2: GET  /api/media/{media_id}/summary
