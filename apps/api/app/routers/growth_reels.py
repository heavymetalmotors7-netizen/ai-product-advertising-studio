from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.base import utc_now
from app.models.brand_promotion import BrandProduct
from app.models.campaign import Campaign
from app.models.growth_reel import GrowthReelConcept
from app.models.user import User
from app.schemas.growth_reel import (
    GrowthReelConceptCreate,
    GrowthReelConceptResponse,
    GrowthReelConceptUpdate,
    GrowthReelReviewRequest,
)
from app.services.audit import record_audit_event
from app.services.compliance import validate_growth_reel_content

router = APIRouter(prefix="/growth-reels", tags=["growth-reels"])


def _get_registered_brand_terms(db: Session) -> list[str]:
    rows = db.execute(select(BrandProduct.brand_name, BrandProduct.name)).all()
    terms: list[str] = []
    for brand_name, prod_name in rows:
        if brand_name:
            terms.append(brand_name)
        if prod_name:
            terms.append(prod_name)
    return list({t.strip() for t in terms if len(t.strip()) >= 3})


def _serialize(concept: GrowthReelConcept, campaign_name: str) -> GrowthReelConceptResponse:
    return GrowthReelConceptResponse(
        id=concept.id,
        campaign_id=concept.campaign_id,
        campaign_name=campaign_name,
        title=concept.title,
        category=concept.category,  # type: ignore[arg-type]
        language=concept.language,
        target_duration_sec=concept.target_duration_sec,
        hook_text=concept.hook_text,
        script_body=concept.script_body,
        storyboard=json.loads(concept.storyboard_json or "[]"),
        visual_prompts=json.loads(concept.visual_prompts_json or "[]"),
        compliance_status=concept.compliance_status,  # type: ignore[arg-type]
        compliance_findings=json.loads(concept.compliance_findings_json or "[]"),
        human_review_status=concept.human_review_status,  # type: ignore[arg-type]
        human_review_notes=concept.human_review_notes,
        reviewed_by=concept.reviewed_by,
        reviewed_at=concept.reviewed_at,
        created_at=concept.created_at,
        updated_at=concept.updated_at,
    )


def _assert_growth_reel_campaign(db: Session, campaign_id: str, actor: str) -> Campaign:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")
    if campaign.mode != "growth_reel":
        record_audit_event(
            db,
            event_type="mode_isolation_violation",
            entity_type="campaign",
            entity_id=campaign.id,
            actor=actor,
            details={"attempted_studio": "growth_reels", "actual_mode": campaign.mode},
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mode isolation error: Growth Reel concepts can only belong to growth_reel campaigns.",
        )
    return campaign


