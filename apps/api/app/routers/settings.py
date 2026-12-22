from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.user import User
from app.models.workspace import AppSettings
from app.schemas.settings import AppSettingsResponse, AppSettingsUpdate

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULT_SETTINGS_ID = "default"


def _get_or_create_settings(db: Session) -> AppSettings:
    row = db.get(AppSettings, DEFAULT_SETTINGS_ID)
    if row is None:
        row = AppSettings(id=DEFAULT_SETTINGS_ID)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


@router.get("", response_model=AppSettingsResponse)
def get_settings_record(
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> AppSettingsResponse:
    return AppSettingsResponse.model_validate(_get_or_create_settings(db))


@router.patch("", response_model=AppSettingsResponse)
def update_settings_record(
    payload: AppSettingsUpdate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> AppSettingsResponse:
    row = _get_or_create_settings(db)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(row, field, value)
    db.add(row)
    db.commit()
    db.refresh(row)
    return AppSettingsResponse.model_validate(row)
