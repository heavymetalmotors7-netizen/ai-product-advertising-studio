from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class RecentProjectItem(BaseModel):
    id: str
    title: str
    status: str
    market: str
    campaign_count: int
    updated_at: datetime


class RecentCampaignItem(BaseModel):
    id: str
    project_id: str
    project_title: str
    name: str
    mode: str
    status: str
    aspect_ratio: str
    updated_at: datetime


class IntegrationStatusItem(BaseModel):
    name: str
    category: str
    configured: bool
    detail: str


class DashboardStatsResponse(BaseModel):
    """Real database-backed production statistics only (zero fabricated metrics)."""

    total_projects: int
    active_projects: int
    total_campaigns: int
    growth_reel_campaigns: int
    brand_promotion_campaigns: int
    campaigns_in_production: int
    campaigns_in_review: int
    campaigns_completed: int
    registered_users: int
    growth_reel_concepts: int = 0
    flagged_growth_reels: int = 0
    brand_products: int = 0
    brand_assets: int = 0
    pending_approvals: int = 0
    projects_by_status: dict[str, int]
    campaigns_by_status: dict[str, int]
    campaigns_by_market: dict[str, int]
    recent_projects: list[RecentProjectItem]
    recent_campaigns: list[RecentCampaignItem]
    integrations: list[IntegrationStatusItem]
    data_source: str = "live_database"
