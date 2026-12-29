#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quiz Studio PDF-to-Quiz CLI
Example:
  python tools/quiz_cli.py --pdf exam.pdf --title "数据结构" --slug ds --out ./dist
  python tools/quiz_cli.py --pdf exam.pdf --title "数据结构" --slug ds --mode llm \
      --api-base https://api.deepseek.com/v1 --api-key sk-xxx --model deepseek-chat \
      --deploy-host root@1.2.3.4 --deploy-dir /opt/quiz/static
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from quiz_builder import (
    build_deploy_commands,
    build_quiz_outputs,
    extract_pdf_text,
    parse_local_rules,
    parse_with_llm,
    run_scp_deploy,
    sanitize_slug,
)


def main() -> int:
    ap = argparse.ArgumentParser(description="Quiz Studio · PDF 题库一键转离线/在线网页工具")
    ap.add_argument("--pdf", required=True, help="输入 PDF 文件路径")
    ap.add_argument("--title", default="", help="科目名称（默认使用 PDF 文件名）")
    ap.add_argument("--slug", default="", help="英文/拼音标识，用于生成文件名（如 ds、math）")
    ap.add_argument("--subtitle", default="", help="副标题（可选）")
    ap.add_argument("--out", default="./dist", help="输出目录（默认 ./dist）")
    ap.add_argument("--mode", choices=["local", "llm"], default="local", help="解析模式：local（离线规则）或 llm（大模型 API）")
    ap.add_argument("--api-base", default="https://api.deepseek.com/v1", help="OpenAI 兼容 API Base URL")
    ap.add_argument("--api-key", default="", help="API Key")
    ap.add_argument("--model", default="deepseek-chat", help="模型名称")
    ap.add_argument("--no-single-file", action="store_true", help="不生成单文件离线 HTML")
    ap.add_argument("--deploy-host", default="", help="服务器 SSH 目标（如 root@1.2.3.4 或 SSH alias）")
    ap.add_argument("--deploy-dir", default="/opt/quiz/static", help="服务器静态目录（默认 /opt/quiz/static）")
    ap.add_argument("--deploy-port", type=int, default=22, help="SSH 端口（默认 22）")
    ap.add_argument("--deploy-now", action="store_true", help="生成后立即通过本地 scp 上传到服务器")
    args = ap.parse_args()

    pdf_path = Path(args.pdf).expanduser().resolve()
    if not pdf_path.exists():
        print(f"[错误] 找不到 PDF 文件: {pdf_path}", file=sys.stderr)
        return 1

    title = args.title.strip() or pdf_path.stem
    slug = sanitize_slug(args.slug.strip() or pdf_path.stem)

    try:
        pages = extract_pdf_text(pdf_path, log=print)
        if args.mode == "llm":
            data = parse_with_llm(
                pages,
                title=title,
                api_base=args.api_base,
                api_key=args.api_key,
                model=args.model,
                subtitle=args.subtitle,
                log=print,
            )
        else:
            data = parse_local_rules(
                pages,
                title=title,
                subtitle=args.subtitle,
                log=print,
            )

        outputs = build_quiz_outputs(
            data,
            out_dir=args.out,
            slug=slug,
            build_single_file=not args.no_single_file,
            log=print,
        )

        cmds = build_deploy_commands(
            outputs["server_dir"],
            slug=slug,
            ssh_target=args.deploy_host or "root@your-server-ip",
            remote_dir=args.deploy_dir,
            ssh_port=args.deploy_port,
        )
        print("\n=== 一键导入已有服务器命令 ===")
        print("[Windows PowerShell / CMD]")
        print(cmds["windows"])
        print("\n[Linux / macOS]")
        print(cmds["posix"])
        print(f"\n导入后访问路径参考: {cmds['url_hint']}")

        if args.deploy_now:
            if not args.deploy_host:
                print("[错误] 使用 --deploy-now 时必须提供 --deploy-host", file=sys.stderr)
                return 2
            ok, _ = run_scp_deploy(
                outputs["server_dir"],
                slug=slug,
                ssh_target=args.deploy_host,
                remote_dir=args.deploy_dir,
                ssh_port=args.deploy_port,
                log=print,
            )
            return 0 if ok else 3

        return 0
    except Exception as exc:
        print(f"[失败] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
