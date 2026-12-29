#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quiz Studio PDF-to-Quiz Builder Core
- Extract text from PDF (pypdf)
- Dual parsing modes:
  1. Local regex rule parser (offline, zero API cost)
  2. OpenAI-compatible LLM API parser (DeepSeek / OpenAI / SiliconFlow / etc.)
- Build outputs:
  1. Offline multi-file static web folder (index.html + styles.css + app.js + questions.js)
  2. Offline single-file self-contained HTML (<slug>-offline.html)
  3. Server-ready named assets (<slug>.html, <slug>-app.js, <slug>-styles.css, <slug>-questions.js)
     + One-click SSH/SCP import command & optional direct execution
"""

from __future__ import annotations

import json
import os
import re
import shlex
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple


DEFAULT_TYPES = [
    {"key": "choice", "name": "单项选择题", "short": "单选", "desc": "四选一客观题"},
    {"key": "tf", "name": "判断题", "short": "判断", "desc": "判断对错"},
    {"key": "short", "name": "简答题", "short": "简答", "desc": "对照参考答案自评"},
    {"key": "coding", "name": "编程题", "short": "编程", "desc": "写出完整程序或分析"},
]

TYPE_META_MAP = {t["key"]: t for t in DEFAULT_TYPES}


def get_template_dir() -> Path:
    """Locate quiz-studio root templates (works both in source tree and PyInstaller onefile)."""
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        p = Path(sys._MEIPASS) / "templates"
        if p.exists():
            return p
    here = Path(__file__).resolve().parent
    root = here.parent
    if (root / "app.js").exists() and (root / "styles.css").exists():
        return root
    raise FileNotFoundError("未找到题库前端模板文件 (app.js / styles.css)")


def sanitize_slug(raw: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9_-]+", "-", (raw or "").strip().lower()).strip("-_")
    return s or "custom-quiz"


def extract_pdf_text(pdf_path: str | Path, log: Optional[Callable[[str], None]] = None) -> List[str]:
    """Extract text page by page from a PDF file using pypdf."""
    try:
        from pypdf import PdfReader  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "缺少依赖 pypdf，请先运行: pip install pypdf"
        ) from exc

    reader = PdfReader(str(pdf_path))
    pages: List[str] = []
    total = len(reader.pages)
    if log:
        log(f"正在读取 PDF（共 {total} 页）...")
    for idx, page in enumerate(reader.pages, 1):
        txt = page.extract_text() or ""
        txt = txt.replace("\r\n", "\n").replace("\r", "\n")
        pages.append(txt)
        if log and (idx == total or idx % 10 == 0):
            log(f"  已提取 {idx}/{total} 页")
    non_empty = sum(1 for p in pages if p.strip())
    if non_empty == 0:
        raise RuntimeError(
            "未能从该 PDF 提取到任何文本（可能是纯图片扫描版 PDF，请先做 OCR 再导入）。"
        )
    return pages


# ---------------------------------------------------------------------------
# Mode 1: Local Rule-Based Parser (Offline)
# ---------------------------------------------------------------------------

_SECTION_HINTS = [
    ("choice", re.compile(r"(单项选择|单选题|选择题|一、\s*选择)")),
    ("tf", re.compile(r"(判断题|是非题|判断正误)")),
    ("short", re.compile(r"(简答题|名词解释|问答题|计算题|综合题|论述题|填空题)")),
    ("coding", re.compile(r"(编程题|程序设计题|代码题)")),
]

_Q_START_RE = re.compile(r"^\s*(?:第\s*)?(\d{1,4})\s*[\.、．\)\）]\s*(.+)$")
_OPT_INLINE_RE = re.compile(r"(?:^|\s)([A-DＡ-Ｄ])\s*[\.、．\)\）:：]\s*")
_ANS_LINE_RE = re.compile(
    r"^\s*(?:【?\s*(?:参考)?答案\s*】?|答案|正确答案|Ans(?:wer)?)\s*[:：]?\s*(.*)$",
    re.IGNORECASE,
)
_EXP_LINE_RE = re.compile(r"^\s*(?:【?\s*解析\s*】?|解析)\s*[:：]?\s*(.*)$")
_INLINE_CHOICE_ANS_RE = re.compile(
    r"[（(]\s*([A-DＡ-Ｄ])\s*[）)]"
)
_INLINE_TF_ANS_RE = re.compile(
    r"[（(]\s*(对|错|正确|错误|√|×|✔|✘|T|F|True|False)\s*[）)]",
    re.IGNORECASE,
)


def _norm_letter(ch: str) -> str:
    trans = str.maketrans("ＡＢＣＤ", "ABCD")
    return ch.translate(trans).upper()


def _parse_tf_value(text: str) -> Optional[bool]:
    t = text.strip().upper()
    if t in ("对", "正确", "√", "✔", "T", "TRUE", "YES", "Y", "是"):
        return True
    if t in ("错", "错误", "×", "✘", "✕", "F", "FALSE", "NO", "N", "否"):
        return False
    return None


def parse_local_rules(
    pages: List[str],
    title: str,
    subtitle: str = "PDF 自动导入题库",
    log: Optional[Callable[[str], None]] = None,
) -> Dict[str, Any]:
    """Parse common Chinese exam PDF layouts into Quiz Studio schema without external APIs."""
    full_text = "\n".join(pages)
    lines = [ln.rstrip() for ln in full_text.split("\n")]

    current_section: Optional[str] = None
    blocks: List[Tuple[Optional[str], int, List[str]]] = []
    cur_num: Optional[int] = None
    cur_sec: Optional[str] = None
    cur_lines: List[str] = []

    def flush():
        nonlocal cur_num, cur_sec, cur_lines
        if cur_num is not None and cur_lines:
            blocks.append((cur_sec, cur_num, cur_lines))
        cur_num = None
        cur_sec = None
        cur_lines = []

    for raw in lines:
        s = raw.strip()
        if not s:
            continue
        # Skip standalone page numbers like "- 3 -" or "3 / 12"
        if re.match(r"^[-—\s]*\d{1,4}(?:\s*/\s*\d{1,4})?[-—\s]*$", s):
            continue

        # Detect section headers
        matched_sec = None
        if len(s) <= 32:
            for sec_key, sec_re in _SECTION_HINTS:
                if sec_re.search(s) and not _Q_START_RE.match(s):
                    matched_sec = sec_key
                    break
        if matched_sec:
            flush()
            current_section = matched_sec
            continue

        m = _Q_START_RE.match(s)
        if m:
            flush()
            cur_num = int(m.group(1))
            cur_sec = current_section
            cur_lines = [m.group(2).strip()]
        elif cur_num is not None:
            cur_lines.append(s)

    flush()

    questions: List[Dict[str, Any]] = []
    counters = {"choice": 0, "tf": 0, "short": 0, "coding": 0}

    for idx, (sec_hint, q_no, blines) in enumerate(blocks, 1):
        ans_lines: List[str] = []
        exp_lines: List[str] = []
        body_lines: List[str] = []
        in_ans = False
        in_exp = False

        for ln in blines:
            m_ans = _ANS_LINE_RE.match(ln)
            m_exp = _EXP_LINE_RE.match(ln)
            if m_ans:
                in_ans = True
                in_exp = False
                if m_ans.group(1).strip():
                    ans_lines.append(m_ans.group(1).strip())
            elif m_exp:
                in_exp = True
                in_ans = False
                if m_exp.group(1).strip():
                    exp_lines.append(m_exp.group(1).strip())
            elif in_exp:
                exp_lines.append(ln)
            elif in_ans:
                ans_lines.append(ln)
            else:
                body_lines.append(ln)

        body_text = "\n".join(body_lines).strip()
        ans_text = "\n".join(ans_lines).strip()
        exp_text = "\n".join(exp_lines).strip()

        # Check for A/B/C/D options
        opt_matches = list(_OPT_INLINE_RE.finditer(body_text))
        options_map: Dict[str, str] = {}
        stem_for_choice = body_text
        if len(opt_matches) >= 2:
            letters = [_norm_letter(m.group(1)) for m in opt_matches]
            if "A" in letters and "B" in letters:
                first_a = next(m for m in opt_matches if _norm_letter(m.group(1)) == "A")
                stem_for_choice = body_text[: first_a.start()].strip()
                valid_ms = [m for m in opt_matches if m.start() >= first_a.start()]
                for i, m in enumerate(valid_ms):
                    end = valid_ms[i + 1].start() if i + 1 < len(valid_ms) else len(body_text)
                    ltr = _norm_letter(m.group(1))
                    if ltr not in options_map:
                        options_map[ltr] = body_text[m.end() : end].strip()

        # 1) Choice question
        if len(options_map) >= 2 and ("A" in options_map and "B" in options_map):
            opts = [options_map.get(k, "") for k in ("A", "B", "C", "D") if k in options_map]
            ans_idx = 0
            m_ltr = re.search(r"([A-DＡ-Ｄ])", ans_text)
            if m_ltr:
                ans_idx = ord(_norm_letter(m_ltr.group(1))) - ord("A")
            else:
                m_in = _INLINE_CHOICE_ANS_RE.search(stem_for_choice)
                if m_in:
                    ans_idx = ord(_norm_letter(m_in.group(1))) - ord("A")
                    stem_for_choice = _INLINE_CHOICE_ANS_RE.sub("（ ）", stem_for_choice, count=1)
            ans_idx = max(0, min(ans_idx, len(opts) - 1))
            counters["choice"] += 1
            item: Dict[str, Any] = {
                "id": f"c{counters['choice']}",
                "type": "choice",
                "number": counters["choice"],
                "stem": stem_for_choice or body_text,
                "options": opts,
                "answer": ans_idx,
            }
            if exp_text:
                item["analysis"] = exp_text
            questions.append(item)
            continue

        # 2) True/False question
        tf_val = _parse_tf_value(ans_text) if ans_text else None
        stem_tf = body_text
        if tf_val is None:
            m_tf = _INLINE_TF_ANS_RE.search(body_text)
            if m_tf and (sec_hint == "tf" or not ans_text):
                tf_val = _parse_tf_value(m_tf.group(1))
                stem_tf = _INLINE_TF_ANS_RE.sub("（ ）", body_text, count=1)
        if tf_val is not None or sec_hint == "tf":
            counters["tf"] += 1
            item = {
                "id": f"t{counters['tf']}",
                "type": "tf",
                "number": counters["tf"],
                "stem": stem_tf,
                "answer": True if tf_val is None else tf_val,
            }
            if exp_text:
                item["analysis"] = exp_text
            questions.append(item)
            continue

        # 3) Coding or Short-answer question
        q_type = "coding" if sec_hint == "coding" else "short"
        counters[q_type] += 1
        prefix = "p" if q_type == "coding" else "s"
        final_ans = ans_text or "（请核对原 PDF 参考答案）"
        if exp_text:
            final_ans = f"{final_ans}\n\n解析：{exp_text}"
        questions.append(
            {
                "id": f"{prefix}{counters[q_type]}",
                "type": q_type,
                "number": counters[q_type],
                "stem": body_text,
                "answer": final_ans,
            }
        )

    if log:
        log(
            f"本地规则解析完成：共识别 {len(questions)} 题"
            f"（单选 {counters['choice']} / 判断 {counters['tf']} / 简答 {counters['short']} / 编程 {counters['coding']}）"
        )

    return _finalize_quiz_data(questions, title, subtitle)


# ---------------------------------------------------------------------------
# Mode 2: OpenAI-Compatible LLM API Parser
# ---------------------------------------------------------------------------

_LLM_SYSTEM_PROMPT = """你是一个专业的题库结构化提取助手。请把用户提供的 PDF 题库文本解析为严格的 JSON 数组（不要输出 Markdown 代码块，也不要输出任何解释文字）。
每道题必须符合以下三种格式之一：
1. 单选题:
   {"type": "choice", "stem": "题干（把括号里的答案去掉换成（ ））", "options": ["选项A内容", "选项B内容", "选项C内容", "选项D内容"], "answer": 0}
   注意：options 中不要带 "A." "B." 前缀，answer 为 0-3 的整数下标（0=A, 1=B, 2=C, 3=D）。
