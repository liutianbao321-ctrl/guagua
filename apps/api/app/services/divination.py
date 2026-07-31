from __future__ import annotations

import random
from typing import Any

from datetime import datetime

from lunar_python import Solar

from app.services.divination_data import (
    DAY_STEM_TO_SPIRIT_OFFSET,
    LIUQIN_ORDER,
    SIX_SPIRITS,
    TRIGRAM_INDEX,
    get_hexagram_by_binary,
)
from app.utils.time import now_shanghai


def get_current_ganzhi_payload(dt_iso: str | None = None) -> dict[str, str]:
    moment = now_shanghai() if not dt_iso else datetime.fromisoformat(dt_iso)
    solar = Solar.fromDate(moment)
    lunar = solar.getLunar()
    eight_char = lunar.getEightChar()
    return {
        "solar": moment.isoformat(),
        "year": eight_char.getYear(),
        "month": eight_char.getMonth(),
        "day": eight_char.getDay(),
        "hour": eight_char.getTime(),
        "day_stem": eight_char.getDayGan(),
    }


def _bits_from_lines(raw_lines: list[int]) -> list[int]:
    return [1 if line in (7, 9) else 0 for line in raw_lines]


def _binary_symbol_from_bits(bits: list[int]) -> str:
    lower = "".join(str(bit) for bit in reversed(bits[:3]))
    upper = "".join(str(bit) for bit in reversed(bits[3:]))
    return upper + lower


def _changed_lines(raw_lines: list[int]) -> list[int]:
    changed = []
    for line in raw_lines:
        if line == 6:
            changed.append(1)
        elif line == 9:
            changed.append(0)
        else:
            changed.append(1 if line == 7 else 0)
    return changed


def _format_line(bit: int, moving: bool) -> str:
    if bit == 1:
        return "━━━━━ ○" if moving else "━━━━━"
    return "━━ ━━ ×" if moving else "━━ ━━"


def random_hexagram(question: str) -> dict[str, Any]:
    """Generate a six-line hexagram for a user question."""
    raw_lines = [random.choice([6, 7, 8, 9]) for _ in range(6)]
    bits = _bits_from_lines(raw_lines)
    changed_bits = _changed_lines(raw_lines)
    binary_symbol = _binary_symbol_from_bits(bits)
    changed_binary = _binary_symbol_from_bits(changed_bits)
    ben = get_hexagram_by_binary(binary_symbol)
    bian = get_hexagram_by_binary(changed_binary)
    moving_lines = [index + 1 for index, line in enumerate(raw_lines) if line in (6, 9)]
    ganzhi = get_current_ganzhi_payload()
    spirit_offset = DAY_STEM_TO_SPIRIT_OFFSET.get(ganzhi["day_stem"], 0)
    line_meta = []
    for idx, bit in enumerate(bits, start=1):
        spirit = SIX_SPIRITS[(spirit_offset + idx - 1) % len(SIX_SPIRITS)]
        line_meta.append(
            {
                "position": idx,
                "label": f"{idx}爻",
                "value": raw_lines[idx - 1],
                "is_yang": bool(bit),
                "is_moving": idx in moving_lines,
                "rendered": _format_line(bit, idx in moving_lines),
                "liu_qin": LIUQIN_ORDER[(idx - 1) % len(LIUQIN_ORDER)],
                "liu_shen": spirit,
            }
        )
    return {
        "question": question,
        "method": "liuyao",
        "method_label": "六爻",
        "cast_source": "agent_tool",
        "generated_at": ganzhi["solar"],
        "ganzhi": ganzhi,
        "raw_lines": raw_lines,
        "moving_lines": moving_lines,
        "binary_symbol": binary_symbol,
        "changed_binary_symbol": changed_binary,
        "main_hexagram": ben,
        "changed_hexagram": bian,
        "line_meta": line_meta,
        "summary": f"{ben['name']} 之 {bian['name']}" if moving_lines else ben["name"],
    }


def _sum_numbers(numbers: list[int] | None, seed_text: str) -> tuple[int, int, int]:
    if numbers:
        total = sum(numbers)
        upper_num = total % 8 or 8
        lower_num = (total + len(numbers)) % 8 or 8
        moving = total % 6 or 6
        return upper_num, lower_num, moving
    size = len(seed_text)
    now = now_shanghai()
    upper_num = (size + now.hour) % 8 or 8
    lower_num = (size + now.minute + now.second) % 8 or 8
    moving = (size + now.minute) % 6 or 6
    return upper_num, lower_num, moving


def meihua_cast(question: str, numbers: list[int] | None = None) -> dict[str, Any]:
    """Generate a meihua cast from question text or optional numbers."""
    upper_num, lower_num, moving = _sum_numbers(numbers, question)
    upper = TRIGRAM_INDEX[upper_num]
    lower = TRIGRAM_INDEX[lower_num]
    bits = [int(bit) for bit in reversed(lower.binary)] + [int(bit) for bit in reversed(upper.binary)]
    changed_bits = bits[:]
    changed_bits[moving - 1] = 0 if changed_bits[moving - 1] == 1 else 1
    binary_symbol = _binary_symbol_from_bits(bits)
    changed_binary = _binary_symbol_from_bits(changed_bits)
    main_hexagram = get_hexagram_by_binary(binary_symbol)
    changed_hexagram = get_hexagram_by_binary(changed_binary)
    body_is_upper = moving <= 3
    body = upper if body_is_upper else lower
    use = lower if body_is_upper else upper
    ganzhi = get_current_ganzhi_payload()
    return {
        "question": question,
        "method": "meihua",
        "method_label": "梅花易数",
        "cast_source": "agent_tool",
        "generated_at": ganzhi["solar"],
        "ganzhi": ganzhi,
        "numbers": numbers or [],
        "moving_line": moving,
        "body_trigram": body.__dict__,
        "use_trigram": use.__dict__,
        "upper_trigram": upper.__dict__,
        "lower_trigram": lower.__dict__,
        "main_hexagram": main_hexagram,
        "changed_hexagram": changed_hexagram,
        "summary": f"{main_hexagram['name']} 动{moving}爻 变 {changed_hexagram['name']}",
    }


def decide_method(question: str, preferred: str = "auto") -> str:
    if preferred in {"liuyao", "meihua"}:
        return preferred
    lowered = question.lower()
    meihua_hints = ["梅花", "灵感", "直觉", "梦", "时机", "趋势", "感觉", "数字"]
    if any(hint in question or hint in lowered for hint in meihua_hints):
        return "meihua"
    return "liuyao"


def search_gua_reference(gua_name: str) -> dict[str, Any]:
    """Search local hexagram reference data by gua name."""
    from app.services.divination_data import load_hexagrams

    for item in load_hexagrams():
        if item["name"] == gua_name:
            return item
    raise KeyError(f"未找到卦象：{gua_name}")
