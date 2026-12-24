@echo off
setlocal
cd /d "%~dp0"
where ffmpeg >nul 2>&1
if errorlevel 1 (
  echo FFmpeg ainda nao esta disponivel no PATH. Nenhuma API foi acionada.
  pause
  exit /b 1
)
if not exist ".venv-caption\Scripts\python.exe" (
  py -3.12 -m venv .venv-caption
  if errorlevel 1 goto erro
)
".venv-caption\Scripts\python.exe" -m pip install --disable-pip-version-check "faster-whisper==1.2.1"
if errorlevel 1 goto erro
".venv-caption\Scripts\python.exe" preparar_legendas.py
if errorlevel 1 goto erro
echo Legendas locais preparadas. As vozes pagas originais nao foram alteradas.
pause
exit /b 0
:erro
echo Falha ao preparar legendas. Nenhuma API paga foi acionada.
pause
exit /b 1