2. 判断题:
   {"type": "tf", "stem": "题干", "answer": true}
   注意：answer 为布尔值 true 或 false。
3. 简答/计算/论述/名词解释/填空题:
   {"type": "short", "stem": "题干", "answer": "精炼准确的参考答案"}
4. 编程题:
   {"type": "coding", "stem": "题干", "answer": "参考代码或要点"}

只输出合法 JSON：{"questions": [...]}。如果当前片段没有完整题目，返回 {"questions": []}。"""


def _chunk_pages(pages: List[str], max_chars: int = 5500) -> List[str]:
    chunks: List[str] = []
    buf: List[str] = []
    size = 0
    for p in pages:
        t = p.strip()
        if not t:
            continue
        if buf and size + len(t) > max_chars:
            chunks.append("\n\n".join(buf))
            buf = [t]
            size = len(t)
        else:
            buf.append(t)
            size += len(t)
    if buf:
        chunks.append("\n\n".join(buf))
    return chunks


def _extract_json_payload(text: str) -> Dict[str, Any]:
    raw = text.strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```[a-zA-Z]*\n?", "", raw)
        raw = re.sub(r"\n?```$", "", raw).strip()
    try:
        obj = json.loads(raw)
        if isinstance(obj, list):
            return {"questions": obj}
        if isinstance(obj, dict):
            return obj
    except json.JSONDecodeError:
        pass
    m = re.search(r"\{[\s\S]*\}", raw)
    if m:
        return json.loads(m.group(0))
    m2 = re.search(r"\[[\s\S]*\]", raw)
    if m2:
        return {"questions": json.loads(m2.group(0))}
    raise ValueError("模型返回内容不是合法 JSON")


def parse_with_llm(
    pages: List[str],
    title: str,
    api_base: str,
    api_key: str,
    model: str,
    subtitle: str = "AI 智能解析题库",
    log: Optional[Callable[[str], None]] = None,
) -> Dict[str, Any]:
    """Call an OpenAI-compatible Chat Completions endpoint in chunks to parse PDF text."""
    if not api_base.strip() or not api_key.strip() or not model.strip():
        raise ValueError("使用大模型解析时，请填写完整的 API Base URL、API Key 和 Model 名称。")

    endpoint = api_base.strip().rstrip("/")
    if not endpoint.endswith("/chat/completions"):
        endpoint = endpoint + "/chat/completions"

    chunks = _chunk_pages(pages, max_chars=5500)
    if log:
        log(f"大模型模式：共切分为 {len(chunks)} 段，调用 {model} ...")

    raw_questions: List[Dict[str, Any]] = []
    for idx, chunk in enumerate(chunks, 1):
        if log:
            log(f"  正在解析第 {idx}/{len(chunks)} 段（{len(chunk)} 字）...")
        payload = json.dumps(
            {
                "model": model.strip(),
                "temperature": 0.1,
                "messages": [
                    {"role": "system", "content": _LLM_SYSTEM_PROMPT},
                    {"role": "user", "content": chunk},
                ],
            },
            ensure_ascii=False,
        ).encode("utf-8")

        req = urllib.request.Request(
            endpoint,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key.strip()}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                body = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")[:300]
            raise RuntimeError(f"API 请求失败 HTTP {e.code}: {err_body}") from e
        except Exception as e:
            raise RuntimeError(f"API 网络请求异常: {e}") from e

        content = (
            body.get("choices", [{}])[0]
            .get("message", {})
            .get("content", "")
        )
        parsed = _extract_json_payload(content)
        qs = parsed.get("questions") or []
        if isinstance(qs, list):
            raw_questions.extend(q for q in qs if isinstance(q, dict))

    normalized = _normalize_llm_questions(raw_questions)
    if log:
        log(f"大模型解析完成：共提取 {len(normalized)} 道有效题目。")
    return _finalize_quiz_data(normalized, title, subtitle)


def _normalize_llm_questions(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    counters = {"choice": 0, "tf": 0, "short": 0, "coding": 0}
    for q in items:
        qtype = str(q.get("type", "short")).strip().lower()
        stem = str(q.get("stem", "")).strip()
        if not stem:
            continue
        if qtype == "choice":
            opts = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()]
            if len(opts) < 2:
                continue
            ans = q.get("answer", 0)
            if isinstance(ans, str):
                m = re.search(r"[A-D]", ans.upper())
                ans_idx = ord(m.group(0)) - ord("A") if m else 0
            else:
                ans_idx = int(ans) if isinstance(ans, int) else 0
            ans_idx = max(0, min(ans_idx, len(opts) - 1))
            counters["choice"] += 1
            out.append(
                {
                    "id": f"c{counters['choice']}",
                    "type": "choice",
                    "number": counters["choice"],
                    "stem": stem,
                    "options": opts[:4],
                    "answer": ans_idx,
                }
            )
        elif qtype == "tf":
            ans = q.get("answer", True)
            if isinstance(ans, str):
                v = _parse_tf_value(ans)
                ans_bool = True if v is None else v
            else:
                ans_bool = bool(ans)
            counters["tf"] += 1
            out.append(
                {
                    "id": f"t{counters['tf']}",
                    "type": "tf",
                    "number": counters["tf"],
                    "stem": stem,
                    "answer": ans_bool,
                }
            )
        elif qtype == "coding":
            counters["coding"] += 1
            out.append(
                {
                    "id": f"p{counters['coding']}",
                    "type": "coding",
                    "number": counters["coding"],
                    "stem": stem,
                    "answer": str(q.get("answer", "")).strip() or "（略）",
                }
            )
        else:
            counters["short"] += 1
            out.append(
                {
                    "id": f"s{counters['short']}",
                    "type": "short",
                    "number": counters["short"],
                    "stem": stem,
                    "answer": str(q.get("answer", "")).strip() or "（略）",
                }
            )
    return out


def _finalize_quiz_data(
    questions: List[Dict[str, Any]], title: str, subtitle: str
) -> Dict[str, Any]:
    if not questions:
        raise RuntimeError(
            "未识别出任何题目。建议检查 PDF 排版，或切换到「大模型 API 解析」模式。"
        )
    present_keys = []
    for q in questions:
        if q["type"] not in present_keys:
            present_keys.append(q["type"])
    types = [TYPE_META_MAP[k] for k in ("choice", "tf", "short", "coding") if k in present_keys]
    return {
        "meta": {
            "title": title.strip() or "自定义题库",
            "subtitle": subtitle.strip() or f"共 {len(questions)} 题 · 自动导入",
        },
        "types": types,
        "questions": questions,
    }


# ---------------------------------------------------------------------------
# Output Builders (Offline Web Folder + Single-File HTML + Server Deploy)
# ---------------------------------------------------------------------------

def _render_html(
    title: str,
    total_count: int,
    storage_key: str,
    css_href: Optional[str],
    q_src: Optional[str],
    app_src: Optional[str],
    inline_css: Optional[str] = None,
    inline_q_js: Optional[str] = None,
    inline_app_js: Optional[str] = None,
) -> str:
    safe_title = title.replace("<", "&lt;").replace(">", "&gt;")
    head_css = (
        f'<style>\n{inline_css}\n</style>'
        if inline_css is not None
        else f'<link rel="stylesheet" href="{css_href}" />'
    )
    body_scripts = (
        f"<script>\n{inline_q_js}\n</script>\n<script>\n{inline_app_js}\n</script>"
        if inline_q_js is not None and inline_app_js is not None
        else f'<script src="{q_src}"></script>\n<script src="{app_src}"></script>'
    )
    return f"""<!DOCTYPE html>
