from pathlib import Path

from dotenv import find_dotenv, set_key
from fastapi import APIRouter
from pydantic import BaseModel

from ..config import settings
from ..providers.factory import get_llm_provider, get_asr_provider

router = APIRouter(prefix="/api/settings", tags=["settings"])

# Fields that require a backend restart to take effect
_RESTART_FIELDS = {"asr_model", "asr_device", "asr_compute_type", "asr_provider"}

# Map from SettingsUpdate field name → (env key, settings attr)
_FIELD_MAP = {
    "llm_provider":       ("LLM_PROVIDER",        "llm_provider"),
    "deepseek_api_key":   ("DEEPSEEK_API_KEY",     "deepseek_api_key"),
    "deepseek_model":     ("DEEPSEEK_MODEL",        "deepseek_model"),
    "deepseek_base_url":  ("DEEPSEEK_BASE_URL",     "deepseek_base_url"),
    "asr_provider":       ("ASR_PROVIDER",          "asr_provider"),
    "asr_model":          ("ASR_MODEL",             "asr_model"),
    "asr_device":         ("ASR_DEVICE",            "asr_device"),
    "asr_compute_type":   ("ASR_COMPUTE_TYPE",      "asr_compute_type"),
    "default_language":   ("DEFAULT_LANGUAGE",      "default_language"),
    "cost_mode":          ("COST_MODE",             "cost_mode"),
}


class SettingsUpdate(BaseModel):
    llm_provider: str | None = None
    deepseek_api_key: str | None = None
    deepseek_model: str | None = None
    deepseek_base_url: str | None = None
    asr_provider: str | None = None
    asr_model: str | None = None
    asr_device: str | None = None
    asr_compute_type: str | None = None
    default_language: str | None = None
    cost_mode: str | None = None


def _get_dotenv_path() -> str:
    path = find_dotenv(usecwd=True)
    if not path:
        # Create .env next to pyproject.toml (one level up from app/)
        candidate = Path(__file__).parent.parent.parent / ".env"
        candidate.touch()
        path = str(candidate)
    return path


@router.get("")
def get_settings():
    """Return current non-sensitive configuration. API keys are never exposed."""
    return {
        "llm_provider": settings.llm_provider,
        "llm_model": settings.deepseek_model,
        "llm_base_url": settings.deepseek_base_url,
        "asr_provider": settings.asr_provider,
        "asr_model": settings.asr_model,
        "asr_device": settings.asr_device,
        "asr_compute_type": settings.asr_compute_type,
        "default_language": settings.default_language,
        "diarization_provider": settings.diarization_provider,
        "cost_mode": settings.cost_mode,
        "app_data_dir": settings.app_data_dir,
        "app_env": settings.app_env,
        "llm_key_configured": bool(settings.deepseek_api_key),
    }


@router.patch("")
def update_settings(body: SettingsUpdate):
    """Write changed settings to .env and hot-update the in-process singleton."""
    dotenv_path = _get_dotenv_path()
    requires_restart: list[str] = []

    updates = body.model_dump(exclude_none=True)
    for field, value in updates.items():
        if field not in _FIELD_MAP:
            continue
        env_key, attr = _FIELD_MAP[field]
        set_key(dotenv_path, env_key, str(value))
        setattr(settings, attr, value)
        if field in _RESTART_FIELDS:
            requires_restart.append(field)

    result = get_settings()
    result["requires_restart"] = requires_restart
    return result


@router.post("/test-llm-provider")
def test_llm_provider():
    try:
        provider = get_llm_provider()
        result = provider.summarize_media({
            "system_prompt": "You are a test assistant. Return only valid JSON.",
            "user_prompt": 'Return exactly this JSON: {"title":"ok","archive_title":"ok","short_summary":"ok","detailed_summary":"ok","tags":[],"topics":[],"clip_worthy_score":0.0,"clip_worthy_reason":"ok"}',
        })
        return {"ok": True, "provider": settings.llm_provider}
    except Exception as exc:
        return {"ok": False, "provider": settings.llm_provider, "error": str(exc)}


@router.post("/test-asr-provider")
def test_asr_provider():
    try:
        provider = get_asr_provider()
        return {"ok": True, "provider": settings.asr_provider, "model": settings.asr_model}
    except Exception as exc:
        return {"ok": False, "provider": settings.asr_provider, "error": str(exc)}
