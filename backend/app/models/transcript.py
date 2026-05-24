from sqlalchemy import String, Text, Float
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class Utterance(Base):
    __tablename__ = "utterances"

    utterance_id: Mapped[str] = mapped_column(String, primary_key=True)
    media_id: Mapped[str | None] = mapped_column(String, index=True)
    speaker_id: Mapped[str | None] = mapped_column(String, index=True)
    local_speaker_label: Mapped[str | None] = mapped_column(String)
    start_time: Mapped[float | None] = mapped_column(Float)
    end_time: Mapped[float | None] = mapped_column(Float)
    language: Mapped[str | None] = mapped_column(String)
    raw_text: Mapped[str | None] = mapped_column(Text)       # never overwritten
    normalized_text: Mapped[str | None] = mapped_column(Text)
    translated_text: Mapped[str | None] = mapped_column(Text)
    asr_confidence: Mapped[float | None] = mapped_column(Float)
    created_at: Mapped[str | None] = mapped_column(String)
