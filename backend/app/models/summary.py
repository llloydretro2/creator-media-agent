from sqlalchemy import String, Text, Float
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class MediaSummary(Base):
    __tablename__ = "media_summaries"

    summary_id: Mapped[str] = mapped_column(String, primary_key=True)
    media_id: Mapped[str | None] = mapped_column(String, index=True)
    title: Mapped[str | None] = mapped_column(Text)
    archive_title: Mapped[str | None] = mapped_column(Text)
    short_summary: Mapped[str | None] = mapped_column(Text)
    detailed_summary: Mapped[str | None] = mapped_column(Text)
    tags: Mapped[str | None] = mapped_column(Text)        # JSON array
    topics: Mapped[str | None] = mapped_column(Text)      # JSON array
    clip_worthy_score: Mapped[float | None] = mapped_column(Float)
    clip_worthy_reason: Mapped[str | None] = mapped_column(Text)
    generated_by: Mapped[str | None] = mapped_column(String)
    created_at: Mapped[str | None] = mapped_column(String)
    updated_at: Mapped[str | None] = mapped_column(String)
