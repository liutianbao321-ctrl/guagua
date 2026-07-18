from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[4]
DEFAULT_SQLITE_PATH = ROOT_DIR / "data" / "guagua.db"


class Settings(BaseSettings):
    dashscope_api_key: str
    qwen_model: str = "qwen-plus"
    qwen_vl_model: str = "qwen-vl-plus"
    database_url: str | None = None
    storage_fallback: str = "sqlite"
    object_storage_backend: str = "local"
    minio_endpoint: str | None = None
    minio_access_key: str | None = None
    minio_secret_key: str | None = None
    minio_secure: bool = False
    minio_bucket: str = "guagua-assets"
    upload_max_bytes: int = 10 * 1024 * 1024
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    cors_origins: str = (
        "http://localhost:3000,http://localhost:5173,"
        "http://127.0.0.1:3000,http://127.0.0.1:5173"
    )
    app_name: str = "呱呱 API"
    app_timezone: str = "Asia/Shanghai"
    reference_now: str = "2026-07-17T12:00:00+08:00"

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @computed_field  # type: ignore[prop-decorator]
    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        DEFAULT_SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{DEFAULT_SQLITE_PATH}"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @computed_field  # type: ignore[prop-decorator]
    @property
    def skills_dir(self) -> Path:
        return ROOT_DIR / "skills"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def data_dir(self) -> Path:
        return ROOT_DIR / "data"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def upload_dir(self) -> Path:
        path = self.data_dir / "uploads"
        path.mkdir(parents=True, exist_ok=True)
        return path

    @computed_field  # type: ignore[prop-decorator]
    @property
    def upload_temp_dir(self) -> Path:
        path = self.data_dir / "tmp"
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
