<#
.SYNOPSIS
  Bootstrap a fresh SQLite use-case DB end-to-end.

.PARAMETER UseCase
  Slug for this use case (e.g. 'migraine'). DB file is dbs/tiles_<slug>.db.

.PARAMETER DropFirst
  If set, delete any existing .db file with the same name before creating.

.EXAMPLE
  pwsh ./setup_db.ps1 -UseCase migraine
  pwsh ./setup_db.ps1 -UseCase amoxicillin -DropFirst
#>

param(
  [Parameter(Mandatory=$true)] [string] $UseCase,
  [switch] $DropFirst
)

$ErrorActionPreference = 'Stop'
$dbDir = Join-Path $PSScriptRoot '..' 'dbs'
$dbPath = Join-Path $dbDir "tiles_$($UseCase.ToLower()).db"

if ($DropFirst -and (Test-Path $dbPath)) {
  Write-Host "Dropping $dbPath..."
  Remove-Item -Force $dbPath
  # Also remove WAL/SHM siblings if they exist.
  Remove-Item -Force -ErrorAction SilentlyContinue "$dbPath-journal","$dbPath-wal","$dbPath-shm"
}

Write-Host "Creating $dbPath..."
& (Join-Path $PSScriptRoot 'apply_migrations.ps1') -DbPath $dbPath
& (Join-Path $PSScriptRoot 'apply_views.ps1')      -DbPath $dbPath

Write-Host ""
Write-Host "Use-case DB ready: $dbPath"
Write-Host "Next: hand snowflake/use-cases/$UseCase.md and sqlite-smoke/agent-instructions/run-loop.md to the agent."
