import json
from datetime import datetime, timezone
from pathlib import Path

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..models.speaker import Speaker
from ..models.transcript import Utterance
from ..providers.llm.base import LLMProvider

_PROMPT_PATH = Path(__file__).parent.parent / "prompts" / "update_speaker_profile.md"
_PROMPT_TEMPLATE = _PROMPT_PATH.read_text(encoding="utf-8")

_MAX_UTTERANCES = 150
_MAX_CHARS = 8_000


class SpeakerProfileOutput(BaseModel):
    bio: str = Field(default="")
    communication_style: str = Field(default="")
    common_topics: list[str] = Field(default_factory=list)
    notable_traits: str = Field(default="")


def generate_speaker_profile(db: Session, speaker: Speaker, llm: LLMProvider) -> dict:
    utterances = (
        db.query(Utterance)
        .filter(Utterance.speaker_id == speaker.speaker_id)
        .filter(Utterance.raw_text.isnot(None))
        .order_by(Utterance.created_at.desc())
        .limit(_MAX_UTTERANCES)
        .all()
    )

    if not utterances:
        return {}

    lines = []
    total_chars = 0
    for u in utterances:
        line = f"- {u.raw_text}"
        if total_chars + len(line) > _MAX_CHARS:
            break
        lines.append(line)
        total_chars += len(line)

    speaking_min = round((speaker.total_speaking_time or 0) / 60, 1)

    prompt = _PROMPT_TEMPLATE.format(
        speaker_name=speaker.display_name or "Unknown",
        role=speaker.role or "unknown",
        appearance_count=speaker.appearance_count or 0,
        total_speaking_time_min=speaking_min,
        utterances="\n".join(lines),
    )

    raw = llm.update_speaker_profile({"prompt": prompt})

    try:
        profile = SpeakerProfileOutput.model_validate(raw)
    except Exception:
        profile = SpeakerProfileOutput()

    result = profile.model_dump()
    speaker.ai_profile = json.dumps(result, ensure_ascii=False)
    speaker.updated_at = datetime.now(timezone.utc).isoformat()
    db.commit()
    db.refresh(speaker)
    return result
