from sqlalchemy.orm import Session

from ..models.media import MediaFile
from ..models.transcript import Utterance
from ..providers.diarization.base import DiarizationProvider
from ..config import settings
from .audio_extractor import get_audio_cache_path


def _overlap(a_start: float, a_end: float, b_start: float, b_end: float) -> float:
    return max(0.0, min(a_end, b_end) - max(a_start, b_start))


def _find_speaker_label(start: float, end: float, segments: list[dict]) -> str:
    """Return the diarization segment label with the most temporal overlap."""
    best_label = "Speaker_00"
    best_overlap = -1.0
    for seg in segments:
        ov = _overlap(start, end, seg["start"], seg["end"])
        if ov > best_overlap:
            best_overlap = ov
            best_label = seg["local_speaker_label"]
    return best_label


def diarize_media(db: Session, media: MediaFile, diarization_provider: DiarizationProvider) -> None:
    """
    Run diarization on the cached audio and assign local_speaker_label to each utterance.
    Alignment is by maximum temporal overlap between diarization segments and utterances.
    """
    audio_path = get_audio_cache_path(media.media_id, str(settings.audio_cache_dir))
    segments = diarization_provider.diarize(audio_path)

    utterances = (
        db.query(Utterance)
        .filter_by(media_id=media.media_id)
        .order_by(Utterance.start_time)
        .all()
    )

    for utt in utterances:
        start = utt.start_time or 0.0
        end = utt.end_time or start
        utt.local_speaker_label = _find_speaker_label(start, end, segments)

    db.commit()
