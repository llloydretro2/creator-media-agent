from sqlalchemy import String, Text, Float
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class InteractionEvent(Base):
    __tablename__ = "interaction_events"

    interaction_id: Mapped[str] = mapped_column(String, primary_key=True)
    media_id: Mapped[str | None] = mapped_column(String, index=True)
    start_time: Mapped[float | None] = mapped_column(Float)
    end_time: Mapped[float | None] = mapped_column(Float)
    participants: Mapped[str | None] = mapped_column(Text)          # JSON array of speaker_ids
    interaction_type: Mapped[str | None] = mapped_column(String)
    topic: Mapped[str | None] = mapped_column(Text)
    tone: Mapped[str | None] = mapped_column(String)
    summary: Mapped[str | None] = mapped_column(Text)
    evidence_utterance_ids: Mapped[str | None] = mapped_column(Text)  # JSON array
    evidence_text: Mapped[str | None] = mapped_column(Text)
    clip_worthy_score: Mapped[float | None] = mapped_column(Float)
    created_at: Mapped[str | None] = mapped_column(String)
