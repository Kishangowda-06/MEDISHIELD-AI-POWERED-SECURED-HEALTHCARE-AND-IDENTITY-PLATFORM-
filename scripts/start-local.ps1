$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (!(Test-Path '.venv\Scripts\python.exe')) { python -m venv .venv; if ($LASTEXITCODE -ne 0) { throw 'Python setup failed' } }
$py = (Resolve-Path '.venv\Scripts\python.exe').Path
& $py -m pip install -r backend/requirements-dev.txt
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
if (Test-Path 'pgsql\bin\pg_ctl.exe') {
    & (Join-Path $PSScriptRoot 'postgres-local.ps1') -Action start
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL startup failed' }
}
Push-Location frontend
npm.cmd install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
Pop-Location
# Local-only password recovery: codes appear in your own terminal.
$env:DEV_CONSOLE_CODES='1'
$env:APP_ENV='development'
Set-Location backend
& $py -m alembic upgrade head
if ($LASTEXITCODE -ne 0) { throw 'Database migration failed' }
& $py -m app.setup_local
