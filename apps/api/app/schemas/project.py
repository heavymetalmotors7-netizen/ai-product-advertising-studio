from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ProjectStatus = Literal["planning", "active", "in_review", "completed", "archived"]
ProjectMarket = Literal["india", "international", "global"]


class ProjectBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=4000)
    market: ProjectMarket = "india"
    status: ProjectStatus = "planning"
    primary_language: str = Field(default="English", min_length=2, max_length=64)
    tags: str = Field(default="", max_length=500)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    market: ProjectMarket | None = None
    status: ProjectStatus | None = None
    primary_language: str | None = Field(default=None, min_length=2, max_length=64)
    tags: str | None = Field(default=None, max_length=500)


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
