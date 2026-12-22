from __future__ import annotations

import shutil
import subprocess
from pathlib import Path
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.schemas.dashboard import IntegrationStatusItem


def detect_ffmpeg(configured_path: str = "") -> dict[str, Any]:
    binary = configured_path.strip() or shutil.which("ffmpeg")
    if not binary:
        return {"available": False, "path": None, "version": None}
    path = Path(binary)
    if not path.exists() and shutil.which(binary) is None:
        return {"available": False, "path": binary, "version": None}
    try:
        proc = subprocess.run(
            [binary, "-version"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        first_line = proc.stdout.splitlines()[0] if proc.stdout else None
        return {
            "available": proc.returncode == 0,
            "path": binary,
            "version": first_line,
        }
    except (OSError, subprocess.SubprocessError):
        return {"available": False, "path": binary, "version": None}


def check_database_health(db: Session) -> dict[str, Any]:
    try:
        db.execute(text("SELECT 1"))
        return {"connected": True, "error": None}
    except Exception as exc:
        return {"connected": False, "error": str(exc)}


def get_integration_statuses(settings: Settings, db: Session | None = None) -> list[IntegrationStatusItem]:
    ffmpeg_info = detect_ffmpeg(settings.ffmpeg_path)
    db_connected = check_database_health(db)["connected"] if db is not None else False
    return [
        IntegrationStatusItem(
            name="PostgreSQL / Database",
            category="infrastructure",
            configured=db_connected,
            detail=(
                f"Connected ({settings.database_dialect})"
                if db_connected
                else f"Disconnected ({settings.database_dialect})"
            ),
        ),
        IntegrationStatusItem(
            name="FFmpeg Media Engine",
            category="media",
            configured=bool(ffmpeg_info["available"]),
            detail=ffmpeg_info["version"] or "Not detected on PATH",
        ),
        IntegrationStatusItem(
            name="AI Creative Providers",
            category="ai",
            configured=bool(
                settings.comfyui_base_url
                or settings.ollama_base_url
                or settings.openai_api_key
                or settings.replicate_api_token
                or settings.elevenlabs_api_key
            ),
            detail="Modular architecture scheduled for Phase 3",
        ),
        IntegrationStatusItem(
            name="Social Publishing (YouTube / IG / FB)",
            category="social",
            configured=bool(
                settings.youtube_client_id
                and settings.instagram_app_id
                and settings.facebook_app_id
            ),
            detail="OAuth authorization required before publishing (Phase 4)",
        ),
    ]
