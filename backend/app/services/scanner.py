import asyncio
import hashlib
import os
import uuid
from collections.abc import AsyncGenerator
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from ..models.media import MediaFile

SUPPORTED_EXTENSIONS = {
    ".mp4", ".mov", ".mkv", ".webm",
    ".mp3", ".wav", ".m4a", ".flac", ".aac",
}


def _file_fingerprint(path: Path) -> str:
    """
    Fast fingerprint: stat metadata + first 64 KB of content.
    For media files this is orders of magnitude faster than full SHA256
    (reads 64 KB instead of the whole file) and still reliably identifies files.
    """
    stat = path.stat()
    h = hashlib.sha256()
    h.update(f"{stat.st_size}:{int(stat.st_mtime * 1000)}:".encode())
    with open(path, "rb") as f:
        h.update(f.read(65536))
    return h.hexdigest()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def scan_directory(db: Session, project_id: str, directory: str) -> dict:
    """
    Walk a directory and register new/moved media files in the database.

    Returns a summary dict with counts: new, skipped, moved, unsupported.
    """
    root = Path(directory).resolve()
    if not root.exists():
        raise FileNotFoundError(f"Directory not found: {directory}")

    counts = {"new": 0, "skipped": 0, "moved": 0, "unsupported": 0}

    # Build a lookup of existing hashes for this project
    existing: dict[str, MediaFile] = {
        row.file_hash: row
        for row in db.query(MediaFile).filter_by(project_id=project_id).all()
        if row.file_hash
    }

    for dirpath, _, filenames in os.walk(root):
        for fname in filenames:
            fpath = Path(dirpath) / fname
            if fpath.suffix.lower() not in SUPPORTED_EXTENSIONS:
                counts["unsupported"] += 1
                continue

            file_hash = _file_fingerprint(fpath)

            if file_hash in existing:
                row = existing[file_hash]
                if row.file_path != str(fpath):
                    # File was moved — update path only, no reprocessing
                    row.file_path = str(fpath)
                    row.file_name = fname
                    row.updated_at = _now()
                    counts["moved"] += 1
                else:
                    counts["skipped"] += 1
                continue

            media = MediaFile(
                media_id=str(uuid.uuid4()),
                project_id=project_id,
                file_path=str(fpath),
                file_name=fname,
                file_hash=file_hash,
                file_size=fpath.stat().st_size,
                media_type=fpath.suffix.lower().lstrip("."),
                status="scanned",
                created_at=_now(),
                updated_at=_now(),
            )
            db.add(media)
            existing[file_hash] = media
            counts["new"] += 1

    db.commit()
    return counts


async def scan_directory_stream(
    db: Session, project_id: str, directory: str
) -> AsyncGenerator[dict, None]:
    """Async generator version of scan_directory that yields progress events."""
    root = Path(directory).resolve()
    if not root.exists():
        yield {"type": "error", "message": f"目录不存在：{directory}"}
        return

    loop = asyncio.get_event_loop()

    # os.walk is synchronous and blocks the event loop (especially on external drives).
    # Run it in a thread pool so SSE events can still be flushed while discovery runs.
    def _discover() -> list[Path]:
        return [
            Path(dirpath) / fname
            for dirpath, _, filenames in os.walk(root)
            for fname in sorted(filenames)
            if (Path(dirpath) / fname).suffix.lower() in SUPPORTED_EXTENSIONS
        ]

    all_files = await loop.run_in_executor(None, _discover)
    total = len(all_files)
    yield {"type": "total", "total": total}

    if total == 0:
        yield {"type": "done", "counts": {"new": 0, "skipped": 0, "moved": 0}}
        return

    counts = {"new": 0, "skipped": 0, "moved": 0}
    existing: dict[str, MediaFile] = {
        row.file_hash: row
        for row in db.query(MediaFile).filter_by(project_id=project_id).all()
        if row.file_hash
    }
    loop = asyncio.get_event_loop()

    for i, fpath in enumerate(all_files):
        fname = fpath.name
        yield {"type": "progress", "current": i + 1, "total": total, "file": fname}

        # SHA256 reads the whole file — run in thread pool so we don't block the event loop
        file_hash = await loop.run_in_executor(None, _file_fingerprint, fpath)

        if file_hash in existing:
            row = existing[file_hash]
            if row.file_path != str(fpath):
                row.file_path = str(fpath)
                row.file_name = fname
                row.updated_at = _now()
                counts["moved"] += 1
            else:
                counts["skipped"] += 1
            continue

        media = MediaFile(
            media_id=str(uuid.uuid4()),
            project_id=project_id,
            file_path=str(fpath),
            file_name=fname,
            file_hash=file_hash,
            file_size=fpath.stat().st_size,
            media_type=fpath.suffix.lower().lstrip("."),
            status="scanned",
            created_at=_now(),
            updated_at=_now(),
        )
        db.add(media)
        existing[file_hash] = media
        counts["new"] += 1

    db.commit()
    yield {"type": "done", "counts": counts}
