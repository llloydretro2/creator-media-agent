import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..database import get_db, SessionLocal
from ..models.speaker import Speaker, SpeakerAppearance, SpeakerMatchSuggestion, SpeakerMergeHistory
from ..models.transcript import Utterance
from ..providers.factory import get_llm_provider
from ..services.speaker_match_suggester import generate_suggestions
from ..workers.task_manager import create_task, start_task, complete_task, fail_task

router = APIRouter(prefix="/api/speaker-suggestions", tags=["speaker-suggestions"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# --- Pydantic schemas ---

class SpeakerSnap(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    speaker_id: str
    display_name: str | None
    role: str | None
    is_host: int
    user_named: int
    appearance_count: int
    total_speaking_time: float
    ai_profile: str | None
    notes: str | None


class SuggestionOut(BaseModel):
    suggestion_id: str
    speaker_a: SpeakerSnap
    speaker_b: SpeakerSnap
    confidence: float
    reason: str | None
    status: str
    created_at: str | None


class GenerateBody(BaseModel):
    project_id: str


# --- Routes ---

@router.get("", response_model=list[SuggestionOut])
def list_suggestions(project_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(SpeakerMatchSuggestion).filter_by(status="pending")
    if project_id:
        q = q.filter_by(project_id=project_id)
    rows = q.order_by(SpeakerMatchSuggestion.confidence.desc()).all()

    out = []
    for s in rows:
        a = db.query(Speaker).filter_by(speaker_id=s.speaker_a_id).first()
        b = db.query(Speaker).filter_by(speaker_id=s.speaker_b_id).first()
        if not a or not b:
            continue
        out.append(SuggestionOut(
            suggestion_id=s.suggestion_id,
            speaker_a=SpeakerSnap.model_validate(a),
            speaker_b=SpeakerSnap.model_validate(b),
            confidence=s.confidence or 0.0,
            reason=s.reason,
            status=s.status,
            created_at=s.created_at,
        ))
    return out


@router.post("/generate")
def generate(
    body: GenerateBody,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    task = create_task(db, body.project_id, "suggest_speaker_matches", body.project_id)
    background_tasks.add_task(_run_generate, body.project_id, task.task_id)
    return {"task_id": task.task_id}


def _run_generate(project_id: str, task_id: str) -> None:
    db = SessionLocal()
    try:
        start_task(db, task_id)
        llm = get_llm_provider()
        generate_suggestions(db, project_id, llm)
        complete_task(db, task_id)
    except Exception as exc:
        fail_task(db, task_id, str(exc))
    finally:
        db.close()


@router.post("/{suggestion_id}/accept")
def accept_suggestion(suggestion_id: str, db: Session = Depends(get_db)):
    s = db.query(SpeakerMatchSuggestion).filter_by(suggestion_id=suggestion_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Suggestion not found")

    source = db.query(Speaker).filter_by(speaker_id=s.speaker_b_id).first()
    target = db.query(Speaker).filter_by(speaker_id=s.speaker_a_id).first()

    if not source or not target:
        s.status = "accepted"
        s.updated_at = _now()
        db.commit()
        return {"merged": True}

    if source.speaker_id == target.speaker_id:
        raise HTTPException(status_code=400, detail="Speakers are the same")

    # Keep user-named speaker as target
    if source.user_named and not target.user_named:
        source, target = target, source

    db.query(Utterance).filter_by(speaker_id=source.speaker_id).update(
        {"speaker_id": target.speaker_id}
    )
    db.query(SpeakerAppearance).filter_by(speaker_id=source.speaker_id).update(
        {"speaker_id": target.speaker_id}
    )

    target.appearance_count += source.appearance_count
    target.total_speaking_time += source.total_speaking_time
    target.updated_at = _now()

    record = SpeakerMergeHistory(
        merge_id=str(uuid.uuid4()),
        source_speaker_id=source.speaker_id,
        target_speaker_id=target.speaker_id,
        method="auto_suggested",
        confidence=s.confidence,
        created_at=_now(),
        created_by="user",
        note=f"Accepted suggestion: {s.reason}",
    )
    db.add(record)

    s.status = "accepted"
    s.updated_at = _now()

    db.delete(source)
    db.commit()

    return {"merged": True, "target_speaker_id": target.speaker_id}


@router.post("/{suggestion_id}/reject")
def reject_suggestion(suggestion_id: str, db: Session = Depends(get_db)):
    s = db.query(SpeakerMatchSuggestion).filter_by(suggestion_id=suggestion_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Suggestion not found")
    s.status = "rejected"
    s.updated_at = _now()
    db.commit()
    return {"rejected": True}
