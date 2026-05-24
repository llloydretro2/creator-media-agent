from __future__ import annotations
from typing import Any

from .base import ASRProvider

_model_cache: dict[str, Any] = {}


def _get_model(model_size: str, device: str, compute_type: str) -> Any:
    key = f"{model_size}:{device}:{compute_type}"
    if key not in _model_cache:
        try:
            from faster_whisper import WhisperModel
        except ImportError:
            raise ImportError(
                "faster-whisper is not installed. "
                "Run: pip install faster-whisper\n"
                "Or set ASR_PROVIDER=stub in .env to test without ASR."
            )
        _model_cache[key] = WhisperModel(model_size, device=device, compute_type=compute_type)
    return _model_cache[key]


class FasterWhisperProvider(ASRProvider):
    """
    Local ASR using faster-whisper (CTranslate2 backend).
    On Apple Silicon (M-series) use device='cpu' with compute_type='int8'.
    CUDA users can set device='cuda', compute_type='float16'.
    """

    def __init__(self, model_size: str = "medium", device: str = "cpu", compute_type: str = "int8"):
        self.model_size = model_size
        self.device = device
        self.compute_type = compute_type

    def transcribe(self, audio_path: str, language: str | None = None) -> list[dict]:
        model = _get_model(self.model_size, self.device, self.compute_type)

        lang = language if language and language != "auto" else None
        segments, info = model.transcribe(
            audio_path,
            language=lang,
            beam_size=5,
            vad_filter=True,         # skip silent sections
            vad_parameters={"min_silence_duration_ms": 500},
        )

        result = []
        for seg in segments:
            confidence = max(0.0, min(1.0, 1.0 - seg.no_speech_prob))
            result.append({
                "start": round(seg.start, 3),
                "end": round(seg.end, 3),
                "text": seg.text.strip(),
                "language": info.language,
                "confidence": round(confidence, 4),
            })

        return result
