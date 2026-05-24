from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy.exc import OperationalError
from .config import settings
import os


def _get_engine():
    db_url = settings.resolved_database_url
    # Ensure data directory exists for SQLite
    if db_url.startswith("sqlite:///"):
        db_path = db_url.replace("sqlite:///", "")
        os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    return create_engine(
        db_url,
        connect_args={"check_same_thread": False},
        echo=(settings.app_env == "development"),
    )


engine = _get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from . import models  # noqa: F401 — import all models so Base sees them
    Base.metadata.create_all(bind=engine)
    # Additive migrations for existing databases (safe to re-run)
    _apply_migrations()


def _apply_migrations():
    migrations = [
        "ALTER TABLE speakers ADD COLUMN ai_profile TEXT",
        "ALTER TABLE media_files ADD COLUMN user_notes TEXT",
        (
            "CREATE TABLE IF NOT EXISTS speaker_match_suggestions "
            "(suggestion_id TEXT PRIMARY KEY, project_id TEXT, "
            "speaker_a_id TEXT, speaker_b_id TEXT, confidence REAL, reason TEXT, "
            "status TEXT DEFAULT 'pending', created_at TEXT, updated_at TEXT)"
        ),
        "ALTER TABLE media_files ADD COLUMN is_favorite INTEGER DEFAULT 0",
        (
            "CREATE VIRTUAL TABLE IF NOT EXISTS search_fts USING fts5("
            "content, source_type UNINDEXED, source_id UNINDEXED, "
            "media_id UNINDEXED, tokenize='unicode61')"
        ),
    ]
    with engine.connect() as conn:
        for stmt in migrations:
            try:
                conn.execute(text(stmt))
                conn.commit()
            except OperationalError:
                pass  # column already exists
