def test_projects_crud_and_cascade_delete(client):
    # Empty list initially
    res = client.get("/api/v1/projects")
    assert res.status_code == 200
    assert res.json()["total"] == 0

    # Create
    created = client.post(
        "/api/v1/projects",
        json={
            "title": "Festive Season Showcase",
            "description": "Multi-format cinematic ads for India festive launch",
            "market": "india",
            "status": "active",
            "primary_language": "Hindi",
            "tags": "festive,cinema,vertical",
        },
    )
    assert created.status_code == 201
    project = created.json()
    project_id = project["id"]
    assert project["title"] == "Festive Season Showcase"
    assert project["campaign_count"] == 0

    # Add campaign to test count & cascade
    camp = client.post(
        "/api/v1/campaigns",
        json={
            "project_id": project_id,
            "name": "Morning Ritual Concept",
            "mode": "growth_reel",
            "status": "draft",
            "aspect_ratio": "9:16",
        },
    )
    assert camp.status_code == 201
    camp_id = camp.json()["id"]

    # List & search filter
    search = client.get("/api/v1/projects?q=Festive&market=india&status=active")
    assert search.status_code == 200
    assert search.json()["total"] == 1
    assert search.json()["items"][0]["campaign_count"] == 1

    # Blank title and explicit null rejected with 422
    assert client.post("/api/v1/projects", json={"title": "   "}).status_code == 422
    assert client.patch(f"/api/v1/projects/{project_id}", json={"title": None}).status_code == 422

    # Update
    upd = client.patch(f"/api/v1/projects/{project_id}", json={"status": "in_review"})
    assert upd.status_code == 200
    assert upd.json()["status"] == "in_review"

    # Delete cascades campaigns
    deleted = client.delete(f"/api/v1/projects/{project_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/projects/{project_id}").status_code == 404
    assert client.get(f"/api/v1/campaigns/{camp_id}").status_code == 404
