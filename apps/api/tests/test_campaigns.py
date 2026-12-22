def test_campaigns_strict_mode_and_crud(client):
    proj = client.post(
        "/api/v1/projects",
        json={"title": "Studio Production Slate", "market": "global", "status": "active"},
    ).json()

    # Invalid mode rejected
    bad_mode = client.post(
        "/api/v1/campaigns",
        json={"project_id": proj["id"], "name": "Bad Mode", "mode": "hybrid_ad"},
    )
    assert bad_mode.status_code == 422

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

    # Attempt to switch mode via PATCH is ignored (mode remains immutable)
    patched = client.patch(
        f"/api/v1/campaigns/{g.json()['id']}",
        json={"mode": "brand_promotion", "status": "completed"},
    )
    assert patched.status_code == 200
    assert patched.json()["mode"] == "growth_reel"
    assert patched.json()["status"] == "completed"

    # Negative budget rejected
    neg = client.patch(
        f"/api/v1/campaigns/{b.json()['id']}",
        json={"budget_amount": "-100"},
    )
    assert neg.status_code == 422
