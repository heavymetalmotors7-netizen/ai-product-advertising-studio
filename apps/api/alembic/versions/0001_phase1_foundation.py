"""Phase 1 foundation schema: users, projects, campaigns, app_settings.

Revision ID: 0001_phase1_foundation
Revises:
Create Date: 2026-12-22
"""
from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001_phase1_foundation"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("role", sa.String(length=32), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("role IN ('admin', 'producer', 'reviewer')", name="ck_users_role"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "app_settings",
        sa.Column("id", sa.String(length=32), nullable=False),
        sa.Column("studio_name", sa.String(length=160), nullable=False),
        sa.Column("studio_tagline", sa.Text(), nullable=False),
        sa.Column("default_market", sa.String(length=32), nullable=False),
        sa.Column("default_currency", sa.String(length=8), nullable=False),
        sa.Column("default_language", sa.String(length=64), nullable=False),
        sa.Column("default_aspect_ratio", sa.String(length=16), nullable=False),
        sa.Column("timezone", sa.String(length=64), nullable=False),
        sa.Column("strict_mode_separation", sa.Boolean(), nullable=False),
        sa.Column("watermark_drafts", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "default_market IN ('india', 'international', 'global')",
            name="ck_app_settings_market",
        ),
        sa.CheckConstraint(
            "default_currency IN ('INR', 'USD', 'EUR', 'GBP', 'AED')",
            name="ck_app_settings_currency",
        ),
        sa.CheckConstraint(
            "default_aspect_ratio IN ('9:16', '16:9', '1:1', '4:5')",
            name="ck_app_settings_aspect_ratio",
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "projects",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("market", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("primary_language", sa.String(length=64), nullable=False),
        sa.Column("tags", sa.String(length=500), nullable=False),
        sa.Column("owner_id", sa.String(length=36), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "status IN ('planning', 'active', 'in_review', 'completed', 'archived')",
            name="ck_projects_status",
        ),
        sa.CheckConstraint(
            "market IN ('india', 'international', 'global')",
            name="ck_projects_market",
        ),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_projects_owner_id", "projects", ["owner_id"], unique=False)
    op.create_index("ix_projects_status", "projects", ["status"], unique=False)
    op.create_index("ix_projects_status_created", "projects", ["status", "created_at"], unique=False)
    op.create_index("ix_projects_title", "projects", ["title"], unique=False)

    op.create_table(
        "campaigns",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("project_id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("mode", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("objective", sa.Text(), nullable=False),
        sa.Column("target_market", sa.String(length=32), nullable=False),
        sa.Column("target_platform", sa.String(length=64), nullable=False),
        sa.Column("aspect_ratio", sa.String(length=16), nullable=False),
        sa.Column("budget_amount", sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column("currency", sa.String(length=8), nullable=False),
        sa.Column("target_launch_date", sa.Date(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "mode IN ('growth_reel', 'brand_promotion')",
            name="ck_campaigns_mode",
        ),
        sa.CheckConstraint(
            "status IN ('draft', 'briefing', 'in_production', 'review', 'approved', 'scheduled', 'completed', 'archived')",
            name="ck_campaigns_status",
        ),
        sa.CheckConstraint(
            "aspect_ratio IN ('9:16', '16:9', '1:1', '4:5')",
            name="ck_campaigns_aspect_ratio",
        ),
        sa.CheckConstraint(
            "budget_amount IS NULL OR budget_amount >= 0",
            name="ck_campaigns_budget_non_negative",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_campaigns_mode", "campaigns", ["mode"], unique=False)
    op.create_index("ix_campaigns_mode_status", "campaigns", ["mode", "status"], unique=False)
    op.create_index("ix_campaigns_name", "campaigns", ["name"], unique=False)
    op.create_index("ix_campaigns_project_id", "campaigns", ["project_id"], unique=False)
    op.create_index("ix_campaigns_status", "campaigns", ["status"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_campaigns_status", table_name="campaigns")
    op.drop_index("ix_campaigns_project_id", table_name="campaigns")
    op.drop_index("ix_campaigns_name", table_name="campaigns")
    op.drop_index("ix_campaigns_mode_status", table_name="campaigns")
    op.drop_index("ix_campaigns_mode", table_name="campaigns")
    op.drop_table("campaigns")

    op.drop_index("ix_projects_title", table_name="projects")
    op.drop_index("ix_projects_status_created", table_name="projects")
    op.drop_index("ix_projects_status", table_name="projects")
    op.drop_index("ix_projects_owner_id", table_name="projects")
    op.drop_table("projects")

    op.drop_table("app_settings")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
