import json

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, Query
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.interaction import InteractionEvent
from ..models.media import MediaFile
from ..models.speaker import SpeakerAppearance
from ..models.summary import MediaSummary
from ..models.task import ProcessingTask
from ..models.transcript import Utterance
from ..services.scanner import scan_directory, scan_directory_stream
from ..services.export_service import export_transcript, export_summary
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


class MediaUpdate(BaseModel):
    user_notes: str | None = None
    is_favorite: bool | None = None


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
def list_media(
    project_id: str | None = None,
    sort: str = Query("created_at_desc", pattern="^(created_at_desc|created_at_asc|duration_desc|clip_score_desc)$"),
    clip_score_min: float | None = Query(None, ge=0.0, le=1.0),
    favorites_only: bool = Query(False),
    db: Session = Depends(get_db),
):
    needs_join = sort == "clip_score_desc" or clip_score_min is not None
    q = db.query(MediaFile)
    if project_id:
        q = q.filter_by(project_id=project_id)

    if favorites_only:
        q = q.filter(MediaFile.is_favorite == 1)

    if needs_join:
        q = q.outerjoin(MediaSummary, MediaFile.media_id == MediaSummary.media_id)
    if clip_score_min is not None:
        q = q.filter(MediaSummary.clip_worthy_score >= clip_score_min)

    if sort == "clip_score_desc":
        q = q.order_by(MediaSummary.clip_worthy_score.desc().nulls_last(), MediaFile.created_at.desc())
    elif sort == "duration_desc":
        q = q.order_by(MediaFile.duration_seconds.desc().nulls_last())
    elif sort == "created_at_asc":
        q = q.order_by(MediaFile.created_at.asc())
    else:
        q = q.order_by(MediaFile.created_at.desc())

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
    except FileNotFoundError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {"result": "ok", "counts": counts}


@router.post("/scan/stream")
async def scan_media_stream(body: ScanRequest, db: Session = Depends(get_db)):
    """SSE endpoint: streams scan progress events as newline-delimited JSON."""
    async def generate():
        async for event in scan_directory_stream(db, body.project_id, body.directory):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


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


@router.patch("/{media_id}")
def update_media(media_id: str, body: MediaUpdate, db: Session = Depends(get_db)):
    """Update user-editable fields on a media file (currently: user_notes)."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")
    if body.user_notes is not None:
        media.user_notes = body.user_notes
    if body.is_favorite is not None:
        media.is_favorite = 1 if body.is_favorite else 0
    db.commit()
    db.refresh(media)
    return media


@router.post("/{media_id}/re-summarize")
def resummarize_media(
    media_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Re-run summarization and interaction extraction without redoing ASR/diarization."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")

    _ELIGIBLE = {"speaker_matched", "summarized", "interactions_extracted", "completed", "failed"}
    if media.status not in _ELIGIBLE:
        raise HTTPException(
            status_code=400,
            detail=f"File must be at least speaker_matched to re-summarize (current: {media.status})",
        )

    # Clear stale LLM output so fresh data is written
    db.query(MediaSummary).filter_by(media_id=media_id).delete()
    db.query(InteractionEvent).filter_by(media_id=media_id).delete()

    media.status = "speaker_matched"
    media.error_message = None
    db.commit()

    task = create_task(db, media.project_id or "", "process_media", media_id)
    background_tasks.add_task(run_pipeline, media_id, task.task_id)
    return {"resummarizing": True, "task_id": task.task_id}


@router.delete("/{media_id}", status_code=204)
def delete_media(media_id: str, db: Session = Depends(get_db)):
    """Remove a media file and all related data from the archive."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")

    db.query(Utterance).filter_by(media_id=media_id).delete()
    db.query(InteractionEvent).filter_by(media_id=media_id).delete()
    db.query(MediaSummary).filter_by(media_id=media_id).delete()
    db.query(SpeakerAppearance).filter_by(media_id=media_id).delete()
    db.query(ProcessingTask).filter(ProcessingTask.related_id == media_id).delete()
    db.delete(media)
    db.commit()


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


@router.get("/{media_id}/export/transcript")
def export_media_transcript(
    media_id: str,
    format: str = Query("txt", pattern="^(txt|srt|json)$"),
    db: Session = Depends(get_db),
):
    if not db.query(MediaFile).filter_by(media_id=media_id).first():
        raise HTTPException(status_code=404, detail="Media file not found")
    content, media_type, filename = export_transcript(db, media_id, format)
    return Response(
        content=content.encode("utf-8"),
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{media_id}/export/summary")
def export_media_summary(media_id: str, db: Session = Depends(get_db)):
    if not db.query(MediaFile).filter_by(media_id=media_id).first():
        raise HTTPException(status_code=404, detail="Media file not found")
    content, media_type, filename = export_summary(db, media_id)
    return Response(
        content=content.encode("utf-8"),
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
