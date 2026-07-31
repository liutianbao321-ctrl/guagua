from __future__ import annotations

import io
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from app.services.image_upload import prepare_upload
from app.services.object_storage import LocalObjectStorage, copy_limited


class LocalObjectStorageTest(unittest.TestCase):
    def test_round_trip_and_delete(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source.txt"
            source.write_bytes(b"guagua")
            storage = LocalObjectStorage(root / "objects")

            stored = storage.put_file(source, "attachments/example.txt", "text/plain")

            self.assertEqual(b"guagua", b"".join(storage.iter_file(stored.storage_path)))
            with storage.materialize(stored.storage_path) as materialized:
                self.assertEqual(b"guagua", materialized.read_bytes())
            storage.delete(stored.storage_path)
            self.assertFalse(Path(stored.storage_path).exists())

    def test_copy_limit(self) -> None:
        with self.assertRaises(ValueError):
            copy_limited(io.BytesIO(b"12345"), io.BytesIO(), 4)

    def test_image_is_resized_and_optimized(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            buffer = io.BytesIO()
            Image.new("RGB", (3000, 2400), "#9a7b55").save(buffer, "PNG")
            buffer.seek(0)

            prepared = prepare_upload(
                buffer,
                content_type="image/png",
                suffix=".png",
                temp_dir=Path(directory),
                max_bytes=10 * 1024 * 1024,
            )
            try:
                self.assertTrue(prepared.optimized)
                self.assertEqual("image/webp", prepared.content_type)
                with Image.open(prepared.path) as image:
                    self.assertLessEqual(max(image.size), 2048)
            finally:
                prepared.path.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
