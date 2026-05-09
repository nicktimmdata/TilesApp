<#
.SYNOPSIS
  Apply all sqlite-smoke/migrations/*.sql in numeric order to a target SQLite .db file.

.PARAMETER DbPath
  Absolute or repo-relative path to the target .db file. File is created if missing.

.EXAMPLE
  pwsh ./apply_migrations.ps1 -DbPath ./sqlite-smoke/dbs/tiles_migraine.db
#>

param(
  [Parameter(Mandatory=$true)] [string] $DbPath
)

$ErrorActionPreference = 'Stop'
$migrationsDir = Join-Path $PSScriptRoot '..' 'migrations'

if (-not (Test-Path $migrationsDir)) {
  throw "Migrations dir not found: $migrationsDir"
}

# Ensure parent dir exists for new .db files.
$parentDir = Split-Path -Parent $DbPath
if ($parentDir -and -not (Test-Path $parentDir)) {
  New-Item -ItemType Directory -Path $parentDir | Out-Null
}

$files = Get-ChildItem -Path $migrationsDir -Filter '*.sql' | Sort-Object Name

foreach ($file in $files) {
  Write-Host "Applying $($file.Name) to $DbPath..."
  # -bail: exit on first error. -batch: non-interactive. PRAGMA foreign_keys=ON for FK enforcement.
  # .read is a sqlite3 shell meta-command and only works via stdin or -init, not as a SQL argument.
  # Prepend the PRAGMA to the file contents and pipe everything to sqlite3 via stdin.
  $sql = "PRAGMA foreign_keys=ON;`n" + (Get-Content -Raw -LiteralPath $file.FullName)
  $sql | & sqlite3 -bail -batch $DbPath
  if ($LASTEXITCODE -ne 0) {
    throw "Migration failed: $($file.Name) (exit $LASTEXITCODE)"
  }
}

Write-Host "All migrations applied to $DbPath."
