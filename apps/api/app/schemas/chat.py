from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    session_id: str | None = None
    message: str = Field(min_length=1)
    master: str = "tiekou"
    method: str = "auto"
    mode: str = "general"
    context: dict[str, Any] | None = None
    intake: dict[str, Any] | None = None
    attachment_ids: list[str] | None = None


class SessionMessage(BaseModel):
    role: str
    content: str
    created_at: datetime


class SessionSummary(BaseModel):
    id: str
    title: str | None
    question: str
    method: str
    master: str
    mode: str
    intake: dict[str, Any] | None
    attachment_ids: list[str] | None = None
    observation: dict[str, Any] | None = None
    reading_summary: str | None
    created_at: datetime
    updated_at: datetime
    hexagram: dict[str, Any] | None


class AttachmentSummary(BaseModel):
    id: str
    session_id: str | None
    kind: str
    original_name: str
    mime_type: str
    file_size: int
    metadata_json: dict[str, Any] | None = None
    observation: dict[str, Any] | None = None
    created_at: datetime
    thumbnail_url: str
    file_url: str


class SessionDetail(SessionSummary):
    messages: list[SessionMessage]
    attachments: list[AttachmentSummary] = Field(default_factory=list)
