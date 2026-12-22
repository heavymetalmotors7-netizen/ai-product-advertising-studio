from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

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


class CampaignCreate(CampaignBase):
    pass


class CampaignUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    status: CampaignStatus | None = None
    objective: str | None = Field(default=None, max_length=4000)
    target_market: TargetMarket | None = None
    target_platform: str | None = Field(default=None, min_length=2, max_length=64)
    aspect_ratio: AspectRatio | None = None
    budget_amount: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    currency: CurrencyCode | None = None
    target_launch_date: date | None = None
    # Note: 'mode' is intentionally NOT updatable after creation to preserve strict separation.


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
