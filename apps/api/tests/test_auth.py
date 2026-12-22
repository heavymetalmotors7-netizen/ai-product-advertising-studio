from app.core.config import get_settings


def test_register_login_and_me(client):
    # First registered user becomes admin
    r1 = client.post(
        "/api/v1/auth/register",
        json={
            "email": "director@studio.in",
            "full_name": "Studio Director",
            "password": "StrongPassword123!",
        },
    )
    assert r1.status_code == 201
    data1 = r1.json()
    assert data1["user"]["role"] == "admin"
    assert data1["access_token"]

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "director@studio.in",
            "full_name": "Duplicate User",
            "password": "StrongPassword123!",
        },
    )
    assert dup.status_code == 409

    # Second registered user becomes producer
    r2 = client.post(
        "/api/v1/auth/register",
        json={
            "email": "editor@studio.in",
            "full_name": "Lead Editor",
            "password": "StrongPassword123!",
        },
    )
    assert r2.status_code == 201
    assert r2.json()["user"]["role"] == "producer"

    # Login succeeds
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "director@studio.in", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "director@studio.in", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # /me returns profile and supports update
    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "director@studio.in"

    updated = client.patch("/api/v1/auth/me", json={"full_name": "Creative Director"}, headers=headers)
    assert updated.status_code == 200
    assert updated.json()["full_name"] == "Creative Director"

    # /me without token returns 401
    assert client.get("/api/v1/auth/me").status_code == 401


def test_auth_required_guard(client, monkeypatch):
    monkeypatch.setenv("AUTH_REQUIRED", "true")
    get_settings.cache_clear()
    try:
        unauth = client.get("/api/v1/projects")
        assert unauth.status_code == 401

        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "secure@studio.in",
                "full_name": "Secure Admin",
                "password": "StrongPassword123!",
            },
        )
        token = reg.json()["access_token"]
        authed = client.get("/api/v1/projects", headers={"Authorization": f"Bearer {token}"})
        assert authed.status_code == 200
    finally:
        get_settings.cache_clear()
