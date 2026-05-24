import json
import subprocess

from .base import DiarizationProvider


def _get_audio_duration(audio_path: str) -> float:
    result = subprocess.run(
        [
            "ffprobe", "-v", "quiet",
            "-print_format", "json",
            "-show_format",
            audio_path,
        ],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        return 86400.0  # fallback: 24h
    data = json.loads(result.stdout)
    return float(data.get("format", {}).get("duration", 86400.0))


class SingleSpeakerProvider(DiarizationProvider):
    """
    Placeholder diarization: treats the entire audio as a single speaker.
    Used when no real diarization model is configured.
    Assigns label 'Speaker_00' to the full duration.
    """

    def diarize(self, audio_path: str) -> list[dict]:
        duration = _get_audio_duration(audio_path)
        return [
            {
                "start": 0.0,
                "end": duration,
                "local_speaker_label": "Speaker_00",
            }
        ]
