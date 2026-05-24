from sqlalchemy import String, Text, Integer, Float
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class Speaker(Base):
    __tablename__ = "speakers"

    speaker_id: Mapped[str] = mapped_column(String, primary_key=True)
    project_id: Mapped[str | None] = mapped_column(String, index=True)
    display_name: Mapped[str | None] = mapped_column(String)
    role: Mapped[str | None] = mapped_column(String, default="unknown")
    aliases: Mapped[str | None] = mapped_column(Text)  # JSON array string
    voice_cluster_id: Mapped[str | None] = mapped_column(String)
    languages: Mapped[str | None] = mapped_column(Text)  # JSON array string
    first_seen_media_id: Mapped[str | None] = mapped_column(String)
    last_seen_media_id: Mapped[str | None] = mapped_column(String)
    appearance_count: Mapped[int] = mapped_column(Integer, default=0)
    total_speaking_time: Mapped[float] = mapped_column(Float, default=0.0)
    is_host: Mapped[int] = mapped_column(Integer, default=0)
    user_named: Mapped[int] = mapped_column(Integer, default=0)
    confirmed_by_user: Mapped[int] = mapped_column(Integer, default=0)
    notes: Mapped[str | None] = mapped_column(Text)
    ai_profile: Mapped[str | None] = mapped_column(Text)  # JSON: {bio, communication_style, common_topics, notable_traits}
    created_at: Mapped[str | None] = mapped_column(String)
    updated_at: Mapped[str | None] = mapped_column(String)


class SpeakerAlias(Base):
    __tablename__ = "speaker_aliases"

    alias_id: Mapped[str] = mapped_column(String, primary_key=True)
    speaker_id: Mapped[str | None] = mapped_column(String, index=True)
    alias: Mapped[str | None] = mapped_column(String)
    source: Mapped[str | None] = mapped_column(String)  # user, asr, ocr, llm, system
    created_at: Mapped[str | None] = mapped_column(String)


class SpeakerAppearance(Base):
    __tablename__ = "speaker_appearances"

    appearance_id: Mapped[str] = mapped_column(String, primary_key=True)
    speaker_id: Mapped[str | None] = mapped_column(String, index=True)
    media_id: Mapped[str | None] = mapped_column(String, index=True)
    local_speaker_label: Mapped[str | None] = mapped_column(String)
    start_time: Mapped[float | None] = mapped_column(Float)
    end_time: Mapped[float | None] = mapped_column(Float)
    speaking_time: Mapped[float | None] = mapped_column(Float)
    match_confidence: Mapped[float | None] = mapped_column(Float)
    match_method: Mapped[str | None] = mapped_column(String)
    confirmed_by_user: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[str | None] = mapped_column(String)


class SpeakerMergeHistory(Base):
    __tablename__ = "speaker_merge_history"

    merge_id: Mapped[str] = mapped_column(String, primary_key=True)
    source_speaker_id: Mapped[str | None] = mapped_column(String)
    target_speaker_id: Mapped[str | None] = mapped_column(String)
    method: Mapped[str | None] = mapped_column(String)  # user_confirmed, auto_suggested, manual_admin
    confidence: Mapped[float | None] = mapped_column(Float)
    created_at: Mapped[str | None] = mapped_column(String)
    created_by: Mapped[str | None] = mapped_column(String)
    note: Mapped[str | None] = mapped_column(Text)


class SpeakerMatchSuggestion(Base):
    __tablename__ = "speaker_match_suggestions"

    suggestion_id: Mapped[str] = mapped_column(String, primary_key=True)
    project_id: Mapped[str | None] = mapped_column(String, index=True)
    speaker_a_id: Mapped[str | None] = mapped_column(String)
    speaker_b_id: Mapped[str | None] = mapped_column(String)
    confidence: Mapped[float | None] = mapped_column(Float)
    reason: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String, default="pending")  # pending | accepted | rejected
    created_at: Mapped[str | None] = mapped_column(String)
    updated_at: Mapped[str | None] = mapped_column(String)
