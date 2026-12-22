@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Git Visualizer

where node >nul 2>nul
if errorlevel 1 (
  echo 未检测到 Node.js，请先安装 Node.js 20 或更高版本：https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo 首次运行，正在安装依赖，请稍候...
  call npm install
  if errorlevel 1 (
    echo 依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
)

echo 正在启动 Git 可视化，浏览器将自动打开 http://127.0.0.1:5173/
echo 关闭本窗口或按 Ctrl+C 可停止服务。
call npm run dev:open
pause
