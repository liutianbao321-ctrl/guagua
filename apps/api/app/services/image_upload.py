from __future__ import annotations

import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO

from PIL import Image, ImageOps, UnidentifiedImageError

from app.services.object_storage import copy_limited


Image.MAX_IMAGE_PIXELS = 25_000_000


@dataclass(frozen=True)
class PreparedUpload:
    path: Path
    content_type: str
    suffix: str
    original_size: int
    optimized: bool


def prepare_upload(
    source: BinaryIO,
    *,
    content_type: str,
    suffix: str,
    temp_dir: Path,
    max_bytes: int,
) -> PreparedUpload:
    temp_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=temp_dir, suffix=suffix, delete=False) as temporary:
        raw_path = Path(temporary.name)
        try:
            original_size = copy_limited(source, temporary, max_bytes)
        except Exception:
            raw_path.unlink(missing_ok=True)
            raise

    if not content_type.startswith("image/"):
        return PreparedUpload(raw_path, content_type, suffix, original_size, False)

    optimized_path = raw_path.with_suffix(".webp")
    try:
        with Image.open(raw_path) as opened:
            image = ImageOps.exif_transpose(opened)
            image.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
            if image.mode in {"RGBA", "LA"}:
                background = Image.new("RGB", image.size, "white")
                background.paste(image, mask=image.getchannel("A"))
                image = background
            elif image.mode != "RGB":
                image = image.convert("RGB")
            image.save(optimized_path, "WEBP", quality=82, method=6)
    except Image.DecompressionBombError as exc:
        raw_path.unlink(missing_ok=True)
        optimized_path.unlink(missing_ok=True)
        raise ValueError("Image dimensions are too large") from exc
    except (OSError, UnidentifiedImageError):
        optimized_path.unlink(missing_ok=True)
        return PreparedUpload(raw_path, content_type, suffix, original_size, False)

    if optimized_path.stat().st_size >= raw_path.stat().st_size:
        optimized_path.unlink(missing_ok=True)
        return PreparedUpload(raw_path, content_type, suffix, original_size, False)

    raw_path.unlink(missing_ok=True)
    return PreparedUpload(optimized_path, "image/webp", ".webp", original_size, True)
