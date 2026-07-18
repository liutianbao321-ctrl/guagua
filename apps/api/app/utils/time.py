from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from app.core.config import get_settings


SHANGHAI_TZ = ZoneInfo("Asia/Shanghai")


def now_shanghai() -> datetime:
    settings = get_settings()
    if settings.reference_now:
        return datetime.fromisoformat(settings.reference_now)
    return datetime.now(SHANGHAI_TZ)


def iso_now() -> str:
    return now_shanghai().isoformat()
