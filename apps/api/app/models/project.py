from __future__ import annotations

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class Project(Base, TimestampMixin):
    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint(
            "status IN ('planning', 'active', 'in_review', 'completed', 'archived')",
            name="ck_projects_status",
        ),
        CheckConstraint(
            "market IN ('india', 'international', 'global')",
            name="ck_projects_market",
        ),
        Index("ix_projects_status_created", "status", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    title: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    market: Mapped[str] = mapped_column(String(32), default="india", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="planning", nullable=False, index=True)
    primary_language: Mapped[str] = mapped_column(String(64), default="English", nullable=False)
    tags: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    owner_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    owner = relationship("User", back_populates="projects")
    campaigns = relationship(
        "Campaign",
        back_populates="project",
        cascade="all, delete-orphan",
    )
