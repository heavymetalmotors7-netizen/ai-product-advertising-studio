from __future__ import annotations

from sqlalchemy import Boolean, CheckConstraint, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin


class AppSettings(Base, TimestampMixin):
    """Singleton persisted studio settings row (id='default')."""

    __tablename__ = "app_settings"
    __table_args__ = (
        CheckConstraint(
            "default_market IN ('india', 'international', 'global')",
            name="ck_app_settings_market",
        ),
        CheckConstraint(
            "default_currency IN ('INR', 'USD', 'EUR', 'GBP', 'AED')",
            name="ck_app_settings_currency",
        ),
        CheckConstraint(
            "default_aspect_ratio IN ('9:16', '16:9', '1:1', '4:5')",
            name="ck_app_settings_aspect_ratio",
        ),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default="default")
    studio_name: Mapped[str] = mapped_column(
        String(160),
        default="AI Product Advertising Studio",
        nullable=False,
    )
    studio_tagline: Mapped[str] = mapped_column(
        Text,
        default="Cinematic AI commercials & viral creative production for India and global brands.",
        nullable=False,
    )
    default_market: Mapped[str] = mapped_column(String(32), default="india", nullable=False)
    default_currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    default_language: Mapped[str] = mapped_column(String(64), default="English", nullable=False)
    default_aspect_ratio: Mapped[str] = mapped_column(String(16), default="9:16", nullable=False)
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Kolkata", nullable=False)
    strict_mode_separation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    watermark_drafts: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
