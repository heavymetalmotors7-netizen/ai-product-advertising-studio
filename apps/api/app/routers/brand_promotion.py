from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.base import utc_now
from app.models.brand_promotion import (
    BrandProduct,
    BrandPromotionBrief,
    BrandPromotionRevision,
)
from app.models.campaign import Campaign
from app.models.user import User
from app.schemas.brand_promotion import (
    BrandApprovalRequest,
    BrandBriefCreate,
    BrandBriefResponse,
    BrandBriefUpdate,
    BrandRevisionResponse,
)
from app.services.audit import record_audit_event

router = APIRouter(prefix="/brand-promotion", tags=["brand-promotion"])


def _snapshot(brief: BrandPromotionBrief) -> dict:
    return {
        "exact_product_name": brief.exact_product_name,
        "brand_name": brief.brand_name,
        "approval_status": brief.approval_status,
        "cta_text": brief.cta_text,
        "destination_url": brief.destination_url,
        "selected_features": json.loads(brief.selected_features_json or "[]"),
        "client_claims": json.loads(brief.client_claims_json or "[]"),
    }


def _serialize(brief: BrandPromotionBrief, campaign_name: str) -> BrandBriefResponse:
    return BrandBriefResponse(
        id=brief.id,
        campaign_id=brief.campaign_id,
        campaign_name=campaign_name,
        product_id=brief.product_id,
        exact_product_name=brief.exact_product_name,
        brand_name=brief.brand_name,
        product_category=brief.product_category,
        objective=brief.objective,
        target_audience=brief.target_audience,
        market=brief.market,
        language=brief.language,
        selected_features=json.loads(brief.selected_features_json or "[]"),
        client_claims=json.loads(brief.client_claims_json or "[]"),
        concept_summary=brief.concept_summary,
        script_body=brief.script_body,
        storyboard=json.loads(brief.storyboard_json or "[]"),
        cta_text=brief.cta_text,
        destination_url=brief.destination_url,
        disclosure_required=brief.disclosure_required,
        disclosure_text=brief.disclosure_text,
        approval_status=brief.approval_status,  # type: ignore[arg-type]
        revision_number=brief.revision_number,
        approved_by=brief.approved_by,
        approved_at=brief.approved_at,
        revisions=[
            BrandRevisionResponse(
                id=r.id,
                revision_number=r.revision_number,
                action=r.action,
                actor_name=r.actor_name,
                notes=r.notes,
                created_at=r.created_at,
            )
            for r in brief.revisions
        ],
        created_at=brief.created_at,
        updated_at=brief.updated_at,
    )


def _assert_brand_campaign(db: Session, campaign_id: str, actor: str) -> Campaign:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found.")
    if campaign.mode != "brand_promotion":
        record_audit_event(
            db,
            event_type="mode_isolation_violation",
            entity_type="campaign",
            entity_id=campaign.id,
            actor=actor,
            details={"attempted_studio": "brand_promotion", "actual_mode": campaign.mode},
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mode isolation error: Brand Promotion briefs can only belong to brand_promotion campaigns.",
        )
    return campaign


