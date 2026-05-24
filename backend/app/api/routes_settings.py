from fastapi import APIRouter
from ..config import settings
from ..providers.factory import get_llm_provider, get_asr_provider

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("")
def get_settings():
    """Return current non-sensitive configuration. API keys are never exposed."""
    return {
        "llm_provider": settings.llm_provider,
        "llm_model": settings.deepseek_model,
        "asr_provider": settings.asr_provider,
        "asr_model": settings.asr_model,
        "asr_device": settings.asr_device,
        "default_language": settings.default_language,
        "diarization_provider": settings.diarization_provider,
        "cost_mode": settings.cost_mode,
        "app_data_dir": settings.app_data_dir,
        "app_env": settings.app_env,
        "llm_key_configured": bool(settings.deepseek_api_key),
    }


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
        # For stub: instantiation is enough. For faster-whisper: model load is the expensive part.
        return {"ok": True, "provider": settings.asr_provider, "model": settings.asr_model}
    except Exception as exc:
        return {"ok": False, "provider": settings.asr_provider, "error": str(exc)}
