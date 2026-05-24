import sys
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_data_dir() -> str:
    if sys.platform == "darwin":
        return str(Path.home() / "Library" / "Application Support" / "StreamArchiveAgent")
    elif sys.platform == "win32":
        import os
        appdata = os.environ.get("APPDATA", str(Path.home()))
        return str(Path(appdata) / "StreamArchiveAgent")
    else:
        return str(Path.home() / ".local" / "share" / "StreamArchiveAgent")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_data_dir: str = Field(default_factory=_default_data_dir)
    database_url: str = ""  # empty = auto-derive from app_data_dir

    llm_provider: str = "deepseek"
    deepseek_api_key: str = ""
    deepseek_model: str = "deepseek-chat"
    deepseek_base_url: str = "https://api.deepseek.com"

    asr_provider: str = "local_faster_whisper"
    asr_model: str = "medium"
    asr_device: str = "cpu"
    asr_compute_type: str = "int8"
    default_language: str = "auto"

    diarization_provider: str = "single_speaker"

    cost_mode: str = "standard"  # economy | standard | high_quality

    media_root: str = "./media"
    cache_audio: bool = True

    @property
    def data_dir(self) -> Path:
        return Path(self.app_data_dir)

    @property
    def audio_cache_dir(self) -> Path:
        return self.data_dir / "audio_cache"

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        return f"sqlite:///{self.data_dir}/archive.db"


settings = Settings()
