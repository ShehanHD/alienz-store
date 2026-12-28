import os

import pytest

from tests.conftest import auth_header, login_user, register_user

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "Admin",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={
        "email": SETUP_PAYLOAD["email"],
        "password": SETUP_PAYLOAD["password"],
    })
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _settings(client, token) -> dict[str, str]:
    r = client.get("/admin/settings", headers=auth_header(token))
    assert r.status_code == 200, r.text
    return {item["key"]: item["value"] for item in r.json()}


def test_owner_can_read_all_config(client):
    settings = _settings(client, _owner_token(client))
    assert settings["max_products"] == "15"
    assert settings["maintenance_mode"] == "false"


def test_owner_can_update_config(client):
    token = _owner_token(client)
    r = client.put("/admin/settings/max_products", json={"value": "20"}, headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["value"] == "20"
    assert _settings(client, token)["max_products"] == "20"


@pytest.mark.parametrize("role", ["client", "admin"])
def test_only_the_owner_can_use_settings(client, db, role):
    register_user(client)
    with db.cursor() as cur:
        cur.execute("UPDATE users SET role = %s", (role,))
    headers = auth_header(login_user(client))
    assert client.get("/admin/settings", headers=headers).status_code == 403
    r = client.put("/admin/settings/max_products", json={"value": "100"}, headers=headers)
    assert r.status_code == 403


def test_invalid_key_returns_422(client):
    r = client.put("/admin/settings/nonexistent_key", json={"value": "x"},
                   headers=auth_header(_owner_token(client)))
    assert r.status_code == 422
