from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.campaign import Campaign
from app.models.project import Project
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectListResponse,
    ProjectMarket,
    ProjectResponse,
    ProjectStatus,
    ProjectUpdate,
)

router = APIRouter(prefix="/projects", tags=["projects"])


def _serialize_project(project: Project, campaign_count: int) -> ProjectResponse:
    return ProjectResponse(
        id=project.id,
        title=project.title,
        description=project.description,
        market=project.market,  # type: ignore[arg-type]
        status=project.status,  # type: ignore[arg-type]
        primary_language=project.primary_language,
        tags=project.tags,
        owner_id=project.owner_id,
        campaign_count=campaign_count,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=ProjectListResponse)
def list_projects(
    q: str | None = Query(default=None, max_length=120),
    status_filter: ProjectStatus | None = Query(default=None, alias="status"),
    market: ProjectMarket | None = Query(default=None),
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> ProjectListResponse:
    filters = []
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        filters.append(
            or_(
                Project.title.ilike(pattern),
                Project.description.ilike(pattern),
                Project.tags.ilike(pattern),
            )
        )
    if status_filter:
        filters.append(Project.status == status_filter)
    if market:
        filters.append(Project.market == market)

    total_stmt = select(func.count(Project.id))
    if filters:
        total_stmt = total_stmt.where(*filters)
    total = db.scalar(total_stmt) or 0

    campaign_counts_subq = (
        select(Campaign.project_id, func.count(Campaign.id).label("cnt"))
        .group_by(Campaign.project_id)
        .subquery()
    )

    stmt = (
        select(Project, func.coalesce(campaign_counts_subq.c.cnt, 0))
        .outerjoin(campaign_counts_subq, Project.id == campaign_counts_subq.c.project_id)
    )
    if filters:
        stmt = stmt.where(*filters)
    stmt = stmt.order_by(Project.updated_at.desc()).limit(limit).offset(offset)

    rows = db.execute(stmt).all()
    items = [_serialize_project(project, int(count)) for project, count in rows]
    return ProjectListResponse(items=items, total=total, limit=limit, offset=offset)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> ProjectResponse:
    project = Project(
        title=payload.title.strip(),
        description=payload.description.strip(),
        market=payload.market,
        status=payload.status,
        primary_language=payload.primary_language.strip(),
        tags=payload.tags.strip(),
        owner_id=user.id if user else None,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _serialize_project(project, 0)


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> ProjectResponse:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    count = db.scalar(select(func.count(Campaign.id)).where(Campaign.project_id == project.id)) or 0
    return _serialize_project(project, int(count))


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> ProjectResponse:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(project, field, value)

    db.add(project)
    db.commit()
    db.refresh(project)
    count = db.scalar(select(func.count(Campaign.id)).where(Campaign.project_id == project.id)) or 0
    return _serialize_project(project, int(count))


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
