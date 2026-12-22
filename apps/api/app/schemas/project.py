from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ProjectStatus = Literal["planning", "active", "in_review", "completed", "archived"]
ProjectMarket = Literal["india", "international", "global"]


class ProjectBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=4000)
    market: ProjectMarket = "india"
    status: ProjectStatus = "planning"
    primary_language: str = Field(default="English", min_length=2, max_length=64)
    tags: str = Field(default="", max_length=500)

    @field_validator("title", "primary_language")
    @classmethod
    def _reject_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return cleaned


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    market: ProjectMarket | None = None
    status: ProjectStatus | None = None
    primary_language: str | None = Field(default=None, min_length=2, max_length=64)
    tags: str | None = Field(default=None, max_length=500)

    @field_validator("title", "description", "market", "status", "primary_language", "tags")
    @classmethod
    def _reject_null_fields(cls, v):
        if v is None:
            raise ValueError("Field cannot be null.")
        return v

    @field_validator("title", "primary_language")
    @classmethod
    def _reject_blank_update(cls, v: str | None) -> str | None:
        if v is not None and len(v.strip()) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return v.strip() if v is not None else v


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    owner_id: str | None = None
    campaign_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: list[ProjectResponse]
    total: int
    limit: int
    offset: int
