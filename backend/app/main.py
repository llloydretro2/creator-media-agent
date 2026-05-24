from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import init_db
from .api.routes_health import router as health_router
from .api.routes_projects import router as projects_router
from .api.routes_media import router as media_router
from .api.routes_speakers import router as speakers_router
from .api.routes_tasks import router as tasks_router
from .api.routes_settings import router as settings_router
from .api.routes_interactions import router as interactions_router
from .api.routes_search import router as search_router
from .api.routes_speaker_suggestions import router as speaker_suggestions_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    settings.audio_cache_dir.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="Stream Archive Agent",
    version="0.3.0",
    lifespan=lifespan,
)

# Localhost-only guard in production mode
@app.middleware("http")
async def localhost_only(request: Request, call_next):
    if settings.app_env == "production":
        client_host = request.client.host if request.client else ""
        if client_host not in ("127.0.0.1", "::1", "localhost"):
            return JSONResponse(
                status_code=403,
                content={"detail": "Remote access denied. This app runs locally only."},
            )
    return await call_next(request)

app.add_middleware(
    CORSMiddleware,
    allow_origins=(
        ["http://localhost:5173", "http://localhost:3000"]
        if settings.app_env == "development"
        else ["http://localhost:8000"]
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(projects_router)
app.include_router(media_router)
app.include_router(speakers_router)
app.include_router(tasks_router)
app.include_router(settings_router)
app.include_router(interactions_router)
app.include_router(search_router)
app.include_router(speaker_suggestions_router)

# Serve built frontend in production (frontend/dist must exist)
_DIST = Path(__file__).parent.parent.parent / "frontend" / "dist"
if _DIST.exists():
    app.mount("/", StaticFiles(directory=str(_DIST), html=True), name="frontend")
