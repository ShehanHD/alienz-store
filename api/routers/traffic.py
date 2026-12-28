"""Cookieless page-view counter and its admin report. Days are UTC, as on the dashboard."""
import hashlib
import re
import secrets
from typing import Any, Literal, Optional
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel, Field

from api.config import settings
from api.db import get_db
from api.dependencies import require_admin

router = APIRouter(tags=["traffic"])

_RETENTION_DAYS = 90
# Far above real browsing; stops one client from filling the table.
_MAX_VIEWS_PER_VISITOR_PER_DAY = 300
_TOP_LIMIT = 5
# Only the shop's public pages count, so made-up paths cannot be recorded.
_COUNTED_PATH = re.compile(r"/|/shop|/contact|/shop/[a-z0-9][a-z0-9_-]{0,199}", re.IGNORECASE)
_BOT = re.compile(
    r"bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|monitor"
    r"|curl|wget|python|httpx|axios|node|java/|go-http|okhttp|libwww",
    re.IGNORECASE,
)
_TABLET = re.compile(r"ipad|tablet|android(?!.*mobile)", re.IGNORECASE)
_MOBILE = re.compile(r"mobi|iphone|ipod", re.IGNORECASE)


class PageViewIn(BaseModel):
    path: str = Field(..., max_length=300)
    referrer: Optional[str] = Field(None, max_length=2000)


def _device(user_agent: str) -> str:
    if _TABLET.search(user_agent):
        return "tablet"
    return "mobile" if _MOBILE.search(user_agent) else "desktop"


def _bare_host(url: str) -> Optional[str]:
    try:
        host = urlsplit(url).hostname
    except ValueError:
        return None
    return host.removeprefix("www.")[:200] if host else None


def _referrer_host(referrer: Optional[str]) -> Optional[str]:
    """The site a visitor came from; None for none, an invalid one, or this site itself."""
    host = _bare_host(referrer) if referrer else None
    own_hosts = {_bare_host(origin.strip()) for origin in settings.frontend_url.split(",")}
    return None if host in own_hosts else host


def _client_ip(request: Request) -> str:
    # Vercel sets x-real-ip itself, so a client cannot choose it there.
    return request.headers.get("x-real-ip") or (request.client.host if request.client else "")


def _todays_salt(cur) -> str:
    cur.execute("SELECT salt FROM visitor_salts WHERE day = CURRENT_DATE")
    row = cur.fetchone()
    if row:
        return row["salt"]
    # First view of the day: also the moment to forget old salts and old views.
    cur.execute("DELETE FROM visitor_salts WHERE day < CURRENT_DATE")
    cur.execute("DELETE FROM page_views WHERE day < CURRENT_DATE - %s", (_RETENTION_DAYS,))
    cur.execute(
        "INSERT INTO visitor_salts (day, salt) VALUES (CURRENT_DATE, %s) ON CONFLICT (day) DO NOTHING",
        (secrets.token_hex(32),),
    )
    # Read back: a simultaneous first view may have stored its salt instead.
    cur.execute("SELECT salt FROM visitor_salts WHERE day = CURRENT_DATE")
    return cur.fetchone()["salt"]


@router.post("/page-views", status_code=204)
def record_page_view(body: PageViewIn, request: Request, conn=Depends(get_db)) -> None:
    user_agent = request.headers.get("user-agent", "")
    if not user_agent or _BOT.search(user_agent) or not _COUNTED_PATH.fullmatch(body.path):
        return
    with conn.cursor() as cur:
        identity = f"{_todays_salt(cur)}|{_client_ip(request)}|{user_agent}"
        visitor = hashlib.sha256(identity.encode()).hexdigest()[:32]
        cur.execute(
            """
            INSERT INTO page_views (visitor, path, referrer_host, device)
            SELECT %s, %s, %s, %s
            WHERE (SELECT COUNT(*) FROM page_views WHERE day = CURRENT_DATE AND visitor = %s) < %s
            """,
            (visitor, body.path, _referrer_host(body.referrer), _device(user_agent),
             visitor, _MAX_VIEWS_PER_VISITOR_PER_DAY),
        )


@router.get("/admin/traffic", dependencies=[Depends(require_admin)])
def get_traffic(days: Literal["7", "30"] = Query("7"), conn=Depends(get_db)) -> dict[str, Any]:
    """Traffic for the last `days` days, today included. A visitor counts once per day."""
    span = int(days)
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
                   COUNT(v.id) AS views,
                   COUNT(DISTINCT v.visitor) AS visitors
            FROM generate_series(CURRENT_DATE - (%s - 1), CURRENT_DATE, INTERVAL '1 day') AS d(day)
            LEFT JOIN page_views v ON v.day = d.day::date
            GROUP BY d.day
            ORDER BY d.day
            """,
            (span,),
        )
        daily = [dict(r) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT COUNT(*) AS views, COUNT(DISTINCT (day, visitor)) AS visitors
            FROM page_views
            WHERE day > CURRENT_DATE - 2 * %s AND day <= CURRENT_DATE - %s
            """,
            (span, span),
        )
        previous = dict(cur.fetchone())

        cur.execute(
            """
            SELECT p.name, p.slug, COUNT(*) AS views
            FROM page_views v
            JOIN products p ON v.path = '/shop/' || p.slug
            WHERE v.day > CURRENT_DATE - %s
            GROUP BY p.id, p.name, p.slug
            ORDER BY views DESC, p.name
            LIMIT %s
            """,
            (span, _TOP_LIMIT),
        )
        top_products = [dict(r) for r in cur.fetchall()]

        # Where a visit came from is the referrer of its first page; null is a direct visit.
        cur.execute(
            """
            SELECT referrer_host AS host, COUNT(*) AS visitors
            FROM (
                SELECT DISTINCT ON (day, visitor) referrer_host
                FROM page_views
                WHERE day > CURRENT_DATE - %s
                ORDER BY day, visitor, id
            ) AS first_views
            GROUP BY referrer_host
            ORDER BY visitors DESC, referrer_host
            LIMIT %s
            """,
            (span, _TOP_LIMIT),
        )
        sources = [dict(r) for r in cur.fetchall()]

        cur.execute(
            """
            SELECT device, COUNT(DISTINCT (day, visitor)) AS visitors
            FROM page_views
            WHERE day > CURRENT_DATE - %s
            GROUP BY device
            """,
            (span,),
        )
        by_device = {r["device"]: r["visitors"] for r in cur.fetchall()}

    return {
        "totals": {
            "views": sum(d["views"] for d in daily),
            "visitors": sum(d["visitors"] for d in daily),
        },
        "previous": previous,
        "daily": daily,
        "top_products": top_products,
        "sources": sources,
        "devices": {name: by_device.get(name, 0) for name in ("mobile", "desktop", "tablet")},
    }
