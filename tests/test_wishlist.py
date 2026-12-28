import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from api.routers.wishlist import _wishlist_item
from tests.conftest import register_user, login_user, auth_header

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}


def _owner_token(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    r = client.post("/auth/login", json={"email": SETUP_PAYLOAD["email"], "password": SETUP_PAYLOAD["password"]})
    return r.json()["access_token"]


def _create_product(client, token, name="Silk Blouse"):
    return client.post("/admin/products", json={
        "name": name, "price": 69.99, "is_active": True,
    }, headers=auth_header(token)).json()


def test_add_to_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    r = client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 201


def test_list_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    user_id = client.get("/account/profile", headers=auth_header(token)).json()["id"]
    r = client.get("/account/wishlist", headers=auth_header(token))
    assert r.status_code == 200
    assert len(r.json()) == 1
    [item] = r.json()
    # The original flat fields are kept…
    assert item["product_id"] == product["id"]
    assert item["name"] == "Silk Blouse"
    assert item["slug"] == "silk-blouse"
    assert item["price"] == 69.99
    assert item["primary_thumbnail"] is None
    # …and the fields the frontend's WishlistItemSchema needs are added.
    assert item["user_id"] == user_id
    assert isinstance(item["created_at"], str) and item["created_at"]
    assert item["product"]["id"] == product["id"]
    assert item["product"]["name"] == "Silk Blouse"
    assert item["product"]["images"] == []


def test_remove_from_wishlist(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    r = client.delete(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 204
    assert client.get("/account/wishlist", headers=auth_header(token)).json() == []


def test_wishlist_cap_enforced(client, db):
    with db.cursor() as cur:
        cur.execute("UPDATE site_config SET value = '1' WHERE key = 'max_wishlist_items'")
    owner_token = _owner_token(client)
    p1 = _create_product(client, owner_token, name="Product A")
    p2 = _create_product(client, owner_token, name="Product B")
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{p1['id']}", headers=auth_header(token))
    r = client.post(f"/account/wishlist/{p2['id']}", headers=auth_header(token))
    assert r.status_code == 422


def test_duplicate_wishlist_item_rejected(client):
    owner_token = _owner_token(client)
    product = _create_product(client, owner_token)
    register_user(client, "alice@example.com", "pass1234")
    token = login_user(client, "alice@example.com", "pass1234")
    client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    r = client.post(f"/account/wishlist/{product['id']}", headers=auth_header(token))
    assert r.status_code == 409


# ── GET /account/wishlist item shape (B4) ─────────────────────────────────────

WISHLIST_ID = uuid.UUID("00000000-0000-0000-0000-0000000000c1")
USER_ID = uuid.UUID("00000000-0000-0000-0000-0000000000d1")
PRODUCT_ID = uuid.UUID("00000000-0000-0000-0000-0000000000a1")
IMAGE_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b1")
SAVED_AT = datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc)


def _wishlist_row(**overrides) -> dict:
    """A GET /account/wishlist row as psycopg2 returns it: wishlist columns + product-card columns."""
    row = {
        "wishlist_id": WISHLIST_ID, "user_id": USER_ID, "product_id": PRODUCT_ID, "wishlisted_at": SAVED_AT,
        "id": PRODUCT_ID, "name": "Silk Blouse", "slug": "silk-blouse", "description": "",
        "price": Decimal("69.99"),
        "sizes": ["S"], "colors": [], "models": [], "fits": [], "materials": [], "accessory_styles": [],
        "is_active": True, "is_featured": False,
        "category_id": None, "category_ids": [], "category_name": None,
        "created_at": SAVED_AT, "updated_at": SAVED_AT,
        "primary_image_id": IMAGE_ID, "primary_url": "https://cdn.test/1.webp",
        "primary_thumbnail": "https://cdn.test/1-thumb.webp",
        "secondary_image_id": None, "secondary_url": None, "secondary_thumbnail": None,
        "secondary_sort_order": None,
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_wishlist_item_keeps_the_flat_fields_and_adds_the_product():
    item = _wishlist_item(_wishlist_row())
    assert {key: item[key] for key in item if key != "product"} == {
        "id": str(WISHLIST_ID),
        "product_id": str(PRODUCT_ID),
        "name": "Silk Blouse",
        "slug": "silk-blouse",
        "price": 69.99,
        "primary_thumbnail": "https://cdn.test/1-thumb.webp",
        "user_id": str(USER_ID),
        "created_at": "2026-03-05T12:00:00+00:00",
    }
    product = item["product"]
    assert product["id"] == str(PRODUCT_ID)
    assert product["price"] == 69.99
    assert product["images"] == [{
        "id": str(IMAGE_ID), "product_id": str(PRODUCT_ID),
        "url": "https://cdn.test/1.webp", "thumbnail_url": "https://cdn.test/1-thumb.webp",
        "is_primary": True, "sort_order": 0,
    }]
    assert not {"wishlist_id", "wishlisted_at", "user_id", "product_id"} & product.keys()


@pytest.mark.no_db
def test_wishlist_item_for_a_product_without_images():
    item = _wishlist_item(_wishlist_row(primary_image_id=None, primary_url=None, primary_thumbnail=None))
    assert item["primary_thumbnail"] is None
    assert item["product"]["images"] == []
