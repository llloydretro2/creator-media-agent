from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.task import ProcessingTask
from ..models.media import MediaFile
from ..workers.task_manager import reset_task
from ..workers.pipeline import run_pipeline

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    task_id: str
    project_id: str | None
    task_type: str | None
    status: str | None
    progress: float | None
    current_step: str | None
    target_id: str | None
    error_message: str | None
    created_at: str | None
    started_at: str | None
    completed_at: str | None
    updated_at: str | None


@router.get("", response_model=list[TaskOut])
def list_tasks(
    project_id: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(ProcessingTask)
    if project_id:
        q = q.filter_by(project_id=project_id)
    if status:
        q = q.filter_by(status=status)
    return q.order_by(ProcessingTask.created_at.desc()).all()


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/{task_id}/cancel")
def cancel_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.status in ("completed", "failed"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {task.status} task")
    task.status = "cancelled"
    db.commit()
    return {"cancelled": True, "task_id": task_id}


@router.post("/{task_id}/retry")
def retry_task(task_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    task = db.query(ProcessingTask).filter_by(task_id=task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.status not in ("failed", "cancelled"):
        raise HTTPException(status_code=400, detail=f"Only failed or cancelled tasks can be retried")
    if not task.target_id:
        raise HTTPException(status_code=400, detail="Task has no target media to retry")

    reset_task(db, task_id)
    background_tasks.add_task(run_pipeline, task.target_id, task_id)
    return {"retrying": True, "task_id": task_id}
