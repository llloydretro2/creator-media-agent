import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..providers.asr.base import ASRProvider
from ..config import settings
from .audio_extractor import get_audio_cache_path


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def transcribe_media(db: Session, media: MediaFile, asr_provider: ASRProvider) -> list[Utterance]:
    """
    Call the ASR provider on the cached audio file and write utterances to the database.
    Deletes any existing utterances for this media first (safe to rerun).
    raw_text is never modified after initial write.
    """
    audio_path = get_audio_cache_path(media.media_id, str(settings.audio_cache_dir))

    lang = settings.default_language if settings.default_language != "auto" else None
    segments = asr_provider.transcribe(audio_path, language=lang)

    # Delete existing utterances before rewriting (idempotent reprocessing)
    db.query(Utterance).filter_by(media_id=media.media_id).delete()

    utterances = []
    for seg in segments:
        utt = Utterance(
            utterance_id=str(uuid.uuid4()),
            media_id=media.media_id,
            start_time=seg.get("start"),
            end_time=seg.get("end"),
            language=seg.get("language"),
            raw_text=seg.get("text", ""),
            asr_confidence=seg.get("confidence"),
            created_at=_now(),
        )
        db.add(utt)
        utterances.append(utt)

    db.commit()
    return utterances
