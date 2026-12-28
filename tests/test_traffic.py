import os

import pytest

from tests.conftest import auth_header, login_user, register_user

SETUP_PAYLOAD = {
    "email": os.environ.get("ADMIN_EMAIL", "owner@example.com"),
    "password": os.environ.get("ADMIN_PASSWORD", "ownerpassword"),
    "first_name": "Owner",
    "last_name": "User",
}
DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0 Safari/537.36"
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
IPAD = "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"


@pytest.fixture
def report(client):
    client.post("/setup", json=SETUP_PAYLOAD)
    headers = auth_header(login_user(client, SETUP_PAYLOAD["email"], SETUP_PAYLOAD["password"]))

    def get(days=7):
        r = client.get(f"/admin/traffic?days={days}", headers=headers)
        assert r.status_code == 200, r.text
        return r.json()
    return get


def view(client, path="/", ip="203.0.113.1", ua=DESKTOP, referrer=None):
    r = client.post("/page-views", json={"path": path, "referrer": referrer},
                    headers={"x-real-ip": ip, "user-agent": ua})
    assert r.status_code == 204, r.text


def test_empty_report_has_every_day(report):
    data = report(30)
    assert len(data["daily"]) == 30
    assert data["totals"] == {"views": 0, "visitors": 0}
    assert data["devices"] == {"mobile": 0, "desktop": 0, "tablet": 0}


def test_counts_views_and_distinct_visitors(client, report):
    view(client)
    view(client, "/shop")
    view(client, ip="203.0.113.2", ua=IPHONE)
    view(client, ip="203.0.113.3", ua=IPAD)
    data = report()
    assert data["totals"] == {"views": 4, "visitors": 3}
    assert data["daily"][-1]["views"] == 4
    assert data["devices"] == {"mobile": 1, "desktop": 1, "tablet": 1}


@pytest.mark.parametrize("ua", ["", "Googlebot/2.1", "facebookexternalhit/1.1", "curl/8.0", "HeadlessChrome/140"])
def test_ignores_bots(client, report, ua):
    view(client, ua=ua)
    assert report()["totals"]["views"] == 0


@pytest.mark.parametrize("path", ["/admin", "/account", "/auth/login", "/made-up", "/shop/a/b", "/shop/<script>", "shop"])
def test_ignores_pages_that_are_not_public_shop_pages(client, report, path):
    view(client, path)
    assert report()["totals"]["views"] == 0


def test_source_is_the_first_referrer_of_the_visit(client, report):
    view(client, referrer="https://www.instagram.com/some/post?x=1")
    view(client, "/shop", referrer="https://google.com/")
    view(client, ip="203.0.113.2", referrer="http://localhost:5173/shop")
    view(client, ip="203.0.113.3", referrer="not a url")
    assert report()["sources"] == [{"host": None, "visitors": 2}, {"host": "instagram.com", "visitors": 1}]


def test_top_products_use_the_product_name(client, report, db):
    with db.cursor() as cur:
        for name, slug in (("Hoodie", "hoodie"), ("Tee", "tee")):
            cur.execute("INSERT INTO products (name, slug, description, price) VALUES (%s, %s, '', 10)", (name, slug))
    for path in ("/shop/tee", "/shop/tee", "/shop/hoodie", "/shop/deleted-product"):
        view(client, path)
    assert report()["top_products"] == [
        {"name": "Tee", "slug": "tee", "views": 2}, {"name": "Hoodie", "slug": "hoodie", "views": 1},
    ]


def test_compares_with_the_previous_period(client, report, db):
    with db.cursor() as cur:
        cur.execute("INSERT INTO page_views (day, visitor, path, device) VALUES "
                    "(CURRENT_DATE - 6, 'a', '/', 'desktop'), (CURRENT_DATE - 7, 'a', '/', 'desktop'), "
                    "(CURRENT_DATE - 13, 'a', '/', 'desktop'), (CURRENT_DATE - 14, 'a', '/', 'desktop')")
    data = report()
    assert data["totals"] == {"views": 1, "visitors": 1}
    assert data["previous"] == {"views": 2, "visitors": 2}


def test_stores_no_ip_and_forgets_old_salts_and_views(client, db):
    with db.cursor() as cur:
        cur.execute("INSERT INTO visitor_salts VALUES (CURRENT_DATE - 1, 'old')")
        cur.execute("INSERT INTO page_views (day, visitor, path, device) VALUES (CURRENT_DATE - 91, 'x', '/', 'desktop')")
        view(client, ip="203.0.113.77")
        cur.execute("SELECT * FROM page_views")
        rows = cur.fetchall()
        assert len(rows) == 1
        assert "203.0.113.77" not in str(rows)
        cur.execute("SELECT salt FROM visitor_salts")
        assert [len(r["salt"]) for r in cur.fetchall()] == [64]


def test_caps_views_per_visitor(client, report, monkeypatch):
    monkeypatch.setattr("api.routers.traffic._MAX_VIEWS_PER_VISITOR_PER_DAY", 2)
    for _ in range(3):
        view(client)
    view(client, ip="203.0.113.2")
    assert report()["totals"]["views"] == 3


def test_report_needs_an_admin_and_a_known_period(client, report):
    assert client.get("/admin/traffic").status_code == 401
    register_user(client)
    customer = auth_header(login_user(client))
    assert client.get("/admin/traffic", headers=customer).status_code == 403
    owner = auth_header(login_user(client, SETUP_PAYLOAD["email"], SETUP_PAYLOAD["password"]))
    assert client.get("/admin/traffic?days=9999", headers=owner).status_code == 422
