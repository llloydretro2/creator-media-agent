from sqlalchemy.orm import Session
from sqlalchemy import text

from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..models.summary import MediaSummary
from ..models.speaker import Speaker, SpeakerAppearance
from ..models.interaction import InteractionEvent

_SNIPPET_LEN = 120
_MIN_QUERY_LEN = 2


def _snippet(text_val: str | None, q: str, max_len: int = _SNIPPET_LEN) -> str:
    if not text_val:
        return ""
    idx = text_val.lower().find(q.lower())
    if idx == -1:
        return text_val[:max_len]
    start = max(0, idx - 40)
    end = min(len(text_val), idx + len(q) + 80)
    snippet = text_val[start:end]
    if start > 0:
        snippet = "…" + snippet
    if end < len(text_val):
        snippet = snippet + "…"
    return snippet


def _fmt_time(secs: float | None) -> str:
    if secs is None:
        return "0:00"
    m, s = divmod(int(secs), 60)
    return f"{m}:{s:02d}"


def _fts_is_populated(db: Session) -> bool:
    try:
        row = db.execute(text("SELECT COUNT(*) FROM search_fts")).scalar()
        return (row or 0) > 0
    except Exception:
        return False


def _fts_query(q: str) -> str:
    """Escape user input as a phrase query to avoid FTS5 syntax errors."""
    safe = q.replace('"', '')
    return f'"{safe}"'


def rebuild_index_for_media(db: Session, media_id: str) -> None:
    """Build / refresh FTS5 entries for a single media file."""
    db.execute(
        text("DELETE FROM search_fts WHERE media_id = :mid"),
        {"mid": media_id},
    )

    # Transcript utterances
    utterances = (
        db.query(Utterance)
        .filter(Utterance.media_id == media_id, Utterance.raw_text.isnot(None))
        .all()
    )
    for utt in utterances:
        db.execute(
            text(
                "INSERT INTO search_fts(content, source_type, source_id, media_id) "
                "VALUES (:content, 'transcript', :sid, :mid)"
            ),
            {"content": utt.raw_text, "sid": utt.utterance_id, "mid": media_id},
        )

    # Summary fields
    summary = db.query(MediaSummary).filter_by(media_id=media_id).first()
    if summary:
        combined = " ".join(
            filter(None, [summary.title, summary.short_summary, summary.tags, summary.topics])
        )
        if combined:
            db.execute(
                text(
                    "INSERT INTO search_fts(content, source_type, source_id, media_id) "
                    "VALUES (:content, 'media', :sid, :mid)"
                ),
                {"content": combined, "sid": media_id, "mid": media_id},
            )

    # Interaction events
    interactions = (
        db.query(InteractionEvent)
        .filter(InteractionEvent.media_id == media_id)
        .all()
    )
    for ev in interactions:
        combined = " ".join(filter(None, [ev.topic, ev.summary]))
        if combined:
            db.execute(
                text(
                    "INSERT INTO search_fts(content, source_type, source_id, media_id) "
                    "VALUES (:content, 'interaction', :sid, :mid)"
                ),
                {"content": combined, "sid": ev.interaction_id, "mid": media_id},
            )

    db.commit()


def _search_fts(db: Session, q: str, source_type: str | None, limit: int) -> list[dict]:
    fts_q = _fts_query(q)
    type_clause = "AND source_type = :stype" if source_type else ""
    params: dict = {"q": fts_q, "limit": limit}
    if source_type:
        params["stype"] = source_type
    rows = db.execute(
        text(
            f"SELECT source_type, source_id, media_id, "
            f"snippet(search_fts, 0, '', '', '…', 20) AS snip "
            f"FROM search_fts "
            f"WHERE search_fts MATCH :q {type_clause} "
            f"ORDER BY bm25(search_fts) "
            f"LIMIT :limit"
        ),
        params,
    ).fetchall()
    return [{"source_type": r[0], "source_id": r[1], "media_id": r[2], "snip": r[3]} for r in rows]


def _search_content_like(db: Session, q: str, limit: int) -> list[dict]:
    """Fallback LIKE search across transcript + summary + interaction."""
    pattern = f"%{q}%"
    results = []

    utt_rows = (
        db.query(Utterance)
        .filter(Utterance.raw_text.ilike(pattern))
        .limit(limit)
        .all()
    )
    for utt in utt_rows:
        results.append({
            "source_type": "transcript",
            "source_id": utt.utterance_id,
            "media_id": utt.media_id,
            "snip": _snippet(utt.raw_text, q),
        })

    sum_rows = (
        db.query(MediaSummary)
        .filter(
            MediaSummary.title.ilike(pattern)
            | MediaSummary.short_summary.ilike(pattern)
            | MediaSummary.tags.ilike(pattern)
        )
        .limit(limit)
        .all()
    )
    for s in sum_rows:
        results.append({
            "source_type": "media",
            "source_id": s.media_id,
            "media_id": s.media_id,
            "snip": _snippet(s.short_summary or s.title, q),
        })

    int_rows = (
        db.query(InteractionEvent)
        .filter(InteractionEvent.topic.ilike(pattern) | InteractionEvent.summary.ilike(pattern))
        .limit(limit)
        .all()
    )
    for ev in int_rows:
        results.append({
            "source_type": "interaction",
            "source_id": ev.interaction_id,
            "media_id": ev.media_id,
            "snip": _snippet(ev.topic or ev.summary, q),
        })

    return results


