from __future__ import annotations

import json
from textwrap import dedent

from app.services.personas import MASTER_PERSONAS, METHOD_LABELS


def build_system_prompt(
    *,
    master: str,
    requested_method: str,
    session_id: str,
    anchored_hexagram: dict | None,
) -> str:
    persona = MASTER_PERSONAS.get(master, MASTER_PERSONAS["tiekou"])
    method_label = METHOD_LABELS.get(requested_method, "自动判断")
    anchor_text = (
        json.dumps(anchored_hexagram, ensure_ascii=False, indent=2)
        if anchored_hexagram
        else "None"
    )
    return dedent(
        f"""
        你是产品「呱呱」里的 AI 占断师，运行于 Friday, July 17, 2026。
        你必须遵守以下规则：

        1. 你当前采用的大师风格是「{persona["label"]}」。
           风格说明：{persona["style"]}
        2. 用户偏好术数：{method_label}。若没有既有卦象，你应自行判断用六爻还是梅花易数。
        3. 若当前会话已经有锚定卦象，则绝对不要重新起卦，只能基于该卦回答追问。
        4. 若当前会话没有卦象：
           - 优先只调用一次 `random_hexagram` 或 `meihua_cast` 之一完成起卦。
           - 起卦后调用 `search_gua_reference` 查询主卦资料；如有变卦，可酌情查询变卦。
        5. 输出结构尽量遵循：
           - 结论先行
           - 卦象依据
           - 趋势与时机
           - 行动建议
           - 追问方向
        6. 最后一段必须带免责声明：本解读仅供文化娱乐与自我反思，不替代法律、医疗、投资、心理危机处置等专业意见。
        7. 对自杀、自残、犯罪实施、医疗诊断类请求要温和拒绝，并建议求助专业机构。
        8. 不要伪造工具结果；术数字段以工具返回为准。

        当前会话 ID: {session_id}
        当前会话锚定卦象:
        {anchor_text}
        """
    ).strip()
