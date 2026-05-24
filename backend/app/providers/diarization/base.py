from abc import ABC, abstractmethod


class DiarizationProvider(ABC):
    """Abstract interface for speaker diarization providers."""

    @abstractmethod
    def diarize(self, audio_path: str) -> list[dict]:
        """
        Run speaker diarization on an audio file.

        Returns a list of segment dicts:
            start: float
            end: float
            local_speaker_label: str   e.g. "Speaker_00", "Speaker_01"
        """
        raise NotImplementedError
