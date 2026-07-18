from __future__ import annotations

import contextlib
import shutil
import tempfile
from collections.abc import Generator, Iterator
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any, BinaryIO

from minio import Minio

from app.core.config import get_settings


@dataclass(frozen=True)
class StoredObject:
    storage_path: str
    file_size: int
    metadata: dict[str, Any]


class ObjectStorage:
    backend = "local"

    def ensure_ready(self) -> None:
        return None

    def put_file(self, source: Path, object_key: str, content_type: str) -> StoredObject:
        raise NotImplementedError

    @contextlib.contextmanager
    def materialize(
        self,
        storage_path: str,
        metadata: dict[str, Any] | None = None,
    ) -> Generator[Path, None, None]:
        raise NotImplementedError

    def iter_file(self, storage_path: str) -> Iterator[bytes]:
        raise NotImplementedError

    def delete(self, storage_path: str) -> None:
        raise NotImplementedError

    def healthcheck(self) -> bool:
        raise NotImplementedError


class LocalObjectStorage(ObjectStorage):
    backend = "local"

    def __init__(self, root: Path) -> None:
        self.root = root
        self.root.mkdir(parents=True, exist_ok=True)

    def put_file(self, source: Path, object_key: str, content_type: str) -> StoredObject:
        target = self.root / Path(object_key).name
        shutil.move(str(source), target)
        return StoredObject(
            storage_path=str(target),
            file_size=target.stat().st_size,
            metadata={"storage_backend": self.backend, "object_key": target.name},
        )

    @contextlib.contextmanager
    def materialize(
        self,
        storage_path: str,
        metadata: dict[str, Any] | None = None,
    ) -> Generator[Path, None, None]:
        path = Path(storage_path)
        if not path.is_file():
            raise FileNotFoundError(path)
        yield path

    def iter_file(self, storage_path: str) -> Iterator[bytes]:
        with Path(storage_path).open("rb") as source:
            while chunk := source.read(64 * 1024):
                yield chunk

    def delete(self, storage_path: str) -> None:
        Path(storage_path).unlink(missing_ok=True)

    def healthcheck(self) -> bool:
        return self.root.is_dir()


class MinioObjectStorage(ObjectStorage):
    backend = "minio"

    def __init__(
        self,
        *,
        endpoint: str,
        access_key: str,
        secret_key: str,
        bucket: str,
        secure: bool,
        temp_dir: Path,
    ) -> None:
        self.client = Minio(
            endpoint,
            access_key=access_key,
            secret_key=secret_key,
            secure=secure,
        )
        self.bucket = bucket
        self.temp_dir = temp_dir
        self.temp_dir.mkdir(parents=True, exist_ok=True)

    def ensure_ready(self) -> None:
        if not self.client.bucket_exists(self.bucket):
            self.client.make_bucket(self.bucket)

    def put_file(self, source: Path, object_key: str, content_type: str) -> StoredObject:
        self.ensure_ready()
        size = source.stat().st_size
        self.client.fput_object(
            self.bucket,
            object_key,
            str(source),
            content_type=content_type,
        )
        source.unlink(missing_ok=True)
        return StoredObject(
            storage_path=object_key,
            file_size=size,
            metadata={
                "storage_backend": self.backend,
                "bucket": self.bucket,
                "object_key": object_key,
            },
        )

    @contextlib.contextmanager
    def materialize(
        self,
        storage_path: str,
        metadata: dict[str, Any] | None = None,
    ) -> Generator[Path, None, None]:
        suffix = str((metadata or {}).get("suffix") or Path(storage_path).suffix or ".bin")
        with tempfile.NamedTemporaryFile(
            dir=self.temp_dir,
            suffix=suffix,
            delete=False,
        ) as temporary:
            target = Path(temporary.name)
        try:
            self.client.fget_object(self.bucket, storage_path, str(target))
            yield target
        finally:
            target.unlink(missing_ok=True)

    def iter_file(self, storage_path: str) -> Iterator[bytes]:
        response = self.client.get_object(self.bucket, storage_path)
        try:
            while chunk := response.read(64 * 1024):
                yield chunk
        finally:
            response.close()
            response.release_conn()

    def delete(self, storage_path: str) -> None:
        self.client.remove_object(self.bucket, storage_path)

    def healthcheck(self) -> bool:
        try:
            return self.client.bucket_exists(self.bucket)
        except Exception:
            return False


def _normalize_minio_endpoint(endpoint: str) -> tuple[str, bool | None]:
    value = endpoint.rstrip("/")
    if value.startswith("https://"):
        return value.removeprefix("https://"), True
    if value.startswith("http://"):
        return value.removeprefix("http://"), False
    return value, None


@lru_cache
def get_object_storage() -> ObjectStorage:
    settings = get_settings()
    if settings.object_storage_backend.lower() != "minio":
        return LocalObjectStorage(settings.upload_dir)

    missing = [
        name
        for name, value in (
            ("MINIO_ENDPOINT", settings.minio_endpoint),
            ("MINIO_ACCESS_KEY", settings.minio_access_key),
            ("MINIO_SECRET_KEY", settings.minio_secret_key),
        )
        if not value
    ]
    if missing:
        raise RuntimeError(f"Missing MinIO settings: {', '.join(missing)}")

    endpoint, endpoint_secure = _normalize_minio_endpoint(settings.minio_endpoint or "")
    storage = MinioObjectStorage(
        endpoint=endpoint,
        access_key=settings.minio_access_key or "",
        secret_key=settings.minio_secret_key or "",
        bucket=settings.minio_bucket,
        secure=settings.minio_secure if endpoint_secure is None else endpoint_secure,
        temp_dir=settings.upload_temp_dir,
    )
    storage.ensure_ready()
    return storage


def copy_limited(source: BinaryIO, target: BinaryIO, max_bytes: int) -> int:
    total = 0
    while chunk := source.read(1024 * 1024):
        total += len(chunk)
        if total > max_bytes:
            raise ValueError(f"File exceeds the {max_bytes // (1024 * 1024)} MB limit")
        target.write(chunk)
    return total
