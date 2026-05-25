import asyncio
import sys
from fastapi import APIRouter
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/api/util", tags=["util"])


@router.get("/pick-folder")
async def pick_folder():
    """Open a native OS folder-picker dialog and return the selected path."""
    try:
        if sys.platform == "darwin":
            # Bring the dialog to the front by activating Finder first
            script = (
                'tell application "Finder" to activate\n'
                'set p to POSIX path of (choose folder with prompt "选择媒体文件夹：")\n'
                'return p'
            )
            proc = await asyncio.create_subprocess_exec(
                "osascript", "-e", script,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            try:
                stdout, _ = await asyncio.wait_for(proc.communicate(), timeout=120)
            except asyncio.TimeoutError:
                proc.kill()
                return JSONResponse(status_code=408, content={"detail": "Timed out waiting for folder selection."})

            if proc.returncode == 0:
                return {"path": stdout.decode().strip()}
            return {"path": None}  # User cancelled

        else:
            # Linux / Windows: run tkinter in a thread so we don't block the event loop
            loop = asyncio.get_event_loop()

            def _pick_tkinter() -> str | None:
                try:
                    import tkinter as tk
                    from tkinter import filedialog
                    root = tk.Tk()
                    root.withdraw()
                    root.wm_attributes("-topmost", True)
                    path = filedialog.askdirectory(title="选择媒体文件夹")
                    root.destroy()
                    return path or None
                except Exception:
                    return None

            path = await loop.run_in_executor(None, _pick_tkinter)
            return {"path": path}

    except Exception as e:
        return JSONResponse(status_code=500, content={"detail": str(e)})
