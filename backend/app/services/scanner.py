import hashlib
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from ..models.media import MediaFile

SUPPORTED_EXTENSIONS = {
    ".mp4", ".mov", ".mkv", ".webm",
    ".mp3", ".wav", ".m4a", ".flac", ".aac",
}


def _sha256(path: Path, chunk_size: int = 1 << 20) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(chunk_size):
            h.update(chunk)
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

            file_hash = _sha256(fpath)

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
