from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

CampaignMode = Literal["growth_reel", "brand_promotion"]
CampaignStatus = Literal[
    "draft",
    "briefing",
    "in_production",
    "review",
    "approved",
    "scheduled",
    "completed",
    "archived",
]
AspectRatio = Literal["9:16", "16:9", "1:1", "4:5"]
CurrencyCode = Literal["INR", "USD", "EUR", "GBP", "AED"]
TargetMarket = Literal["india", "international", "global"]


class CampaignBase(BaseModel):
    project_id: str = Field(min_length=1, max_length=36)
    name: str = Field(min_length=2, max_length=160)
    mode: CampaignMode
    status: CampaignStatus = "draft"
    objective: str = Field(default="", max_length=4000)
    target_market: TargetMarket = "india"
    target_platform: str = Field(default="multi_platform", min_length=2, max_length=64)
    aspect_ratio: AspectRatio = "9:16"
    budget_amount: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    currency: CurrencyCode = "INR"
    target_launch_date: date | None = None

    @field_validator("name", "target_platform")
    @classmethod
    def _reject_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return cleaned


class CampaignCreate(CampaignBase):
    pass


class CampaignUpdate(BaseModel):
    # Extra fields (including 'mode') are explicitly forbidden to enforce strict mode immutability.
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=160)
    status: CampaignStatus | None = None
    objective: str | None = Field(default=None, max_length=4000)
    target_market: TargetMarket | None = None
    target_platform: str | None = Field(default=None, min_length=2, max_length=64)
    aspect_ratio: AspectRatio | None = None
    budget_amount: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    currency: CurrencyCode | None = None
    target_launch_date: date | None = None

    @field_validator(
        "name",
        "status",
        "objective",
        "target_market",
        "target_platform",
        "aspect_ratio",
        "currency",
    )
    @classmethod
    def _reject_null_fields(cls, v):
        if v is None:
            raise ValueError("Field cannot be null.")
        return v

    @field_validator("name", "target_platform")
    @classmethod
    def _reject_blank_update(cls, v: str | None) -> str | None:
        if v is not None and len(v.strip()) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return v.strip() if v is not None else v


class CampaignResponse(CampaignBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_title: str = ""
    created_at: datetime
    updated_at: datetime


class CampaignListResponse(BaseModel):
    items: list[CampaignResponse]
    total: int
    limit: int
    offset: int
