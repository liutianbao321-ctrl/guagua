from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import Any

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.db.models import AttachmentRecord, MessageRecord, SessionRecord


@dataclass
class SessionSnapshot:
    session: SessionRecord
    messages: list[MessageRecord]
    attachments: list[AttachmentRecord]


class SessionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_sessions(self, limit: int = 50) -> list[SessionRecord]:
        stmt = select(SessionRecord).order_by(desc(SessionRecord.updated_at)).limit(limit)
        return list(self.db.scalars(stmt))

    def get_session(self, session_id: str) -> SessionSnapshot | None:
        session = self.db.get(SessionRecord, session_id)
        if not session:
            return None
        stmt = (
            select(MessageRecord)
            .where(MessageRecord.session_id == session_id)
            .order_by(MessageRecord.created_at.asc(), MessageRecord.id.asc())
        )
        messages = list(self.db.scalars(stmt))
        attachment_stmt = (
            select(AttachmentRecord)
            .where(AttachmentRecord.session_id == session_id)
            .order_by(AttachmentRecord.created_at.asc())
        )
        attachments = list(self.db.scalars(attachment_stmt))
        return SessionSnapshot(session=session, messages=messages, attachments=attachments)

    def create_session(
        self,
        question: str,
        method: str,
        master: str,
        mode: str = "general",
        intake: dict[str, Any] | None = None,
        attachment_ids: list[str] | None = None,
        observation: dict[str, Any] | None = None,
    ) -> SessionRecord:
        record = SessionRecord(
            id=str(uuid.uuid4()),
            title=question[:60],
            question=question,
            method=method,
            master=master,
            mode=mode,
            intake=intake,
            attachment_ids=attachment_ids,
            observation=observation,
        )
        self.db.add(record)
        self.db.flush()
        return record

    def append_message(self, session_id: str, role: str, content: str) -> MessageRecord:
        message = MessageRecord(session_id=session_id, role=role, content=content)
        self.db.add(message)
        self.db.flush()
        return message

    def create_attachment(
        self,
        *,
        kind: str,
        original_name: str,
        mime_type: str,
        storage_path: str,
        file_size: int,
        metadata_json: dict[str, Any] | None = None,
        session_id: str | None = None,
        observation: dict[str, Any] | None = None,
    ) -> AttachmentRecord:
        attachment = AttachmentRecord(
            id=str(uuid.uuid4()),
            session_id=session_id,
            kind=kind,
            original_name=original_name,
            mime_type=mime_type,
            storage_path=storage_path,
            file_size=file_size,
            metadata_json=metadata_json,
            observation=observation,
        )
        self.db.add(attachment)
        self.db.flush()
        return attachment

    def get_attachment(self, attachment_id: str) -> AttachmentRecord | None:
        return self.db.get(AttachmentRecord, attachment_id)

    def bind_attachments(self, session_id: str, attachment_ids: list[str]) -> list[AttachmentRecord]:
        attachments: list[AttachmentRecord] = []
        for attachment_id in attachment_ids:
            attachment = self.db.get(AttachmentRecord, attachment_id)
            if not attachment:
                continue
            attachment.session_id = session_id
            self.db.add(attachment)
            attachments.append(attachment)
        self.db.flush()
        return attachments

    def update_attachment_observation(
        self,
        attachment_id: str,
        observation: dict[str, Any] | None,
    ) -> AttachmentRecord:
        attachment = self.db.get(AttachmentRecord, attachment_id)
        if not attachment:
            raise KeyError(f"Unknown attachment {attachment_id}")
        attachment.observation = observation
        self.db.add(attachment)
        self.db.flush()
        return attachment

    def delete_attachment(self, attachment_id: str) -> None:
        attachment = self.db.get(AttachmentRecord, attachment_id)
        if not attachment:
            return
        self.db.delete(attachment)
        self.db.flush()

    def update_session(
        self,
        session_id: str,
        *,
        method: str | None = None,
        master: str | None = None,
        mode: str | None = None,
        intake: dict[str, Any] | None = None,
        attachment_ids: list[str] | None = None,
        observation: dict[str, Any] | None = None,
        hexagram: dict[str, Any] | None = None,
        reading_summary: str | None = None,
        disclaimer_seen: bool | None = None,
    ) -> SessionRecord:
        session = self.db.get(SessionRecord, session_id)
        if not session:
            raise KeyError(f"Unknown session {session_id}")
        if method is not None:
            session.method = method
        if master is not None:
            session.master = master
        if mode is not None:
            session.mode = mode
        if intake is not None:
            session.intake = intake
        if attachment_ids is not None:
            session.attachment_ids = attachment_ids
        if observation is not None:
            session.observation = observation
        if hexagram is not None:
            session.hexagram = hexagram
        if reading_summary is not None:
            session.reading_summary = reading_summary
        if disclaimer_seen is not None:
            session.disclaimer_seen = disclaimer_seen
        self.db.add(session)
        self.db.flush()
        return session
