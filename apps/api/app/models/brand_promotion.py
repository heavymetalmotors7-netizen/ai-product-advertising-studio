from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, generate_uuid, utc_now


class BrandProduct(Base, TimestampMixin):
    """Commercial product reference record — exclusively for brand_promotion workflows."""

    __tablename__ = "brand_products"
    __table_args__ = (
        CheckConstraint(
            "permission_status IN ('pending', 'authorized', 'restricted', 'revoked')",
            name="ck_brand_products_permission",
        ),
        Index("ix_brand_products_brand_name", "brand_name"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    brand_name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(100), default="General", nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    verified_specs_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    client_claims_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    permission_status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    licensing_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    owner_scope: Mapped[str] = mapped_column(String(160), default="studio", nullable=False)

    assets = relationship("BrandAsset", back_populates="product")
    briefs = relationship("BrandPromotionBrief", back_populates="product")


class BrandAsset(Base, TimestampMixin):
    """Uploaded commercial asset (images, logos, packaging refs, videos) with license & SHA-256."""

    __tablename__ = "brand_assets"
    __table_args__ = (
        CheckConstraint(
            "asset_type IN ("
            "'product_image', 'transparent_product', 'brand_logo', "
            "'packaging_reference', 'product_video', 'client_asset'"
            ")",
            name="ck_brand_assets_type",
        ),
        CheckConstraint(
            "permission_status IN ('pending', 'authorized', 'restricted', 'revoked')",
            name="ck_brand_assets_permission",
        ),
        CheckConstraint("file_size_bytes >= 0", name="ck_brand_assets_size"),
        CheckConstraint("version >= 1", name="ck_brand_assets_version"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    product_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("brand_products.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    asset_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_path: Mapped[str] = mapped_column(String(500), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    permission_status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    licensing_info: Mapped[str] = mapped_column(Text, default="", nullable=False)
    usage_scope: Mapped[str] = mapped_column(String(255), default="campaign_only", nullable=False)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    product = relationship("BrandProduct", back_populates="assets")


class BrandPromotionBrief(Base, TimestampMixin):
    """Commercial brief strictly isolated to brand_promotion campaigns."""

    __tablename__ = "brand_promotion_briefs"
    __table_args__ = (
        CheckConstraint(
            "approval_status IN ('draft', 'submitted_for_review', 'changes_requested', 'approved', 'rejected')",
            name="ck_brand_briefs_approval",
        ),
        CheckConstraint("revision_number >= 1", name="ck_brand_briefs_revision"),
        Index("ix_brand_briefs_campaign_approval", "campaign_id", "approval_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    campaign_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("brand_products.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    exact_product_name: Mapped[str] = mapped_column(String(180), nullable=False)
    brand_name: Mapped[str] = mapped_column(String(160), nullable=False)
    product_category: Mapped[str] = mapped_column(String(100), default="General", nullable=False)
    objective: Mapped[str] = mapped_column(Text, default="", nullable=False)
    target_audience: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    market: Mapped[str] = mapped_column(String(32), default="india", nullable=False)
    language: Mapped[str] = mapped_column(String(32), default="en", nullable=False)
    selected_features_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    client_claims_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    concept_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    script_body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    storyboard_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    cta_text: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    destination_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    disclosure_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    disclosure_text: Mapped[str] = mapped_column(
        String(300), default="Paid partnership / Sponsored advertisement", nullable=False
    )
    approval_status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False)
    revision_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    approved_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    campaign = relationship("Campaign")
    product = relationship("BrandProduct", back_populates="briefs")
    revisions = relationship(
        "BrandPromotionRevision",
        back_populates="brief",
        cascade="all, delete-orphan",
        order_by="BrandPromotionRevision.created_at.desc()",
    )


class BrandPromotionRevision(Base):
    """Immutable revision & approval audit history for Brand Promotion briefs."""

    __tablename__ = "brand_promotion_revisions"
    __table_args__ = (
        CheckConstraint(
            "action IN ('created', 'updated', 'submitted', 'changes_requested', 'approved', 'rejected')",
            name="ck_brand_revisions_action",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    brief_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("brand_promotion_briefs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    revision_number: Mapped[int] = mapped_column(Integer, nullable=False)
    action: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_name: Mapped[str] = mapped_column(String(120), default="studio", nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    snapshot_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    brief = relationship("BrandPromotionBrief", back_populates="revisions")
