import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from api.routers.products import _category_from_row, _normalise_product_row
from tests.conftest import auth_header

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


def _create_product(client, token, name="Blue Dress", price=49.99):
    return client.post("/admin/products", json={
        "name": name,
        "description": "A lovely dress",
        "price": price,
        "sizes": ["S", "M", "L"],
        "colors": ["Blue", "Black"],
        "is_active": True,
    }, headers=auth_header(token)).json()


def test_public_products_returns_only_active(client):
    token = _owner_token(client)
    _create_product(client, token, "Active Dress")
    client.post("/admin/products", json={
        "name": "Draft Dress", "price": 29.99, "is_active": False,
    }, headers=auth_header(token))
    r = client.get("/products")
    assert r.status_code == 200
    names = [p["name"] for p in r.json()["items"]]
    assert "Active Dress" in names
    assert "Draft Dress" not in names


def test_public_product_detail_by_slug(client):
    token = _owner_token(client)
    _create_product(client, token, "Red Blouse")
    r = client.get("/products/red-blouse")
    assert r.status_code == 200
    assert r.json()["name"] == "Red Blouse"


def test_product_detail_404_for_inactive(client):
    token = _owner_token(client)
    client.post("/admin/products", json={
        "name": "Hidden Item", "price": 10.00, "is_active": False,
    }, headers=auth_header(token))
    r = client.get("/products/hidden-item")
    assert r.status_code == 404


def test_max_products_limit_enforced(client, db):
    with db.cursor() as cur:
        cur.execute("UPDATE site_config SET value = '1' WHERE key = 'max_products'")
    token = _owner_token(client)
    _create_product(client, token, "First Product")
    r = client.post("/admin/products", json={
        "name": "Second Product", "price": 20.00,
    }, headers=auth_header(token))
    assert r.status_code == 422


def test_admin_can_update_product(client):
    token = _owner_token(client)
    product = _create_product(client, token)
    r = client.put(f"/admin/products/{product['id']}",
                   json={"name": "Updated Dress", "price": 59.99, "is_active": True,
                         "sizes": ["M"], "colors": ["Red"]},
                   headers=auth_header(token))
    assert r.status_code == 200
    assert r.json()["name"] == "Updated Dress"


def test_admin_can_delete_product(client):
    token = _owner_token(client)
    product = _create_product(client, token)
    r = client.delete(f"/admin/products/{product['id']}", headers=auth_header(token))
    assert r.status_code == 204


def test_filter_by_category(client):
    token = _owner_token(client)
    cat = client.post("/admin/categories", json={"name": "Skirts"},
                      headers=auth_header(token)).json()
    client.post("/admin/products", json={
        "name": "Mini Skirt", "price": 39.99, "is_active": True,
        "category_ids": [cat["id"]],
    }, headers=auth_header(token))
    _create_product(client, token, "Blue Top")
    r = client.get(f"/products?category={cat['slug']}")
    assert len(r.json()["items"]) == 1
    assert r.json()["items"][0]["name"] == "Mini Skirt"


@pytest.mark.parametrize("search,found", [
    ("hoodie", ["Black Hoodie"]),
    ("HOOD", ["Black Hoodie"]),
    ("hoodie black", ["Black Hoodie"]),
    ("beige", ["Mini Skirt"]),
    ("stretchy", ["Mini Skirt"]),
    ("women skirt", ["Mini Skirt"]),
    ("men", []),
    ("hoodie skirt", []),
    ("%", []),
    ("_", []),
    ("   ", ["Mini Skirt", "Black Hoodie"]),
])
def test_search(client, search, found):
    headers = auth_header(_owner_token(client))
    women = client.post("/admin/categories", json={"name": "Women"}, headers=headers).json()
    for product in (
        {"name": "Black Hoodie", "description": "Warm"},
        {"name": "Mini Skirt", "description": "Stretchy fabric", "colors": ["Beige"], "category_ids": [women["id"]]},
        {"name": "Hidden Hoodie", "is_active": False},
    ):
        r = client.post("/admin/products", json={"price": 10, "is_active": True, **product}, headers=headers)
        assert r.status_code == 201, r.text
    data = client.get("/products", params={"search": search}).json()
    assert [p["name"] for p in data["items"]] == found
    assert data["total"] == len(found)


def test_featured_products_come_first_then_the_newest(client):
    headers = auth_header(_owner_token(client))
    for name, featured in (("Old Star", True), ("Old", False), ("New Star", True), ("New", False)):
        client.post("/admin/products", json={"name": name, "price": 10, "is_active": True, "is_featured": featured},
                    headers=headers)
    pages = [client.get("/products", params={"page": n, "page_size": 2}).json()["items"] for n in (1, 2)]
    assert [[p["name"] for p in page] for page in pages] == [["New Star", "Old Star"], ["New", "Old"]]


# ── Product-card rows: primary + secondary image (B2) ─────────────────────────

PRODUCT_ID = "00000000-0000-0000-0000-0000000000a1"
PRIMARY_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b1")
SECONDARY_ID = uuid.UUID("00000000-0000-0000-0000-0000000000b2")
SECONDARY_KEYS = ("secondary_image_id", "secondary_url", "secondary_thumbnail", "secondary_sort_order")

