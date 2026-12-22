from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def test_campaigns_strict_mode_and_crud(client, db_session):
    proj = client.post(
        "/api/v1/projects",
        json={"title": "Studio Production Slate", "market": "global", "status": "active"},
    ).json()

    # Invalid mode rejected at API layer
    bad_mode = client.post(
        "/api/v1/campaigns",
        json={"project_id": proj["id"], "name": "Bad Mode", "mode": "hybrid_ad"},
    )
    assert bad_mode.status_code == 422

    # Invalid mode also rejected directly by database CHECK constraint
    try:
        db_session.execute(
            text(
                "INSERT INTO campaigns "
                "(id, project_id, name, mode, status, objective, target_market, target_platform, aspect_ratio, currency, created_at, updated_at) "
                "VALUES ('bad-1', :pid, 'Direct SQL Bypass', 'hybrid_ad', 'draft', '', 'india', 'multi_platform', '9:16', 'INR', '2026-01-01', '2026-01-01')"
            ),
            {"pid": proj["id"]},
        )
        db_session.commit()
        raise AssertionError("Database CHECK constraint failed to reject invalid campaign mode.")
    except IntegrityError:
        db_session.rollback()

    # Missing project rejected
    missing_proj = client.post(
        "/api/v1/campaigns",
        json={"project_id": "nonexistent-id", "name": "Orphan", "mode": "growth_reel"},
    )
    assert missing_proj.status_code == 404

    # Create one growth_reel and one brand_promotion campaign
    g = client.post(
        "/api/v1/campaigns",
        json={
            "project_id": proj["id"],
            "name": "Street Rain Reflections",
            "mode": "growth_reel",
            "status": "in_production",
            "aspect_ratio": "9:16",
            "target_market": "india",
        },
    )
    assert g.status_code == 201

    b = client.post(
        "/api/v1/campaigns",
        json={
            "project_id": proj["id"],
            "name": "EV Launch Commercial",
            "mode": "brand_promotion",
            "status": "review",
            "aspect_ratio": "16:9",
            "target_market": "international",
            "budget_amount": "250000.00",
            "currency": "INR",
        },
    )
    assert b.status_code == 201

    # Mode filter strictly separates modes
    growth_list = client.get("/api/v1/campaigns?mode=growth_reel").json()
    assert growth_list["total"] == 1
    assert growth_list["items"][0]["name"] == "Street Rain Reflections"

    brand_list = client.get("/api/v1/campaigns?mode=brand_promotion").json()
    assert brand_list["total"] == 1
    assert brand_list["items"][0]["name"] == "EV Launch Commercial"

    # Attempt to switch mode via PATCH is explicitly rejected (422)
    mode_switch = client.patch(
        f"/api/v1/campaigns/{g.json()['id']}",
        json={"mode": "brand_promotion"},
    )
    assert mode_switch.status_code == 422

    # Valid status update succeeds and preserves mode
    patched = client.patch(
        f"/api/v1/campaigns/{g.json()['id']}",
        json={"status": "completed"},
    )
    assert patched.status_code == 200
    assert patched.json()["mode"] == "growth_reel"
    assert patched.json()["status"] == "completed"

    # Explicit null on NOT NULL field rejected cleanly with 422
    null_name = client.patch(
        f"/api/v1/campaigns/{b.json()['id']}",
        json={"name": None},
    )
    assert null_name.status_code == 422

    # Negative budget rejected
    neg = client.patch(
        f"/api/v1/campaigns/{b.json()['id']}",
        json={"budget_amount": "-100"},
    )
    assert neg.status_code == 422
