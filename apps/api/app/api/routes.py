from __future__ import annotations

import json
import uuid
from contextlib import ExitStack
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import quote

from agentscope.event import (
    ReplyEndEvent,
    TextBlockDeltaEvent,
    ToolResultEndEvent,
    ToolResultStartEvent,
    ToolResultTextDeltaEvent,
)
from agentscope.message import Msg, TextBlock
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from sse_starlette import EventSourceResponse

from app.core.config import get_settings
from app.db.session import db_session
from app.schemas.chat import (
    AttachmentSummary,
    ChatRequest,
    SessionDetail,
    SessionMessage,
    SessionSummary,
)
from app.services.agent_runtime import build_agent
from app.services.divination import decide_method, meihua_cast, random_hexagram
from app.services.image_upload import prepare_upload
from app.services.object_storage import get_object_storage
from app.services.session_repository import SessionRepository
from app.services.vision import analyze_images


router = APIRouter()
settings = get_settings()
object_storage = get_object_storage()
ALLOWED_ATTACHMENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
}


def _make_msg(role: str, content: str) -> Msg:
    return Msg(name=role, role=role, content=[TextBlock(text=content)])


def _build_user_message(payload: ChatRequest, observation: dict[str, Any] | None = None) -> str:
    if not payload.context and not observation:
        return payload.message
    context_lines: list[str] = []
    for key, value in (payload.context or {}).items():
        if value in (None, "", [], {}):
            continue
        if isinstance(value, list):
            joined = " / ".join(str(item) for item in value if item)
            if joined:
                context_lines.append(f"- {key}: {joined}")
        else:
            context_lines.append(f"- {key}: {value}")
    if observation:
        summary = observation.get("summary")
        highlights = observation.get("highlights") or []
        if summary:
            context_lines.append(f"- 图片观察摘要: {summary}")
        if highlights:
            context_lines.append(f"- 图片观察细节: {' / '.join(str(item) for item in highlights)}")
    if not context_lines:
        return payload.message
    return (
        f"{payload.message}\n\n"
        f"【咨询模式】{payload.mode}\n"
        f"【补充资料】\n" + "\n".join(context_lines)
    )


def _activity_payload(stage: str, title: str, detail: str, status: str = "done") -> dict[str, Any]:
    return {
        "id": str(uuid.uuid4()),
        "stage": stage,
        "title": title,
        "detail": detail,
        "status": status,
    }


def _serialize_attachment(attachment: Any) -> AttachmentSummary:
    return AttachmentSummary(
        id=attachment.id,
        session_id=attachment.session_id,
        kind=attachment.kind,
        original_name=attachment.original_name,
        mime_type=attachment.mime_type,
        file_size=attachment.file_size,
        metadata_json=attachment.metadata_json,
        observation=attachment.observation,
        created_at=attachment.created_at,
        thumbnail_url=f"/api/attachments/{attachment.id}/thumbnail",
        file_url=f"/api/attachments/{attachment.id}/file",
    )


@router.get("/sessions", response_model=list[SessionSummary])
def list_sessions() -> list[SessionSummary]:
    with db_session() as db:
        repo = SessionRepository(db)
        rows = repo.list_sessions()
        return [
            SessionSummary(
                id=row.id,
                title=row.title,
                question=row.question,
                method=row.method,
                master=row.master,
                mode=row.mode,
                intake=row.intake,
                attachment_ids=row.attachment_ids,
                observation=row.observation,
                reading_summary=row.reading_summary,
                created_at=row.created_at,
                updated_at=row.updated_at,
                hexagram=row.hexagram,
            )
            for row in rows
        ]


@router.get("/sessions/{session_id}", response_model=SessionDetail)
def get_session(session_id: str) -> SessionDetail:
    with db_session() as db:
        repo = SessionRepository(db)
        snapshot = repo.get_session(session_id)
        if not snapshot:
            raise HTTPException(status_code=404, detail="Session not found")
        row = snapshot.session
        return SessionDetail(
            id=row.id,
            title=row.title,
            question=row.question,
            method=row.method,
            master=row.master,
            mode=row.mode,
            intake=row.intake,
            attachment_ids=row.attachment_ids,
            observation=row.observation,
            reading_summary=row.reading_summary,
            created_at=row.created_at,
            updated_at=row.updated_at,
            hexagram=row.hexagram,
            messages=[
                SessionMessage(
                    role=message.role,
                    content=message.content,
                    created_at=message.created_at,
                )
                for message in snapshot.messages
            ],
            attachments=[_serialize_attachment(item) for item in snapshot.attachments],
        )


