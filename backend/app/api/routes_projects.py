import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.project import Project
from ..services.export_service import export_project_zip

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class ProjectCreate(BaseModel):
    name: str
    description: str | None = None
    root_directory: str | None = None


class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    root_directory: str | None = None


@router.get("")
def list_projects(db: Session = Depends(get_db)):
    return db.query(Project).all()


@router.post("", status_code=201)
def create_project(body: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(
        project_id=str(uuid.uuid4()),
        name=body.name,
        description=body.description,
        root_directory=body.root_directory,
        created_at=_now(),
        updated_at=_now(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}")
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter_by(project_id=project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/{project_id}")
def update_project(project_id: str, body: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.query(Project).filter_by(project_id=project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.name is not None:
        project.name = body.name
    if body.description is not None:
        project.description = body.description
    if body.root_directory is not None:
        project.root_directory = body.root_directory
    project.updated_at = _now()
    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=204)
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter_by(project_id=project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()


@router.get("/{project_id}/export")
def export_project(project_id: str, db: Session = Depends(get_db)):
    if not db.query(Project).filter_by(project_id=project_id).first():
        raise HTTPException(status_code=404, detail="Project not found")
    zip_bytes, filename = export_project_zip(db, project_id)
    return Response(
        content=zip_bytes,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
