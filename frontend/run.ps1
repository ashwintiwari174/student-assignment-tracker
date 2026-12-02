# frontend/run.ps1 — start the Student Assignment Tracker frontend
#
# Usage (from the repository root or the frontend folder):
#   .\frontend\run.ps1
#   .\frontend\run.ps1 -Port 5174
#   .\frontend\run.ps1 -ProxyTarget http://localhost:8001
#
# The Vite dev server proxies /api and /health to the API. Start the API first
# from the repository root, e.g.:
#   .\run-backend.ps1 -SeedDemo

[CmdletBinding()]
param(
    [int]$Port = 5173,
    [string]$ProxyTarget = $env:VITE_PROXY_TARGET,
    [switch]$Install
)

$ErrorActionPreference = 'Stop'

$frontendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $frontendDir

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js was not found on PATH. Install Node 18+ and try again.'
}

if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    Write-Host 'node_modules missing — running npm install…' -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }
}
elseif ($Install) {
    Write-Host 'Running npm install…' -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }
}

if ($ProxyTarget) {
    $env:VITE_PROXY_TARGET = $ProxyTarget
    Write-Host "Proxying /api and /health to $ProxyTarget" -ForegroundColor Cyan
}
else {
    Write-Host 'Proxying /api and /health to http://localhost:8000 (default)' -ForegroundColor Cyan
    Write-Host 'Override with -ProxyTarget http://localhost:8001 if the API runs elsewhere.' -ForegroundColor DarkGray
}

Write-Host "Starting Vite dev server on http://localhost:$Port" -ForegroundColor Green
Write-Host 'Press Ctrl+C to stop.' -ForegroundColor DarkGray

npx vite --host 127.0.0.1 --port $Port