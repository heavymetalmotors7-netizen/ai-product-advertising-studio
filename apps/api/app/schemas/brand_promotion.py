from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

PermissionStatus = Literal["pending", "authorized", "restricted", "revoked"]
AssetType = Literal[
    "product_image",
    "transparent_product",
    "brand_logo",
    "packaging_reference",
    "product_video",
    "client_asset",
]
ApprovalStatus = Literal[
    "draft",
    "submitted_for_review",
    "changes_requested",
    "approved",
    "rejected",
]
ApprovalAction = Literal["submit", "request_changes", "approve", "reject"]


class BrandProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    brand_name: str = Field(min_length=2, max_length=160)
    category: str = Field(default="General", min_length=2, max_length=100)
    description: str = Field(default="", max_length=4000)
    verified_specs: list[str] = Field(default_factory=list)
    client_claims: list[str] = Field(default_factory=list)
    permission_status: PermissionStatus = "pending"
    licensing_notes: str = Field(default="", max_length=2000)
    owner_scope: str = Field(default="studio", max_length=160)

    @field_validator("name", "brand_name")
    @classmethod
    def _clean(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters.")
        return cleaned


class BrandProductUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=160)
    brand_name: str | None = Field(default=None, min_length=2, max_length=160)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=4000)
    verified_specs: list[str] | None = None
    client_claims: list[str] | None = None
    permission_status: PermissionStatus | None = None
    licensing_notes: str | None = Field(default=None, max_length=2000)
    owner_scope: str | None = Field(default=None, max_length=160)


class BrandProductResponse(BaseModel):
    id: str
    name: str
    brand_name: str
    category: str
    description: str
    verified_specs: list[str]
    client_claims: list[str]
    permission_status: PermissionStatus
    licensing_notes: str
    owner_scope: str
    asset_count: int = 0
    created_at: datetime
    updated_at: datetime


class BrandAssetResponse(BaseModel):
    id: str
    product_id: str | None = None
    product_name: str = ""
    asset_type: AssetType
    title: str
    file_name: str
    mime_type: str
    file_size_bytes: int
    sha256_hash: str
    permission_status: PermissionStatus
    licensing_info: str
    usage_scope: str
    version: int
    created_at: datetime
    updated_at: datetime


class BrandAssetUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=2, max_length=180)
    permission_status: PermissionStatus | None = None
    licensing_info: str | None = Field(default=None, max_length=2000)
    usage_scope: str | None = Field(default=None, max_length=255)


class BrandBriefCreate(BaseModel):
    campaign_id: str = Field(min_length=1, max_length=36)
    product_id: str | None = Field(default=None, max_length=36)
    exact_product_name: str = Field(min_length=2, max_length=180)
    brand_name: str = Field(min_length=2, max_length=160)
    product_category: str = Field(default="General", min_length=2, max_length=100)
    objective: str = Field(default="", max_length=4000)
    target_audience: str = Field(default="", max_length=300)
    market: Literal["india", "international", "global"] = "india"
    language: str = Field(default="en", min_length=2, max_length=32)
    selected_features: list[str] = Field(default_factory=list)
    client_claims: list[str] = Field(default_factory=list)
    concept_summary: str = Field(default="", max_length=4000)
    script_body: str = Field(default="", max_length=12000)
    storyboard: list[dict[str, Any]] = Field(default_factory=list)
    cta_text: str = Field(default="", max_length=200)
    destination_url: str = Field(default="", max_length=500)
    disclosure_required: bool = True
    disclosure_text: str = Field(
        default="Paid partnership / Sponsored advertisement", max_length=300
    )

    @field_validator("destination_url")
    @classmethod
    def _validate_url(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned and not cleaned.startswith(("https://", "http://")):
            raise ValueError("Destination URL must start with https:// or http://.")
        return cleaned


class BrandBriefUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str | None = Field(default=None, max_length=36)
    exact_product_name: str | None = Field(default=None, min_length=2, max_length=180)
    brand_name: str | None = Field(default=None, min_length=2, max_length=160)
    product_category: str | None = Field(default=None, min_length=2, max_length=100)
    objective: str | None = Field(default=None, max_length=4000)
    target_audience: str | None = Field(default=None, max_length=300)
    market: Literal["india", "international", "global"] | None = None
    language: str | None = Field(default=None, min_length=2, max_length=32)
    selected_features: list[str] | None = None
    client_claims: list[str] | None = None
    concept_summary: str | None = Field(default=None, max_length=4000)
    script_body: str | None = Field(default=None, max_length=12000)
    storyboard: list[dict[str, Any]] | None = None
    cta_text: str | None = Field(default=None, max_length=200)
    destination_url: str | None = Field(default=None, max_length=500)
    disclosure_required: bool | None = None
    disclosure_text: str | None = Field(default=None, max_length=300)
    revision_notes: str = Field(default="", max_length=1000)

    @field_validator("destination_url")
    @classmethod
    def _validate_url(cls, v: str | None) -> str | None:
        if v is None:
            return v
        cleaned = v.strip()
        if cleaned and not cleaned.startswith(("https://", "http://")):
            raise ValueError("Destination URL must start with https:// or http://.")
        return cleaned


class BrandApprovalRequest(BaseModel):
    action: ApprovalAction
    actor_name: str = Field(default="client_reviewer", min_length=2, max_length=120)
    notes: str = Field(default="", max_length=2000)


class BrandRevisionResponse(BaseModel):
    id: str
    revision_number: int
    action: str
    actor_name: str
    notes: str
    created_at: datetime


class BrandBriefResponse(BaseModel):
    id: str
    campaign_id: str
    campaign_name: str = ""
    product_id: str | None = None
    exact_product_name: str
    brand_name: str
    product_category: str
    objective: str
    target_audience: str
    market: str
    language: str
    selected_features: list[str]
    client_claims: list[str]
    concept_summary: str
    script_body: str
    storyboard: list[dict[str, Any]]
    cta_text: str
    destination_url: str
    disclosure_required: bool
    disclosure_text: str
    approval_status: ApprovalStatus
    revision_number: int
    approved_by: str | None = None
    approved_at: datetime | None = None
    revisions: list[BrandRevisionResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
