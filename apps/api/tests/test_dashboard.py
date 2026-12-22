def test_dashboard_stats_reflect_real_db_state(client):
    # Clean DB returns zeros — no fabricated metrics
    empty = client.get("/api/v1/dashboard/stats").json()
    assert empty["data_source"] == "live_database"
    assert empty["total_projects"] == 0
    assert empty["total_campaigns"] == 0
    assert empty["growth_reel_campaigns"] == 0
    assert empty["brand_promotion_campaigns"] == 0
    assert empty["recent_projects"] == []
    assert empty["recent_campaigns"] == []

    proj = client.post(
        "/api/v1/projects",
        json={"title": "Q1 Slate", "market": "india", "status": "active"},
    ).json()

    client.post(
        "/api/v1/campaigns",
        json={
            "project_id": proj["id"],
            "name": "Monsoon Vibes",
            "mode": "growth_reel",
            "status": "in_production",
            "target_market": "india",
        },
    )
    client.post(
        "/api/v1/campaigns",
        json={
            "project_id": proj["id"],
            "name": "Skincare Hero Ad",
            "mode": "brand_promotion",
            "status": "review",
            "target_market": "global",
        },
    )

    stats = client.get("/api/v1/dashboard/stats").json()
    assert stats["total_projects"] == 1
    assert stats["active_projects"] == 1
    assert stats["total_campaigns"] == 2
    assert stats["growth_reel_campaigns"] == 1
    assert stats["brand_promotion_campaigns"] == 1
    assert stats["campaigns_in_production"] == 1
    assert stats["campaigns_in_review"] == 1
    assert len(stats["recent_projects"]) == 1
    assert len(stats["recent_campaigns"]) == 2
    assert len(stats["integrations"]) >= 3


def test_settings_persistence(client):
    initial = client.get("/api/v1/settings")
    assert initial.status_code == 200
    assert initial.json()["default_currency"] == "INR"
    assert initial.json()["strict_mode_separation"] is True

    updated = client.patch(
        "/api/v1/settings",
        json={
            "studio_name": "Apex AI Cinema Studio",
            "default_currency": "USD",
            "default_market": "global",
            "default_aspect_ratio": "16:9",
        },
    )
    assert updated.status_code == 200
    data = updated.json()
    assert data["studio_name"] == "Apex AI Cinema Studio"
    assert data["default_currency"] == "USD"
    assert data["default_market"] == "global"
    assert data["default_aspect_ratio"] == "16:9"

    persisted = client.get("/api/v1/settings").json()
    assert persisted["studio_name"] == "Apex AI Cinema Studio"
