from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

GrowthReelCategory = Literal[
    "cinematic_storytelling",
    "futuristic_tech",
    "fantasy_scifi",
    "abstract_visual",
    "emotional_storytelling",
    "satisfying_vfx",
    "creative_transformation",
    "surreal_environment",
    "original_entertainment",
    "visual_experiment",
]

ComplianceStatus = Literal["pending", "passed", "flagged", "override_approved"]
HumanReviewStatus = Literal["not_required", "pending_review", "approved", "rejected"]


class StoryboardScene(BaseModel):
    scene_number: int = Field(ge=1, le=60)
    title: str = Field(default="", max_length=160)
    duration_sec: int = Field(default=5, ge=1, le=60)
    visual: str = Field(default="", max_length=2000)
    audio: str = Field(default="", max_length=1000)
    caption: str = Field(default="", max_length=500)


class ComplianceFinding(BaseModel):
    field: str
    rule_group: str
    severity: Literal["block", "review"]
    matched_term: str
    explanation: str


class GrowthReelConceptCreate(BaseModel):
    campaign_id: str = Field(min_length=1, max_length=36)
    title: str = Field(min_length=2, max_length=180)
    category: GrowthReelCategory
    language: str = Field(default="en", min_length=2, max_length=32)
    target_duration_sec: int = Field(default=30, ge=5, le=180)
    hook_text: str = Field(default="", max_length=1000)
    script_body: str = Field(default="", max_length=12000)
    storyboard: list[StoryboardScene] = Field(default_factory=list)
    visual_prompts: list[str] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def _clean_title(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Title must contain at least 2 non-whitespace characters.")
        return cleaned


class GrowthReelConceptUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, min_length=2, max_length=180)
    category: GrowthReelCategory | None = None
    language: str | None = Field(default=None, min_length=2, max_length=32)
    target_duration_sec: int | None = Field(default=None, ge=5, le=180)
    hook_text: str | None = Field(default=None, max_length=1000)
    script_body: str | None = Field(default=None, max_length=12000)
    storyboard: list[StoryboardScene] | None = None
    visual_prompts: list[str] | None = None

    @field_validator(
        "title",
        "category",
        "language",
        "target_duration_sec",
        "hook_text",
        "script_body",
        "storyboard",
        "visual_prompts",
    )
    @classmethod
    def _reject_null(cls, v: Any) -> Any:
        if v is None:
            raise ValueError("Field cannot be null.")
        return v


class GrowthReelReviewRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    notes: str = Field(min_length=5, max_length=2000)
    reviewer_name: str = Field(default="studio_reviewer", min_length=2, max_length=120)


class GrowthReelConceptResponse(BaseModel):
    id: str
    campaign_id: str
    campaign_name: str = ""
    title: str
    category: GrowthReelCategory
    language: str
    target_duration_sec: int
    hook_text: str
    script_body: str
    storyboard: list[dict[str, Any]]
    visual_prompts: list[str]
    compliance_status: ComplianceStatus
    compliance_findings: list[ComplianceFinding]
    human_review_status: HumanReviewStatus
    human_review_notes: str
    reviewed_by: str | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
