@echo off
setlocal
cd /d "%~dp0"
echo NEXORA - Recorte local
if not exist ".venv\Scripts\python.exe" (
  py -3.12 -m venv .venv
  if errorlevel 1 goto erro
)
".venv\Scripts\python.exe" -c "import numpy,onnxruntime,PIL; assert (numpy.__version__,onnxruntime.__version__,PIL.__version__)==('2.5.5','1.32.0','13.0.0')" >nul 2>&1
if errorlevel 1 (
  ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt
  if errorlevel 1 goto erro
)
".venv\Scripts\python.exe" baixar_modelo.py
if errorlevel 1 goto erro
if exist ".venv-caption\Scripts\python.exe" (
  ".venv\Scripts\python.exe" motor.py --open --caption-python ".venv-caption\Scripts\python.exe"
) else (
  ".venv\Scripts\python.exe" motor.py --open
)
if errorlevel 1 goto erro
exit /b 0
:erro
echo Falha ao preparar o motor. Confira Python 3.12 64 bits e a conexao no primeiro uso.
pause
exit /b 1
