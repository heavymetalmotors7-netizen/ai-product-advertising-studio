from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid


class GrowthReelConcept(Base, TimestampMixin):
    """Original brand-free viral short-form concept strictly isolated to growth_reel campaigns."""

    __tablename__ = "growth_reel_concepts"
    __table_args__ = (
        CheckConstraint(
            "category IN ("
            "'cinematic_storytelling', 'futuristic_tech', 'fantasy_scifi', "
            "'abstract_visual', 'emotional_storytelling', 'satisfying_vfx', "
            "'creative_transformation', 'surreal_environment', 'original_entertainment', "
            "'visual_experiment'"
            ")",
            name="ck_growth_reels_category",
        ),
        CheckConstraint(
            "target_duration_sec >= 5 AND target_duration_sec <= 180",
            name="ck_growth_reels_duration",
        ),
        CheckConstraint(
            "compliance_status IN ('pending', 'passed', 'flagged', 'override_approved')",
            name="ck_growth_reels_compliance_status",
        ),
        CheckConstraint(
            "human_review_status IN ('not_required', 'pending_review', 'approved', 'rejected')",
            name="ck_growth_reels_review_status",
        ),
        Index("ix_growth_reels_campaign_compliance", "campaign_id", "compliance_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    campaign_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    language: Mapped[str] = mapped_column(String(32), default="en", nullable=False)
    target_duration_sec: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    hook_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    script_body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    storyboard_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    visual_prompts_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    compliance_status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    compliance_findings_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    human_review_status: Mapped[str] = mapped_column(
        String(32), default="not_required", nullable=False
    )
    human_review_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reviewed_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    campaign = relationship("Campaign")
