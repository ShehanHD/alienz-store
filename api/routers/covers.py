from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field, field_validator

from api.db import get_db
from api.dependencies import require_admin
from api.uploads import delete_stored_image, store_image

_FOLDER = "covers"
# Covers span the full page width, so they are kept wider than product images.
_MAX_WIDTH = 2400
_COLUMNS = "id, image_url, headline, link_path, display_order, created_at"

router = APIRouter(tags=["covers"])


class CoverIn(BaseModel):
    image_url: str = Field(..., pattern=r"^https?://")
    headline: Optional[str] = Field(None, max_length=120)
    link_path: Optional[str] = Field(None, max_length=500)
    display_order: int = 0

    @field_validator("headline", "link_path", mode="before")
    @classmethod
    def blank_is_none(cls, value: Any) -> Any:
        return (value.strip() or None) if isinstance(value, str) else value

    @field_validator("link_path")
    @classmethod
    def same_site_only(cls, value: Optional[str]) -> Optional[str]:
        # "//host" and "/\host" are other sites to a browser.
        if value is not None and (not value.startswith("/") or value[1:2] in ("/", "\\")):
            raise ValueError("link_path must be a path on this site, such as /shop")
        return value


class ReorderItem(BaseModel):
    id: UUID
    display_order: int


def _row(r) -> dict[str, Any]:
    d = dict(r)
    d["id"] = str(d["id"])
    d["created_at"] = d["created_at"].isoformat()
    return d


@router.get("/covers")
def list_covers(conn=Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(f"SELECT {_COLUMNS} FROM covers ORDER BY display_order, created_at")
        return [_row(r) for r in cur.fetchall()]


@router.post("/covers", status_code=201, dependencies=[Depends(require_admin)])
def create_cover(body: CoverIn, conn=Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute(
            "INSERT INTO covers (image_url, headline, link_path, display_order) "
            f"VALUES (%s, %s, %s, %s) RETURNING {_COLUMNS}",
            (body.image_url, body.headline, body.link_path, body.display_order),
        )
        return _row(cur.fetchone())


@router.patch("/covers/reorder", status_code=204, dependencies=[Depends(require_admin)])
def reorder_covers(items: list[ReorderItem], conn=Depends(get_db)):
    with conn.cursor() as cur:
        for item in items:
            cur.execute(
                "UPDATE covers SET display_order=%s WHERE id=%s",
                (item.display_order, str(item.id)),
            )


@router.put("/covers/{cover_id}", dependencies=[Depends(require_admin)])
def update_cover(cover_id: UUID, body: CoverIn, conn=Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute("SELECT image_url FROM covers WHERE id = %s FOR UPDATE", (str(cover_id),))
        previous = cur.fetchone()
        if not previous:
            raise HTTPException(status_code=404, detail="Cover not found")
        cur.execute(
            "UPDATE covers SET image_url=%s, headline=%s, link_path=%s, display_order=%s "
            f"WHERE id=%s RETURNING {_COLUMNS}",
            (body.image_url, body.headline, body.link_path, body.display_order, str(cover_id)),
        )
        updated = _row(cur.fetchone())
    if previous["image_url"] != body.image_url:
        delete_stored_image(previous["image_url"], _FOLDER)
    return updated


@router.delete("/covers/{cover_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_cover(cover_id: UUID, conn=Depends(get_db)):
    with conn.cursor() as cur:
        cur.execute("DELETE FROM covers WHERE id = %s RETURNING image_url", (str(cover_id),))
        row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Cover not found")
    delete_stored_image(row["image_url"], _FOLDER)


@router.post("/admin/covers/upload-image", dependencies=[Depends(require_admin)])
def upload_cover_image(file: UploadFile = File(...)):
    return {"url": store_image(file, _FOLDER, _MAX_WIDTH)}
