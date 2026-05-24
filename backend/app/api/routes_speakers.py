import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.speaker import Speaker, SpeakerAppearance, SpeakerMergeHistory
from ..models.transcript import Utterance
from ..providers.factory import get_llm_provider
from ..services.speaker_profiler import generate_speaker_profile

router = APIRouter(prefix="/api/speakers", tags=["speakers"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# --- Pydantic schemas ---

class SpeakerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    speaker_id: str
    project_id: str | None
    display_name: str | None
    role: str | None
    aliases: str | None
    voice_cluster_id: str | None
    first_seen_media_id: str | None
    last_seen_media_id: str | None
    appearance_count: int
    total_speaking_time: float
    is_host: int
    user_named: int
    confirmed_by_user: int
    notes: str | None
    ai_profile: str | None
    created_at: str | None
    updated_at: str | None


class AppearanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    appearance_id: str
    speaker_id: str | None
    media_id: str | None
    local_speaker_label: str | None
    start_time: float | None
    end_time: float | None
    speaking_time: float | None
    match_confidence: float | None
    match_method: str | None
    confirmed_by_user: int
    created_at: str | None


class RenameBody(BaseModel):
    display_name: str


class SetRoleBody(BaseModel):
    role: str


class MergeBody(BaseModel):
    source_speaker_id: str
    target_speaker_id: str
    note: str | None = None


class UpdateBody(BaseModel):
    notes: str | None = None
    aliases: str | None = None


# --- Routes ---

@router.get("", response_model=list[SpeakerOut])
def list_speakers(project_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Speaker)
    if project_id:
        q = q.filter_by(project_id=project_id)
    return q.order_by(Speaker.appearance_count.desc()).all()


@router.get("/{speaker_id}", response_model=SpeakerOut)
def get_speaker(speaker_id: str, db: Session = Depends(get_db)):
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    return speaker


@router.patch("/{speaker_id}", response_model=SpeakerOut)
def update_speaker(speaker_id: str, body: UpdateBody, db: Session = Depends(get_db)):
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    if body.notes is not None:
        speaker.notes = body.notes
    if body.aliases is not None:
        speaker.aliases = body.aliases
    speaker.updated_at = _now()
    db.commit()
    db.refresh(speaker)
    return speaker


@router.post("/{speaker_id}/rename", response_model=SpeakerOut)
def rename_speaker(speaker_id: str, body: RenameBody, db: Session = Depends(get_db)):
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    speaker.display_name = body.display_name
    speaker.user_named = 1
    speaker.updated_at = _now()
    db.commit()
    db.refresh(speaker)
    return speaker


@router.post("/{speaker_id}/set-role", response_model=SpeakerOut)
def set_role(speaker_id: str, body: SetRoleBody, db: Session = Depends(get_db)):
    valid_roles = {
        "host", "frequent_teammate", "temporary_teammate",
        "guest", "random_player", "unknown", "other",
    }
    if body.role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role. Choose from: {valid_roles}")
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    speaker.role = body.role
    speaker.updated_at = _now()
    db.commit()
    db.refresh(speaker)
    return speaker


@router.post("/{speaker_id}/mark-host", response_model=SpeakerOut)
def mark_host(speaker_id: str, db: Session = Depends(get_db)):
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    # Clear existing host flag in same project
    if speaker.project_id:
        db.query(Speaker).filter(
            Speaker.project_id == speaker.project_id,
            Speaker.speaker_id != speaker_id,
        ).update({"is_host": 0, "updated_at": _now()})
    speaker.is_host = 1
    speaker.role = "host"
    speaker.updated_at = _now()
    db.commit()
    db.refresh(speaker)
    return speaker


@router.get("/{speaker_id}/appearances", response_model=list[AppearanceOut])
def get_appearances(speaker_id: str, db: Session = Depends(get_db)):
    if not db.query(Speaker).filter_by(speaker_id=speaker_id).first():
        raise HTTPException(status_code=404, detail="Speaker not found")
    return (
        db.query(SpeakerAppearance)
        .filter_by(speaker_id=speaker_id)
        .order_by(SpeakerAppearance.created_at.desc())
        .all()
    )


@router.post("/{speaker_id}/generate-profile", response_model=SpeakerOut)
def generate_profile(speaker_id: str, db: Session = Depends(get_db)):
    """Generate an AI profile for the speaker using their utterance history."""
    speaker = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not speaker:
        raise HTTPException(status_code=404, detail="Speaker not found")
    try:
        llm = get_llm_provider()
        generate_speaker_profile(db, speaker, llm)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    return speaker


@router.post("/merge")
def merge_speakers(body: MergeBody, db: Session = Depends(get_db)):
    """
    Merge source_speaker into target_speaker.
    Moves all utterances and appearances. Records merge history.
    User-defined fields on the target speaker are preserved.
    """
    source = db.query(Speaker).filter_by(speaker_id=body.source_speaker_id).first()
    target = db.query(Speaker).filter_by(speaker_id=body.target_speaker_id).first()

    if not source:
        raise HTTPException(status_code=404, detail="Source speaker not found")
    if not target:
        raise HTTPException(status_code=404, detail="Target speaker not found")
    if source.speaker_id == target.speaker_id:
        raise HTTPException(status_code=400, detail="Cannot merge speaker with itself")

    # Move utterances
    db.query(Utterance).filter_by(speaker_id=source.speaker_id).update(
        {"speaker_id": target.speaker_id}
    )
    # Move appearances
    db.query(SpeakerAppearance).filter_by(speaker_id=source.speaker_id).update(
        {"speaker_id": target.speaker_id}
    )

    # Update target stats
    target.appearance_count += source.appearance_count
    target.total_speaking_time += source.total_speaking_time
    target.updated_at = _now()

    # Record merge history
    record = SpeakerMergeHistory(
        merge_id=str(uuid.uuid4()),
        source_speaker_id=source.speaker_id,
        target_speaker_id=target.speaker_id,
        method="user_confirmed",
        confidence=1.0,
        created_at=_now(),
        created_by="user",
        note=body.note,
    )
    db.add(record)

    db.delete(source)
    db.commit()
    db.refresh(target)

    return {"merged": True, "target_speaker": SpeakerOut.model_validate(target)}


class SplitBody(BaseModel):
    appearance_ids: list[str]


@router.post("/{speaker_id}/split")
def split_speaker(speaker_id: str, body: SplitBody, db: Session = Depends(get_db)):
    """
    Split selected appearances out of a speaker into a new unnamed speaker.
    Utterances in those media files are re-assigned to the new speaker.
    """
    original = db.query(Speaker).filter_by(speaker_id=speaker_id).first()
    if not original:
        raise HTTPException(status_code=404, detail="Speaker not found")
    if not body.appearance_ids:
        raise HTTPException(status_code=400, detail="No appearance_ids provided")

    appearances = (
        db.query(SpeakerAppearance)
        .filter(
            SpeakerAppearance.appearance_id.in_(body.appearance_ids),
            SpeakerAppearance.speaker_id == speaker_id,
        )
        .all()
    )
    if not appearances:
        raise HTTPException(status_code=404, detail="No matching appearances found for this speaker")

    # Create the new speaker
    new_speaker = Speaker(
        speaker_id=str(uuid.uuid4()),
        project_id=original.project_id,
        display_name="未知说话人 [split]",
        role="unknown",
        appearance_count=0,
        total_speaking_time=0.0,
        is_host=0,
        user_named=0,
        confirmed_by_user=0,
        created_at=_now(),
        updated_at=_now(),
    )
    db.add(new_speaker)
    db.flush()  # get new_speaker.speaker_id

    moved_time = 0.0
    for app in appearances:
        media_id = app.media_id
        # Re-assign utterances scoped to this media file
        db.query(Utterance).filter(
            Utterance.speaker_id == speaker_id,
            Utterance.media_id == media_id,
        ).update({"speaker_id": new_speaker.speaker_id})

        app.speaker_id = new_speaker.speaker_id
        moved_time += app.speaking_time or 0.0
        new_speaker.appearance_count += 1
        new_speaker.total_speaking_time += app.speaking_time or 0.0

    # Update original speaker stats
    original.appearance_count = max(0, original.appearance_count - len(appearances))
    original.total_speaking_time = max(0.0, original.total_speaking_time - moved_time)
    original.updated_at = _now()

    # Record in merge history as a split operation
    record = SpeakerMergeHistory(
        merge_id=str(uuid.uuid4()),
        source_speaker_id=speaker_id,
        target_speaker_id=new_speaker.speaker_id,
        method="user_split",
        confidence=1.0,
        created_at=_now(),
        created_by="user",
        note=f"Split {len(appearances)} appearance(s) from {original.display_name}",
    )
    db.add(record)
    db.commit()
    db.refresh(new_speaker)

    return {
        "split": True,
        "new_speaker": SpeakerOut.model_validate(new_speaker),
        "original_speaker": SpeakerOut.model_validate(original),
    }
