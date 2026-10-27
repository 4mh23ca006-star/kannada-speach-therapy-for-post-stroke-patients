@echo off
title Kannada Speak Aid — Master Launcher
color 0B
echo.
echo  ╔══════════════════════════════════════════════════════╗
echo  ║        Kannada Speak Aid — Starting All Services     ║
echo  ║  Frontend :8080  ^|  Backend :3001  ^|  AI Service :8000  ║
echo  ╚══════════════════════════════════════════════════════╝
echo.
echo  Launching PowerShell startup script...
echo.
powershell -ExecutionPolicy Bypass -File "%~dp0start-all.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo  [ERROR] Startup script failed. Check PowerShell output above.
    pause
)
