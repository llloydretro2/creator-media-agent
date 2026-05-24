import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from ..models.speaker import Speaker, SpeakerAppearance, SpeakerMatchSuggestion
from ..providers.llm.base import LLMProvider

_PROMPT_PATH = Path(__file__).parent.parent / "prompts" / "suggest_speaker_match.md"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _speaker_summary(speaker: Speaker) -> dict:
    profile: dict = {}
    if speaker.ai_profile:
        try:
            profile = json.loads(speaker.ai_profile)
        except (json.JSONDecodeError, TypeError):
            pass
    return {
        "name": speaker.display_name or "Unknown",
        "role": speaker.role or "unknown",
        "appearance_count": speaker.appearance_count,
        "total_speaking_time_min": round((speaker.total_speaking_time or 0.0) / 60, 1),
        "bio": profile.get("bio", ""),
        "communication_style": profile.get("communication_style", ""),
        "common_topics": profile.get("common_topics", []),
        "notable_traits": profile.get("notable_traits", ""),
    }


def generate_suggestions(
    db: Session,
    project_id: str,
    llm: LLMProvider,
    max_pairs: int = 15,
) -> int:
    """
    Find candidate cross-file speaker pairs and ask the LLM whether they might
    be the same person. Persists new SpeakerMatchSuggestion rows for confident
    matches. Returns the count of new suggestions created.
    """
    speakers = db.query(Speaker).filter_by(project_id=project_id).all()
    if len(speakers) < 2:
        return 0

    # Existing suggestion pairs (any status) → skip re-querying
    existing = (
        db.query(SpeakerMatchSuggestion)
        .filter_by(project_id=project_id)
        .all()
    )
    seen_pairs: set[frozenset] = {
        frozenset({s.speaker_a_id, s.speaker_b_id}) for s in existing
    }

    # media_id sets per speaker for co-appearance check
    speaker_ids = [s.speaker_id for s in speakers]
    appearances = (
        db.query(SpeakerAppearance)
        .filter(SpeakerAppearance.speaker_id.in_(speaker_ids))
        .all()
    )
    media_by_speaker: dict[str, set[str]] = {}
    for app in appearances:
        if app.speaker_id and app.media_id:
            media_by_speaker.setdefault(app.speaker_id, set()).add(app.media_id)

    # Build candidate pairs
    candidates: list[tuple[Speaker, Speaker]] = []
    for i, a in enumerate(speakers):
        for b in speakers[i + 1:]:
            pair = frozenset({a.speaker_id, b.speaker_id})
            if pair in seen_pairs:
                continue
            # Both user-named → user considers them different people
            if a.user_named and b.user_named:
                continue
            # Share a media file → co-appear; use split, not merge
            media_a = media_by_speaker.get(a.speaker_id, set())
            media_b = media_by_speaker.get(b.speaker_id, set())
            if media_a & media_b:
                continue
            candidates.append((a, b))

    # Prioritise pairs with more profile data
    candidates.sort(
        key=lambda p: (bool(p[0].ai_profile) + bool(p[1].ai_profile)),
        reverse=True,
    )
    candidates = candidates[:max_pairs]

    prompt_template = _PROMPT_PATH.read_text(encoding="utf-8")

    created = 0
    for a, b in candidates:
        summary_a = json.dumps(_speaker_summary(a), ensure_ascii=False, indent=2)
        summary_b = json.dumps(_speaker_summary(b), ensure_ascii=False, indent=2)
        prompt = prompt_template.replace("{speaker_a}", summary_a).replace("{speaker_b}", summary_b)

        try:
            result = llm.suggest_speaker_match({"prompt": prompt})
        except Exception:
            continue

        if result.get("is_match") and float(result.get("confidence", 0)) >= 0.5:
            suggestion = SpeakerMatchSuggestion(
                suggestion_id=str(uuid.uuid4()),
                project_id=project_id,
                speaker_a_id=a.speaker_id,
                speaker_b_id=b.speaker_id,
                confidence=float(result.get("confidence", 0.5)),
                reason=result.get("reason"),
                status="pending",
                created_at=_now(),
                updated_at=_now(),
            )
            db.add(suggestion)
            seen_pairs.add(frozenset({a.speaker_id, b.speaker_id}))
            created += 1

    db.commit()
    return created