@router.get("/briefs", response_model=list[BrandBriefResponse])
def list_briefs(
    campaign_id: str | None = Query(default=None),
    approval_status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> list[BrandBriefResponse]:
    stmt = select(BrandPromotionBrief, Campaign.name).join(
        Campaign, BrandPromotionBrief.campaign_id == Campaign.id
    )
    if campaign_id:
        stmt = stmt.where(BrandPromotionBrief.campaign_id == campaign_id)
    if approval_status:
        stmt = stmt.where(BrandPromotionBrief.approval_status == approval_status)
    stmt = stmt.order_by(BrandPromotionBrief.updated_at.desc())
    rows = db.execute(stmt).all()
    return [_serialize(b, name) for b, name in rows]


@router.post("/briefs", response_model=BrandBriefResponse, status_code=status.HTTP_201_CREATED)
def create_brief(
    payload: BrandBriefCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> BrandBriefResponse:
    actor = user.email if user else "studio"
    campaign = _assert_brand_campaign(db, payload.campaign_id, actor)

    if payload.product_id:
        product = db.get(BrandProduct, payload.product_id)
        if product is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
        if product.permission_status == "revoked":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot attach a product whose usage permission has been revoked.",
            )

    brief = BrandPromotionBrief(
        campaign_id=payload.campaign_id,
        product_id=payload.product_id,
        exact_product_name=payload.exact_product_name.strip(),
        brand_name=payload.brand_name.strip(),
        product_category=payload.product_category.strip(),
        objective=payload.objective.strip(),
        target_audience=payload.target_audience.strip(),
        market=payload.market,
        language=payload.language.strip(),
        selected_features_json=json.dumps([f.strip() for f in payload.selected_features if f.strip()]),
        client_claims_json=json.dumps([c.strip() for c in payload.client_claims if c.strip()]),
        concept_summary=payload.concept_summary.strip(),
        script_body=payload.script_body.strip(),
        storyboard_json=json.dumps(payload.storyboard),
        cta_text=payload.cta_text.strip(),
        destination_url=payload.destination_url.strip(),
        disclosure_required=payload.disclosure_required,
        disclosure_text=payload.disclosure_text.strip(),
        approval_status="draft",
        revision_number=1,
    )
    db.add(brief)
    db.flush()

    db.add(
        BrandPromotionRevision(
            brief_id=brief.id,
            revision_number=1,
            action="created",
            actor_name=actor,
            notes="Initial commercial brief created.",
            snapshot_json=json.dumps(_snapshot(brief)),
        )
    )
    record_audit_event(
        db,
        event_type="brand_brief_created",
        entity_type="brand_promotion_brief",
        entity_id=brief.id,
        actor=actor,
        details={"brand_name": brief.brand_name, "product_name": brief.exact_product_name},
    )
    db.commit()
    db.refresh(brief)
    return _serialize(brief, campaign.name)


@router.patch("/briefs/{brief_id}", response_model=BrandBriefResponse)
def update_brief(
    brief_id: str,
    payload: BrandBriefUpdate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> BrandBriefResponse:
    brief = db.get(BrandPromotionBrief, brief_id)
    if brief is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brief not found.")

    actor = user.email if user else "studio"
    data = payload.model_dump(exclude_unset=True)
    notes = str(data.pop("revision_notes", "")).strip() or "Brief updated."

    if "product_id" in data and data["product_id"]:
        product = db.get(BrandProduct, data["product_id"])
        if product is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
        if product.permission_status == "revoked":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot attach a product whose usage permission has been revoked.",
            )

    if "selected_features" in data and data["selected_features"] is not None:
        brief.selected_features_json = json.dumps([f.strip() for f in data.pop("selected_features") if f.strip()])
    if "client_claims" in data and data["client_claims"] is not None:
        brief.client_claims_json = json.dumps([c.strip() for c in data.pop("client_claims") if c.strip()])
    if "storyboard" in data and data["storyboard"] is not None:
        brief.storyboard_json = json.dumps(data.pop("storyboard"))

    for field, value in data.items():
        if value is not None or field == "product_id":
            setattr(brief, field, value.strip() if isinstance(value, str) else value)

    # Editing an approved brief invalidates approval until re-reviewed.
    brief.revision_number += 1
    if brief.approval_status == "approved":
        brief.approval_status = "draft"
        brief.approved_by = None
        brief.approved_at = None

    db.add(brief)
    db.add(
        BrandPromotionRevision(
            brief_id=brief.id,
            revision_number=brief.revision_number,
            action="updated",
            actor_name=actor,
            notes=notes,
            snapshot_json=json.dumps(_snapshot(brief)),
        )
    )
    db.commit()
    db.refresh(brief)
    campaign = db.get(Campaign, brief.campaign_id)
    return _serialize(brief, campaign.name if campaign else "")


@router.post("/briefs/{brief_id}/approval", response_model=BrandBriefResponse)
def transition_brief_approval(
    brief_id: str,
    payload: BrandApprovalRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> BrandBriefResponse:
    brief = db.get(BrandPromotionBrief, brief_id)
    if brief is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brief not found.")

    actor = user.email if user else payload.actor_name.strip()
    action = payload.action
    current = brief.approval_status

    if action == "submit":
        if current not in ("draft", "changes_requested", "rejected"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot submit a brief currently in '{current}' state.",
            )
        brief.approval_status = "submitted_for_review"
        rev_action = "submitted"
    elif action == "request_changes":
        if current != "submitted_for_review":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Can only request changes on briefs submitted for review.",
            )
        brief.approval_status = "changes_requested"
        rev_action = "changes_requested"
    elif action == "approve":
        if current != "submitted_for_review":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Brief must be submitted for review before approval.",
            )
        brief.approval_status = "approved"
        brief.approved_by = actor
        brief.approved_at = utc_now()
        rev_action = "approved"
    elif action == "reject":
        if current != "submitted_for_review":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Can only reject briefs submitted for review.",
            )
        brief.approval_status = "rejected"
        rev_action = "rejected"
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported action.")

    db.add(brief)
    db.add(
        BrandPromotionRevision(
            brief_id=brief.id,
            revision_number=brief.revision_number,
            action=rev_action,
            actor_name=actor,
            notes=payload.notes.strip() or f"Workflow action: {rev_action}",
            snapshot_json=json.dumps(_snapshot(brief)),
        )
    )
    record_audit_event(
        db,
        event_type=f"brand_brief_{rev_action}",
        entity_type="brand_promotion_brief",
        entity_id=brief.id,
        actor=actor,
        details={"revision": brief.revision_number, "notes": payload.notes.strip()},
    )
    db.commit()
    db.refresh(brief)
    campaign = db.get(Campaign, brief.campaign_id)
    return _serialize(brief, campaign.name if campaign else "")


@router.delete("/briefs/{brief_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_brief(
    brief_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    brief = db.get(BrandPromotionBrief, brief_id)
    if brief is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Brief not found.")
    db.delete(brief)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
