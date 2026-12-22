from __future__ import annotations

import io
from pathlib import Path

from app.core.config import get_settings


def _create_project_and_campaigns(client):
    proj = client.post(
        "/api/v1/projects",
        json={"title": "Phase 2 Studio Slate", "market": "india", "status": "active"},
    ).json()
    growth_camp = client.post(
        "/api/v1/campaigns",
        json={"project_id": proj["id"], "name": "Viral Sci-Fi Series", "mode": "growth_reel"},
    ).json()
    brand_camp = client.post(
        "/api/v1/campaigns",
        json={"project_id": proj["id"], "name": "Client Launch Ad", "mode": "brand_promotion"},
    ).json()
    return proj, growth_camp, brand_camp


def test_growth_reel_compliance_and_cross_mode_isolation(client):
    _proj, growth_camp, brand_camp = _create_project_and_campaigns(client)

    # Register a commercial product in Brand Promotion library
    client.post(
        "/api/v1/products",
        json={
            "name": "ApexX Ultra Watch",
            "brand_name": "ChronosLab",
            "category": "Wearables",
            "verified_specs": ["Titanium frame"],
            "client_claims": ["Longest battery in class"],
            "permission_status": "authorized",
        },
    )

    # Clean Growth Reel passes compliance
    clean = client.post(
        "/api/v1/growth-reels",
        json={
            "campaign_id": growth_camp["id"],
            "title": "Rain Drops Frozen Above Glass Bridge",
            "category": "cinematic_storytelling",
            "hook_text": "Watch what happens when gravity pauses for three seconds.",
            "script_body": "A quiet street suspended in amber mist and reflection.",
            "visual_prompts": ["Slow-motion amber raindrop reflecting twilight sky"],
        },
    )
    assert clean.status_code == 201
    assert clean.json()["compliance_status"] == "passed"
    assert clean.json()["compliance_findings"] == []

    # Violating Growth Reel (registered brand + price + CTA + URL) gets flagged
    flagged = client.post(
        "/api/v1/growth-reels",
        json={
            "campaign_id": growth_camp["id"],
            "title": "Check out ChronosLab deal",
            "category": "futuristic_tech",
            "hook_text": "Only ₹4999 today — buy now!",
            "script_body": "Visit https://example.com/shop for the ApexX Ultra Watch.",
        },
    )
    assert flagged.status_code == 201
    fdata = flagged.json()
    assert fdata["compliance_status"] == "flagged"
    assert fdata["human_review_status"] == "pending_review"
    rule_groups = {f["rule_group"] for f in fdata["compliance_findings"]}
    assert "shopping_or_url" in rule_groups
    assert "pricing_or_promo" in rule_groups
    assert "sales_cta" in rule_groups
    assert "registered_brand_leak" in rule_groups

    # Human review override recorded in audit log
    rev = client.post(
        f"/api/v1/growth-reels/{fdata['id']}/review",
        json={"decision": "approved", "notes": "Reviewed and cleared for internal concept test."},
    )
    assert rev.status_code == 200
    assert rev.json()["compliance_status"] == "override_approved"

    # Cross-mode isolation: Growth Reel rejected on brand_promotion campaign
    bad_mode = client.post(
        "/api/v1/growth-reels",
        json={
            "campaign_id": brand_camp["id"],
            "title": "Illegal Mode Mix",
            "category": "abstract_visual",
        },
    )
    assert bad_mode.status_code == 400

    # Audit log contains violation entry
    logs = client.get("/api/v1/audit-logs").json()
    assert any(l["event_type"] == "mode_isolation_violation" for l in logs)


