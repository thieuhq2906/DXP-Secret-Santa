@echo off
chcp 65001 >nul
title DXP Secret Santa Server
cd /d "%~dp0"
echo Dang khoi dong may chu DXP Secret Santa...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080
pause
