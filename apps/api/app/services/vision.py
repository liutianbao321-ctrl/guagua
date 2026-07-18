from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

import httpx

from app.core.config import get_settings


def _mime_from_path(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix in {".jpg", ".jpeg"}:
        return "image/jpeg"
    if suffix == ".png":
        return "image/png"
    if suffix == ".webp":
        return "image/webp"
    return "application/octet-stream"


def _build_prompt(mode: str, intake: dict[str, Any] | None) -> str:
    intake_text = json.dumps(intake or {}, ensure_ascii=False)
    focus_map = {
        "palm": "观察掌纹、掌丘、线条深浅、手型比例与可见细节。",
        "face": "观察脸型轮廓、眉眼鼻口、神态与气色等可见信息。",
        "home": "观察空间布局、家具摆件、动线、采光和显眼物件位置。",
    }
    focus = focus_map.get(mode, "观察图像里与咨询有关的可见内容。")
    return (
        "你是呱呱的视觉观察助手，只输出可见事实，不做身份识别，不推断医学结论。"
        f"{focus}"
        "请返回 JSON，对象格式为 "
        '{"summary":"一句总述","highlights":["可见点1"],"cautions":["拍摄局限"],"structured":{"field":"value"}}。'
        f" 用户补充资料：{intake_text}"
    )


def _normalize_observation(payload: dict[str, Any]) -> dict[str, Any]:
    highlights = payload.get("highlights")
    cautions = payload.get("cautions")
    structured = payload.get("structured")
    return {
        "summary": str(payload.get("summary", "")).strip(),
        "highlights": [str(item).strip() for item in highlights if isinstance(item, str) and item.strip()]
        if isinstance(highlights, list)
        else [],
        "cautions": [str(item).strip() for item in cautions if isinstance(item, str) and item.strip()]
        if isinstance(cautions, list)
        else [],
        "structured": {
            str(key): str(value)
            for key, value in structured.items()
            if str(key).strip() and str(value).strip()
        }
        if isinstance(structured, dict)
        else {},
    }


async def analyze_images(
    *,
    mode: str,
    intake: dict[str, Any] | None,
    image_paths: list[Path],
) -> dict[str, Any]:
    if not image_paths:
        return {}
    settings = get_settings()
    content: list[dict[str, Any]] = [{"type": "text", "text": _build_prompt(mode, intake)}]
    for path in image_paths[:4]:
        encoded = base64.b64encode(path.read_bytes()).decode("ascii")
        mime = _mime_from_path(path)
        content.append({"type": "image_url", "image_url": {"url": f"data:{mime};base64,{encoded}"}})

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.dashscope_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.qwen_vl_model,
                "temperature": 0.3,
                "stream": False,
                "messages": [{"role": "user", "content": content}],
                "response_format": {"type": "json_object"},
            },
        )
        response.raise_for_status()
        payload = response.json()
        message = payload["choices"][0]["message"]["content"]
        if isinstance(message, list):
            text = "".join(part.get("text", "") for part in message if isinstance(part, dict))
        else:
            text = str(message)
        try:
            return _normalize_observation(json.loads(text))
        except json.JSONDecodeError:
            return _normalize_observation({
                "summary": text.strip(),
                "highlights": [],
                "cautions": ["视觉模型返回了非结构化文本，已按摘要保存。"],
                "structured": {},
            })
