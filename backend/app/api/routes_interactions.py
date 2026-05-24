import json
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.media import MediaFile
from ..models.interaction import InteractionEvent
from ..workers.task_manager import create_task
from ..workers.pipeline import run_pipeline

router = APIRouter(prefix="/api/interactions", tags=["interactions"])


class InteractionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    interaction_id: str
    media_id: str | None
    start_time: float | None
    end_time: float | None
    participants: list[str]
    interaction_type: str | None
    topic: str | None
    tone: str | None
    summary: str | None
    evidence_utterance_ids: list[str]
    evidence_text: str | None
    clip_worthy_score: float | None
    created_at: str | None

    @classmethod
    def from_orm_row(cls, row: InteractionEvent) -> "InteractionOut":
        return cls(
            interaction_id=row.interaction_id,
            media_id=row.media_id,
            start_time=row.start_time,
            end_time=row.end_time,
            participants=_parse_json_list(row.participants),
            interaction_type=row.interaction_type,
            topic=row.topic,
            tone=row.tone,
            summary=row.summary,
            evidence_utterance_ids=_parse_json_list(row.evidence_utterance_ids),
            evidence_text=row.evidence_text,
            clip_worthy_score=row.clip_worthy_score,
            created_at=row.created_at,
        )


def _parse_json_list(value: str | None) -> list[str]:
    if not value:
        return []
    try:
        result = json.loads(value)
        return result if isinstance(result, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


@router.get("", response_model=list[InteractionOut])
def list_interactions(
    media_id: str | None = None,
    participant: str | None = None,
    limit: int = 200,
    db: Session = Depends(get_db),
):
    q = db.query(InteractionEvent)
    if media_id:
        q = q.filter_by(media_id=media_id)
    if participant:
        q = q.filter(InteractionEvent.participants.like(f'%{participant}%'))
    rows = q.order_by(InteractionEvent.created_at.desc()).limit(limit).all()
    return [InteractionOut.from_orm_row(r) for r in rows]


@router.get("/media/{media_id}", response_model=list[InteractionOut])
def get_media_interactions(media_id: str, db: Session = Depends(get_db)):
    if not db.query(MediaFile).filter_by(media_id=media_id).first():
        raise HTTPException(status_code=404, detail="Media file not found")
    rows = (
        db.query(InteractionEvent)
        .filter_by(media_id=media_id)
        .order_by(InteractionEvent.start_time)
        .all()
    )
    return [InteractionOut.from_orm_row(r) for r in rows]


class InteractionUpdate(BaseModel):
    topic: str | None = None
    summary: str | None = None
    tone: str | None = None
    clip_worthy_score: float | None = Field(None, ge=0, le=10)


@router.patch("/{interaction_id}", response_model=InteractionOut)
def update_interaction(interaction_id: str, body: InteractionUpdate, db: Session = Depends(get_db)):
    row = db.query(InteractionEvent).filter_by(interaction_id=interaction_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Interaction not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return InteractionOut.from_orm_row(row)


@router.delete("/{interaction_id}", status_code=204)
def delete_interaction(interaction_id: str, db: Session = Depends(get_db)):
    row = db.query(InteractionEvent).filter_by(interaction_id=interaction_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Interaction not found")
    db.delete(row)
    db.commit()


@router.post("/media/{media_id}/extract")
def extract_media_interactions(
    media_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Trigger on-demand interaction extraction for a completed media file."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media file not found")
    if media.status not in ("completed", "interactions_extracted", "summarized"):
        raise HTTPException(
            status_code=400,
            detail=f"Media must be at least summarized to extract interactions (current: {media.status})",
        )
    # Reset to summarized so the pipeline runs only the interactions stage
    media.status = "summarized"
    media.error_message = None
    db.commit()
    task = create_task(db, media.project_id or "", "process_media", media_id)
    background_tasks.add_task(run_pipeline, media_id, task.task_id)
    return {"extracting": True, "task_id": task.task_id}
