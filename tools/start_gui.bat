@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo [提示] 未检测到 Python，请先安装 Python 3.9+ 或直接从 GitHub Releases 下载免安装 .exe 版本。
  pause
  exit /b 1
)

python -c "import pypdf" >nul 2>nul
if errorlevel 1 (
  echo 正在自动安装依赖 pypdf...
  python -m pip install -r requirements.txt
)

start "" pythonw quiz_gui.py
if errorlevel 1 (
  python quiz_gui.py
)
