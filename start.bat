@echo off
setlocal

:: Get the directory of the script
set "BASE_DIR=%~dp0"
cd /d "%BASE_DIR%"

echo [1/2] Installing Dependencies (if needed)...
cmd /c npm install

echo [2/2] Starting Mahoraga AI Orchestrator...
echo.
echo Launching server and opening browser...
start "" http://localhost:3001
node server.js

pause
