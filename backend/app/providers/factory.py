from ..config import settings
from .asr.base import ASRProvider
from .asr.stub import StubASRProvider
from .asr.faster_whisper_provider import FasterWhisperProvider
from .diarization.base import DiarizationProvider
from .diarization.single_speaker import SingleSpeakerProvider


def get_asr_provider() -> ASRProvider:
    provider = settings.asr_provider
    if provider == "stub":
        return StubASRProvider()
    if provider == "local_faster_whisper":
        return FasterWhisperProvider(
            model_size=settings.asr_model,
            device=settings.asr_device,
            compute_type=settings.asr_compute_type,
        )
    raise ValueError(
        f"Unknown ASR provider: '{provider}'. "
        "Valid options: stub, local_faster_whisper"
    )


def get_diarization_provider() -> DiarizationProvider:
    provider = settings.diarization_provider
    if provider in ("single_speaker", "stub"):
        return SingleSpeakerProvider()
    raise ValueError(
        f"Unknown diarization provider: '{provider}'. "
        "Valid options: single_speaker"
    )
