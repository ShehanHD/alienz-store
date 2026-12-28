import os
import uuid
from datetime import datetime, timezone
from unittest.mock import patch

import pytest

from api.routers.account import _account_enquiry
from tests.conftest import register_user, login_user, auth_header

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={
        "email": SETUP_PAYLOAD["email"],
        "password": SETUP_PAYLOAD["password"],
    })
    return r.json()["access_token"]


def test_get_own_profile(client):
    register_user(client, "alice@example.com", "pass1234", "Alice", "Smith")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.get("/account/profile", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["email"] == "alice@example.com"
    assert r.json()["first_name"] == "Alice"


def test_update_profile(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.put("/account/profile", json={"first_name": "Alicia", "last_name": "Brown"},
                   headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["first_name"] == "Alicia"


def test_change_password(client):
    register_user(client, "alice@example.com", "oldpass123")
    token = login_user(client, "alice@example.com", "oldpass123")
    r = client.post("/account/change-password",
                    json={"current_password": "oldpass123", "new_password": "newpass123"},
                    headers=auth_header(token))
    assert r.status_code == 200
    # Old password no longer works
    r2 = client.post("/auth/login", json={"email": "alice@example.com", "password": "oldpass123"})
    assert r2.status_code == 401


def test_save_address(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.put("/account/address", json={
        "street": "123 Main St", "city": "London",
        "country": "UK", "postal_code": "SW1A 1AA",
    }, headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["city"] == "London"


def test_get_address(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.put("/account/address", json={
        "street": "10 Downing St", "city": "London",
        "country": "UK", "postal_code": "SW1A 2AA",
    }, headers=auth_header(token))
    r = client.get("/account/address", headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["street"] == "10 Downing St"


# ── GET /account/enquiries ────────────────────────────────────────────────────

def _enquiry_row(**overrides) -> dict:
    """A GET /account/enquiries row as psycopg2 returns it."""
    row = {
        "id": uuid.UUID("00000000-0000-0000-0000-0000000000e1"),
        "user_id": uuid.UUID("00000000-0000-0000-0000-0000000000d1"),
        "product_id": uuid.UUID("00000000-0000-0000-0000-0000000000a1"),
        "name": "Ada Lovelace", "email": "ada@example.com", "phone": "+39 111",
        "message": "Is it lined?", "size": "M", "color": "Blue", "quantity": 2,
        "status": "accepted", "rejection_reason": None,
        "created_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "product_name": "Blue Dress", "product_slug": "blue-dress",
        "product_thumbnail_url": "https://cdn.test/primary-thumb.webp",
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_account_enquiry_converts_ids_and_dates():
    assert _account_enquiry(_enquiry_row()) == {
        "id": "00000000-0000-0000-0000-0000000000e1",
        "user_id": "00000000-0000-0000-0000-0000000000d1",
        "product_id": "00000000-0000-0000-0000-0000000000a1",
        "name": "Ada Lovelace", "email": "ada@example.com", "phone": "+39 111",
        "message": "Is it lined?", "size": "M", "color": "Blue", "quantity": 2,
        "status": "accepted", "rejection_reason": None,
        "created_at": "2026-03-05T12:00:00+00:00",
        "product_name": "Blue Dress", "product_slug": "blue-dress",
        "product_thumbnail_url": "https://cdn.test/primary-thumb.webp",
    }


@pytest.mark.no_db
def test_account_enquiry_leaves_a_general_enquiry_without_product_fields():
    item = _account_enquiry(_enquiry_row(
        product_id=None, product_name=None, product_slug=None, product_thumbnail_url=None,
    ))
    assert item["product_id"] is None
    assert item["product_name"] is None
    assert item["product_slug"] is None
    assert item["product_thumbnail_url"] is None


def test_my_enquiries_include_the_product_and_its_primary_thumbnail(client, db):
    owner_token = _owner_token(client)
    product = client.post("/admin/products", json={
        "name": "Blue Dress", "price": 49.99, "is_active": True,
    }, headers=auth_header(owner_token)).json()
    with db.cursor() as cur:
        # The non-primary image sorts first: the thumbnail must still be the primary one.
        cur.execute(
            """
            INSERT INTO product_images (product_id, url, thumbnail_url, storage_path, thumb_path, is_primary, sort_order)
            VALUES (%s, 'https://cdn.test/other.webp', 'https://cdn.test/other-thumb.webp',
                    'p/other.webp', 'p/other_thumb.webp', FALSE, 0),
                   (%s, 'https://cdn.test/primary.webp', 'https://cdn.test/primary-thumb.webp',
                    'p/primary.webp', 'p/primary_thumb.webp', TRUE, 1)
            """,
            (product["id"], product["id"]),
        )
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    with patch("api.routers.enquiries.send_enquiry_notification"), \
         patch("api.routers.enquiries.send_enquiry_confirmation"):
        r = client.post("/enquiries", json={
            "name": "Alice", "email": "alice@example.com", "phone": "555-0100",
            "product_id": product["id"], "size": "M", "color": "Blue", "quantity": 2,
        }, headers=auth_header(token))
    assert r.status_code == 201, r.text

    r = client.get("/account/enquiries", headers=auth_header(token))
    assert r.status_code == 200
    [item] = r.json()["items"]
    assert item["product_id"] == product["id"]
    assert item["product_name"] == "Blue Dress"
    assert item["product_slug"] == "blue-dress"
    assert item["product_thumbnail_url"] == "https://cdn.test/primary-thumb.webp"
    assert item["quantity"] == 2
    assert item["rejection_reason"] is None
    assert (item["size"], item["color"]) == ("M", "Blue")


def test_general_enquiry_has_no_product_fields(client):
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    with patch("api.routers.enquiries.send_enquiry_notification"), \
         patch("api.routers.enquiries.send_enquiry_confirmation"):
        r = client.post("/enquiries", json={
            "name": "Alice", "email": "alice@example.com", "message": "Do you ship to Rome?",
        }, headers=auth_header(token))
    assert r.status_code == 201, r.text

    [item] = client.get("/account/enquiries", headers=auth_header(token)).json()["items"]
    assert item["product_id"] is None
    assert item["product_name"] is None
    assert item["product_slug"] is None
    assert item["product_thumbnail_url"] is None
    assert item["quantity"] == 1
