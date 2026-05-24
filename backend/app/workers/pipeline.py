"""
Processing pipeline for a single media file.

Stages (in order, resumable):
  scanned → audio_extracted → transcribed → diarized → speaker_matched
  → summarized → interactions_extracted → completed

Media status reflects the LAST SUCCESSFULLY COMPLETED stage.
On retry the pipeline reads media.status and skips already-completed stages.
"""
from datetime import datetime, timezone

from ..database import SessionLocal
from ..models.media import MediaFile
from ..services.audio_extractor import extract_audio, get_audio_cache_path
from ..services.transcriber import transcribe_media
from ..services.diarizer import diarize_media
from ..services.speaker_matcher import match_speakers
from ..services.summarizer import summarize_media
from ..services.interaction_extractor import extract_interactions
from ..services.search_service import rebuild_index_for_media
from ..providers.factory import get_asr_provider, get_diarization_provider, get_llm_provider
from ..config import settings
from .task_manager import start_task, update_progress, complete_task, fail_task


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _run_stage(db, media, task_id, progress: float, step: str, fn, *args):
    """Run a single pipeline stage. On exception: save error, re-raise."""
    update_progress(db, task_id, progress, step)
    try:
        fn(*args)
    except Exception as exc:
        media.error_message = f"[{step}] {exc}"
        db.commit()
        raise


def _process_media(db, media: MediaFile, task_id: str) -> None:
    audio_path = get_audio_cache_path(media.media_id, str(settings.audio_cache_dir))

    # --- Stage: audio extraction ---
    if media.status == "scanned":
        def do_extract():
            extract_audio(media.file_path, audio_path)
            media.status = "audio_extracted"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.1, "extracting_audio", do_extract)

    # --- Stage: transcription ---
    if media.status == "audio_extracted":
        def do_transcribe():
            asr = get_asr_provider()
            transcribe_media(db, media, asr)
            media.status = "transcribed"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.35, "transcribing", do_transcribe)

    # --- Stage: diarization ---
    if media.status == "transcribed":
        def do_diarize():
            diar = get_diarization_provider()
            diarize_media(db, media, diar)
            media.status = "diarized"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.60, "diarizing", do_diarize)

    # --- Stage: speaker matching ---
    if media.status == "diarized":
        def do_match():
            match_speakers(db, media)
            media.status = "speaker_matched"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.85, "matching_speakers", do_match)

    # --- Stage: LLM summarization ---
    if media.status == "speaker_matched":
        def do_summarize():
            llm = get_llm_provider()
            summarize_media(db, media, llm)
            media.status = "summarized"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.93, "summarizing", do_summarize)

    # --- Stage: interaction extraction ---
    if media.status == "summarized":
        def do_extract_interactions():
            llm = get_llm_provider()
            extract_interactions(db, media, llm)
            media.status = "interactions_extracted"
            media.error_message = None
            db.commit()

        _run_stage(db, media, task_id, 0.97, "extracting_interactions", do_extract_interactions)

    # --- Done ---
    media.status = "completed"
    media.processed_at = _now()
    media.error_message = None
    db.commit()

    rebuild_index_for_media(db, media.media_id)


def run_pipeline(media_id: str, task_id: str) -> None:
    """
    Entry point for FastAPI BackgroundTasks.
    Opens its own database session (request session is already closed).
    """
    db = SessionLocal()
    try:
        start_task(db, task_id)

        media = db.query(MediaFile).filter_by(media_id=media_id).first()
        if not media:
            fail_task(db, task_id, f"Media record not found: {media_id}")
            return

        _process_media(db, media, task_id)
        complete_task(db, task_id)

    except Exception as exc:
        fail_task(db, task_id, str(exc))
    finally:
        db.close()
