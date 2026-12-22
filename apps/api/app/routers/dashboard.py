from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.brand_promotion import BrandAsset, BrandProduct, BrandPromotionBrief
from app.models.campaign import Campaign
from app.models.growth_reel import GrowthReelConcept
from app.models.project import Project
from app.models.user import User
from app.schemas.dashboard import (
    DashboardStatsResponse,
    RecentCampaignItem,
    RecentProjectItem,
)
from app.services.system import get_integration_statuses

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> DashboardStatsResponse:
    settings = get_settings()

    total_projects = db.scalar(select(func.count(Project.id))) or 0
    active_projects = (
        db.scalar(select(func.count(Project.id)).where(Project.status.in_(["active", "in_review"])))
        or 0
    )

    total_campaigns = db.scalar(select(func.count(Campaign.id))) or 0
    growth_reel_campaigns = (
        db.scalar(select(func.count(Campaign.id)).where(Campaign.mode == "growth_reel")) or 0
    )
    brand_promotion_campaigns = (
        db.scalar(select(func.count(Campaign.id)).where(Campaign.mode == "brand_promotion")) or 0
    )
    campaigns_in_production = (
        db.scalar(select(func.count(Campaign.id)).where(Campaign.status == "in_production")) or 0
    )
    campaigns_in_review = (
        db.scalar(select(func.count(Campaign.id)).where(Campaign.status == "review")) or 0
    )
    campaigns_completed = (
        db.scalar(select(func.count(Campaign.id)).where(Campaign.status == "completed")) or 0
    )
    registered_users = db.scalar(select(func.count(User.id))) or 0
    growth_reel_concepts = db.scalar(select(func.count(GrowthReelConcept.id))) or 0
    flagged_growth_reels = (
        db.scalar(
            select(func.count(GrowthReelConcept.id)).where(
                GrowthReelConcept.compliance_status == "flagged"
            )
        )
        or 0
    )
    brand_products = db.scalar(select(func.count(BrandProduct.id))) or 0
    brand_assets = db.scalar(select(func.count(BrandAsset.id))) or 0
    pending_approvals = (
        db.scalar(
            select(func.count(BrandPromotionBrief.id)).where(
                BrandPromotionBrief.approval_status == "submitted_for_review"
            )
        )
        or 0
    )

    project_status_rows = db.execute(
        select(Project.status, func.count(Project.id)).group_by(Project.status)
    ).all()
    projects_by_status = {row[0]: int(row[1]) for row in project_status_rows}

    campaign_status_rows = db.execute(
        select(Campaign.status, func.count(Campaign.id)).group_by(Campaign.status)
    ).all()
    campaigns_by_status = {row[0]: int(row[1]) for row in campaign_status_rows}

    campaign_market_rows = db.execute(
        select(Campaign.target_market, func.count(Campaign.id)).group_by(Campaign.target_market)
    ).all()
    campaigns_by_market = {row[0]: int(row[1]) for row in campaign_market_rows}

    campaign_counts_subq = (
        select(Campaign.project_id, func.count(Campaign.id).label("cnt"))
        .group_by(Campaign.project_id)
        .subquery()
    )
    recent_proj_rows = db.execute(
        select(Project, func.coalesce(campaign_counts_subq.c.cnt, 0))
        .outerjoin(campaign_counts_subq, Project.id == campaign_counts_subq.c.project_id)
        .order_by(Project.updated_at.desc())
        .limit(5)
    ).all()
    recent_projects = [
        RecentProjectItem(
            id=project.id,
            title=project.title,
            status=project.status,
            market=project.market,
            campaign_count=int(cnt),
            updated_at=project.updated_at,
        )
        for project, cnt in recent_proj_rows
    ]

    recent_camp_rows = db.execute(
        select(Campaign, Project.title)
        .join(Project, Campaign.project_id == Project.id)
        .order_by(Campaign.updated_at.desc())
        .limit(5)
    ).all()
    recent_campaigns = [
        RecentCampaignItem(
            id=campaign.id,
            project_id=campaign.project_id,
            project_title=project_title,
            name=campaign.name,
            mode=campaign.mode,
            status=campaign.status,
            aspect_ratio=campaign.aspect_ratio,
            updated_at=campaign.updated_at,
        )
        for campaign, project_title in recent_camp_rows
    ]

    return DashboardStatsResponse(
        total_projects=int(total_projects),
        active_projects=int(active_projects),
        total_campaigns=int(total_campaigns),
        growth_reel_campaigns=int(growth_reel_campaigns),
        brand_promotion_campaigns=int(brand_promotion_campaigns),
        campaigns_in_production=int(campaigns_in_production),
        campaigns_in_review=int(campaigns_in_review),
        campaigns_completed=int(campaigns_completed),
        registered_users=int(registered_users),
        growth_reel_concepts=int(growth_reel_concepts),
        flagged_growth_reels=int(flagged_growth_reels),
        brand_products=int(brand_products),
        brand_assets=int(brand_assets),
        pending_approvals=int(pending_approvals),
        projects_by_status=projects_by_status,
        campaigns_by_status=campaigns_by_status,
        campaigns_by_market=campaigns_by_market,
        recent_projects=recent_projects,
        recent_campaigns=recent_campaigns,
        integrations=get_integration_statuses(settings, db=db),
    )
