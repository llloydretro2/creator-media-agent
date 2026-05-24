import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.summary import MediaSummary
from ..models.transcript import Utterance
from ..models.speaker import Speaker
from ..providers.llm.base import LLMProvider
from ..config import settings

_PROMPT_PATH = Path(__file__).parent.parent / "prompts" / "summarize_media.md"

_COST_MODE_INSTRUCTIONS = {
    "economy": (
        "Economy mode: keep `short_summary` to 1 sentence, `detailed_summary` to 2 sentences, "
        "provide at most 3 tags and 2 topics, keep `clip_worthy_reason` brief."
    ),
    "standard": (
        "Standard mode: write a clear `short_summary` (1-2 sentences) and a thorough "
        "`detailed_summary` (1 paragraph), provide 3-6 tags and 2-4 topics."
    ),
    "high_quality": (
        "High-quality mode: write a rich `detailed_summary` covering all notable moments, "
        "speaker dynamics, and tone. Provide 5-8 tags and 3-5 topics. "
        "Give a specific, evidence-backed `clip_worthy_reason` citing timestamps if possible."
    ),
}

_MAX_TRANSCRIPT_CHARS = 60_000  # ~15k tokens; well within DeepSeek 128k window


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _format_timestamp(seconds: float | None) -> str:
    if seconds is None:
        return "??:??"
    total = int(seconds)
    m, s = divmod(total, 60)
    return f"{m:02d}:{s:02d}"


def _build_transcript(utterances: list[Utterance], speaker_map: dict[str, str]) -> str:
    lines = []
    for utt in utterances:
        ts = _format_timestamp(utt.start_time)
        name = speaker_map.get(utt.speaker_id or "", utt.local_speaker_label or "未知")
        text = utt.raw_text or ""
        lines.append(f"[{ts}] {name}: {text}")
    transcript = "\n".join(lines)
    if len(transcript) > _MAX_TRANSCRIPT_CHARS:
        transcript = transcript[:_MAX_TRANSCRIPT_CHARS] + "\n...(transcript truncated)"
    return transcript


def _build_speaker_map_text(speaker_map: dict[str, str]) -> str:
    if not speaker_map:
        return "(no named speakers)"
    return "\n".join(f"- {sid}: {name}" for sid, name in speaker_map.items())


class SummaryOutput(BaseModel):
    title: str
    archive_title: str
    short_summary: str
    detailed_summary: str
    tags: list[str]
    topics: list[str]
    clip_worthy_score: float
    clip_worthy_reason: str


def summarize_media(db: Session, media: MediaFile, llm_provider: LLMProvider) -> MediaSummary:
    """
    Build a transcript payload, call the LLM, validate output, write to media_summaries.
    Deletes any existing summary for this media before writing (safe to rerun).
    """
    cost_mode = settings.cost_mode

    # Load utterances
    utterances = (
        db.query(Utterance)
        .filter_by(media_id=media.media_id)
        .order_by(Utterance.start_time)
        .all()
    )

    # Build speaker id → display_name map from DB
    speaker_ids = {u.speaker_id for u in utterances if u.speaker_id}
    speakers = db.query(Speaker).filter(Speaker.speaker_id.in_(speaker_ids)).all() if speaker_ids else []
    speaker_map = {s.speaker_id: (s.display_name or s.voice_cluster_id or s.speaker_id) for s in speakers}

    transcript_text = _build_transcript(utterances, speaker_map)
    speaker_map_text = _build_speaker_map_text(speaker_map)
    cost_instructions = _COST_MODE_INSTRUCTIONS.get(cost_mode, _COST_MODE_INSTRUCTIONS["standard"])

    # Load and fill prompt template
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

    payload = {"system_prompt": system_prompt, "user_prompt": user_prompt}

    # Call LLM and validate
    raw_output = llm_provider.summarize_media(payload)
    try:
        validated = SummaryOutput.model_validate(raw_output)
    except ValidationError as exc:
        raise ValueError(f"LLM output failed validation: {exc}\nRaw output: {raw_output}") from exc

    # Delete existing summary for idempotent reprocessing
    db.query(MediaSummary).filter_by(media_id=media.media_id).delete()

    summary = MediaSummary(
        summary_id=str(uuid.uuid4()),
        media_id=media.media_id,
        title=validated.title,
        archive_title=validated.archive_title,
        short_summary=validated.short_summary,
        detailed_summary=validated.detailed_summary,
        tags=json.dumps(validated.tags, ensure_ascii=False),
        topics=json.dumps(validated.topics, ensure_ascii=False),
        clip_worthy_score=validated.clip_worthy_score,
        clip_worthy_reason=validated.clip_worthy_reason,
        generated_by=settings.llm_provider,
        created_at=_now(),
        updated_at=_now(),
    )
    db.add(summary)
    db.commit()
    db.refresh(summary)
    return summary
