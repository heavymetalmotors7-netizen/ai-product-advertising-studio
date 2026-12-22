from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.campaign import Campaign
from app.models.project import Project
from app.models.user import User
from app.schemas.campaign import (
    CampaignCreate,
    CampaignListResponse,
    CampaignMode,
    CampaignResponse,
    CampaignStatus,
    CampaignUpdate,
)

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


def _serialize_campaign(campaign: Campaign, project_title: str) -> CampaignResponse:
    return CampaignResponse(
        id=campaign.id,
        project_id=campaign.project_id,
        project_title=project_title,
        name=campaign.name,
        mode=campaign.mode,  # type: ignore[arg-type]
        status=campaign.status,  # type: ignore[arg-type]
        objective=campaign.objective,
        target_market=campaign.target_market,  # type: ignore[arg-type]
        target_platform=campaign.target_platform,
        aspect_ratio=campaign.aspect_ratio,  # type: ignore[arg-type]
        budget_amount=campaign.budget_amount,
        currency=campaign.currency,  # type: ignore[arg-type]
        target_launch_date=campaign.target_launch_date,
        created_at=campaign.created_at,
        updated_at=campaign.updated_at,
    )


@router.get("", response_model=CampaignListResponse)
def list_campaigns(
    q: str | None = Query(default=None, max_length=120),
    project_id: str | None = Query(default=None),
    mode: CampaignMode | None = Query(default=None),
    status_filter: CampaignStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> CampaignListResponse:
    filters = []
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(
            or_(
                Campaign.name.ilike(pattern),
                Campaign.objective.ilike(pattern),
                Campaign.target_platform.ilike(pattern),
            )
        )
    if project_id:
        filters.append(Campaign.project_id == project_id)
    if mode:
        filters.append(Campaign.mode == mode)
    if status_filter:
        filters.append(Campaign.status == status_filter)

    total_stmt = select(func.count(Campaign.id))
    if filters:
        total_stmt = total_stmt.where(*filters)
    total = db.scalar(total_stmt) or 0

    stmt = select(Campaign, Project.title).join(Project, Campaign.project_id == Project.id)
    if filters:
        stmt = stmt.where(*filters)
    stmt = stmt.order_by(Campaign.updated_at.desc()).limit(limit).offset(offset)

    rows = db.execute(stmt).all()
    items = [_serialize_campaign(campaign, project_title) for campaign, project_title in rows]
    return CampaignListResponse(items=items, total=total, limit=limit, offset=offset)


@router.post("", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
def create_campaign(
    payload: CampaignCreate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> CampaignResponse:
    project = db.get(Project, payload.project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected project does not exist.",
        )

    campaign = Campaign(
        project_id=payload.project_id,
        name=payload.name.strip(),
        mode=payload.mode,
        status=payload.status,
        objective=payload.objective.strip(),
        target_market=payload.target_market,
        target_platform=payload.target_platform.strip(),
        aspect_ratio=payload.aspect_ratio,
        budget_amount=payload.budget_amount,
        currency=payload.currency,
        target_launch_date=payload.target_launch_date,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return _serialize_campaign(campaign, project.title)


@router.get("/{campaign_id}", response_model=CampaignResponse)
def get_campaign(
    campaign_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> CampaignResponse:
    row = db.execute(
        select(Campaign, Project.title)
        .join(Project, Campaign.project_id == Project.id)
        .where(Campaign.id == campaign_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")
    campaign, project_title = row
    return _serialize_campaign(campaign, project_title)


@router.patch("/{campaign_id}", response_model=CampaignResponse)
def update_campaign(
    campaign_id: str,
    payload: CampaignUpdate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> CampaignResponse:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(campaign, field, value)

    db.add(campaign)
    db.commit()
    db.refresh(campaign)

    project = db.get(Project, campaign.project_id)
    project_title = project.title if project else ""
    return _serialize_campaign(campaign, project_title)


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_campaign(
    campaign_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")
    db.delete(campaign)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
