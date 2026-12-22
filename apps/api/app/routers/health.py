from __future__ import annotations

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.services.system import check_database_health, detect_ffmpeg

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db_status = check_database_health(db)
    ffmpeg_status = detect_ffmpeg(settings.ffmpeg_path)
    overall_ok = bool(db_status["connected"])

    payload = {
        "status": "ok" if overall_ok else "degraded",
        "app": settings.app_name,
        "environment": settings.app_env,
        "version": "0.1.0",
        "auth_required": settings.auth_required,
        "database": {
            "dialect": settings.database_dialect,
            **db_status,
        },
        "ffmpeg": ffmpeg_status,
    }
    return JSONResponse(
        content=payload,
        status_code=status.HTTP_200_OK if overall_ok else status.HTTP_503_SERVICE_UNAVAILABLE,
    )
