@echo off
setlocal
start "VSM - Iniciar" cmd.exe /k powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Iniciar-VSM.ps1" %*
exit /b 0
