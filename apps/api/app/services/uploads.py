from __future__ import annotations

import hashlib
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

ALLOWED_IMAGE_TYPES: dict[str, set[str]] = {
    "image/png": {".png"},
    "image/jpeg": {".jpg", ".jpeg"},
    "image/webp": {".webp"},
}
ALLOWED_VIDEO_TYPES: dict[str, set[str]] = {
    "video/mp4": {".mp4"},
    "video/quicktime": {".mov"},
    "video/webm": {".webm"},
}
MAX_IMAGE_BYTES = 15 * 1024 * 1024   # 15 MB
MAX_VIDEO_BYTES = 50 * 1024 * 1024   # 50 MB


def _check_magic_bytes(content: bytes, mime_type: str) -> bool:
    if mime_type == "image/png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if mime_type == "image/jpeg":
        return content.startswith(b"\xff\xd8\xff")
    if mime_type == "image/webp":
        return len(content) >= 12 and content[0:4] == b"RIFF" and content[8:12] == b"WEBP"
    if mime_type in ("video/mp4", "video/quicktime"):
        return len(content) >= 12 and content[4:8] == b"ftyp"
    if mime_type == "video/webm":
        return content.startswith(b"\x1a\x45\xdf\xa3")
    return False


async def save_validated_brand_asset(
    upload: UploadFile,
    storage_root: str,
) -> dict[str, object]:
    """Validate type, extension, magic bytes, and size, then store under a safe UUID filename."""
    original_name = Path(upload.filename or "asset").name
    ext = Path(original_name).suffix.lower()
    mime = (upload.content_type or "").lower().split(";", 1)[0].strip()

    is_image = mime in ALLOWED_IMAGE_TYPES and ext in ALLOWED_IMAGE_TYPES[mime]
    is_video = mime in ALLOWED_VIDEO_TYPES and ext in ALLOWED_VIDEO_TYPES[mime]
    if not (is_image or is_video):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Allowed: PNG, JPG, WEBP images or MP4, MOV, WEBM videos.",
        )

    max_bytes = MAX_IMAGE_BYTES if is_image else MAX_VIDEO_BYTES
    data = await upload.read(max_bytes + 1)
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(data) > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {limit_mb} MB.",
        )

    if not _check_magic_bytes(data, mime):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the declared file type.",
        )

    sha256_hash = hashlib.sha256(data).hexdigest()
    safe_dir = Path(storage_root).resolve() / "brand_assets"
    safe_dir.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid4()}{ext}"
    dest = (safe_dir / stored_filename).resolve()

    # Ensure destination strictly stays inside safe_dir (defense in depth against traversal).
    if safe_dir not in dest.parents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid upload path.")

    dest.write_bytes(data)

    return {
        "file_name": original_name,
        "stored_path": f"brand_assets/{stored_filename}",
        "mime_type": mime,
        "file_size_bytes": len(data),
        "sha256_hash": sha256_hash,
    }
