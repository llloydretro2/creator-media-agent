import io
import json
import zipfile
from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..models.summary import MediaSummary
from ..models.speaker import Speaker
from ..models.project import Project


def _fmt_time(secs: float | None) -> str:
    if secs is None:
        return "0:00"
    m, s = divmod(int(secs), 60)
    return f"{m}:{s:02d}"


def _srt_time(secs: float | None) -> str:
    if secs is None:
        return "00:00:00,000"
    h, rem = divmod(secs, 3600)
    m, s = divmod(rem, 60)
    ms = int((s % 1) * 1000)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{ms:03d}"


def _load_utterances(db: Session, media_id: str) -> tuple[list[Utterance], dict[str, str]]:
    utts = (
        db.query(Utterance)
        .filter_by(media_id=media_id)
        .order_by(Utterance.start_time)
        .all()
    )
    speaker_ids = {u.speaker_id for u in utts if u.speaker_id}
    speakers = db.query(Speaker).filter(Speaker.speaker_id.in_(speaker_ids)).all() if speaker_ids else []
    spk_map = {s.speaker_id: (s.display_name or s.speaker_id) for s in speakers}
    return utts, spk_map


def _speaker_label(utt: Utterance, spk_map: dict[str, str]) -> str:
    if utt.speaker_id and utt.speaker_id in spk_map:
        return spk_map[utt.speaker_id]
    return utt.local_speaker_label or "未知"


def export_transcript_txt(db: Session, media_id: str) -> str:
    utts, spk_map = _load_utterances(db, media_id)
    lines = [
        f"[{_fmt_time(u.start_time)}] {_speaker_label(u, spk_map)}: {u.raw_text or ''}"
        for u in utts
    ]
    return "\n".join(lines)


def export_transcript_srt(db: Session, media_id: str) -> str:
    utts, spk_map = _load_utterances(db, media_id)
    blocks = []
    for i, u in enumerate(utts, start=1):
        start = _srt_time(u.start_time)
        end = _srt_time(u.end_time if u.end_time else (u.start_time or 0) + 3.0)
        name = _speaker_label(u, spk_map)
        text = u.raw_text or ""
        blocks.append(f"{i}\n{start} --> {end}\n{name}: {text}")
    return "\n\n".join(blocks)


def export_transcript_json(db: Session, media_id: str) -> str:
    utts, spk_map = _load_utterances(db, media_id)
    data = [
        {
            "utterance_id": u.utterance_id,
            "start_time": u.start_time,
            "end_time": u.end_time,
            "speaker": _speaker_label(u, spk_map),
            "text": u.raw_text or "",
            "confidence": u.asr_confidence,
        }
        for u in utts
    ]
    return json.dumps(data, ensure_ascii=False, indent=2)


def export_transcript(db: Session, media_id: str, fmt: str) -> tuple[str, str, str]:
    """Return (content, media_type, filename)."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    base = (media.file_name or media_id).rsplit(".", 1)[0]

    if fmt == "srt":
        return export_transcript_srt(db, media_id), "text/plain; charset=utf-8", f"{base}.srt"
    if fmt == "json":
        return export_transcript_json(db, media_id), "application/json", f"{base}_transcript.json"
    return export_transcript_txt(db, media_id), "text/plain; charset=utf-8", f"{base}_transcript.txt"


def export_summary(db: Session, media_id: str) -> tuple[str, str, str]:
    """Return (markdown_content, media_type, filename)."""
    media = db.query(MediaFile).filter_by(media_id=media_id).first()
    base = (media.file_name if media else media_id or "").rsplit(".", 1)[0] or media_id
    summary = db.query(MediaSummary).filter_by(media_id=media_id).first()

    if not summary:
        content = f"# {base}\n\n*No summary generated yet.*\n"
        return content, "text/markdown; charset=utf-8", f"{base}_summary.md"

    tags = ""
    if summary.tags:
        try:
            tag_list = json.loads(summary.tags)
            tags = "、".join(tag_list)
        except Exception:
            tags = summary.tags

    topics = ""
    if summary.topics:
        try:
            topic_list = json.loads(summary.topics)
            topics = "、".join(topic_list)
        except Exception:
            topics = summary.topics

    clip_score = f"{(summary.clip_worthy_score * 10):.1f}/10" if summary.clip_worthy_score is not None else "N/A"

    lines = [
        f"# {summary.title or base}",
        "",
        f"**归档标题：** {summary.archive_title or '—'}",
        "",
        "## 短摘要",
        "",
        summary.short_summary or "—",
        "",
        "## 详细摘要",
        "",
        summary.detailed_summary or "—",
        "",
    ]
    if tags:
        lines += ["## 标签", "", tags, ""]
    if topics:
        lines += ["## 话题", "", topics, ""]
    lines += [
        "## 剪辑价值",
        "",
        f"评分：{clip_score}" + (f" — {summary.clip_worthy_reason}" if summary.clip_worthy_reason else ""),
        "",
    ]

    content = "\n".join(lines)
    return content, "text/markdown; charset=utf-8", f"{base}_summary.md"


def export_project_zip(db: Session, project_id: str) -> tuple[bytes, str]:
    """Return (zip_bytes, zip_filename)."""
    project = db.query(Project).filter_by(project_id=project_id).first()
    project_name = (project.name if project else project_id) or project_id
    safe_name = "".join(c if c.isalnum() or c in "-_ " else "_" for c in project_name).strip()

    media_files = (
        db.query(MediaFile)
        .filter_by(project_id=project_id, status="completed")
        .order_by(MediaFile.file_name)
        .all()
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for media in media_files:
            folder = (media.file_name or media.media_id).rsplit(".", 1)[0]
            folder_safe = "".join(c if c.isalnum() or c in "-_ ." else "_" for c in folder).strip()
            prefix = f"{safe_name}/{folder_safe}"

            txt_content = export_transcript_txt(db, media.media_id)
            zf.writestr(f"{prefix}/transcript.txt", txt_content.encode("utf-8"))

            md_content, _, _ = export_summary(db, media.media_id)
            zf.writestr(f"{prefix}/summary.md", md_content.encode("utf-8"))

    return buf.getvalue(), f"{safe_name}.zip"