<html lang="zh-CN" data-theme="light" data-device="phone">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#F2F4FA" />
    <meta name="description" content="{safe_title} · 共 {total_count} 题" />
    <title>{safe_title} · Quiz Studio</title>
    <script>
      (function () {{
        try {{
          var ua = navigator.userAgent || '';
          var w = window.innerWidth || 1024;
          var t = navigator.maxTouchPoints || 0;
          var iPadOS = /Macintosh/i.test(ua) && t > 1;
          var tablet = /iPad/i.test(ua) || iPadOS || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || /Tablet|PlayBook|Silk/i.test(ua);
          var phone = /iPhone|iPod|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua));
          if (/iPad/i.test(ua) || iPadOS) document.documentElement.classList.add('is-ipad-webkit');
          if (tablet || /Android|HarmonyOS|OpenHarmony|Lemur/i.test(ua) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && w >= 600)) {{
            document.documentElement.classList.add('is-touch-tablet');
          }}
          var saved = null;
          try {{
            var raw = localStorage.getItem('{storage_key}');
            if (raw) saved = JSON.parse(raw)?.settings?.device;
          }} catch (e) {{}}
          document.documentElement.dataset.device =
            saved === 'phone' || saved === 'pad' || saved === 'desktop'
              ? saved
              : tablet ? (w >= 600 ? 'pad' : 'phone')
              : phone ? 'phone'
              : w >= 1100 ? 'desktop' : w >= 640 ? 'pad' : 'phone';
        }} catch (e) {{}}
      }})();
    </script>
    {head_css}
  </head>
  <body data-screen="home">
    <div class="ambient-art" aria-hidden="true"></div>
    <div id="app"></div>
    <div id="overlay-root"></div>
    <div id="toast-root" class="toast-root" aria-live="polite"></div>
    <svg class="svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="lgCardFilter" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feImage id="lgCardMap" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="edgeMap" />
          <feDisplacementMap id="lgCardDisp" in="SourceGraphic" in2="edgeMap" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="lgCardHoverFilter" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feImage id="lgCardHoverMap" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="edgeMap" />
          <feDisplacementMap id="lgCardHoverDisp" in="SourceGraphic" in2="edgeMap" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="lgPillFilter" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feImage id="lgPillMap" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="edgeMap" />
          <feDisplacementMap id="lgPillDisp" in="SourceGraphic" in2="edgeMap" scale="9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="lgPillHoverFilter" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
          <feImage id="lgPillHoverMap" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="edgeMap" />
          <feDisplacementMap id="lgPillHoverDisp" in="SourceGraphic" in2="edgeMap" scale="9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <noscript><p style="padding:24px;font-family:sans-serif">请启用 JavaScript 以使用题库。</p></noscript>
    {body_scripts}
  </body>
