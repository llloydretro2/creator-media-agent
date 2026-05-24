from fastapi import APIRouter
from ..config import settings

router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "env": settings.app_env,
        "llm_provider": settings.llm_provider,
        "asr_provider": settings.asr_provider,
    }
