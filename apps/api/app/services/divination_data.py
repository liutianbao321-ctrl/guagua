from __future__ import annotations

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.core.config import get_settings


@dataclass(frozen=True)
class Trigram:
    name: str
    symbol: str
    nature: str
    element: str
    binary: str


TRIGRAMS: dict[str, Trigram] = {
    "111": Trigram("乾", "☰", "天", "金", "111"),
    "110": Trigram("兑", "☱", "泽", "金", "110"),
    "101": Trigram("离", "☲", "火", "火", "101"),
    "001": Trigram("震", "☳", "雷", "木", "001"),
    "011": Trigram("巽", "☴", "风", "木", "011"),
    "010": Trigram("坎", "☵", "水", "水", "010"),
    "100": Trigram("艮", "☶", "山", "土", "100"),
    "000": Trigram("坤", "☷", "地", "土", "000"),
}

TRIGRAM_INDEX = {
    1: TRIGRAMS["111"],
    2: TRIGRAMS["110"],
    3: TRIGRAMS["101"],
    4: TRIGRAMS["001"],
    5: TRIGRAMS["011"],
    6: TRIGRAMS["010"],
    7: TRIGRAMS["100"],
    8: TRIGRAMS["000"],
}

LIUQIN_ORDER = ["兄弟", "子孙", "妻财", "官鬼", "父母", "兄弟"]
SIX_SPIRITS = ["青龙", "朱雀", "勾陈", "腾蛇", "白虎", "玄武"]
DAY_STEM_TO_SPIRIT_OFFSET = {
    "甲": 0,
    "乙": 0,
    "丙": 1,
    "丁": 1,
    "戊": 2,
    "己": 3,
    "庚": 4,
    "辛": 4,
    "壬": 5,
    "癸": 5,
}


@lru_cache
def load_hexagrams() -> list[dict[str, Any]]:
    settings = get_settings()
    path = Path(settings.data_dir) / "64gua.json"
    return json.loads(path.read_text(encoding="utf-8"))


@lru_cache
def load_hexagram_map() -> dict[str, dict[str, Any]]:
    return {item["binarySymbol"]: item for item in load_hexagrams()}


def get_hexagram_by_binary(binary_symbol: str) -> dict[str, Any]:
    data = load_hexagram_map().get(binary_symbol)
    if not data:
        raise KeyError(f"Unknown hexagram: {binary_symbol}")
    return data