@router.get("", response_model=list[GrowthReelConceptResponse])
def list_growth_reels(
    campaign_id: str | None = Query(default=None),
    compliance_status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> list[GrowthReelConceptResponse]:
    stmt = select(GrowthReelConcept, Campaign.name).join(
        Campaign, GrowthReelConcept.campaign_id == Campaign.id
    )
    if campaign_id:
        stmt = stmt.where(GrowthReelConcept.campaign_id == campaign_id)
    if compliance_status:
        stmt = stmt.where(GrowthReelConcept.compliance_status == compliance_status)
    stmt = stmt.order_by(GrowthReelConcept.updated_at.desc())

    rows = db.execute(stmt).all()
    return [_serialize(c, name) for c, name in rows]


@router.post("", response_model=GrowthReelConceptResponse, status_code=status.HTTP_201_CREATED)
def create_growth_reel(
    payload: GrowthReelConceptCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> GrowthReelConceptResponse:
    actor = user.email if user else "studio"
    campaign = _assert_growth_reel_campaign(db, payload.campaign_id, actor)

    storyboard_dicts: list[dict[str, Any]] = [s.model_dump() for s in payload.storyboard]
    brand_terms = _get_registered_brand_terms(db)
    comp_status, review_status, findings = validate_growth_reel_content(
        title=payload.title,
        hook_text=payload.hook_text,
        script_body=payload.script_body,
        storyboard=storyboard_dicts,
        visual_prompts=payload.visual_prompts,
        registered_brand_terms=brand_terms,
    )

    concept = GrowthReelConcept(
        campaign_id=payload.campaign_id,
        title=payload.title.strip(),
        category=payload.category,
        language=payload.language.strip(),
        target_duration_sec=payload.target_duration_sec,
        hook_text=payload.hook_text.strip(),
        script_body=payload.script_body.strip(),
        storyboard_json=json.dumps(storyboard_dicts),
        visual_prompts_json=json.dumps([p.strip() for p in payload.visual_prompts if p.strip()]),
        compliance_status=comp_status,
        compliance_findings_json=json.dumps(findings),
        human_review_status=review_status,
    )
    db.add(concept)
    db.flush()

    record_audit_event(
        db,
        event_type="growth_reel_created",
        entity_type="growth_reel_concept",
        entity_id=concept.id,
        actor=actor,
        details={"compliance_status": comp_status, "findings_count": len(findings)},
    )
    db.commit()
    db.refresh(concept)
    return _serialize(concept, campaign.name)


@router.get("/{concept_id}", response_model=GrowthReelConceptResponse)
def get_growth_reel(
    concept_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> GrowthReelConceptResponse:
    row = db.execute(
        select(GrowthReelConcept, Campaign.name)
        .join(Campaign, GrowthReelConcept.campaign_id == Campaign.id)
        .where(GrowthReelConcept.id == concept_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")
    return _serialize(row[0], row[1])


@router.patch("/{concept_id}", response_model=GrowthReelConceptResponse)
def update_growth_reel(
    concept_id: str,
    payload: GrowthReelConceptUpdate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> GrowthReelConceptResponse:
    concept = db.get(GrowthReelConcept, concept_id)
    if concept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "storyboard" in update_data:
        concept.storyboard_json = json.dumps(update_data.pop("storyboard"))
    if "visual_prompts" in update_data:
        concept.visual_prompts_json = json.dumps(
            [p.strip() for p in update_data.pop("visual_prompts") if p.strip()]
        )
    for field, value in update_data.items():
        setattr(concept, field, value.strip() if isinstance(value, str) else value)

    # Re-run mandatory compliance validation on every edit.
    comp_status, review_status, findings = validate_growth_reel_content(
        title=concept.title,
        hook_text=concept.hook_text,
        script_body=concept.script_body,
        storyboard=json.loads(concept.storyboard_json or "[]"),
        visual_prompts=json.loads(concept.visual_prompts_json or "[]"),
        registered_brand_terms=_get_registered_brand_terms(db),
    )
    concept.compliance_status = comp_status
    concept.compliance_findings_json = json.dumps(findings)
    concept.human_review_status = review_status
    concept.reviewed_by = None
    concept.reviewed_at = None

    db.add(concept)
    record_audit_event(
        db,
        event_type="growth_reel_updated",
        entity_type="growth_reel_concept",
        entity_id=concept.id,
        actor=user.email if user else "studio",
        details={"compliance_status": comp_status, "findings_count": len(findings)},
    )
    db.commit()
    db.refresh(concept)
    campaign = db.get(Campaign, concept.campaign_id)
    return _serialize(concept, campaign.name if campaign else "")


@router.post("/{concept_id}/review", response_model=GrowthReelConceptResponse)
def review_growth_reel(
    concept_id: str,
    payload: GrowthReelReviewRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> GrowthReelConceptResponse:
    concept = db.get(GrowthReelConcept, concept_id)
    if concept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")

    actor = user.email if user else payload.reviewer_name.strip()
    concept.human_review_status = payload.decision
    concept.human_review_notes = payload.notes.strip()
    concept.reviewed_by = actor
    concept.reviewed_at = utc_now()
    if payload.decision == "approved" and concept.compliance_status == "flagged":
        concept.compliance_status = "override_approved"
    elif payload.decision == "rejected":
        concept.compliance_status = "flagged"

    db.add(concept)
    record_audit_event(
        db,
        event_type="growth_reel_human_review",
        entity_type="growth_reel_concept",
        entity_id=concept.id,
        actor=actor,
        details={
            "decision": payload.decision,
            "compliance_status": concept.compliance_status,
            "notes": payload.notes.strip(),
        },
    )
    db.commit()
    db.refresh(concept)
    campaign = db.get(Campaign, concept.campaign_id)
    return _serialize(concept, campaign.name if campaign else "")


@router.delete("/{concept_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_growth_reel(
    concept_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    concept = db.get(GrowthReelConcept, concept_id)
    if concept is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Concept not found.")
    db.delete(concept)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
