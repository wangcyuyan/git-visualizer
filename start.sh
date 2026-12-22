#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "未检测到 Node.js，请先安装 Node.js 20 或更高版本：https://nodejs.org/"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "首次运行，正在安装依赖..."
  npm install
fi

echo "正在启动 Git 可视化，浏览器将自动打开 http://127.0.0.1:5173/"
exec node scripts/start-local.mjs
