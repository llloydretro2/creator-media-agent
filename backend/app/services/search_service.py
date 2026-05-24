from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..models.summary import MediaSummary
from ..models.speaker import Speaker
from ..models.interaction import InteractionEvent

_SNIPPET_LEN = 120
_MIN_QUERY_LEN = 2


def _snippet(text: str | None, q: str, max_len: int = _SNIPPET_LEN) -> str:
    if not text:
        return ""
    idx = text.lower().find(q.lower())
    if idx == -1:
        return text[:max_len]
    start = max(0, idx - 40)
    end = min(len(text), idx + len(q) + 80)
    snippet = text[start:end]
    if start > 0:
        snippet = "…" + snippet
    if end < len(text):
        snippet = snippet + "…"
    return snippet


def _fmt_time(secs: float | None) -> str:
    if secs is None:
        return "0:00"
    m, s = divmod(int(secs), 60)
    return f"{m}:{s:02d}"


def search(db: Session, q: str, limit: int = 50) -> dict:
    if len(q.strip()) < _MIN_QUERY_LEN:
        return {"query": q, "total": 0, "results": []}

    pattern = f"%{q}%"
    per_cat = max(limit // 4, 5)
    results = []

    # --- Transcript hits ---
    utt_rows = (
        db.query(Utterance, MediaFile)
        .join(MediaFile, MediaFile.media_id == Utterance.media_id)
        .filter(Utterance.raw_text.ilike(pattern))
        .limit(per_cat)
        .all()
    )
    # Build speaker map for the matched utterances
    speaker_ids = {u.speaker_id for u, _ in utt_rows if u.speaker_id}
    speakers = db.query(Speaker).filter(Speaker.speaker_id.in_(speaker_ids)).all() if speaker_ids else []
    spk_map = {s.speaker_id: s.display_name for s in speakers}

    for utt, media in utt_rows:
        speaker_name = spk_map.get(utt.speaker_id or "", utt.local_speaker_label or "?")
        results.append({
            "type": "transcript",
            "id": utt.utterance_id,
            "media_id": media.media_id,
            "title": media.file_name or media.media_id,
            "subtitle": f"[{_fmt_time(utt.start_time)}] {speaker_name}: {_snippet(utt.raw_text, q)}",
            "start_time": utt.start_time,
            "utterance_id": utt.utterance_id,
        })

    # --- Media hits (file_name + summary fields) ---
    media_rows = (
        db.query(MediaFile)
        .outerjoin(MediaSummary, MediaSummary.media_id == MediaFile.media_id)
        .filter(
            MediaFile.file_name.ilike(pattern)
            | MediaSummary.title.ilike(pattern)
            | MediaSummary.short_summary.ilike(pattern)
            | MediaSummary.tags.ilike(pattern)
        )
        .limit(per_cat)
        .all()
    )
    seen_media = {utt.media_id for utt, _ in utt_rows}
    for media in media_rows:
        if media.media_id in seen_media:
            continue
        summary = db.query(MediaSummary).filter_by(media_id=media.media_id).first()
        results.append({
            "type": "media",
            "id": media.media_id,
            "media_id": media.media_id,
            "title": (summary.title if summary and summary.title else None) or media.file_name or media.media_id,
            "subtitle": _snippet(summary.short_summary if summary else None, q) or media.file_name or "",
            "start_time": None,
            "utterance_id": None,
        })

    # --- Speaker hits ---
    spk_rows = (
        db.query(Speaker)
        .filter(Speaker.display_name.ilike(pattern))
        .limit(per_cat)
        .all()
    )
    for spk in spk_rows:
        results.append({
            "type": "speaker",
            "id": spk.speaker_id,
            "media_id": None,
            "title": spk.display_name or spk.speaker_id,
            "subtitle": spk.role or "unknown",
            "start_time": None,
            "utterance_id": None,
        })

    # --- Interaction hits ---
    int_rows = (
        db.query(InteractionEvent, MediaFile)
        .join(MediaFile, MediaFile.media_id == InteractionEvent.media_id)
        .filter(
            InteractionEvent.topic.ilike(pattern)
            | InteractionEvent.summary.ilike(pattern)
        )
        .limit(per_cat)
        .all()
    )
    for ev, media in int_rows:
        results.append({
            "type": "interaction",
            "id": ev.interaction_id,
            "media_id": media.media_id,
            "title": media.file_name or media.media_id,
            "subtitle": f"[{ev.interaction_type}] {_snippet(ev.topic, q) or _snippet(ev.summary, q)}",
            "start_time": ev.start_time,
            "utterance_id": None,
        })

    return {"query": q, "total": len(results), "results": results}