@router.post("/attachments", response_model=AttachmentSummary)
async def upload_attachment(
    file: UploadFile = File(...),
    kind: str = Form(...),
    session_id: str | None = Form(default=None),
) -> AttachmentSummary:
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_ATTACHMENT_TYPES:
        raise HTTPException(status_code=415, detail="Only JPEG, PNG, WebP, HEIC images are supported")
    suffix = Path(file.filename or "upload.bin").suffix or ".bin"
    try:
        prepared = prepare_upload(
            file.file,
            content_type=content_type,
            suffix=suffix,
            temp_dir=settings.upload_temp_dir,
            max_bytes=settings.upload_max_bytes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc

    date_path = datetime.now(timezone.utc).strftime("%Y/%m")
    object_key = f"attachments/{date_path}/{uuid.uuid4()}{prepared.suffix}"
    try:
        stored = object_storage.put_file(
            prepared.path,
            object_key,
            prepared.content_type,
        )
    finally:
        prepared.path.unlink(missing_ok=True)
    try:
        with db_session() as db:
            repo = SessionRepository(db)
            attachment = repo.create_attachment(
                kind=kind,
                original_name=file.filename or Path(object_key).name,
                mime_type=prepared.content_type,
                storage_path=stored.storage_path,
                file_size=stored.file_size,
                metadata_json={
                    **stored.metadata,
                    "suffix": prepared.suffix,
                    "original_size": prepared.original_size,
                    "optimized": prepared.optimized,
                },
                session_id=session_id,
            )
            return _serialize_attachment(attachment)
    except Exception:
        object_storage.delete(stored.storage_path)
        raise


@router.get("/attachments/{attachment_id}/thumbnail")
def get_attachment_thumbnail(attachment_id: str) -> StreamingResponse:
    with db_session() as db:
        repo = SessionRepository(db)
        attachment = repo.get_attachment(attachment_id)
        if not attachment:
            raise HTTPException(status_code=404, detail="Attachment not found")
        storage_path = attachment.storage_path
        mime_type = attachment.mime_type
        original_name = attachment.original_name
    return StreamingResponse(
        object_storage.iter_file(storage_path),
        media_type=mime_type,
        headers={
            "Content-Disposition": (
                f"inline; filename*=UTF-8''{quote(Path(original_name).name)}"
            )
        },
    )


@router.get("/attachments/{attachment_id}/file")
def get_attachment_file(attachment_id: str) -> FileResponse:
    return get_attachment_thumbnail(attachment_id)


@router.delete("/attachments/{attachment_id}")
def delete_attachment(attachment_id: str) -> dict[str, bool]:
    with db_session() as db:
        repo = SessionRepository(db)
        attachment = repo.get_attachment(attachment_id)
        if not attachment:
            return {"ok": True}
        storage_path = attachment.storage_path
        repo.delete_attachment(attachment_id)
        object_storage.delete(storage_path)
        return {"ok": True}


@router.post("/chat")
async def chat(payload: ChatRequest) -> EventSourceResponse:
    def make_event(event: str, data: dict[str, Any]) -> dict[str, str]:
        return {"event": event, "data": json.dumps(data, ensure_ascii=False)}

    async def stream() -> Any:
        with db_session() as db:
            repo = SessionRepository(db)
            snapshot = repo.get_session(payload.session_id) if payload.session_id else None
            attachment_ids = payload.attachment_ids or (
                snapshot.session.attachment_ids if snapshot else []
            ) or []

            if snapshot:
                session_row = snapshot.session
            else:
                session_row = repo.create_session(
                    question=payload.message,
                    method=payload.method,
                    master=payload.master,
                    mode=payload.mode,
                    intake=payload.intake,
                    attachment_ids=attachment_ids,
                )
                snapshot = repo.get_session(session_row.id)
            assert snapshot is not None

            # Emit the session anchor before optional vision work. The client can
            # leave the ritual screen immediately while image analysis continues
            # in the same SSE stream and updates the reading page as it completes.
            yield make_event(
                "meta",
                {
                    "session_id": session_row.id,
                    "master": payload.master,
                    "method": snapshot.session.method or payload.method,
                    "mode": payload.mode,
                    "anchored": bool(snapshot.session.hexagram),
                    "observation": snapshot.session.observation,
                },
            )

            if attachment_ids:
                repo.bind_attachments(session_row.id, attachment_ids)

            observation = snapshot.session.observation
            if not observation and payload.mode in {"palm", "face", "home"} and attachment_ids:
                yield make_event(
                    "activity",
                    _activity_payload(
                        "vision",
                        "正在观察图片",
                        "先提炼图片里能看见的事实，再进入卦象推演。",
                        "running",
                    ),
                )
                attachments = [repo.get_attachment(item) for item in attachment_ids]
                try:
                    with ExitStack() as stack:
                        image_paths = [
                            stack.enter_context(
                                object_storage.materialize(
                                    attachment.storage_path,
                                    attachment.metadata_json,
                                )
                            )
                            for attachment in attachments
                            if attachment
                        ]
                        observation = await analyze_images(
                            mode=payload.mode,
                            intake=payload.intake,
                            image_paths=image_paths,
                        )
                    repo.update_session(
                        session_row.id,
                        observation=observation,
                        attachment_ids=attachment_ids,
                    )
                    for attachment in attachments:
                        if attachment:
                            repo.update_attachment_observation(attachment.id, observation)
                    db.flush()
                    yield make_event("observation", observation)
                    yield make_event(
                        "activity",
                        _activity_payload(
                            "vision",
                            "图片观察已完成",
                            observation.get("summary", "已提取图片观察要点。"),
                        ),
                    )
                except Exception as exc:
                    yield make_event(
                        "activity",
                        _activity_payload(
                            "vision",
                            "图片观察失败",
                            f"视觉模型未成功返回，已继续使用文字资料：{exc}",
                            "error",
                        ),
                    )

            enriched_message = _build_user_message(payload, observation)
            repo.append_message(session_row.id, "user", enriched_message)
            repo.update_session(
                session_row.id,
                master=payload.master,
                mode=payload.mode,
                intake=payload.intake,
                attachment_ids=attachment_ids,
                observation=observation,
            )
            db.flush()

            yield make_event(
                "activity",
                _activity_payload(
                    "intake",
                    "已接收咨询",
                    f"模式：{payload.mode}；已整理问题与补充资料。",
                ),
            )

            actual_method = snapshot.session.method
            anchored_hexagram = snapshot.session.hexagram
            if not anchored_hexagram:
                yield make_event(
                    "activity",
                    _activity_payload(
                        "route",
                        "判断术数",
                        "正在根据问题类型与资料完整度选择更合适的起卦方式。",
                        "running",
                    ),
                )
                actual_method = decide_method(payload.message, payload.method)
                yield make_event(
                    "activity",
                    _activity_payload(
                        "route",
                        "术数已确定",
                        f"本轮采用：{'梅花易数' if actual_method == 'meihua' else '六爻'}。",
                    ),
                )
                yield make_event(
                    "activity",
                    _activity_payload(
                        "cast",
                        "开始起卦",
                        "正在根据提问与资料生成本轮锚定卦象。",
                        "running",
                    ),
                )
                anchored_hexagram = (
                    meihua_cast(payload.message)
                    if actual_method == "meihua"
                    else random_hexagram(payload.message)
                )
                repo.update_session(
                    session_row.id,
                    method=actual_method,
                    master=payload.master,
                    mode=payload.mode,
                    intake=payload.intake,
                    attachment_ids=attachment_ids,
                    observation=observation,
                    hexagram=anchored_hexagram,
                )
                db.flush()
                yield make_event(
                    "activity",
                    _activity_payload(
                        "cast",
                        "卦象已落定",
                        anchored_hexagram.get("summary", "已生成本轮卦象。"),
                    ),
                )
            else:
                yield make_event(
                    "activity",
                    _activity_payload(
                        "anchor",
                        "沿用旧卦",
                        "检测到这是追问，本轮直接沿用已锚定卦象继续解读。",
                    ),
                )

            yield make_event(
                "meta",
                {
                    "session_id": session_row.id,
                    "master": payload.master,
                    "method": actual_method,
                    "mode": payload.mode,
                    "anchored": bool(snapshot.session.hexagram),
                    "observation": observation,
                },
            )
            if anchored_hexagram:
                yield make_event("hexagram", anchored_hexagram)

            agent = build_agent(
                repo=repo,
                session_id=session_row.id,
                master=payload.master,
                requested_method=actual_method,
                anchored_hexagram=anchored_hexagram,
            )

            if snapshot.messages:
                await agent.observe(
                    [_make_msg(message.role, message.content) for message in snapshot.messages]
                )
            if observation:
                await agent.observe(
                    # AgentScope observe() accepts conversation roles only. Keep
                    # the vision result as a user-provided context message.
                    _make_msg("user", "图片可见观察：" + json.dumps(observation, ensure_ascii=False))
                )
            await agent.observe(_make_msg("user", enriched_message))

            yield make_event(
                "activity",
                _activity_payload(
                    "interpret",
                    "组织解读",
                    "正在结合卦象、人设、本地卦辞与图片观察生成本轮回答。",
                    "running",
                ),
            )

            tool_names: dict[str, str] = {}
            tool_buffers: dict[str, str] = {}
            assistant_text_parts: list[str] = []
            first_token_sent = False
            tool_title_map = {
                "search_gua_reference_tool": "查阅卦辞",
                "load_session_tool": "回看旧卦",
                "save_session_tool": "写入会话",
                "list_session_history_tool": "翻检历史",
                "get_current_ganzhi_tool": "校对干支",
                "random_hexagram_tool": "重新起六爻",
                "meihua_cast_tool": "重新起梅花",
            }

            async for event in agent.reply_stream():
                if isinstance(event, ToolResultStartEvent):
                    tool_names[event.tool_call_id] = event.tool_call_name
                    tool_buffers[event.tool_call_id] = ""
                    yield make_event(
                        "activity",
                        _activity_payload(
                            "tool",
                            tool_title_map.get(event.tool_call_name, "调用工具"),
                            f"工具：{event.tool_call_name}",
                            "running",
                        ),
                    )
                elif isinstance(event, ToolResultTextDeltaEvent):
                    tool_buffers[event.tool_call_id] = tool_buffers.get(event.tool_call_id, "") + event.delta
                elif isinstance(event, ToolResultEndEvent):
                    tool_name = tool_names.get(event.tool_call_id)
                    raw = tool_buffers.get(event.tool_call_id, "")
                    yield make_event(
                        "activity",
                        _activity_payload(
                            "tool",
                            tool_title_map.get(tool_name or "", "工具完成"),
                            f"{tool_name or 'tool'} 已完成。",
                        ),
                    )
                    if tool_name in {"random_hexagram_tool", "meihua_cast_tool"} and raw:
                        try:
                            cast_payload = json.loads(raw)
                            repo.update_session(
                                session_row.id,
                                method=cast_payload.get("method", payload.method),
                                master=payload.master,
                                mode=payload.mode,
                                intake=payload.intake,
                                attachment_ids=attachment_ids,
                                observation=observation,
                                hexagram=cast_payload,
                            )
                            db.flush()
                        except json.JSONDecodeError:
                            pass
                elif isinstance(event, TextBlockDeltaEvent):
                    if not first_token_sent:
                        first_token_sent = True
                        yield make_event(
                            "activity",
                            _activity_payload(
                                "interpret",
                                "开始落文",
                                "解读正文已经开始流出。",
                            ),
                        )
                    assistant_text_parts.append(event.delta)
                    yield make_event("token", {"text": event.delta})
                elif isinstance(event, ReplyEndEvent):
                    pass

            assistant_text = "".join(assistant_text_parts).strip()
            if not assistant_text and agent.state.context:
                final_text = agent.state.context[-1].get_text_content() or ""
                assistant_text = final_text.strip()

            followups = [
                "这个结果更偏近期还是中期？",
                "如果我换一种做法，卦里提示会改善吗？",
                "你能把最关键的风险点再说直白一点吗？",
            ]
            repo.append_message(session_row.id, "assistant", assistant_text)
            repo.update_session(
                session_row.id,
                method=actual_method,
                master=payload.master,
                mode=payload.mode,
                intake=payload.intake,
                attachment_ids=attachment_ids,
                observation=observation,
                reading_summary=assistant_text[:180] or snapshot.session.reading_summary,
                disclaimer_seen=True,
            )
            db.flush()

            yield make_event(
                "activity",
                _activity_payload(
                    "persist",
                    "写入会话",
                    "本轮解读、卦象与追问建议已保存，可在历史中回看与续聊。",
                ),
            )

            yield make_event("followups", {"items": followups})
            yield make_event("done", {"session_id": session_row.id})

    return EventSourceResponse(stream())
