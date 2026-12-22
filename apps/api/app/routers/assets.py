from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import studio_auth_guard
from app.models.brand_promotion import BrandAsset, BrandProduct
from app.models.user import User
from app.schemas.brand_promotion import (
    AssetType,
    BrandAssetResponse,
    BrandAssetUpdate,
    BrandProductCreate,
    BrandProductResponse,
    BrandProductUpdate,
    PermissionStatus,
)
from app.services.audit import record_audit_event
from app.services.uploads import save_validated_brand_asset

router = APIRouter(tags=["brand-assets"])


def _serialize_product(p: BrandProduct, asset_count: int) -> BrandProductResponse:
    return BrandProductResponse(
        id=p.id,
        name=p.name,
        brand_name=p.brand_name,
        category=p.category,
        description=p.description,
        verified_specs=json.loads(p.verified_specs_json or "[]"),
        client_claims=json.loads(p.client_claims_json or "[]"),
        permission_status=p.permission_status,  # type: ignore[arg-type]
        licensing_notes=p.licensing_notes,
        owner_scope=p.owner_scope,
        asset_count=asset_count,
        created_at=p.created_at,
        updated_at=p.updated_at,
    )


def _serialize_asset(a: BrandAsset, product_name: str = "") -> BrandAssetResponse:
    return BrandAssetResponse(
        id=a.id,
        product_id=a.product_id,
        product_name=product_name,
        asset_type=a.asset_type,  # type: ignore[arg-type]
        title=a.title,
        file_name=a.file_name,
        mime_type=a.mime_type,
        file_size_bytes=a.file_size_bytes,
        sha256_hash=a.sha256_hash,
        permission_status=a.permission_status,  # type: ignore[arg-type]
        licensing_info=a.licensing_info,
        usage_scope=a.usage_scope,
        version=a.version,
        created_at=a.created_at,
        updated_at=a.updated_at,
    )


# --- Products ---

