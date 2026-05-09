<#
.SYNOPSIS
  Apply all sqlite-smoke/queries/v_*.sql to a target SQLite .db file.
  Excludes rebuild_from_logs.sql (run via better-sqlite3 wrapper for changes() tracking).
  Excludes smoke_test_rebuild.sql (run manually as part of the smoke test sequence).

.PARAMETER DbPath
  Absolute or repo-relative path to the target .db file.

.EXAMPLE
  pwsh ./apply_views.ps1 -DbPath ./sqlite-smoke/dbs/tiles_migraine.db
#>

param(
  [Parameter(Mandatory=$true)] [string] $DbPath
)

$ErrorActionPreference = 'Stop'
$queriesDir = Join-Path $PSScriptRoot '..' 'queries'

if (-not (Test-Path $queriesDir)) {
  throw "Queries dir not found: $queriesDir"
}

# Order matters: v_goal_met depends on v_period_count; v_soft_due_hint depends on v_last_logged.
# Each file uses DROP VIEW IF EXISTS + CREATE VIEW so re-application is safe.
$ordered = @(
  'v_last_logged.sql',
  'v_period_count.sql',
  'v_done.sql',
  'v_goal_met.sql',
  'v_cycle_window.sql',
  'v_aged_out.sql',
  'v_soft_due_hint.sql'
)

foreach ($name in $ordered) {
  $path = Join-Path $queriesDir $name
  if (-not (Test-Path $path)) {
    Write-Warning "Skipping missing $name"
    continue
  }
  Write-Host "Applying $name to $DbPath..."
  $sql = "PRAGMA foreign_keys=ON;`n" + (Get-Content -Raw -LiteralPath $path)
  $sql | & sqlite3 -bail -batch $DbPath
  if ($LASTEXITCODE -ne 0) {
    throw "Apply failed: $name (exit $LASTEXITCODE)"
  }
}

Write-Host "All views applied to $DbPath."
