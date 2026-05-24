from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Ensure audio cache directory exists
    settings.audio_cache_dir.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="Stream Archive Agent",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=(
        ["http://localhost:5173", "http://localhost:3000"]
        if settings.app_env == "development"
        else ["http://localhost:5173"]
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
