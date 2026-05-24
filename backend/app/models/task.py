from sqlalchemy import String, Text, Float
from sqlalchemy.orm import Mapped, mapped_column
from ..database import Base


class ProcessingTask(Base):
    __tablename__ = "processing_tasks"

    task_id: Mapped[str] = mapped_column(String, primary_key=True)
    project_id: Mapped[str | None] = mapped_column(String, index=True)
    task_type: Mapped[str | None] = mapped_column(String)
    status: Mapped[str | None] = mapped_column(String, default="pending", index=True)
    progress: Mapped[float | None] = mapped_column(Float, default=0.0)
    current_step: Mapped[str | None] = mapped_column(String)
    target_id: Mapped[str | None] = mapped_column(String)  # media_id or other entity
    error_message: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str | None] = mapped_column(String)
    started_at: Mapped[str | None] = mapped_column(String)
    completed_at: Mapped[str | None] = mapped_column(String)
    updated_at: Mapped[str | None] = mapped_column(String)
