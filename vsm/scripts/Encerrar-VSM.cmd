@echo off
setlocal
start "VSM - Encerrar" cmd.exe /k powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Encerrar-VSM.ps1" %*
exit /b 0