</html>
"""


def build_quiz_outputs(
    quiz_data: Dict[str, Any],
    out_dir: str | Path,
    slug: str,
    build_single_file: bool = True,
    log: Optional[Callable[[str], None]] = None,
) -> Dict[str, Path]:
    """Generate offline folder, single-file HTML, and server-named assets."""
    tpl = get_template_dir()
    slug = sanitize_slug(slug)
    storage_key = f"{slug}quiz.v1"

    base_css = (tpl / "styles.css").read_text(encoding="utf-8")
    base_app = (tpl / "app.js").read_text(encoding="utf-8")
    custom_app = base_app.replace("const STORAGE_KEY = 'pyquiz.v1';", f"const STORAGE_KEY = '{storage_key}';", 1)

    q_js = "window.QUIZ_DATA = " + json.dumps(quiz_data, ensure_ascii=False, indent=2) + ";\n"
    title = quiz_data["meta"]["title"]
    total = len(quiz_data["questions"])

    target_dir = Path(out_dir).resolve() / slug
    offline_dir = target_dir / "offline"
    server_dir = target_dir / "server-assets"
    offline_dir.mkdir(parents=True, exist_ok=True)
    server_dir.mkdir(parents=True, exist_ok=True)

    # 1) Offline multi-file site
    (offline_dir / "styles.css").write_text(base_css, encoding="utf-8")
    (offline_dir / "app.js").write_text(custom_app, encoding="utf-8")
    (offline_dir / "questions.js").write_text(q_js, encoding="utf-8")
    offline_html = _render_html(title, total, storage_key, "styles.css", "questions.js", "app.js")
    (offline_dir / "index.html").write_text(offline_html, encoding="utf-8")

    # 2) Server-ready named assets (<slug>.html, <slug>-styles.css, <slug>-app.js, <slug>-questions.js)
    (server_dir / f"{slug}-styles.css").write_text(base_css, encoding="utf-8")
    (server_dir / f"{slug}-app.js").write_text(custom_app, encoding="utf-8")
    (server_dir / f"{slug}-questions.js").write_text(q_js, encoding="utf-8")
    server_html = _render_html(
        title,
        total,
        storage_key,
        f"{slug}-styles.css",
        f"{slug}-questions.js",
        f"{slug}-app.js",
    )
    (server_dir / f"{slug}.html").write_text(server_html, encoding="utf-8")

    result: Dict[str, Path] = {
        "root": target_dir,
        "offline_dir": offline_dir,
        "offline_index": offline_dir / "index.html",
        "server_dir": server_dir,
        "server_html": server_dir / f"{slug}.html",
    }

    # 3) Single-file offline HTML (safe against </script> in JSON)
    if build_single_file:
        safe_q_js = q_js.replace("</script>", "<\\/script>")
        safe_app_js = custom_app.replace("</script>", "<\\/script>")
        single_html = _render_html(
            title,
            total,
            storage_key,
            None,
            None,
            None,
            inline_css=base_css,
            inline_q_js=safe_q_js,
            inline_app_js=safe_app_js,
        )
        single_path = target_dir / f"{slug}-offline.html"
        single_path.write_text(single_html, encoding="utf-8")
        result["single_file"] = single_path

    if log:
        log(f"输出目录: {target_dir}")
        log(f"  离线网页入口: {result['offline_index']}")
        if "single_file" in result:
            log(f"  单文件离线版: {result['single_file']}")
        log(f"  服务器导入包: {server_dir}")
    return result


def build_deploy_commands(
    server_dir: str | Path,
    slug: str,
    ssh_target: str,
    remote_dir: str = "/opt/quiz/static",
    ssh_port: int = 22,
) -> Dict[str, str]:
    """Generate one-click SCP deploy commands for Windows PowerShell/CMD and Linux/macOS."""
    slug = sanitize_slug(slug)
    sdir = Path(server_dir).resolve()
    files = [
        f"{slug}.html",
        f"{slug}-styles.css",
        f"{slug}-app.js",
        f"{slug}-questions.js",
    ]
    target = (ssh_target or "root@your-server-ip").strip()
    rdir = (remote_dir or "/opt/quiz/static").strip().rstrip("/")
    port_flag = f"-P {ssh_port} " if ssh_port and ssh_port != 22 else ""

    win_files = " ".join(f'"{sdir / f}"' for f in files)
    posix_files = " ".join(shlex.quote(str(sdir / f)) for f in files)

    win_cmd = f'scp {port_flag}{win_files} {target}:{rdir}/'
    posix_cmd = f"scp {port_flag}{posix_files} {shlex.quote(target + ':' + rdir + '/')}"
    return {
        "windows": win_cmd,
        "posix": posix_cmd,
        "url_hint": f"https://你的域名/test/{slug}.html",
    }


def run_scp_deploy(
    server_dir: str | Path,
    slug: str,
    ssh_target: str,
    remote_dir: str = "/opt/quiz/static",
    ssh_port: int = 22,
    log: Optional[Callable[[str], None]] = None,
) -> Tuple[bool, str]:
    """Execute SCP upload directly using local OpenSSH client."""
    slug = sanitize_slug(slug)
    sdir = Path(server_dir).resolve()
    files = [
        str(sdir / f"{slug}.html"),
        str(sdir / f"{slug}-styles.css"),
        str(sdir / f"{slug}-app.js"),
        str(sdir / f"{slug}-questions.js"),
    ]
    cmd = ["scp"]
    if ssh_port and ssh_port != 22:
        cmd += ["-P", str(ssh_port)]
    cmd += files + [f"{ssh_target.strip()}:{remote_dir.strip().rstrip('/')}/"]
    if log:
        log("执行上传命令: " + " ".join(cmd))
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        out = (proc.stdout or "") + (proc.stderr or "")
        if proc.returncode == 0:
            if log:
                log("上传成功！可直接访问服务器上新导入的科目页面。")
            return True, out.strip() or "上传成功"
        if log:
            log(f"上传失败 (exit {proc.returncode}): {out.strip()}")
        return False, out.strip() or f"scp 返回错误码 {proc.returncode}"
    except FileNotFoundError:
        msg = "未找到系统 scp 命令，请先安装 OpenSSH Client（Windows 10/11 默认内置）。"
        if log:
            log(msg)
        return False, msg
    except Exception as e:
        msg = f"上传异常: {e}"
        if log:
            log(msg)
        return False, msg
