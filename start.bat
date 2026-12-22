@echo off
setlocal
cd /d "%~dp0"
title Git Visualizer

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js 20 or newer: https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing dependencies for the first time...
  call npm install
  if errorlevel 1 (
    echo Failed to install dependencies. Please check your network and try again.
    pause
    exit /b 1
  )
)

echo Starting Git Visualizer...
node scripts\start-local.mjs
if errorlevel 1 (
  echo Startup failed. Please check whether ports 5173 and 8787 are available.
  pause
)
endlocal