import psycopg2.errors
from fastapi import APIRouter, Depends, HTTPException

from api.db import get_db
from api.dependencies import get_current_user, get_config
from api.routers.products import PRODUCT_CARD_COLUMNS, PRODUCT_CARD_JOINS, _normalise_product_row

router = APIRouter(prefix="/account/wishlist", tags=["wishlist"])


def _wishlist_item(row: dict) -> dict:
    """One GET /account/wishlist item.

    Keeps the original flat fields (id, product_id, name, slug, price, primary_thumbnail)
    and adds user_id, created_at and `product` in the GET /products list shape.
    """
    product = dict(row)
    wishlist_id = product.pop("wishlist_id")
    user_id = product.pop("user_id")
    product_id = product.pop("product_id")
    wishlisted_at = product.pop("wishlisted_at")
    item = {
        "id": str(wishlist_id),
        "product_id": str(product_id),
        "name": product["name"],
        "slug": product["slug"],
        "price": float(product["price"]),
        # Read before _normalise_product_row pops it into `images`.
        "primary_thumbnail": product.get("primary_thumbnail"),
        "user_id": str(user_id),
        "created_at": wishlisted_at.isoformat(),
    }
    item["product"] = _normalise_product_row(product)
    return item


@router.get("")
def list_wishlist(conn=Depends(get_db), current_user: dict = Depends(get_current_user)) -> list[dict]:
    with conn.cursor() as cur:
        # Wishlist columns are aliased: the product-card columns reuse id and created_at.
        cur.execute(
            f"""
            SELECT w.id AS wishlist_id, w.user_id, w.product_id, w.created_at AS wishlisted_at,
                   {PRODUCT_CARD_COLUMNS}
            FROM wishlist_items w
            JOIN products p ON p.id = w.product_id
            {PRODUCT_CARD_JOINS}
            WHERE w.user_id = %s
            ORDER BY w.created_at DESC
            """,
            (current_user["id"],),
        )
        return [_wishlist_item(dict(r)) for r in cur.fetchall()]


@router.post("/{product_id}", status_code=201)
def add_to_wishlist(
    product_id: str,
    conn=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    max_items = int(get_config("max_wishlist_items", conn))
    with conn.cursor() as cur:
        # Advisory lock serialises concurrent adds for the same user, preventing TOCTOU on the cap check.
        # The lock key is a bigint, so the user's UUID is hashed.
        cur.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (str(current_user["id"]),))
        cur.execute(
            "SELECT COUNT(*) AS cnt FROM wishlist_items WHERE user_id = %s",
            (current_user["id"],),
        )
        if cur.fetchone()["cnt"] >= max_items:
            raise HTTPException(status_code=422, detail=f"Wishlist limit of {max_items} reached")
        try:
            cur.execute(
                "INSERT INTO wishlist_items (user_id, product_id) VALUES (%s, %s) RETURNING id, product_id",
                (current_user["id"], product_id),
            )
            return dict(cur.fetchone())
        except psycopg2.errors.UniqueViolation:
            conn.rollback()
            raise HTTPException(status_code=409, detail="Item already in wishlist")


@router.delete("/{product_id}", status_code=204)
def remove_from_wishlist(
    product_id: str,
    conn=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    with conn.cursor() as cur:
        cur.execute(
            "DELETE FROM wishlist_items WHERE user_id = %s AND product_id = %s",
            (current_user["id"], product_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Item not in wishlist")
