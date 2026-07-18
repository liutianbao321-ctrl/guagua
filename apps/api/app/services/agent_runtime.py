from __future__ import annotations

import json
from typing import Any

from agentscope.agent import Agent, ReActConfig
from agentscope.credential import DashScopeCredential
from agentscope.permission import PermissionBehavior, PermissionDecision
from functools import lru_cache

from agentscope.skill._local_loader import LocalSkillLoader
from agentscope.tool import FunctionTool, ToolChunk, Toolkit
from agentscope.message import TextBlock
from agentscope.model import DashScopeChatModel

from app.core.config import get_settings
from app.services.divination import (
    get_current_ganzhi_payload,
    meihua_cast,
    random_hexagram,
    search_gua_reference,
)
from app.services.prompting import build_system_prompt
from app.services.session_repository import SessionRepository


class AutoFunctionTool(FunctionTool):
    async def check_permissions(self, *_args: Any, **_kwargs: Any) -> PermissionDecision:
        return PermissionDecision(
            behavior=PermissionBehavior.ALLOW,
            message="auto-allow",
        )


def _tool_chunk(payload: dict[str, Any]) -> ToolChunk:
    return ToolChunk(
        content=[TextBlock(text=json.dumps(payload, ensure_ascii=False))],
        metadata=payload,
    )


def build_tools(repo: SessionRepository, session_id: str) -> list[AutoFunctionTool]:
    def random_hexagram_tool(question: str) -> ToolChunk:
        """生成六爻卦象。适合现实决策、竞争、感情进退、面试、财务走势等问题。"""
        return _tool_chunk(random_hexagram(question))

    def meihua_cast_tool(question: str, numbers: list[int] | None = None) -> ToolChunk:
        """生成梅花易数卦象。适合灵感、时机、抽象趋势、快速判断类问题。"""
        return _tool_chunk(meihua_cast(question, numbers))

    def search_gua_reference_tool(gua_name: str) -> ToolChunk:
        """查询本地卦辞、象辞、爻辞参考。"""
        return _tool_chunk(search_gua_reference(gua_name))

    def get_current_ganzhi_tool(datetime_iso: str | None = None) -> ToolChunk:
        """获取当前或指定时间的干支信息。"""
        return _tool_chunk(get_current_ganzhi_payload(datetime_iso))

    def save_session_tool(session_data: dict[str, Any]) -> ToolChunk:
        """将会话摘要写入存储。"""
        repo.update_session(
            session_id,
            method=session_data.get("method"),
            master=session_data.get("master"),
            hexagram=session_data.get("hexagram"),
            reading_summary=session_data.get("reading_summary"),
            disclaimer_seen=session_data.get("disclaimer_seen"),
        )
        return _tool_chunk({"session_id": session_id, "saved": True})

    def load_session_tool(target_session_id: str) -> ToolChunk:
        """读取一个历史会话详情。"""
        snapshot = repo.get_session(target_session_id)
        if not snapshot:
            return _tool_chunk({"found": False, "session_id": target_session_id})
        return _tool_chunk(
            {
                "found": True,
                "session_id": snapshot.session.id,
                "question": snapshot.session.question,
                "method": snapshot.session.method,
                "master": snapshot.session.master,
                "hexagram": snapshot.session.hexagram,
                "messages": [
                    {"role": message.role, "content": message.content}
                    for message in snapshot.messages
                ],
            }
        )

    def list_session_history_tool(limit: int = 12) -> ToolChunk:
        """列出近期历史会话。"""
        rows = repo.list_sessions(limit=limit)
        return _tool_chunk(
            {
                "sessions": [
                    {
                        "id": row.id,
                        "question": row.question,
                        "method": row.method,
                        "master": row.master,
                        "reading_summary": row.reading_summary,
                        "created_at": row.created_at.isoformat() if row.created_at else None,
                    }
                    for row in rows
                ]
            }
        )

    tool_defs = [
        random_hexagram_tool,
        meihua_cast_tool,
        search_gua_reference_tool,
        get_current_ganzhi_tool,
        save_session_tool,
        load_session_tool,
        list_session_history_tool,
    ]
    return [AutoFunctionTool(func) for func in tool_defs]


@lru_cache(maxsize=1)
def _get_skill_loader() -> LocalSkillLoader:
    settings = get_settings()
    return LocalSkillLoader(str(settings.skills_dir), scan_subdir=True)


def build_agent(
    *,
    repo: SessionRepository,
    session_id: str,
    master: str,
    requested_method: str,
    anchored_hexagram: dict[str, Any] | None,
) -> Agent:
    settings = get_settings()
    credential = DashScopeCredential(api_key=settings.dashscope_api_key)
    parameters = DashScopeChatModel.Parameters(temperature=0.55, top_p=0.9, parallel_tool_calls=False)
    model = DashScopeChatModel(
        credential=credential,
        model=settings.qwen_model,
        parameters=parameters,
        stream=True,
    )
    toolkit = Toolkit(
        tools=build_tools(repo, session_id),
        skills_or_loaders=[_get_skill_loader()],
    )
    return Agent(
        name="guagua",
        system_prompt=build_system_prompt(
            master=master,
            requested_method=requested_method,
            session_id=session_id,
            anchored_hexagram=anchored_hexagram,
        ),
        model=model,
        toolkit=toolkit,
        react_config=ReActConfig(max_iters=3),
    )
