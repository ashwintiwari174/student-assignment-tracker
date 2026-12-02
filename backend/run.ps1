# backend/run.ps1 — start the Student Assignment Tracker API
#
# Usage (from the repository root or the backend folder):
#   .\backend\run.ps1
#   .\backend\run.ps1 -Port 8001
#   .\backend\run.ps1 -NoReload
#   .\backend\run.ps1 -SeedDemo
#
# Configuration is read from backend/.env (MONGODB_URI, MONGODB_DB, ...).

[CmdletBinding()]
param(
    [int]$Port = 8000,
    [switch]$NoReload,
    [switch]$SeedDemo,
    [switch]$Install
)

$ErrorActionPreference = 'Stop'

$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $backendDir

if ($Install) {
    Write-Host 'Installing Python dependencies…' -ForegroundColor Yellow
    python -m pip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'pip install failed.' }
}

if ($SeedDemo) {
    $env:SEED_DEMO = '1'
    Write-Host 'Demo seeding enabled (SEED_DEMO=1).' -ForegroundColor Cyan
}

$uvicornArgs = @('-m', 'uvicorn', 'api.main:app', '--port', "$Port")
if (-not $NoReload) { $uvicornArgs += '--reload' }

Write-Host "Starting API on http://localhost:$Port" -ForegroundColor Green
Write-Host "Swagger UI: http://localhost:$Port/docs" -ForegroundColor DarkGray
Write-Host 'Press Ctrl+C to stop.' -ForegroundColor DarkGray

python @uvicornArgs
