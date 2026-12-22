from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AppSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    studio_name: str
    studio_tagline: str
    default_market: Literal["india", "international", "global"]
    default_currency: Literal["INR", "USD", "EUR", "GBP", "AED"]
    default_language: str
    default_aspect_ratio: Literal["9:16", "16:9", "1:1", "4:5"]
    timezone: str
    strict_mode_separation: bool
    watermark_drafts: bool
    updated_at: datetime


class AppSettingsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    studio_name: str | None = Field(default=None, min_length=2, max_length=160)
    studio_tagline: str | None = Field(default=None, max_length=500)
    default_market: Literal["india", "international", "global"] | None = None
    default_currency: Literal["INR", "USD", "EUR", "GBP", "AED"] | None = None
    default_language: str | None = Field(default=None, min_length=2, max_length=64)
    default_aspect_ratio: Literal["9:16", "16:9", "1:1", "4:5"] | None = None
    timezone: str | None = Field(default=None, min_length=2, max_length=64)
    strict_mode_separation: bool | None = None
    watermark_drafts: bool | None = None

    @field_validator(
        "studio_name",
        "studio_tagline",
        "default_market",
        "default_currency",
        "default_language",
        "default_aspect_ratio",
        "timezone",
        "strict_mode_separation",
        "watermark_drafts",
    )
    @classmethod
    def _reject_null_fields(cls, v):
        if v is None:
            raise ValueError("Field cannot be null.")
        return v

    @field_validator("studio_name", "default_language", "timezone")
    @classmethod
    def _reject_blank(cls, v: str | None) -> str | None:
        if v is not None and len(v.strip()) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return v.strip() if v is not None else v
