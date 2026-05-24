from abc import ABC, abstractmethod


class ASRProvider(ABC):
    """Abstract interface for ASR (speech-to-text) providers."""

    @abstractmethod
    def transcribe(self, audio_path: str, language: str | None = None) -> list[dict]:
        """
        Transcribe audio file and return a list of utterance dicts.

        Each dict must contain:
            start: float
            end: float
            text: str
            language: str
            confidence: float
        """
        raise NotImplementedError
