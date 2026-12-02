# run-frontend.ps1 — convenience wrapper so you can start the frontend
# from the repository root without changing directories.
#
#   .\run-frontend.ps1
#   .\run-frontend.ps1 -Port 5174 -ProxyTarget http://localhost:8001

[CmdletBinding()]
param(
    [int]$Port = 5173,
    [string]$ProxyTarget = $env:VITE_PROXY_TARGET,
    [switch]$Install
)

$ErrorActionPreference = 'Stop'

$script = Join-Path $PSScriptRoot 'frontend\run.ps1'
if (-not (Test-Path $script)) { throw "Could not find $script" }

& $script -Port $Port -ProxyTarget $ProxyTarget -Install:$Install