from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..models.summary import MediaSummary
from ..services.scanner import scan_directory
from ..workers.pipeline import run_pipeline
from ..workers.task_manager import create_task, reset_task

router = APIRouter(prefix="/api/media", tags=["media"])


# --- Pydantic schemas ---

class ScanRequest(BaseModel):
    project_id: str
    directory: str


class ProcessRequest(BaseModel):
    project_id: str
    media_ids: list[str] | None = None  # None = all scanned/failed in project


class UtteranceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    utterance_id: str
    media_id: str | None
    speaker_id: str | None
    local_speaker_label: str | None
    start_time: float | None
    end_time: float | None
    language: str | None
    raw_text: str | None
    normalized_text: str | None
    asr_confidence: float | None
    created_at: str | None


# --- Routes ---

@router.get("")
def list_media(project_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(MediaFile)
    if project_id:
        q = q.filter_by(project_id=project_id)
    return q.order_by(MediaFile.created_at.desc()).all()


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
    except FileNotFoundError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"result": "ok", "counts": counts}


@router.post("/process")
def process_media(
    body: ProcessRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Queue one or more media files for processing. Processes all scanned/failed files if no media_ids given."""
    q = db.query(MediaFile).filter(MediaFile.project_id == body.project_id)
    if body.media_ids:
        q = q.filter(MediaFile.media_id.in_(body.media_ids))
    else:
        q = q.filter(MediaFile.status.in_(["scanned", "failed"]))

    media_list = q.all()
    if not media_list:
        return {"queued": 0, "task_ids": []}

    task_ids = []
    for media in media_list:
        task = create_task(db, body.project_id, "process_media", media.media_id)
        task_ids.append(task.task_id)
        background_tasks.add_task(run_pipeline, media.media_id, task.task_id)

    return {"queued": len(media_list), "task_ids": task_ids}


@router.post("/{media_id}/reprocess")
def reprocess_media(
    media_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Force reprocess from scratch regardless of current status."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")

    media.status = "scanned"
    media.error_message = None
    db.commit()

    task = create_task(db, media.project_id or "", "process_media", media_id)
    background_tasks.add_task(run_pipeline, media_id, task.task_id)
    return {"reprocessing": True, "task_id": task.task_id}


@router.get("/{media_id}/transcript", response_model=list[UtteranceOut])
def get_transcript(media_id: str, db: Session = Depends(get_db)):
    if not db.query(MediaFile).filter_by(media_id=media_id).first():
        raise HTTPException(status_code=404, detail="Media file not found")
    return (
        db.query(Utterance)
        .filter_by(media_id=media_id)
        .order_by(Utterance.start_time)
        .all()
    )


@router.get("/{media_id}/summary")
def get_summary(media_id: str, db: Session = Depends(get_db)):
    if not db.query(MediaFile).filter_by(media_id=media_id).first():
        raise HTTPException(status_code=404, detail="Media file not found")
    summary = db.query(MediaSummary).filter_by(media_id=media_id).first()
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not yet generated for this media file")
    return summary