def test_brand_promotion_approval_workflow_and_isolation(client):
    _proj, growth_camp, brand_camp = _create_project_and_campaigns(client)

    revoked_prod = client.post(
        "/api/v1/products",
        json={
            "name": "Revoked Serum",
            "brand_name": "OldBrand",
            "permission_status": "revoked",
        },
    ).json()

    # Cross-mode isolation: Brand brief rejected on growth_reel campaign
    bad_brief = client.post(
        "/api/v1/brand-promotion/briefs",
        json={
            "campaign_id": growth_camp["id"],
            "exact_product_name": "Test Item",
            "brand_name": "TestBrand",
        },
    )
    assert bad_brief.status_code == 400

    # Revoked product cannot be attached
    revoked_attach = client.post(
        "/api/v1/brand-promotion/briefs",
        json={
            "campaign_id": brand_camp["id"],
            "product_id": revoked_prod["id"],
            "exact_product_name": "Revoked Serum",
            "brand_name": "OldBrand",
        },
    )
    assert revoked_attach.status_code == 400

    # Valid brief workflow
    brief = client.post(
        "/api/v1/brand-promotion/briefs",
        json={
            "campaign_id": brand_camp["id"],
            "exact_product_name": "Solaris EV Bike",
            "brand_name": "VoltRide",
            "selected_features": ["120 km certified range"],
            "client_claims": ["Best city commuter"],
            "cta_text": "Book a test ride",
            "destination_url": "https://example.com/solaris",
        },
    )
    assert brief.status_code == 201
    bid = brief.json()["id"]
    assert brief.json()["approval_status"] == "draft"

    # Cannot approve directly from draft
    premature = client.post(
        f"/api/v1/brand-promotion/briefs/{bid}/approval",
        json={"action": "approve"},
    )
    assert premature.status_code == 400

    # Submit -> Approve
    sub = client.post(
        f"/api/v1/brand-promotion/briefs/{bid}/approval",
        json={"action": "submit", "notes": "Ready for client sign-off"},
    )
    assert sub.status_code == 200
    assert sub.json()["approval_status"] == "submitted_for_review"

    app_res = client.post(
        f"/api/v1/brand-promotion/briefs/{bid}/approval",
        json={"action": "approve", "actor_name": "Client VP", "notes": "Approved for shoot"},
    )
    assert app_res.status_code == 200
    assert app_res.json()["approval_status"] == "approved"
    assert len(app_res.json()["revisions"]) == 3

    # Editing an approved brief invalidates approval until re-reviewed
    edited = client.patch(
        f"/api/v1/brand-promotion/briefs/{bid}",
        json={"cta_text": "Schedule your ride today", "revision_notes": "Updated CTA copy"},
    )
    assert edited.status_code == 200
    assert edited.json()["approval_status"] == "draft"
    assert edited.json()["revision_number"] == 2


def test_brand_asset_upload_validation(client, tmp_path, monkeypatch):
    monkeypatch.setenv("MEDIA_STORAGE_DIR", str(tmp_path))
    get_settings.cache_clear()
    try:
        # Reject spoofed PNG (invalid magic bytes)
        spoof = client.post(
            "/api/v1/brand-assets/upload",
            data={"title": "Spoofed Logo", "asset_type": "brand_logo", "permission_status": "pending"},
            files={"file": ("fake.png", io.BytesIO(b"not a real png"), "image/png")},
        )
        assert spoof.status_code == 400

        # Accept valid minimal PNG header
        valid_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        ok = client.post(
            "/api/v1/brand-assets/upload",
            data={"title": "Authorized Logo", "asset_type": "brand_logo", "permission_status": "authorized"},
            files={"file": ("logo.png", io.BytesIO(valid_png), "image/png")},
        )
        assert ok.status_code == 201
        asset = ok.json()
        assert len(asset["sha256_hash"]) == 64

        # Download matches uploaded bytes
        dl = client.get(f"/api/v1/brand-assets/{asset['id']}/file")
        assert dl.status_code == 200
        assert dl.content == valid_png

        # Delete removes file and record
        assert client.delete(f"/api/v1/brand-assets/{asset['id']}").status_code == 204
        assert list(Path(tmp_path / "brand_assets").glob("*")) == []
    finally:
        get_settings.cache_clear()