PRIMARY_COLUMNS = {
    "primary_image_id": PRIMARY_ID,
    "primary_url": "https://cdn.test/1.webp",
    "primary_thumbnail": "https://cdn.test/1-thumb.webp",
}
SECONDARY_COLUMNS = {
    "secondary_image_id": SECONDARY_ID,
    "secondary_url": "https://cdn.test/2.webp",
    "secondary_thumbnail": "https://cdn.test/2-thumb.webp",
    "secondary_sort_order": 3,
}
PRIMARY_IMAGE = {
    "id": str(PRIMARY_ID), "product_id": PRODUCT_ID,
    "url": "https://cdn.test/1.webp", "thumbnail_url": "https://cdn.test/1-thumb.webp",
    "is_primary": True, "sort_order": 0,
}
SECONDARY_IMAGE = {
    "id": str(SECONDARY_ID), "product_id": PRODUCT_ID,
    "url": "https://cdn.test/2.webp", "thumbnail_url": "https://cdn.test/2-thumb.webp",
    "is_primary": False, "sort_order": 3,
}


def _card_row(**overrides) -> dict:
    """A GET /products row as psycopg2 returns it, with no images."""
    row = {
        "id": uuid.UUID(PRODUCT_ID),
        "name": "Blue Dress", "slug": "blue-dress", "description": "", "price": Decimal("49.99"),
        "sizes": [], "colors": [], "models": [], "fits": [], "materials": [], "accessory_styles": [],
        "is_active": True, "is_featured": False,
        "category_id": None, "category_ids": [], "category_name": None,
        "created_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "updated_at": datetime(2026, 3, 5, 12, 0, tzinfo=timezone.utc),
        "primary_image_id": None, "primary_url": None, "primary_thumbnail": None,
        "secondary_image_id": None, "secondary_url": None, "secondary_thumbnail": None,
        "secondary_sort_order": None,
    }
    row.update(overrides)
    return row


@pytest.mark.no_db
def test_normalise_lists_the_primary_then_the_secondary_image():
    result = _normalise_product_row(_card_row(**PRIMARY_COLUMNS, **SECONDARY_COLUMNS))
    assert result["images"] == [PRIMARY_IMAGE, SECONDARY_IMAGE]
    assert not any(key in result for key in SECONDARY_KEYS)


@pytest.mark.no_db
def test_normalise_lists_only_the_primary_image_when_there_is_no_other():
    assert _normalise_product_row(_card_row(**PRIMARY_COLUMNS))["images"] == [PRIMARY_IMAGE]


@pytest.mark.no_db
def test_normalise_lists_the_secondary_image_when_there_is_no_primary():
    assert _normalise_product_row(_card_row(**SECONDARY_COLUMNS))["images"] == [SECONDARY_IMAGE]


@pytest.mark.no_db
def test_normalise_lists_no_images_when_there_are_none():
    assert _normalise_product_row(_card_row())["images"] == []


@pytest.mark.no_db
def test_normalise_accepts_an_admin_row_without_secondary_columns():
    row = _card_row(**PRIMARY_COLUMNS)
    for key in SECONDARY_KEYS:
        del row[key]
    assert _normalise_product_row(row)["images"] == [PRIMARY_IMAGE]


def test_list_includes_the_first_non_primary_image(client, db):
    token = _owner_token(client)
    product = _create_product(client, token, "Linen Shirt")
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO product_images (product_id, url, thumbnail_url, storage_path, thumb_path, is_primary, sort_order)
            VALUES (%s, 'https://cdn.test/a.webp', 'https://cdn.test/a-thumb.webp', 'p/a.webp', 'p/a_thumb.webp', TRUE, 2),
                   (%s, 'https://cdn.test/b.webp', 'https://cdn.test/b-thumb.webp', 'p/b.webp', 'p/b_thumb.webp', FALSE, 1),
                   (%s, 'https://cdn.test/c.webp', 'https://cdn.test/c-thumb.webp', 'p/c.webp', 'p/c_thumb.webp', FALSE, 0)
            """,
            (product["id"], product["id"], product["id"]),
        )
    [item] = client.get("/products").json()["items"]
    assert [(i["url"], i["is_primary"], i["sort_order"]) for i in item["images"]] == [
        ("https://cdn.test/a.webp", True, 0),
        ("https://cdn.test/c.webp", False, 0),
    ]


# ── Product detail: category (B3) ─────────────────────────────────────────────

@pytest.mark.no_db
def test_category_from_row_builds_the_category_and_pops_its_columns():
    category_id = uuid.UUID("00000000-0000-0000-0000-0000000000c1")
    row = {"id": "p1", "cat_id": category_id, "cat_name": "Dresses", "cat_slug": "dresses",
           "cat_sort_order": 2, "cat_show_in_navbar": True}
    assert _category_from_row(row) == {
        "id": "00000000-0000-0000-0000-0000000000c1", "name": "Dresses", "slug": "dresses",
        "sort_order": 2, "show_in_navbar": True,
    }
    assert row == {"id": "p1"}


@pytest.mark.no_db
def test_category_from_row_returns_none_without_a_category():
    row = {"id": "p1", "cat_id": None, "cat_name": None, "cat_slug": None,
           "cat_sort_order": None, "cat_show_in_navbar": None}
    assert _category_from_row(row) is None
    assert row == {"id": "p1"}


def test_product_detail_includes_its_category(client):
    token = _owner_token(client)
    cat = client.post("/admin/categories", json={"name": "Dresses"}, headers=auth_header(token)).json()
    client.post("/admin/products", json={
        "name": "Silk Dress", "price": 89.0, "is_active": True, "category_ids": [cat["id"]],
    }, headers=auth_header(token))
    r = client.get("/products/silk-dress")
    assert r.status_code == 200
    assert r.json()["category"] == {
        "id": cat["id"], "name": "Dresses", "slug": "dresses", "sort_order": 0, "show_in_navbar": False,
    }


def test_product_detail_without_a_category_has_no_category_key(client):
    token = _owner_token(client)
    _create_product(client, token, "Plain Tee")
    r = client.get("/products/plain-tee")
    assert r.status_code == 200
    assert "category" not in r.json()
