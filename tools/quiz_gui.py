#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quiz Studio · PDF 题库生成器 (Windows / macOS / Linux 图形界面)
支持：
1. 导入文字版 PDF，本地规则离线解析 OR OpenAI 兼容大模型 API 解析
2. 一键生成离线网页包 + 单文件离线 HTML（双击浏览器即可刷题）
3. 一键生成并执行「已有服务器 SSH/SCP 导入命令」
"""

from __future__ import annotations

import os
import platform
import threading
import tkinter as tk
import webbrowser
from pathlib import Path
from tkinter import filedialog, messagebox, ttk
from typing import Dict, Optional

from quiz_builder import (
    build_deploy_commands,
    build_quiz_outputs,
    extract_pdf_text,
    parse_local_rules,
    parse_with_llm,
    run_scp_deploy,
    sanitize_slug,
)


class QuizBuilderApp(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("Quiz Studio · PDF 题库一键生成器")
        self.geometry("820x740")
        self.minsize(740, 660)

        self.last_outputs: Optional[Dict[str, Path]] = None
        self.last_slug: str = "custom-quiz"

        # State vars
        self.pdf_var = tk.StringVar()
        self.title_var = tk.StringVar()
        self.slug_var = tk.StringVar(value="my-quiz")
        self.out_var = tk.StringVar(value=str(Path.home() / "Desktop" / "QuizStudio-Output"))
        self.mode_var = tk.StringVar(value="local")
        self.single_file_var = tk.BooleanVar(value=True)

        self.api_base_var = tk.StringVar(value="https://api.deepseek.com/v1")
        self.api_key_var = tk.StringVar(value=os.environ.get("OPENAI_API_KEY", ""))
        self.model_var = tk.StringVar(value="deepseek-chat")

        self.ssh_host_var = tk.StringVar(value="root@your-server-ip")
        self.ssh_port_var = tk.StringVar(value="22")
        self.remote_dir_var = tk.StringVar(value="/opt/quiz/static")
        self.deploy_cmd_var = tk.StringVar(value="生成题库后，这里会自动显示一键导入服务器命令")

        self._build_ui()
        self._toggle_llm_fields()

    def _build_ui(self) -> None:
        pad = {"padx": 10, "pady": 6}
        root = ttk.Frame(self, padding=14)
        root.pack(fill="both", expand=True)

        # Header
        head = ttk.Frame(root)
        head.pack(fill="x", pady=(0, 8))
        ttk.Label(head, text="Quiz Studio · PDF 题库生成器", font=("", 15, "bold")).pack(side="left")
        ttk.Label(head, text="离线网页包 / 单文件 HTML / 服务器一键导入", foreground="#666").pack(side="right")

        # 1. Input PDF & Basic Info
        f_in = ttk.LabelFrame(root, text="1. 选择 PDF 题库与输出配置", padding=10)
        f_in.pack(fill="x", pady=4)
        f_in.columnconfigure(1, weight=1)

        ttk.Label(f_in, text="PDF 文件：").grid(row=0, column=0, sticky="w", **pad)
        ttk.Entry(f_in, textvariable=self.pdf_var).grid(row=0, column=1, sticky="ew", **pad)
        ttk.Button(f_in, text="选择 PDF...", command=self._choose_pdf).grid(row=0, column=2, **pad)

        ttk.Label(f_in, text="科目名称：").grid(row=1, column=0, sticky="w", **pad)
        row1 = ttk.Frame(f_in)
        row1.grid(row=1, column=1, columnspan=2, sticky="ew")
        row1.columnconfigure(0, weight=2)
        row1.columnconfigure(2, weight=1)
        ttk.Entry(row1, textvariable=self.title_var).grid(row=0, column=0, sticky="ew", padx=(10, 8), pady=4)
        ttk.Label(row1, text="英文标识(slug)：").grid(row=0, column=1, sticky="w", pady=4)
        ttk.Entry(row1, textvariable=self.slug_var, width=18).grid(row=0, column=2, sticky="ew", padx=(4, 10), pady=4)

        ttk.Label(f_in, text="输出目录：").grid(row=2, column=0, sticky="w", **pad)
        ttk.Entry(f_in, textvariable=self.out_var).grid(row=2, column=1, sticky="ew", **pad)
        ttk.Button(f_in, text="浏览...", command=self._choose_out).grid(row=2, column=2, **pad)

        ttk.Checkbutton(
            f_in,
            text="同时生成「单文件离线 HTML」（发给微信/QQ/平板双击即可离线刷题）",
            variable=self.single_file_var,
        ).grid(row=3, column=1, columnspan=2, sticky="w", padx=10, pady=(2, 4))

        # 2. Parse Mode
        f_mode = ttk.LabelFrame(root, text="2. PDF 解析方式", padding=10)
        f_mode.pack(fill="x", pady=4)

        m_row = ttk.Frame(f_mode)
        m_row.pack(fill="x")
        ttk.Radiobutton(
            m_row,
            text="本地规则解析（免费离线，适合常规文字排版）",
            variable=self.mode_var,
            value="local",
            command=self._toggle_llm_fields,
        ).pack(side="left", padx=(4, 16))
        ttk.Radiobutton(
            m_row,
            text="大模型 API 解析（准确度高，适配复杂排版）",
            variable=self.mode_var,
            value="llm",
            command=self._toggle_llm_fields,
        ).pack(side="left")

        self.llm_frame = ttk.Frame(f_mode, padding=(0, 8, 0, 0))
        self.llm_frame.pack(fill="x")
        self.llm_frame.columnconfigure(1, weight=1)

        ttk.Label(self.llm_frame, text="API Base：").grid(row=0, column=0, sticky="w", padx=6, pady=3)
        ttk.Entry(self.llm_frame, textvariable=self.api_base_var).grid(row=0, column=1, sticky="ew", padx=6, pady=3)
        presets = ttk.Frame(self.llm_frame)
        presets.grid(row=0, column=2, padx=4)
        ttk.Button(presets, text="DeepSeek", width=9, command=lambda: self._set_preset("https://api.deepseek.com/v1", "deepseek-chat")).pack(side="left", padx=2)
        ttk.Button(presets, text="OpenAI", width=8, command=lambda: self._set_preset("https://api.openai.com/v1", "gpt-4o-mini")).pack(side="left", padx=2)

        ttk.Label(self.llm_frame, text="API Key：").grid(row=1, column=0, sticky="w", padx=6, pady=3)
        ttk.Entry(self.llm_frame, textvariable=self.api_key_var, show="*").grid(row=1, column=1, sticky="ew", padx=6, pady=3)
        ttk.Label(self.llm_frame, text="Model：").grid(row=2, column=0, sticky="w", padx=6, pady=3)
        ttk.Entry(self.llm_frame, textvariable=self.model_var).grid(row=2, column=1, sticky="ew", padx=6, pady=3)

        # Action Bar
        act = ttk.Frame(root)
        act.pack(fill="x", pady=8)
        self.btn_build = ttk.Button(act, text="▶ 一键解析并生成题库", command=self._on_build)
        self.btn_build.pack(side="left", padx=(0, 8))
        self.btn_open = ttk.Button(act, text="在浏览器打开离线版", command=self._open_offline, state="disabled")
        self.btn_open.pack(side="left", padx=(0, 8))
        self.btn_dir = ttk.Button(act, text="打开输出文件夹", command=self._open_folder, state="disabled")
        self.btn_dir.pack(side="left")

        # 3. Server One-Click Import
        f_srv = ttk.LabelFrame(root, text="3. 一键导入已有服务器（SSH / SCP）", padding=10)
        f_srv.pack(fill="x", pady=4)
        f_srv.columnconfigure(1, weight=2)
        f_srv.columnconfigure(3, weight=1)
        f_srv.columnconfigure(5, weight=2)

        ttk.Label(f_srv, text="SSH 主机：").grid(row=0, column=0, sticky="w", padx=4, pady=3)
        ttk.Entry(f_srv, textvariable=self.ssh_host_var).grid(row=0, column=1, sticky="ew", padx=4, pady=3)
        ttk.Label(f_srv, text="端口：").grid(row=0, column=2, sticky="w", padx=4, pady=3)
        ttk.Entry(f_srv, textvariable=self.ssh_port_var, width=7).grid(row=0, column=3, sticky="ew", padx=4, pady=3)
        ttk.Label(f_srv, text="远程目录：").grid(row=0, column=4, sticky="w", padx=4, pady=3)
        ttk.Entry(f_srv, textvariable=self.remote_dir_var).grid(row=0, column=5, sticky="ew", padx=4, pady=3)

        cmd_row = ttk.Frame(f_srv)
        cmd_row.pack(fill="x", pady=(6, 0)) if False else None
        ttk.Entry(f_srv, textvariable=self.deploy_cmd_var, state="readonly").grid(
            row=1, column=0, columnspan=6, sticky="ew", padx=4, pady=(6, 4)
        )
        s_btns = ttk.Frame(f_srv)
        s_btns.grid(row=2, column=0, columnspan=6, sticky="w", padx=4, pady=(2, 0))
        self.btn_copy_cmd = ttk.Button(s_btns, text="复制一键导入命令", command=self._copy_deploy_cmd, state="disabled")
        self.btn_copy_cmd.pack(side="left", padx=(0, 8))
        self.btn_deploy = ttk.Button(s_btns, text="直接执行 SCP 上传到服务器", command=self._on_deploy, state="disabled")
        self.btn_deploy.pack(side="left", padx=(0, 8))
        ttk.Button(s_btns, text="刷新命令预览", command=self._refresh_deploy_cmd).pack(side="left")

        # 4. Log Output
        f_log = ttk.LabelFrame(root, text="运行日志", padding=8)
        f_log.pack(fill="both", expand=True, pady=(4, 0))
        self.log_box = tk.Text(f_log, height=10, wrap="word", state="disabled")
        self.log_box.pack(side="left", fill="both", expand=True)
        sb = ttk.Scrollbar(f_log, command=self.log_box.yview)
        sb.pack(side="right", fill="y")
        self.log_box.configure(yscrollcommand=sb.set)

    def _set_preset(self, base: str, model: str) -> None:
        self.api_base_var.set(base)
        self.model_var.set(model)

    def _toggle_llm_fields(self) -> None:
        state = "normal" if self.mode_var.get() == "llm" else "disabled"
        for child in self.llm_frame.winfo_children():
            try:
                child.configure(state=state)
            except tk.TclError:
                for sub in child.winfo_children():
                    try:
                        sub.configure(state=state)
                    except tk.TclError:
                        pass

    def _log(self, msg: str) -> None:
        def append():
            self.log_box.configure(state="normal")
            self.log_box.insert("end", msg + "\n")
            self.log_box.see("end")
            self.log_box.configure(state="disabled")

        self.after(0, append)

    def _choose_pdf(self) -> None:
        path = filedialog.askopenfilename(
            title="选择 PDF 题库文件",
            filetypes=[("PDF 文件", "*.pdf"), ("所有文件", "*.*")],
        )
        if not path:
            return
        self.pdf_var.set(path)
        stem = Path(path).stem
        if not self.title_var.get().strip():
            self.title_var.set(stem)
        self.slug_var.set(sanitize_slug(stem))

    def _choose_out(self) -> None:
        d = filedialog.askdirectory(title="选择输出目录")
        if d:
            self.out_var.set(d)

    def _refresh_deploy_cmd(self) -> None:
        if not self.last_outputs:
            return
        try:
            port = int(self.ssh_port_var.get().strip() or "22")
        except ValueError:
            port = 22
        cmds = build_deploy_commands(
            self.last_outputs["server_dir"],
            slug=self.last_slug,
            ssh_target=self.ssh_host_var.get().strip(),
            remote_dir=self.remote_dir_var.get().strip(),
            ssh_port=port,
        )
        key = "windows" if platform.system() == "Windows" else "posix"
        self.deploy_cmd_var.set(cmds[key])

    def _on_build(self) -> None:
        pdf = self.pdf_var.get().strip()
        if not pdf or not Path(pdf).exists():
            messagebox.showwarning("提示", "请先选择一个有效的 PDF 文件。")
            return
        out = self.out_var.get().strip() or str(Path.home() / "Desktop" / "QuizStudio-Output")
        title = self.title_var.get().strip() or Path(pdf).stem
        slug = sanitize_slug(self.slug_var.get().strip() or Path(pdf).stem)
        self.slug_var.set(slug)
        mode = self.mode_var.get()

        self.btn_build.configure(state="disabled")
        self._log("=" * 46)
        self._log(f"开始处理: {pdf}")

        def worker():
            try:
                pages = extract_pdf_text(pdf, log=self._log)
                if mode == "llm":
                    data = parse_with_llm(
                        pages,
                        title=title,
                        api_base=self.api_base_var.get(),
                        api_key=self.api_key_var.get(),
                        model=self.model_var.get(),
                        log=self._log,
                    )
                else:
                    data = parse_local_rules(pages, title=title, log=self._log)

                outputs = build_quiz_outputs(
                    data,
                    out_dir=out,
                    slug=slug,
                    build_single_file=self.single_file_var.get(),
                    log=self._log,
                )
                self.last_outputs = outputs
                self.last_slug = slug

                def on_done():
                    self._refresh_deploy_cmd()
                    self.btn_open.configure(state="normal")
                    self.btn_dir.configure(state="normal")
                    self.btn_copy_cmd.configure(state="normal")
                    self.btn_deploy.configure(state="normal")
                    self.btn_build.configure(state="normal")
                    messagebox.showinfo(
                        "生成完成",
                        f"已成功生成 {len(data['questions'])} 道题！\n\n离线入口：\n{outputs['offline_index']}",
                    )

                self.after(0, on_done)
            except Exception as exc:
                self._log(f"[错误] {exc}")

                def on_err():
                    self.btn_build.configure(state="normal")
                    messagebox.showerror("生成失败", str(exc))

                self.after(0, on_err)

        threading.Thread(target=worker, daemon=True).start()

    def _open_offline(self) -> None:
        if not self.last_outputs:
            return
        target = self.last_outputs.get("single_file") or self.last_outputs["offline_index"]
        webbrowser.open(target.as_uri())

    def _open_folder(self) -> None:
        if not self.last_outputs:
            return
        folder = str(self.last_outputs["root"])
        if platform.system() == "Windows":
            os.startfile(folder)  # type: ignore[attr-defined]
        elif platform.system() == "Darwin":
            os.system(f'open "{folder}"')
        else:
            os.system(f'xdg-open "{folder}"')

    def _copy_deploy_cmd(self) -> None:
        self._refresh_deploy_cmd()
        cmd = self.deploy_cmd_var.get()
        self.clipboard_clear()
        self.clipboard_append(cmd)
        self._log("已复制一键导入命令到剪贴板。")

    def _on_deploy(self) -> None:
        if not self.last_outputs:
            return
        host = self.ssh_host_var.get().strip()
        if not host or "your-server-ip" in host:
            messagebox.showwarning("提示", "请先填写你的真实 SSH 主机（如 root@1.2.3.4 或 SSH 别名）。")
            return
        try:
            port = int(self.ssh_port_var.get().strip() or "22")
        except ValueError:
            port = 22
        rdir = self.remote_dir_var.get().strip() or "/opt/quiz/static"
        self.btn_deploy.configure(state="disabled")

        def worker():
            ok, msg = run_scp_deploy(
                self.last_outputs["server_dir"],
                slug=self.last_slug,
                ssh_target=host,
                remote_dir=rdir,
                ssh_port=port,
                log=self._log,
            )

            def done():
                self.btn_deploy.configure(state="normal")
                if ok:
                    messagebox.showinfo("上传成功", f"已上传到 {host}:{rdir}/\n\n文件：{self.last_slug}.html 等 4 个文件")
                else:
                    messagebox.showerror("上传失败", msg)

            self.after(0, done)

        threading.Thread(target=worker, daemon=True).start()


if __name__ == "__main__":
    app = QuizBuilderApp()
    app.mainloop()
