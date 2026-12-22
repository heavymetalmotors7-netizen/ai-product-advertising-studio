from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class Campaign(Base, TimestampMixin):
    """Production campaign strictly separated into growth_reel or brand_promotion."""

    __tablename__ = "campaigns"
    __table_args__ = (
        CheckConstraint(
            "mode IN ('growth_reel', 'brand_promotion')",
            name="ck_campaigns_mode",
        ),
        CheckConstraint(
            "status IN ('draft', 'briefing', 'in_production', 'review', 'approved', 'scheduled', 'completed', 'archived')",
            name="ck_campaigns_status",
        ),
        CheckConstraint(
            "aspect_ratio IN ('9:16', '16:9', '1:1', '4:5')",
            name="ck_campaigns_aspect_ratio",
        ),
        CheckConstraint(
            "budget_amount IS NULL OR budget_amount >= 0",
            name="ck_campaigns_budget_non_negative",
        ),
        Index("ix_campaigns_mode_status", "mode", "status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    project_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    mode: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False, index=True)
    objective: Mapped[str] = mapped_column(Text, default="", nullable=False)
    target_market: Mapped[str] = mapped_column(String(32), default="india", nullable=False)
    target_platform: Mapped[str] = mapped_column(String(64), default="multi_platform", nullable=False)
    aspect_ratio: Mapped[str] = mapped_column(String(16), default="9:16", nullable=False)
    budget_amount: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    target_launch_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    project = relationship("Project", back_populates="campaigns")
