# run-backend.ps1 — convenience wrapper to start the API from the repo root.
#
#   .\run-backend.ps1
#   .\run-backend.ps1 -Port 8001 -SeedDemo

[CmdletBinding()]
param(
    [int]$Port = 8000,
    [switch]$NoReload,
    [switch]$SeedDemo,
    [switch]$Install
)

$ErrorActionPreference = 'Stop'

$script = Join-Path $PSScriptRoot 'backend\run.ps1'
if (-not (Test-Path $script)) { throw "Could not find $script" }

& $script -Port $Port -NoReload:$NoReload -SeedDemo:$SeedDemo -Install:$Install
