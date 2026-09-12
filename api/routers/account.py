from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from api.auth import hash_password, verify_password
from api.db import get_db
from api.dependencies import get_current_user

router = APIRouter(prefix="/account", tags=["account"])


class ProfileIn(BaseModel):
    first_name: str
    last_name: str
    phone: str = ""


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str


class AddressIn(BaseModel):
    street: str
    city: str
    country: str
    postal_code: str


def _account_enquiry(row: dict) -> dict:
    """One GET /account/enquiries item, with psycopg2 types converted to JSON-safe primitives.

    product_name, product_slug and product_thumbnail_url are None for a general
    enquiry and for an enquiry whose product was deleted.
    """
    item = dict(row)
    item["id"] = str(item["id"])
    item["user_id"] = str(item["user_id"]) if item["user_id"] else None
    item["product_id"] = str(item["product_id"]) if item["product_id"] else None
    item["created_at"] = item["created_at"].isoformat() if item["created_at"] else None
    return item


@router.get("/enquiries")
def get_my_enquiries(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    offset = (page - 1) * page_size
    with conn.cursor() as cur:
        # The thumbnail is the primary image's (then the lowest sort_order): the product card's image.
        cur.execute(
            """
            SELECT e.id, e.user_id, e.product_id, e.name, e.email, e.phone, e.message,
                   e.size, e.color, e.quantity, e.status, e.rejection_reason, e.created_at,
                   p.name AS product_name,
                   p.slug AS product_slug,
                   (SELECT pi.thumbnail_url FROM product_images pi
                    WHERE pi.product_id = p.id
                    ORDER BY pi.is_primary DESC, pi.sort_order ASC
                    LIMIT 1) AS product_thumbnail_url
            FROM enquiries e
            LEFT JOIN products p ON p.id = e.product_id
            WHERE e.user_id = %s
            ORDER BY e.created_at DESC
            LIMIT %s OFFSET %s
            """,
            (current_user["id"], page_size, offset),
        )
        rows = cur.fetchall()
        cur.execute("SELECT COUNT(*) AS total FROM enquiries WHERE user_id = %s", (current_user["id"],))
        total = cur.fetchone()["total"]

    items = [_account_enquiry(row) for row in rows]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/profile")
def get_profile(
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, email, first_name, last_name, phone, role, is_active, created_at FROM users WHERE id = %s",
            (current_user["id"],),
        )
        user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return dict(user)


@router.put("/profile")
def update_profile(
    body: ProfileIn,
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE users
            SET first_name = %s, last_name = %s, phone = %s
            WHERE id = %s
            RETURNING id, email, first_name, last_name, phone, role, is_active, created_at
            """,
            (body.first_name, body.last_name, body.phone, current_user["id"]),
        )
        user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return dict(user)


@router.post("/change-password")
def change_password(
    body: ChangePasswordIn,
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT hashed_password FROM users WHERE id = %s",
            (current_user["id"],),
        )
        row = cur.fetchone()
        if not row or not verify_password(body.current_password, row["hashed_password"]):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Current password is incorrect")
        new_hashed = hash_password(body.new_password)
        cur.execute(
            "UPDATE users SET hashed_password = %s WHERE id = %s",
            (new_hashed, current_user["id"]),
        )

    return {"detail": "Password updated"}


@router.get("/address")
def get_address(
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict | None:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, street, city, country, postal_code, is_default FROM addresses WHERE user_id = %s AND is_default = TRUE",
            (current_user["id"],),
        )
        row = cur.fetchone()
    if row is None:
        return None
    return dict(row)


@router.put("/address")
def save_address(
    body: AddressIn,
    current_user: dict = Depends(get_current_user),
    conn=Depends(get_db),
) -> dict:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM addresses WHERE user_id = %s AND is_default = TRUE",
            (current_user["id"],),
        )
        existing = cur.fetchone()

        if existing:
            cur.execute(
                """
                UPDATE addresses
                SET street = %s, city = %s, country = %s, postal_code = %s
                WHERE id = %s
                RETURNING id, street, city, country, postal_code, is_default
                """,
                (body.street, body.city, body.country, body.postal_code, existing["id"]),
            )
        else:
            cur.execute(
                """
                INSERT INTO addresses (user_id, street, city, country, postal_code, is_default)
                VALUES (%s, %s, %s, %s, %s, TRUE)
                RETURNING id, street, city, country, postal_code, is_default
                """,
                (current_user["id"], body.street, body.city, body.country, body.postal_code),
            )

        row = cur.fetchone()
    if row is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Address save failed")
    return dict(row)
