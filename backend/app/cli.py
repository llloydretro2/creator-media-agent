import click
from .database import init_db, SessionLocal
from .models.project import Project
from .services.scanner import scan_directory
import uuid
from datetime import datetime, timezone


def _now():
    return datetime.now(timezone.utc).isoformat()


@click.group()
def cli():
    """Stream Archive Agent — local media archive CLI."""
    init_db()


@cli.command()
@click.option("--project", required=True, help="Project name or ID")
@click.option("--input", "input_dir", required=True, help="Media directory to scan")
def scan(project: str, input_dir: str):
    """Scan a media directory and register files in the database."""
    db = SessionLocal()
    try:
        # Find or create project by name
        existing = db.query(Project).filter_by(name=project).first()
        if existing:
            proj = existing
            click.echo(f"Using existing project: {proj.project_id} ({proj.name})")
        else:
            proj = Project(
                project_id=str(uuid.uuid4()),
                name=project,
                root_directory=input_dir,
                created_at=_now(),
                updated_at=_now(),
            )
            db.add(proj)
            db.commit()
            click.echo(f"Created project: {proj.project_id} ({proj.name})")

        click.echo(f"Scanning: {input_dir}")
        counts = scan_directory(db, proj.project_id, input_dir)
        click.echo(
            f"Done. new={counts['new']} skipped={counts['skipped']} "
            f"moved={counts['moved']} unsupported={counts['unsupported']}"
        )
    finally:
        db.close()


@cli.command("show-media")
@click.argument("media_id")
def show_media(media_id: str):
    """Print details for a specific media file."""
    from .models.media import MediaFile
    db = SessionLocal()
    try:
        media = db.query(MediaFile).filter_by(media_id=media_id).first()
        if not media:
            click.echo(f"No media found with id: {media_id}", err=True)
            return
        click.echo(f"media_id:   {media.media_id}")
        click.echo(f"file_name:  {media.file_name}")
        click.echo(f"file_path:  {media.file_path}")
        click.echo(f"status:     {media.status}")
        click.echo(f"file_hash:  {media.file_hash}")
        click.echo(f"file_size:  {media.file_size}")
        click.echo(f"media_type: {media.media_type}")
        click.echo(f"created_at: {media.created_at}")
    finally:
        db.close()


@cli.command("list-media")
@click.option("--project", required=True, help="Project name")
def list_media(project: str):
    """List all media files in a project."""
    from .models.media import MediaFile
    db = SessionLocal()
    try:
        proj = db.query(Project).filter_by(name=project).first()
        if not proj:
            click.echo(f"Project not found: {project}", err=True)
            return
        rows = db.query(MediaFile).filter_by(project_id=proj.project_id).all()
        if not rows:
            click.echo("No media files found.")
            return
        for m in rows:
            click.echo(f"{m.media_id[:8]}  {m.status:<20} {m.file_name}")
    finally:
        db.close()


if __name__ == "__main__":
    cli()
