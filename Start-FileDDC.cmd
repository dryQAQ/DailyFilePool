@echo off
setlocal
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required to start FileDDC.
  pause
  exit /b 1
)

node "%~dp0serve.mjs"
if errorlevel 1 pause
