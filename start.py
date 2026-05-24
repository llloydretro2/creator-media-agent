#!/usr/bin/env python3
"""
Stream Archive Agent — single-command launcher.

Usage:
    python start.py [--no-build] [--port 8000]

Steps:
    1. Build frontend (npm run build) — skipped with --no-build
    2. Start uvicorn on 127.0.0.1:<port>
    3. Open browser at http://localhost:<port>
"""
import argparse
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).parent
FRONTEND = ROOT / "frontend"
BACKEND = ROOT / "backend"


def run(cmd: list[str] | str, cwd: Path, check: bool = True) -> int:
    result = subprocess.run(cmd, cwd=cwd, shell=isinstance(cmd, str))
    if check and result.returncode != 0:
        print(f"Command failed with exit code {result.returncode}: {cmd}", file=sys.stderr)
        sys.exit(result.returncode)
    return result.returncode


def main() -> None:
    parser = argparse.ArgumentParser(description="Start Stream Archive Agent")
    parser.add_argument("--no-build", action="store_true", help="Skip frontend build step")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on (default: 8000)")
    parser.add_argument("--dev", action="store_true", help="Set APP_ENV=development (default: production)")
    args = parser.parse_args()

    url = f"http://localhost:{args.port}"
    env_mode = "development" if args.dev else "production"

    if not args.no_build:
        print("Building frontend…")
        run(["npm", "run", "build"], cwd=FRONTEND)
        print("Frontend built.\n")

    print(f"Starting Stream Archive Agent at {url} (env={env_mode})")
    import os
    env = os.environ.copy()
    env["APP_ENV"] = env_mode

    server = subprocess.Popen(
        [
            sys.executable, "-m", "uvicorn",
            "app.main:app",
            "--host", "127.0.0.1",
            "--port", str(args.port),
        ],
        cwd=BACKEND,
        env=env,
    )

    # Wait for server to be ready
    time.sleep(2)
    webbrowser.open(url)

    print(f"Running at {url}  (Ctrl+C to stop)\n")
    try:
        server.wait()
    except KeyboardInterrupt:
        print("\nStopping…")
        server.terminate()
        server.wait()


if __name__ == "__main__":
    main()
