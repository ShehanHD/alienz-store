import io
import os
from unittest.mock import patch
from uuid import uuid4

import pytest
from PIL import Image

from tests.conftest import auth_header, login_user, register_user

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}
STORED = "https://x.supabase.co/storage/v1/object/public/product-images/"
IMAGE = f"{STORED}covers/a.webp"


@pytest.fixture
def headers(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    return auth_header(login_user(client, SETUP_PAYLOAD["email"], SETUP_PAYLOAD["password"]))


@pytest.fixture
def deleted():
    """Storage paths the API asked to delete."""
    paths: list[str] = []
    with patch("api.uploads.delete_files", side_effect=paths.extend):
        yield paths


def make_cover(client, headers, **kwargs):
    r = client.post("/covers", json={"image_url": IMAGE, **kwargs}, headers=headers)
    assert r.status_code == 201, r.text
    return r.json()


def test_list_is_public_and_empty(client):
    r = client.get("/covers")
    assert r.status_code == 200
    assert r.json() == []


def test_create_and_list_in_order(client, headers):
    make_cover(client, headers, headline="Second", display_order=10)
    first = make_cover(client, headers, headline=" First ", link_path="/shop?category=women")
    assert first["headline"] == "First"
    assert first["link_path"] == "/shop?category=women"
    assert [c["headline"] for c in client.get("/covers").json()] == ["First", "Second"]


def test_blank_text_is_stored_as_null(client, headers):
    cover = make_cover(client, headers, headline="  ", link_path="")
    assert cover["headline"] is None
    assert cover["link_path"] is None


@pytest.mark.parametrize("body", [
    {"image_url": IMAGE, "link_path": "https://evil.test"},
    {"image_url": IMAGE, "link_path": "//evil.test"},
    {"image_url": IMAGE, "link_path": "/\\evil.test"},
    {"image_url": IMAGE, "link_path": "javascript:alert(1)"},
    {"image_url": IMAGE, "headline": "x" * 121},
    {"image_url": "javascript:alert(1)"},
    {"headline": "No image"},
])
def test_invalid_cover_rejected(client, headers, body):
    assert client.post("/covers", json=body, headers=headers).status_code == 422


def test_update_keeps_an_unchanged_image(client, headers, deleted):
    cover = make_cover(client, headers)
    r = client.put(f"/covers/{cover['id']}", json={"image_url": IMAGE, "headline": "New"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["headline"] == "New"
    assert deleted == []


def test_replacing_the_image_deletes_the_old_file(client, headers, deleted):
    cover = make_cover(client, headers)
    r = client.put(f"/covers/{cover['id']}", json={"image_url": f"{STORED}covers/b.webp"}, headers=headers)
    assert r.status_code == 200
    assert deleted == ["covers/a.webp"]


def test_delete_removes_the_row_and_file(client, headers, deleted):
    cover = make_cover(client, headers)
    assert client.delete(f"/covers/{cover['id']}", headers=headers).status_code == 204
    assert client.get("/covers").json() == []
    assert deleted == ["covers/a.webp"]


def test_delete_leaves_files_outside_the_covers_folder(client, headers, deleted):
    cover = make_cover(client, headers, image_url=f"{STORED}products/p1/full.webp")
    assert client.delete(f"/covers/{cover['id']}", headers=headers).status_code == 204
    assert deleted == []


def test_delete_succeeds_and_logs_when_storage_fails(client, headers, caplog):
    cover = make_cover(client, headers)
    with patch("api.uploads.delete_files", side_effect=RuntimeError("offline")):
        assert client.delete(f"/covers/{cover['id']}", headers=headers).status_code == 204
    assert "covers/a.webp" in caplog.text


def test_unknown_cover_is_404(client, headers):
    url = f"/covers/{uuid4()}"
    assert client.put(url, json={"image_url": IMAGE}, headers=headers).status_code == 404
    assert client.delete(url, headers=headers).status_code == 404


def test_reorder(client, headers):
    a = make_cover(client, headers, headline="A", display_order=0)
    b = make_cover(client, headers, headline="B", display_order=10)
    r = client.patch("/covers/reorder", headers=headers, json=[
        {"id": b["id"], "display_order": 0}, {"id": a["id"], "display_order": 10},
    ])
    assert r.status_code == 204
    assert [c["headline"] for c in client.get("/covers").json()] == ["B", "A"]


def test_writes_need_an_admin(client):
    register_user(client)
    customer = auth_header(login_user(client))
    url = f"/covers/{uuid4()}"
    for kwargs, status in (({}, 401), ({"headers": customer}, 403)):
        assert client.post("/covers", json={"image_url": IMAGE}, **kwargs).status_code == status
        assert client.put(url, json={"image_url": IMAGE}, **kwargs).status_code == status
        assert client.delete(url, **kwargs).status_code == status
        assert client.patch("/covers/reorder", json=[], **kwargs).status_code == status
        files = {"file": ("a.png", b"x", "image/png")}
        assert client.post("/admin/covers/upload-image", files=files, **kwargs).status_code == status


@pytest.mark.parametrize("folder,width", [("covers", 2400), ("collaborators", 1200)])
def test_upload_stores_a_resized_webp(client, headers, folder, width):
    buf = io.BytesIO()
    Image.new("RGB", (3000, 1500)).save(buf, "PNG")
    with patch("api.uploads.upload_file", return_value=IMAGE) as upload:
        r = client.post(f"/admin/{folder}/upload-image", headers=headers,
                        files={"file": ("a.png", buf.getvalue(), "image/png")})
    assert r.status_code == 200, r.text
    assert r.json() == {"url": IMAGE}
    path, data = upload.call_args.args
    assert path.startswith(f"{folder}/") and path.endswith(".webp")
    with Image.open(io.BytesIO(data)) as img:
        assert (img.format, img.width) == ("WEBP", width)


@pytest.mark.parametrize("data,mime,status", [
    (b"hello", "text/plain", 422), (b"", "image/png", 400), (b"not an image", "image/png", 422),
])
def test_upload_rejects_bad_files(client, headers, data, mime, status):
    r = client.post("/admin/covers/upload-image", headers=headers, files={"file": ("a", data, mime)})
    assert r.status_code == status
