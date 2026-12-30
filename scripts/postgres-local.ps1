param(
    [ValidateSet("start", "stop", "status", "init")]
    [string]$Action = "start"
)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$PgBin = Join-Path $Root "pgsql\bin"
$PgData = Join-Path $Root "pgdata"
$PgLog = Join-Path $Root "pg.log"
$EnvFile = Join-Path $Root ".env"

if (-not (Test-Path (Join-Path $PgBin "pg_ctl.exe"))) {
    throw "Local PostgreSQL binaries not found at $PgBin."
}

function Get-PgPassword {
    if (-not (Test-Path $EnvFile)) { throw ".env not found at $EnvFile" }
    $line = Get-Content $EnvFile | Where-Object { $_ -like "POSTGRES_PASSWORD=*" } | Select-Object -First 1
    if (-not $line) { throw "POSTGRES_PASSWORD not set in .env" }
    return ($line -split "=", 2)[1]
}

if ($Action -eq "init" -or ($Action -eq "start" -and -not (Test-Path (Join-Path $PgData "PG_VERSION")))) {
    $pw = Get-PgPassword
    $pwFile = [System.IO.Path]::GetTempFileName()
    try {
        [System.IO.File]::WriteAllText($pwFile, $pw)
        & (Join-Path $PgBin "initdb.exe") -D $PgData -U postgres --pwfile=$pwFile --encoding=UTF8 --auth=scram-sha-256 --no-locale
        if ($LASTEXITCODE -ne 0) { throw "initdb failed" }
        Add-Content -Path (Join-Path $PgData "postgresql.conf") -Value "`nlisten_addresses = '127.0.0.1'`nport = 5432`n"
    } finally {
        Remove-Item -Force $pwFile -ErrorAction SilentlyContinue
    }
}

if ($Action -eq "stop") {
    & (Join-Path $PgBin "pg_ctl.exe") -D $PgData stop -m fast
    exit $LASTEXITCODE
}

if ($Action -eq "status") {
    & (Join-Path $PgBin "pg_isready.exe") -h 127.0.0.1 -p 5432
    exit $LASTEXITCODE
}

if ($Action -eq "start") {
    & (Join-Path $PgBin "pg_isready.exe") -h 127.0.0.1 -p 5432 *> $null
    if ($LASTEXITCODE -ne 0) {
        & (Join-Path $PgBin "pg_ctl.exe") -D $PgData -l $PgLog -w start
        if ($LASTEXITCODE -ne 0) { throw "pg_ctl start failed. Check $PgLog" }
    }
    $pw = Get-PgPassword
    $env:PGPASSWORD = $pw
    try {
        $roleExists = & (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='medshield'"
        if ("$roleExists".Trim() -ne "1") {
            & (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE ROLE medshield LOGIN PASSWORD '$pw';"
            if ($LASTEXITCODE -ne 0) { throw "Failed to create role medshield" }
        }
        $dbExists = & (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='medshield'"
        if ("$dbExists".Trim() -ne "1") {
            & (Join-Path $PgBin "psql.exe") -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE medshield OWNER medshield;"
            if ($LASTEXITCODE -ne 0) { throw "Failed to create database medshield" }
        }
    } finally {
        Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
    }
    Write-Output "PostgreSQL 17 is ready on 127.0.0.1:5432 (database: medshield)."
}