@router.get("/products", response_model=list[BrandProductResponse])
def list_products(
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> list[BrandProductResponse]:
    counts_subq = (
        select(BrandAsset.product_id, func.count(BrandAsset.id).label("cnt"))
        .where(BrandAsset.product_id.is_not(None))
        .group_by(BrandAsset.product_id)
        .subquery()
    )
    rows = db.execute(
        select(BrandProduct, func.coalesce(counts_subq.c.cnt, 0))
        .outerjoin(counts_subq, BrandProduct.id == counts_subq.c.product_id)
        .order_by(BrandProduct.updated_at.desc())
    ).all()
    return [_serialize_product(p, int(cnt)) for p, cnt in rows]


@router.post("/products", response_model=BrandProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: BrandProductCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> BrandProductResponse:
    product = BrandProduct(
        name=payload.name.strip(),
        brand_name=payload.brand_name.strip(),
        category=payload.category.strip(),
        description=payload.description.strip(),
        verified_specs_json=json.dumps([s.strip() for s in payload.verified_specs if s.strip()]),
        client_claims_json=json.dumps([c.strip() for c in payload.client_claims if c.strip()]),
        permission_status=payload.permission_status,
        licensing_notes=payload.licensing_notes.strip(),
        owner_scope=payload.owner_scope.strip(),
    )
    db.add(product)
    db.flush()
    record_audit_event(
        db,
        event_type="brand_product_created",
        entity_type="brand_product",
        entity_id=product.id,
        actor=user.email if user else "studio",
        details={"brand_name": product.brand_name, "permission_status": product.permission_status},
    )
    db.commit()
    db.refresh(product)
    return _serialize_product(product, 0)


@router.patch("/products/{product_id}", response_model=BrandProductResponse)
def update_product(
    product_id: str,
    payload: BrandProductUpdate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> BrandProductResponse:
    product = db.get(BrandProduct, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    data = payload.model_dump(exclude_unset=True)
    if "verified_specs" in data and data["verified_specs"] is not None:
        product.verified_specs_json = json.dumps([s.strip() for s in data.pop("verified_specs") if s.strip()])
    if "client_claims" in data and data["client_claims"] is not None:
        product.client_claims_json = json.dumps([c.strip() for c in data.pop("client_claims") if c.strip()])
    for k, v in data.items():
        if v is not None:
            setattr(product, k, v.strip() if isinstance(v, str) else v)
    db.add(product)
    db.commit()
    db.refresh(product)
    cnt = db.scalar(select(func.count(BrandAsset.id)).where(BrandAsset.product_id == product.id)) or 0
    return _serialize_product(product, int(cnt))


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    product = db.get(BrandProduct, product_id)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    db.delete(product)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Brand Assets (Real File Uploads) ---

@router.get("/brand-assets", response_model=list[BrandAssetResponse])
def list_brand_assets(
    product_id: str | None = Query(default=None),
    asset_type: AssetType | None = Query(default=None),
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> list[BrandAssetResponse]:
    stmt = select(BrandAsset, BrandProduct.name).outerjoin(
        BrandProduct, BrandAsset.product_id == BrandProduct.id
    )
    if product_id:
        stmt = stmt.where(BrandAsset.product_id == product_id)
    if asset_type:
        stmt = stmt.where(BrandAsset.asset_type == asset_type)
    stmt = stmt.order_by(BrandAsset.updated_at.desc())
    rows = db.execute(stmt).all()
    return [_serialize_asset(a, pname or "") for a, pname in rows]


@router.post("/brand-assets/upload", response_model=BrandAssetResponse, status_code=status.HTTP_201_CREATED)
async def upload_brand_asset(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=2, max_length=180),
    asset_type: AssetType = Form(...),
    permission_status: PermissionStatus = Form("pending"),
    product_id: str = Form(""),
    licensing_info: str = Form(""),
    usage_scope: str = Form("campaign_only"),
    db: Session = Depends(get_db),
    user: User | None = Depends(studio_auth_guard),
) -> BrandAssetResponse:
    linked_product: BrandProduct | None = None
    if product_id.strip():
        linked_product = db.get(BrandProduct, product_id.strip())
        if linked_product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Linked product not found.",
            )

    cfg = get_settings()
    stored = await save_validated_brand_asset(file, cfg.media_storage_dir)

    asset = BrandAsset(
        product_id=linked_product.id if linked_product else None,
        asset_type=asset_type,
        title=title.strip(),
        file_name=str(stored["file_name"]),
        stored_path=str(stored["stored_path"]),
        mime_type=str(stored["mime_type"]),
        file_size_bytes=int(stored["file_size_bytes"]),  # type: ignore[arg-type]
        sha256_hash=str(stored["sha256_hash"]),
        permission_status=permission_status,
        licensing_info=licensing_info.strip(),
        usage_scope=usage_scope.strip() or "campaign_only",
        version=1,
    )
    db.add(asset)
    db.flush()
    record_audit_event(
        db,
        event_type="brand_asset_uploaded",
        entity_type="brand_asset",
        entity_id=asset.id,
        actor=user.email if user else "studio",
        details={"asset_type": asset_type, "sha256": asset.sha256_hash, "bytes": asset.file_size_bytes},
    )
    db.commit()
    db.refresh(asset)
    return _serialize_asset(asset, linked_product.name if linked_product else "")


@router.get("/brand-assets/{asset_id}/file")
def download_brand_asset_file(
    asset_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
):
    asset = db.get(BrandAsset, asset_id)
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    storage_root = Path(get_settings().media_storage_dir).resolve()
    full_path = (storage_root / asset.stored_path).resolve()
    if storage_root not in full_path.parents or not full_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored asset file missing.")
    return FileResponse(
        path=str(full_path),
        media_type=asset.mime_type,
        filename=asset.file_name,
    )


@router.patch("/brand-assets/{asset_id}", response_model=BrandAssetResponse)
def update_brand_asset(
    asset_id: str,
    payload: BrandAssetUpdate,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> BrandAssetResponse:
    asset = db.get(BrandAsset, asset_id)
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if v is not None:
            setattr(asset, k, v.strip() if isinstance(v, str) else v)
    db.add(asset)
    db.commit()
    db.refresh(asset)
    prod = db.get(BrandProduct, asset.product_id) if asset.product_id else None
    return _serialize_asset(asset, prod.name if prod else "")


@router.delete("/brand-assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_brand_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    _user: User | None = Depends(studio_auth_guard),
) -> Response:
    asset = db.get(BrandAsset, asset_id)
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    storage_root = Path(get_settings().media_storage_dir).resolve()
    full_path = (storage_root / asset.stored_path).resolve()
    if storage_root in full_path.parents and full_path.exists():
        try:
            full_path.unlink()
        except OSError:
            pass
    db.delete(asset)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
