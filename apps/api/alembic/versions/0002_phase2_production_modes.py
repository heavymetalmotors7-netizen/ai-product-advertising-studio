"""Phase 2 production modes schema: growth_reel_concepts, brand_products, brand_assets, brand_promotion_briefs, brand_promotion_revisions, audit_logs.

Revision ID: 0002_phase2_production_modes
Revises: 0001_phase1_foundation
Create Date: 2026-12-22
"""
from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_phase2_production_modes"
down_revision: str | None = "0001_phase1_foundation"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("event_type", sa.String(length=64), nullable=False),
        sa.Column("entity_type", sa.String(length=64), nullable=False),
        sa.Column("entity_id", sa.String(length=64), nullable=False),
        sa.Column("actor", sa.String(length=120), nullable=False),
        sa.Column("details_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_entity", "audit_logs", ["entity_type", "entity_id"], unique=False)
    op.create_index("ix_audit_logs_event_type", "audit_logs", ["event_type"], unique=False)

    op.create_table(
        "growth_reel_concepts",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("campaign_id", sa.String(length=36), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("category", sa.String(length=48), nullable=False),
        sa.Column("language", sa.String(length=32), nullable=False),
        sa.Column("target_duration_sec", sa.Integer(), nullable=False),
        sa.Column("hook_text", sa.Text(), nullable=False),
        sa.Column("script_body", sa.Text(), nullable=False),
        sa.Column("storyboard_json", sa.Text(), nullable=False),
        sa.Column("visual_prompts_json", sa.Text(), nullable=False),
        sa.Column("compliance_status", sa.String(length=32), nullable=False),
        sa.Column("compliance_findings_json", sa.Text(), nullable=False),
        sa.Column("human_review_status", sa.String(length=32), nullable=False),
        sa.Column("human_review_notes", sa.Text(), nullable=False),
        sa.Column("reviewed_by", sa.String(length=120), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "category IN ("
            "'cinematic_storytelling', 'futuristic_tech', 'fantasy_scifi', "
            "'abstract_visual', 'emotional_storytelling', 'satisfying_vfx', "
            "'creative_transformation', 'surreal_environment', 'original_entertainment', "
            "'visual_experiment')",
            name="ck_growth_reels_category",
        ),
        sa.CheckConstraint(
            "target_duration_sec >= 5 AND target_duration_sec <= 180",
            name="ck_growth_reels_duration",
        ),
        sa.CheckConstraint(
            "compliance_status IN ('pending', 'passed', 'flagged', 'override_approved')",
            name="ck_growth_reels_compliance_status",
        ),
        sa.CheckConstraint(
            "human_review_status IN ('not_required', 'pending_review', 'approved', 'rejected')",
            name="ck_growth_reels_review_status",
        ),
        sa.ForeignKeyConstraint(["campaign_id"], ["campaigns.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_growth_reels_campaign_id", "growth_reel_concepts", ["campaign_id"], unique=False)
    op.create_index("ix_growth_reels_category", "growth_reel_concepts", ["category"], unique=False)
    op.create_index(
        "ix_growth_reels_campaign_compliance",
        "growth_reel_concepts",
        ["campaign_id", "compliance_status"],
        unique=False,
    )

    op.create_table(
        "brand_products",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("brand_name", sa.String(length=160), nullable=False),
        sa.Column("category", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("verified_specs_json", sa.Text(), nullable=False),
        sa.Column("client_claims_json", sa.Text(), nullable=False),
        sa.Column("permission_status", sa.String(length=32), nullable=False),
        sa.Column("licensing_notes", sa.Text(), nullable=False),
        sa.Column("owner_scope", sa.String(length=160), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "permission_status IN ('pending', 'authorized', 'restricted', 'revoked')",
            name="ck_brand_products_permission",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_brand_products_brand_name", "brand_products", ["brand_name"], unique=False)
    op.create_index("ix_brand_products_name", "brand_products", ["name"], unique=False)

    op.create_table(
        "brand_assets",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("product_id", sa.String(length=36), nullable=True),
        sa.Column("asset_type", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("stored_path", sa.String(length=500), nullable=False),
        sa.Column("mime_type", sa.String(length=120), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("sha256_hash", sa.String(length=64), nullable=False),
        sa.Column("permission_status", sa.String(length=32), nullable=False),
        sa.Column("licensing_info", sa.Text(), nullable=False),
        sa.Column("usage_scope", sa.String(length=255), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "asset_type IN ('product_image', 'transparent_product', 'brand_logo', 'packaging_reference', 'product_video', 'client_asset')",
            name="ck_brand_assets_type",
        ),
        sa.CheckConstraint(
            "permission_status IN ('pending', 'authorized', 'restricted', 'revoked')",
            name="ck_brand_assets_permission",
        ),
        sa.CheckConstraint("file_size_bytes >= 0", name="ck_brand_assets_size"),
        sa.CheckConstraint("version >= 1", name="ck_brand_assets_version"),
        sa.ForeignKeyConstraint(["product_id"], ["brand_products.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_brand_assets_asset_type", "brand_assets", ["asset_type"], unique=False)
    op.create_index("ix_brand_assets_product_id", "brand_assets", ["product_id"], unique=False)
    op.create_index("ix_brand_assets_sha256_hash", "brand_assets", ["sha256_hash"], unique=False)

    op.create_table(
        "brand_promotion_briefs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("campaign_id", sa.String(length=36), nullable=False),
        sa.Column("product_id", sa.String(length=36), nullable=True),
        sa.Column("exact_product_name", sa.String(length=180), nullable=False),
        sa.Column("brand_name", sa.String(length=160), nullable=False),
        sa.Column("product_category", sa.String(length=100), nullable=False),
        sa.Column("objective", sa.Text(), nullable=False),
        sa.Column("target_audience", sa.String(length=300), nullable=False),
        sa.Column("market", sa.String(length=32), nullable=False),
        sa.Column("language", sa.String(length=32), nullable=False),
        sa.Column("selected_features_json", sa.Text(), nullable=False),
        sa.Column("client_claims_json", sa.Text(), nullable=False),
        sa.Column("concept_summary", sa.Text(), nullable=False),
        sa.Column("script_body", sa.Text(), nullable=False),
        sa.Column("storyboard_json", sa.Text(), nullable=False),
        sa.Column("cta_text", sa.String(length=200), nullable=False),
        sa.Column("destination_url", sa.String(length=500), nullable=False),
        sa.Column("disclosure_required", sa.Boolean(), nullable=False),
        sa.Column("disclosure_text", sa.String(length=300), nullable=False),
        sa.Column("approval_status", sa.String(length=32), nullable=False),
        sa.Column("revision_number", sa.Integer(), nullable=False),
        sa.Column("approved_by", sa.String(length=120), nullable=True),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "approval_status IN ('draft', 'submitted_for_review', 'changes_requested', 'approved', 'rejected')",
            name="ck_brand_briefs_approval",
        ),
        sa.CheckConstraint("revision_number >= 1", name="ck_brand_briefs_revision"),
        sa.ForeignKeyConstraint(["campaign_id"], ["campaigns.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["product_id"], ["brand_products.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_brand_briefs_campaign_id", "brand_promotion_briefs", ["campaign_id"], unique=False)
    op.create_index("ix_brand_briefs_product_id", "brand_promotion_briefs", ["product_id"], unique=False)
    op.create_index(
        "ix_brand_briefs_campaign_approval",
        "brand_promotion_briefs",
        ["campaign_id", "approval_status"],
        unique=False,
    )

    op.create_table(
        "brand_promotion_revisions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("brief_id", sa.String(length=36), nullable=False),
        sa.Column("revision_number", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=32), nullable=False),
        sa.Column("actor_name", sa.String(length=120), nullable=False),
        sa.Column("notes", sa.Text(), nullable=False),
        sa.Column("snapshot_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "action IN ('created', 'updated', 'submitted', 'changes_requested', 'approved', 'rejected')",
            name="ck_brand_revisions_action",
        ),
        sa.ForeignKeyConstraint(["brief_id"], ["brand_promotion_briefs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_brand_revisions_brief_id",
        "brand_promotion_revisions",
        ["brief_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_brand_revisions_brief_id", table_name="brand_promotion_revisions")
    op.drop_table("brand_promotion_revisions")

    op.drop_index("ix_brand_briefs_campaign_approval", table_name="brand_promotion_briefs")
    op.drop_index("ix_brand_briefs_product_id", table_name="brand_promotion_briefs")
    op.drop_index("ix_brand_briefs_campaign_id", table_name="brand_promotion_briefs")
    op.drop_table("brand_promotion_briefs")

    op.drop_index("ix_brand_assets_sha256_hash", table_name="brand_assets")
    op.drop_index("ix_brand_assets_product_id", table_name="brand_assets")
    op.drop_index("ix_brand_assets_asset_type", table_name="brand_assets")
    op.drop_table("brand_assets")

    op.drop_index("ix_brand_products_name", table_name="brand_products")
    op.drop_index("ix_brand_products_brand_name", table_name="brand_products")
    op.drop_table("brand_products")

    op.drop_index("ix_growth_reels_campaign_compliance", table_name="growth_reel_concepts")
    op.drop_index("ix_growth_reels_category", table_name="growth_reel_concepts")
    op.drop_index("ix_growth_reels_campaign_id", table_name="growth_reel_concepts")
    op.drop_table("growth_reel_concepts")

    op.drop_index("ix_audit_logs_event_type", table_name="audit_logs")
    op.drop_index("ix_audit_logs_entity", table_name="audit_logs")
    op.drop_table("audit_logs")
