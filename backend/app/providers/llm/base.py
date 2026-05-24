from abc import ABC, abstractmethod


class LLMProvider(ABC):
    """Abstract interface for LLM providers. All providers must implement these methods."""

    @abstractmethod
    def summarize_media(self, payload: dict) -> dict:
        """Generate title, summaries, tags, topics, and clip score for a media file."""
        raise NotImplementedError

    @abstractmethod
    def extract_interactions(self, payload: dict) -> dict:
        """Extract timestamped interaction events from a speaker-attributed transcript."""
        raise NotImplementedError

    @abstractmethod
    def generate_titles(self, payload: dict) -> dict:
        """Generate one or more title options for a media file."""
        raise NotImplementedError

    @abstractmethod
    def update_speaker_profile(self, payload: dict) -> dict:
        """Suggest profile note and topic updates for a speaker based on new media."""
        raise NotImplementedError

    @abstractmethod
    def suggest_speaker_match(self, payload: dict) -> dict:
        """Compare two speaker profiles and return {is_match, confidence, reason}."""
        raise NotImplementedError
