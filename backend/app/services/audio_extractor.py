import subprocess
import shutil
from pathlib import Path


def extract_audio(media_path: str, output_path: str) -> str:
    """
    Extract 16kHz mono WAV audio from a media file using ffmpeg.

    Args:
        media_path: path to source video/audio file
        output_path: destination .wav path

    Returns:
        output_path on success

    Raises:
        RuntimeError if ffmpeg is missing or extraction fails
    """
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg not found. Install ffmpeg to enable audio extraction.")

    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    cmd = [
        "ffmpeg",
        "-y",                  # overwrite without prompt
        "-i", media_path,
        "-vn",                 # no video
        "-acodec", "pcm_s16le",
        "-ar", "16000",        # 16kHz
        "-ac", "1",            # mono
        str(out),
    ]

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {result.stderr[-500:]}")

    return str(out)


def get_audio_cache_path(media_id: str, cache_dir: str) -> str:
    """Return the expected cached WAV path for a given media_id."""
    return str(Path(cache_dir) / f"{media_id}.wav")
