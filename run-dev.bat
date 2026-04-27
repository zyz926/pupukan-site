@echo off
cd /d "%~dp0"
echo Running from: %CD%
echo 若从别处启动失败，可执行: powershell -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1"
echo 或: node "%~dp0start-dev.cjs"
call npm run dev