def _search_speakers_like(db: Session, q: str, limit: int) -> list[dict]:
    pattern = f"%{q}%"
    rows = db.query(Speaker).filter(Speaker.display_name.ilike(pattern)).limit(limit).all()
    return [{"speaker": s} for s in rows]


def search(
    db: Session,
    q: str,
    limit: int = 50,
    type_filter: str | None = None,
    speaker_id: str | None = None,
) -> dict:
    if len(q.strip()) < _MIN_QUERY_LEN:
        return {"query": q, "total": 0, "results": []}

    per_cat = max(limit // 4, 5)
    results: list[dict] = []

    use_fts = _fts_is_populated(db)

    # --- Speaker filter: find media_ids where this speaker appears ---
    allowed_media_ids: set[str] | None = None
    if speaker_id:
        appearances = (
            db.query(SpeakerAppearance)
            .filter(SpeakerAppearance.speaker_id == speaker_id)
            .all()
        )
        allowed_media_ids = {a.media_id for a in appearances if a.media_id}

    # --- Content search (transcript, media, interaction) ---
    want_content = type_filter in (None, "transcript", "media", "interaction")
    if want_content:
        wanted_source = type_filter if type_filter in ("transcript", "media", "interaction") else None
        content_limit = per_cat if wanted_source else per_cat * 3

        if use_fts:
            raw_hits = _search_fts(db, q, wanted_source, content_limit)
        else:
            raw = _search_content_like(db, q, content_limit)
            raw_hits = raw if not wanted_source else [r for r in raw if r["source_type"] == wanted_source]

        # Collect speaker IDs for transcript hits
        transcript_utterance_ids = [
            h["source_id"] for h in raw_hits if h["source_type"] == "transcript"
        ]
        spk_map: dict[str, str] = {}
        if transcript_utterance_ids:
            utts = db.query(Utterance).filter(Utterance.utterance_id.in_(transcript_utterance_ids)).all()
            speaker_ids = {u.speaker_id for u in utts if u.speaker_id}
            if speaker_ids:
                speakers = db.query(Speaker).filter(Speaker.speaker_id.in_(speaker_ids)).all()
                spk_map = {s.speaker_id: s.display_name for s in speakers}
            utt_by_id = {u.utterance_id: u for u in utts}
        else:
            utt_by_id: dict = {}

        media_cache: dict[str, MediaFile] = {}

        def _get_media(mid: str) -> MediaFile | None:
            if mid not in media_cache:
                m = db.query(MediaFile).filter_by(media_id=mid).first()
                if m:
                    media_cache[mid] = m
            return media_cache.get(mid)

        for hit in raw_hits:
            mid = hit["media_id"]
            if allowed_media_ids is not None and mid not in allowed_media_ids:
                continue
            media = _get_media(mid) if mid else None

            if hit["source_type"] == "transcript":
                utt = utt_by_id.get(hit["source_id"])
                if not utt:
                    continue
                spk_name = spk_map.get(utt.speaker_id or "", utt.local_speaker_label or "?")
                results.append({
                    "type": "transcript",
                    "id": utt.utterance_id,
                    "media_id": mid,
                    "title": (media.file_name if media else None) or mid or "",
                    "subtitle": f"[{_fmt_time(utt.start_time)}] {spk_name}: {hit['snip'] or _snippet(utt.raw_text, q)}",
                    "start_time": utt.start_time,
                    "utterance_id": utt.utterance_id,
                })

            elif hit["source_type"] == "media":
                summary = db.query(MediaSummary).filter_by(media_id=mid).first()
                results.append({
                    "type": "media",
                    "id": mid,
                    "media_id": mid,
                    "title": (summary.title if summary and summary.title else None) or (media.file_name if media else None) or mid or "",
                    "subtitle": hit["snip"] or _snippet(summary.short_summary if summary else None, q) or "",
                    "start_time": None,
                    "utterance_id": None,
                })

            elif hit["source_type"] == "interaction":
                ev = db.query(InteractionEvent).filter_by(interaction_id=hit["source_id"]).first()
                if not ev:
                    continue
                results.append({
                    "type": "interaction",
                    "id": ev.interaction_id,
                    "media_id": mid,
                    "title": (media.file_name if media else None) or mid or "",
                    "subtitle": f"[{ev.interaction_type}] {hit['snip'] or _snippet(ev.topic, q) or _snippet(ev.summary, q)}",
                    "start_time": ev.start_time,
                    "utterance_id": None,
                })

    # --- Speaker hits (always LIKE, never in FTS) ---
    want_speakers = type_filter in (None, "speaker") and not speaker_id
    if want_speakers:
        spk_hits = _search_speakers_like(db, q, per_cat)
        for hit in spk_hits:
            spk = hit["speaker"]
            results.append({
                "type": "speaker",
                "id": spk.speaker_id,
                "media_id": None,
                "title": spk.display_name or spk.speaker_id,
                "subtitle": spk.role or "unknown",
                "start_time": None,
                "utterance_id": None,
            })

    return {"query": q, "total": len(results), "results": results}


def reindex_all(db: Session, project_id: str | None = None) -> int:
    """Rebuild FTS index for all completed media (or a specific project)."""
    q = db.query(MediaFile).filter(MediaFile.status == "completed")
    if project_id:
        q = q.filter(MediaFile.project_id == project_id)
    media_list = q.all()
    for media in media_list:
        rebuild_index_for_media(db, media.media_id)
    return len(media_list)
