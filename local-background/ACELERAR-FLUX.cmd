@echo off
title NEXORA - Acelerador FLUX
cd /d "%~dp0"
py -3.12 "%~dp0flux_accelerator.py"
if errorlevel 1 echo Acelerador interrompido ou recusado. Consulte a mensagem acima.
echo.
pause
