"""Image upload and clean-up shared by the routers that store one image per record."""
import logging
import uuid

from fastapi import HTTPException, UploadFile

from api.config import settings
from api.image_processor import process_image
from api.storage import delete_files, upload_file

logger = logging.getLogger(__name__)

_ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
_MB = 1024 * 1024
_MAX_SIZE_MB = 10


def store_image(file: UploadFile, folder: str, max_width: int) -> str:
    """Validate, resize and store an uploaded image under `folder`. Returns its public URL."""
    if file.content_type not in _ALLOWED_TYPES:
        raise HTTPException(status_code=422, detail="Unsupported format. Allowed: jpeg, png, webp, gif")

    try:
        data = file.file.read()
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to read uploaded file")

    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(data) > _MAX_SIZE_MB * _MB:
        raise HTTPException(status_code=413, detail=f"File exceeds {_MAX_SIZE_MB}MB limit")

    try:
        full_bytes, _ = process_image(data, max_width=max_width)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Image processing failed: {e}")

    try:
        return upload_file(f"{folder}/{uuid.uuid4()}.webp", full_bytes)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Storage upload failed: {e}")


def delete_stored_image(url: str | None, folder: str) -> None:
    """Delete an image that `store_image` put under `folder`; any other URL is left alone.

    A failed deletion only leaves an unused file behind, so it is logged, not raised.
    """
    if not url:
        return
    prefix = f"/storage/v1/object/public/{settings.supabase_storage_bucket}/"
    _, found, path = url.partition(prefix)
    path = path.split("?", 1)[0]
    if not found or not path.startswith(f"{folder}/"):
        return
    try:
        delete_files([path])
    except Exception:
        logger.exception("Could not delete stored image %s", path)
