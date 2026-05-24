from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_data_dir: str = "./data"
    database_url: str = "sqlite:///./data/archive.db"

    llm_provider: str = "deepseek"
    deepseek_api_key: str = ""
    deepseek_model: str = "deepseek-chat"

    asr_provider: str = "local_faster_whisper"
    asr_model: str = "small"
    default_language: str = "auto"

    media_root: str = "./media"
    cache_audio: bool = True

    @property
    def data_dir(self) -> Path:
        return Path(self.app_data_dir)

    @property
    def audio_cache_dir(self) -> Path:
        return self.data_dir / "audio_cache"


settings = Settings()
