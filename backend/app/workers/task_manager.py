import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from ..models.task import ProcessingTask


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_task(db: Session, project_id: str, task_type: str, target_id: str) -> ProcessingTask:
    task = ProcessingTask(
        task_id=str(uuid.uuid4()),
        project_id=project_id,
        task_type=task_type,
        status="pending",
        progress=0.0,
        target_id=target_id,
        created_at=_now(),
        updated_at=_now(),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def start_task(db: Session, task_id: str) -> None:
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if task:
        task.status = "running"
        task.started_at = _now()
        task.updated_at = _now()
        db.commit()


def update_progress(db: Session, task_id: str, progress: float, current_step: str) -> None:
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if task:
        task.progress = progress
        task.current_step = current_step
        task.updated_at = _now()
        db.commit()


def complete_task(db: Session, task_id: str) -> None:
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if task:
        task.status = "completed"
        task.progress = 1.0
        task.current_step = "done"
        task.completed_at = _now()
        task.updated_at = _now()
        db.commit()


def fail_task(db: Session, task_id: str, error_message: str) -> None:
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if task:
        task.status = "failed"
        task.error_message = error_message
        task.updated_at = _now()
        db.commit()


def reset_task(db: Session, task_id: str) -> None:
    """Reset a failed task back to pending for retry."""
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if task:
        task.status = "pending"
        task.progress = 0.0
        task.current_step = None
        task.error_message = None
        task.started_at = None
        task.completed_at = None
        task.updated_at = _now()
        db.commit()
