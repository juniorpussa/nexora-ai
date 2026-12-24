@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv-fidelity\Scripts\python.exe" (
  py -3.12 -m venv .venv-fidelity
  if errorlevel 1 goto erro
)
".venv-fidelity\Scripts\python.exe" -m pip install --disable-pip-version-check -r fidelity\requirements.txt
if errorlevel 1 goto erro
".venv-fidelity\Scripts\python.exe" fidelity\baixar_modelos.py
if errorlevel 1 goto erro
echo Triagem OCR local preparada. Reabra o mesmo motor local.
pause
exit /b 0
:erro
echo Falha ao preparar OCR local. Nenhuma API paga foi acionada.
pause
exit /b 1
