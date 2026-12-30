@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  where py >nul 2>nul
  if errorlevel 1 (
    python -m venv .venv
  ) else (
    py -3 -m venv .venv
  )
)
if not exist ".venv\Scripts\python.exe" goto failed
set "PY=%CD%\.venv\Scripts\python.exe"
"%PY%" -m pip install -r backend\requirements.txt || goto failed
if exist "pgsql\bin\pg_ctl.exe" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\postgres-local.ps1" -Action start || goto failed
)
set "APP_ENV=development"
set "DEV_CONSOLE_CODES=1"
set "DATA_DIR=%CD%\data"
set "SMTP_HOST="
if /I "%~1"=="--classic" set "DATA_DIR=%CD%\data-classic"
cd backend
"%PY%" -m alembic upgrade head || goto failed
if /I "%~1"=="--classic" goto classic
echo MediShield will open in your browser. Keep this window open.
"%PY%" -m app.setup_local
if errorlevel 1 goto failed
exit /b 0
:classic
echo Classic setup uses its own data-classic folder. Use fictional data only.
"%PY%" -m app.setup_classic || goto failed
echo Open http://127.0.0.1:8000 in your browser. Verification codes appear here.
"%PY%" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers || goto failed
exit /b 0
:failed
echo Setup stopped. Review the error above. Use 64-bit Python 3.12 or 3.13.
pause
exit /b 1
