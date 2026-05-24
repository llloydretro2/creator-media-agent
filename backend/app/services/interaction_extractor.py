import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.interaction import InteractionEvent
from ..models.transcript import Utterance
from ..models.speaker import Speaker
from ..providers.llm.base import LLMProvider
from ..config import settings

_PROMPT_PATH = Path(__file__).parent.parent / "prompts" / "extract_interactions.md"

_COST_MODE_INSTRUCTIONS = {
    "economy": (
        "Economy mode: identify at most 5 interactions. Focus only on the highest-significance exchanges. "
        "Keep summaries to 1 sentence."
    ),
    "standard": (
        "Standard mode: identify 3–8 interactions covering the most notable exchanges. "
        "Write clear 1–2 sentence summaries."
    ),
    "high_quality": (
        "High-quality mode: identify all notable interactions (up to 10). "
        "Write detailed summaries. Cite specific utterance evidence. "
        "Score clip worthiness carefully — high scores (>0.7) should be reserved for genuinely compelling moments."
    ),
}

_MAX_TRANSCRIPT_CHARS = 60_000

VALID_INTERACTION_TYPES = {
    "question_answer", "debate", "agreement", "disagreement",
    "joke_reaction", "advice", "storytelling", "announcement",
    "callout", "hype_moment",
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _format_timestamp(seconds: float | None) -> str:
    if seconds is None:
        return "00:00"
    total = int(seconds)
    m, s = divmod(total, 60)
    return f"{m:02d}:{s:02d}"


class InteractionItem(BaseModel):
    interaction_type: str
    start_time: float
    end_time: float
    participants: list[str]
    topic: str
    tone: str
    summary: str
    evidence_text: str
    evidence_utterance_ids: list[str]
    clip_worthy_score: float = Field(ge=0.0, le=1.0)


class InteractionOutput(BaseModel):
    interactions: list[InteractionItem]


def extract_interactions(db: Session, media: MediaFile, llm_provider: LLMProvider) -> list[InteractionEvent]:
    """
    Extract interaction events from a media file's transcript via LLM.
    Deletes existing events for this media before writing (idempotent).
    Returns the list of written InteractionEvent rows.
    """
    utterances = (
        db.query(Utterance)
        .filter_by(media_id=media.media_id)
        .order_by(Utterance.start_time)
        .all()
    )

    if not utterances:
        return []

    # Build speaker map
    speaker_ids = {u.speaker_id for u in utterances if u.speaker_id}
    speakers = db.query(Speaker).filter(Speaker.speaker_id.in_(speaker_ids)).all() if speaker_ids else []
    speaker_map: dict[str, str] = {
        s.speaker_id: (s.display_name or s.speaker_id) for s in speakers
    }
    # Reverse map: display_name → speaker_id (for resolving participant names from LLM)
    name_to_id: dict[str, str] = {v: k for k, v in speaker_map.items()}

    # Build transcript with utterance IDs embedded
    lines = []
    for utt in utterances:
        ts = _format_timestamp(utt.start_time)
        name = speaker_map.get(utt.speaker_id or "", utt.local_speaker_label or "未知")
        text = utt.raw_text or ""
        lines.append(f"[{ts}] {name} ({utt.utterance_id}): {text}")
    transcript_text = "\n".join(lines)
    if len(transcript_text) > _MAX_TRANSCRIPT_CHARS:
        transcript_text = transcript_text[:_MAX_TRANSCRIPT_CHARS] + "\n...(transcript truncated)"

    speaker_map_text = (
        "\n".join(f"- {name}" for name in speaker_map.values())
        if speaker_map else "(no named speakers)"
    )

    cost_mode = settings.cost_mode
    cost_instructions = _COST_MODE_INSTRUCTIONS.get(cost_mode, _COST_MODE_INSTRUCTIONS["standard"])

    template = _PROMPT_PATH.read_text(encoding="utf-8")
    user_prompt = template.format(
        speaker_map=speaker_map_text,
        transcript=transcript_text,
        cost_mode=cost_mode,
        cost_mode_instructions=cost_instructions,
    )
    system_prompt = (
        "You are a media content analyst specializing in streamer and gaming content. "
        "Respond only with the requested JSON object."
    )

    raw_output = llm_provider.extract_interactions({"system_prompt": system_prompt, "user_prompt": user_prompt})

    try:
        validated = InteractionOutput.model_validate(raw_output)
    except ValidationError as exc:
        raise ValueError(f"LLM interaction output failed validation: {exc}\nRaw: {raw_output}") from exc

    # Valid utterance IDs for cross-checking
    valid_utt_ids = {u.utterance_id for u in utterances}

    # Delete existing events (idempotent reprocessing)
    db.query(InteractionEvent).filter_by(media_id=media.media_id).delete()

    written: list[InteractionEvent] = []
    for item in validated.interactions:
        # Normalize interaction_type
        itype = item.interaction_type if item.interaction_type in VALID_INTERACTION_TYPES else "question_answer"

        # Resolve participant display names → speaker_ids
        resolved_ids = [name_to_id[n] for n in item.participants if n in name_to_id]
        # Filter evidence IDs to only those that actually exist
        evidence_ids = [eid for eid in item.evidence_utterance_ids if eid in valid_utt_ids]

        event = InteractionEvent(
            interaction_id=str(uuid.uuid4()),
            media_id=media.media_id,
            start_time=item.start_time,
            end_time=item.end_time,
            participants=json.dumps(resolved_ids, ensure_ascii=False),
            interaction_type=itype,
            topic=item.topic,
            tone=item.tone,
            summary=item.summary,
            evidence_utterance_ids=json.dumps(evidence_ids, ensure_ascii=False),
            evidence_text=item.evidence_text,
            clip_worthy_score=item.clip_worthy_score,
            created_at=_now(),
        )
        db.add(event)
        written.append(event)

    db.commit()
    return written
