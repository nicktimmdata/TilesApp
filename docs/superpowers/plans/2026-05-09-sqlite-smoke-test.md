# SQLite Smoke-Test Sandbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Forked 2026-05-09 from** [`docs/superpowers/plans/2026-05-08-snowflake-smoke-test.md`](2026-05-08-snowflake-smoke-test.md). The Snowflake plan's Tasks 1-12 + 16-17 already landed on `dev`; their outputs (the 13 SQL files in `snowflake/migrations/` + `snowflake/queries/`) were mechanically translated to SQLite via `snowflake/README.md` port-back map and now live in `sqlite-smoke/` (Task 2 below verifies this and surfaces translation TODOs). The Snowflake plan's Tasks 13-15 (PowerShell scripts wrapping `cortex sql` / `snow sql`) and Task 18 (validation gate) were never executed — they are fully rewritten here against `sqlite3` CLI / `better-sqlite3`. Agent-instruction files (`snowflake/agent-instructions/run-loop.md` + `coordinator.md`) ARE on disk but reference Snowflake syntax — adapted to SQLite under Tasks 7-8 below.

**Goal:** Build the SQLite sandbox harness — schema, seed migrations, derivation views, rebuild-from-log script, agent execution scaffolding, coordinator brainstorm doc — so the user can dispatch parallel agents per use case (each in its own `.db` file) and converge findings into canonical migrations that drop directly into `migrations/sqlite/` (production target).

**Architecture:** SQLite with one `.db` file per use case (`sqlite-smoke/dbs/tiles_<usecase>.db`) starting from the same baseline migrations. Agents append migrations in their own DB as friction demands. `sqlite3` CLI for ad-hoc + apply scripts; `better-sqlite3` for the rebuild_from_logs runner (handles transaction-scoped `changes()` aggregation that SQLite SQL alone can't express). Compare phase = coordinator agent prepares N-way diff + aggregated friction, then user + Claude brainstorm canonical migrations that land in `migrations/sqlite/`.

**Tech Stack:** SQLite 3.33+ (UPDATE-FROM; `json_extract` / `json_each` / `json_object`; recursive CTEs; window functions). `sqlite3` CLI for schema apply + ad-hoc queries. `better-sqlite3` (already in `package.json` for unit tests) for the rebuild-from-log runner. PowerShell scripts for setup automation (Windows host). DB Browser for SQLite ([sqlitebrowser.org](https://sqlitebrowser.org)) for human-side ad-hoc inspection.

**Scope check:** This plan builds the harness only. It does NOT include writing use-case files (`snowflake/use-cases/migraine.md` etc. already exist; user maintains them in place). It does NOT include running the agents themselves — that is execution after handoff. The plan ends at "harness ready, agent dispatch instructions written, baseline DB validated end-to-end."

**Source spec:** [`docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md`](../specs/2026-05-09-sqlite-smoke-test-design.md)

**Reference docs:**
- [`snowflake/README.md`](../../../snowflake/README.md) — port-back map used to translate the 13 SQL files; reference for understanding SQLite vs Snowflake delta in any later debug.
- [`docs/decisions/0014-item-property-storage-architecture.md`](../../decisions/0014-item-property-storage-architecture.md) — B′ tables, write-path invariant, generic event_type vocab, T2 lineage orthogonality, checklist-as-property_def.
- [`docs/decisions/0013-derivations-registry.md`](../../decisions/0013-derivations-registry.md) — derivation views to build.
- [`migrations/sqlite/migration_001_init.sql`](../../../migrations/sqlite/migration_001_init.sql) — production baseline; sandbox baseline diverges from this for S6.5 reshape per spec.
- [`docs/sessions/M1-S6.5-prep.md`](../../sessions/M1-S6.5-prep.md) — S6.5 reshape scope.
- [`snowflake/use-cases/_TEMPLATE.md`](../../../snowflake/use-cases/_TEMPLATE.md) — already exists; user writes per-use-case files in place from this template (re-used in `sqlite-smoke/`; no copy).

---

## File Structure

After this plan completes, the following exists (italics = produced by upstream Snowflake plan + 2026-05-09 translation; **bold** = produced by this plan):

```
sqlite-smoke/
  README.md                            **
  .gitignore                           **
  migrations/
    001_init.sql                       *
    002_seed_behavior_types.sql        *
    003_seed_label_types.sql           *
    004_seed_property_defs.sql         *
  queries/
    v_last_logged.sql                  *
    v_done.sql                         *
    v_period_count.sql                 *
    v_goal_met.sql                     *
    v_cycle_window.sql                 *
    v_aged_out.sql                     *
    v_soft_due_hint.sql                *
    rebuild_from_logs.sql              *
    smoke_test_rebuild.sql             *
  scripts/
    apply_migrations.ps1               **
    apply_views.ps1                    **
    setup_db.ps1                       **
    rebuild_from_logs.mjs              ** (better-sqlite3 wrapper)
  agent-instructions/
    run-loop.md                        **
    coordinator.md                     **
  use-cases/                           (re-used in place at snowflake/use-cases/)
  runs/
    .gitkeep                           **
  dbs/
    .gitkeep                           **
    tiles_*.db                         (gitignored; created on demand)
```

---

## Prerequisites

- SQLite 3.33+ available as `sqlite3` on PATH (`sqlite3 --version` prints 3.33+).
- Node 18+ (for `better-sqlite3` runner) — already required by repo; `node --version`.
- `better-sqlite3` already installed via `package.json` — confirm with `node -e "require('better-sqlite3'); console.log('ok')"`.
- 13 SQL files already present in `sqlite-smoke/migrations/` and `sqlite-smoke/queries/` (translation completed 2026-05-09).
- Snowflake harness artifacts under `snowflake/` are read-only reference for this plan; do not modify.

---

## Task 1: Scaffold `sqlite-smoke/` directory shell

**Files:**
- Create: `sqlite-smoke/README.md`
- Create: `sqlite-smoke/.gitignore`
- Create: `sqlite-smoke/runs/.gitkeep`
- Create: `sqlite-smoke/dbs/.gitkeep`

The dir + SQL subtrees already exist (translation produced `migrations/`, `queries/`); add the missing shell files.

- [ ] **Step 1: Create `sqlite-smoke/README.md`**

```markdown
# SQLite smoke-test sandbox

Sandbox for iterating the post-S6.5 TilesApp data model against real user-story scenarios. Production target is SQLite, so canonical migrations from the compare phase port directly into `migrations/sqlite/` — no translation step.

Forked 2026-05-09 from `snowflake/` after the Snowflake `snow` CLI proved non-functional in the Claude Code shell sandbox. The 13 SQL files here are mechanical SQLite ports of `snowflake/migrations/*.sql` + `snowflake/queries/*.sql` per the port-back map in `snowflake/README.md`.

## Layout

- `migrations/NNN_*.sql` — append-only schema; applied in numeric order to a fresh `.db` file. Mirrors `migrations/sqlite/` convention.
- `queries/v_*.sql` — derivation views over `action_logs` + cache tables. Each file uses `DROP VIEW IF EXISTS x; CREATE VIEW x AS ...` (SQLite has no `CREATE OR REPLACE`).
- `queries/rebuild_from_logs.sql` — replays `action_logs` to rebuild cache tables; `BEGIN TRANSACTION; ...; COMMIT;` block (SQLite has no stored procedures). Run via `scripts/rebuild_from_logs.mjs` for `changes()` aggregation, or directly with `sqlite3 -bail -batch <db> < .../rebuild_from_logs.sql`.
- `queries/smoke_test_rebuild.sql` — diff queries comparing pre/post rebuild snapshots; zero rows = invariant holds.
- `scripts/setup_db.ps1` — bootstrap a fresh use-case DB end-to-end (creates `.db` file → migrations → views).
- `scripts/apply_migrations.ps1` — apply migrations in order to a target `.db`.
- `scripts/apply_views.ps1` — apply all view files (idempotent).
- `scripts/rebuild_from_logs.mjs` — `better-sqlite3` runner; executes `rebuild_from_logs.sql` inside a transaction, aggregates `changes()` per statement.
- `agent-instructions/run-loop.md` — per-agent execution loop (insert → query → record).
- `agent-instructions/coordinator.md` — compare-phase instructions for the coordinator agent.
- `use-cases/` — **re-used in place from `snowflake/use-cases/`**; no copy. Per-use-case files there are sandbox-independent.
- `runs/<slug>-run.md` — per-agent run log; written at execution time. Gitignored content; `.gitkeep` tracks the dir.
- `dbs/tiles_<slug>.db` — per-use-case SQLite DB file; created by `setup_db.ps1`. Gitignored; `.gitkeep` tracks the dir.

## How to apply (manual)

1. `pwsh ./scripts/setup_db.ps1 -UseCase migraine` — creates `dbs/tiles_migraine.db`, applies all migrations, creates views.
2. Hand the path of `snowflake/use-cases/migraine.md` (re-used) and `agent-instructions/run-loop.md` to the agent assigned this use case.
3. Agent runs through the use case, writing `runs/migraine-run.md` as it goes.
4. After all agents complete, dispatch coordinator agent per `agent-instructions/coordinator.md`.

## SQLite-vs-Snowflake translation notes (carry-forward)

Snowflake constructs that didn't translate cleanly during the 2026-05-09 port. Each is also flagged in the affected SQL file's header.

| Snowflake | SQLite | Risk |
|---|---|---|
| `MEDIAN(gap_hours)` (in `v_soft_due_hint`) | `AVG(gap_hours)` substitute | Heuristic diverges with wide-tail outliers (sleep gaps, vacations). Swap to window-function percentile if scenarios prove drift. |
| `CREATE PROCEDURE rebuild_from_logs() ... CALL rebuild_from_logs()` | `BEGIN TRANSACTION; ...statements...; COMMIT;` block | No row-count return. `scripts/rebuild_from_logs.mjs` aggregates `changes()` per statement instead. |
| `MERGE INTO ... USING ... WHEN MATCHED ... WHEN NOT MATCHED` | `INSERT ... ON CONFLICT(item_id, property_def_id) DO UPDATE` (UPSERT) | Identical semantics; UPSERT clause requires SQLite 3.24+. |
| `QUALIFY ROW_NUMBER() OVER (...) = 1` | Subquery wrap with `WHERE rn = 1` | Mechanical; no semantic change. |
| `ARRAY_AGG ... WITHIN GROUP (ORDER BY ...)` | `json_group_array` over a pre-ordered subquery | SQLite's `json_group_array` has no inline ordering. |
| `DATE_TRUNC('week', t)` | `date(t, 'weekday 1', '-7 days')` | Monday-start week (matches Snowflake's ISO-week default). |
| `DATEADD('day', n, t)` | `date(t, '+n days')` | SQLite modifier syntax. |
| `DATEDIFF('hour', a, b)` | `(julianday(b) - julianday(a)) * 24` | `julianday()` returns real day count. |
| `ARRAY_CONTAINS('list'::VARIANT, behaviors)` | `EXISTS (SELECT 1 FROM json_each(behaviors) WHERE value = 'list')` | Iterates the JSON array. |
| `CREATE OR REPLACE TABLE` | `DROP TABLE IF EXISTS ...; CREATE TABLE ... AS ...` | SQLite has no `OR REPLACE` for tables. |
| `TRUNCATE TABLE` | `DELETE FROM` | SQLite optimizes empty-WHERE delete. |
| `IS DISTINCT FROM` | `IS NOT` | SQLite's `IS NOT` is null-aware. |
| `CREATE OR REPLACE VIEW` | `DROP VIEW IF EXISTS ...; CREATE VIEW ...` | Each view file does both. |
| `VARIANT` | `TEXT` (JSON-stringified) | Per CR6. |
| `TIMESTAMP_NTZ` | `TEXT` (ISO 8601 UTC) | Per CR6. |
| `BOOLEAN` | `INTEGER` (0/1) | Per CR6. |
| `payload:field::int` | `CAST(json_extract(payload, '$.field') AS INTEGER)` | |

## Foreign keys

SQLite enforces FK declarations only when `PRAGMA foreign_keys=ON`. Apply scripts set this pragma at the start of each session.
```

- [ ] **Step 2: Create `sqlite-smoke/.gitignore`**

```gitignore
# Per-use-case DB files; recreated on demand via setup_db.ps1.
dbs/*.db
dbs/*.db-journal
dbs/*.db-wal
dbs/*.db-shm
!dbs/.gitkeep

# Per-run agent outputs; track shape (.gitkeep) but not content.
runs/*.md
!runs/.gitkeep
```

- [ ] **Step 3: Create `sqlite-smoke/runs/.gitkeep` and `sqlite-smoke/dbs/.gitkeep`**

Empty files. The dirs already exist (created during translation).

- [ ] **Step 4: Commit**

```powershell
git add sqlite-smoke/README.md sqlite-smoke/.gitignore sqlite-smoke/runs/.gitkeep sqlite-smoke/dbs/.gitkeep
git commit -m "sqlite-smoke: scaffold dir shell (README, gitignore, runs/dbs gitkeep)"
```

---

## Task 2: Verify translated SQL files in place + acknowledge TODOs

**Files:**
- Read-only verification of 13 SQL files written by 2026-05-09 translation subagent.

No SQL writing. The files exist. Confirm they're in place; surface the known translation TODOs so downstream tasks (especially the rebuild runner and the harness validation) account for them.

- [ ] **Step 1: Verify all 13 files exist**

```powershell
Get-ChildItem sqlite-smoke/migrations/*.sql | Measure-Object | Select-Object Count
# Expected: 4

Get-ChildItem sqlite-smoke/queries/*.sql | Measure-Object | Select-Object Count
# Expected: 9 (7 derivation views + rebuild_from_logs + smoke_test_rebuild)
```

- [ ] **Step 2: Confirm known translation TODOs (read each file's header `-- TODO:` block)**

Carry-forward of translation TODOs requiring downstream attention:

1. **`v_soft_due_hint.sql`** — `MEDIAN` substituted with `AVG`. Acceptable as a first-cut heuristic. If agent runs surface drift on items with wide-tail gaps (sleep, vacations), swap to a window-function percentile. **Decision recorded; no action this plan.**
2. **`rebuild_from_logs.sql`** — Snowflake stored-procedure body translated to a `BEGIN TRANSACTION; ...; COMMIT;` block. The procedure's row-count return (`'rebuild_from_logs: applied N cache writes'`) is dropped. **Task 6 builds the better-sqlite3 wrapper that aggregates `changes()` after each statement, recovering this telemetry.**
3. **`v_done.sql`** — `ARRAY_AGG ... WITHIN GROUP (ORDER BY ...)` became `json_group_array` over a pre-ordered subquery. Mechanical; no action.
4. **`v_period_count.sql`** + **`v_cycle_window.sql`** — `DATE_TRUNC('week', t)` became `date(t, 'weekday 1', '-7 days')`. Mechanical; no action.
5. **`v_aged_out.sql`** — `ARRAY_CONTAINS('list'::VARIANT, behaviors)` became `EXISTS (SELECT 1 FROM json_each(behaviors) WHERE value = 'list')`. Mechanical; no action.
6. **`smoke_test_rebuild.sql`** — `CREATE OR REPLACE TABLE` → `DROP TABLE IF EXISTS` + `CREATE TABLE AS`; `TRUNCATE` → `DELETE FROM`; `IS DISTINCT FROM` → `IS NOT`. Mechanical; no action.

- [ ] **Step 3: Smoke-check that each `.sql` file parses (no apply yet)**

```powershell
$tempDb = Join-Path $env:TEMP "sqlite-smoke-parse-check.db"
Remove-Item -Force -ErrorAction SilentlyContinue $tempDb

$files = @(
  Get-ChildItem sqlite-smoke/migrations/*.sql | Sort-Object Name
)
foreach ($f in $files) {
  Write-Host "Parse-checking $($f.Name)..."
  & sqlite3 $tempDb ".read $($f.FullName)"
  if ($LASTEXITCODE -ne 0) { throw "Parse failed: $($f.Name)" }
}
Write-Host "All migrations parse cleanly."
Remove-Item -Force $tempDb
```

(View / rebuild parse-check happens in Task 4 + Task 9 against a fully-migrated DB; views reference tables.)

- [ ] **Step 4: No commit (verification only).**

---

## Task 3: PowerShell — `apply_migrations.ps1`

**Files:**
- Create: `sqlite-smoke/scripts/apply_migrations.ps1`

Applies all `migrations/*.sql` to a target `.db` file in numeric order via `sqlite3` CLI.

- [ ] **Step 1: Create `sqlite-smoke/scripts/apply_migrations.ps1`**

```powershell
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
$dbDir = Split-Path -Parent (Resolve-Path -LiteralPath (Split-Path -Parent $DbPath) -ErrorAction SilentlyContinue)
if (-not (Test-Path (Split-Path -Parent $DbPath))) {
  New-Item -ItemType Directory -Path (Split-Path -Parent $DbPath) | Out-Null
}

$files = Get-ChildItem -Path $migrationsDir -Filter '*.sql' | Sort-Object Name

foreach ($file in $files) {
  Write-Host "Applying $($file.Name) to $DbPath..."
  # -bail: exit on first error. -batch: non-interactive. PRAGMA foreign_keys=ON for FK enforcement.
  & sqlite3 -bail -batch $DbPath "PRAGMA foreign_keys=ON; .read $($file.FullName -replace '\\','/')"
  if ($LASTEXITCODE -ne 0) {
    throw "Migration failed: $($file.Name) (exit $LASTEXITCODE)"
  }
}

Write-Host "All migrations applied to $DbPath."
```

- [ ] **Step 2: Smoke-test the script**

```powershell
$testDb = "./sqlite-smoke/dbs/_apply_migrations_test.db"
Remove-Item -Force -ErrorAction SilentlyContinue $testDb

pwsh ./sqlite-smoke/scripts/apply_migrations.ps1 -DbPath $testDb

# Expected: 12 base tables (matches Snowflake plan Task 13 expectation).
$tableCount = & sqlite3 $testDb "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';"
Write-Host "Table count: $tableCount (expected 12)"
if ($tableCount -ne '12') { throw "Expected 12 tables; got $tableCount" }

Remove-Item -Force $testDb
```

- [ ] **Step 3: Commit**

```powershell
git add sqlite-smoke/scripts/apply_migrations.ps1
git commit -m "sqlite-smoke: add apply_migrations.ps1"
```

---

## Task 4: PowerShell — `apply_views.ps1`

**Files:**
- Create: `sqlite-smoke/scripts/apply_views.ps1`

Applies all derivation view `.sql` files (idempotent — each file uses `DROP VIEW IF EXISTS` + `CREATE VIEW`). Excludes `rebuild_from_logs.sql` (executed via Task 6 runner) and `smoke_test_rebuild.sql` (run as part of the test sequence, not bootstrap).

- [ ] **Step 1: Create `sqlite-smoke/scripts/apply_views.ps1`**

```powershell
<#
.SYNOPSIS
  Apply all sqlite-smoke/queries/v_*.sql to a target SQLite .db file.
  Excludes rebuild_from_logs.sql (run via better-sqlite3 wrapper for changes() tracking).
  Excludes smoke_test_rebuild.sql (run manually as part of the smoke test sequence).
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
  & sqlite3 -bail -batch $DbPath "PRAGMA foreign_keys=ON; .read $($path -replace '\\','/')"
  if ($LASTEXITCODE -ne 0) {
    throw "Apply failed: $name (exit $LASTEXITCODE)"
  }
}

Write-Host "All views applied to $DbPath."
```

- [ ] **Step 2: Smoke-test**

```powershell
$testDb = "./sqlite-smoke/dbs/_apply_views_test.db"
Remove-Item -Force -ErrorAction SilentlyContinue $testDb

pwsh ./sqlite-smoke/scripts/apply_migrations.ps1 -DbPath $testDb
pwsh ./sqlite-smoke/scripts/apply_views.ps1      -DbPath $testDb

$viewCount = & sqlite3 $testDb "SELECT COUNT(*) FROM sqlite_master WHERE type='view';"
Write-Host "View count: $viewCount (expected 7)"
if ($viewCount -ne '7') { throw "Expected 7 views; got $viewCount" }

Remove-Item -Force $testDb
```

- [ ] **Step 3: Commit**

```powershell
git add sqlite-smoke/scripts/apply_views.ps1
git commit -m "sqlite-smoke: add apply_views.ps1"
```

---

## Task 5: PowerShell — `setup_db.ps1` (one-shot bootstrap)

**Files:**
- Create: `sqlite-smoke/scripts/setup_db.ps1`

Spins up a fresh use-case DB end-to-end: creates `dbs/tiles_<slug>.db` → applies migrations → applies views.

- [ ] **Step 1: Create `sqlite-smoke/scripts/setup_db.ps1`**

```powershell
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
```

- [ ] **Step 2: Smoke-test the full bootstrap**

```powershell
pwsh ./sqlite-smoke/scripts/setup_db.ps1 -UseCase smoketest -DropFirst

$db = "./sqlite-smoke/dbs/tiles_smoketest.db"
$counts = & sqlite3 $db "SELECT (SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%') AS tables, (SELECT COUNT(*) FROM sqlite_master WHERE type='view') AS views;"
Write-Host "Counts: $counts (expected 12|7)"
```

- [ ] **Step 3: Drop validation DB + commit**

```powershell
Remove-Item -Force ./sqlite-smoke/dbs/tiles_smoketest.db
git add sqlite-smoke/scripts/setup_db.ps1
git commit -m "sqlite-smoke: add setup_db.ps1 one-shot bootstrap"
```

---

## Task 6: `better-sqlite3` runner — `rebuild_from_logs.mjs` (SKIPPED 2026-05-09)

> **SKIPPED.** Plan assumed `better-sqlite3` already installed; only `expo-sqlite` is in `package.json`. Per CR9 ("earn complexity") + CR2 ("simplicity first"), the per-statement `changes()` telemetry the runner would have provided is nice-to-have, not load-bearing — `rebuild_from_logs.sql` is a self-contained `BEGIN TRANSACTION; ...; COMMIT;` block that runs cleanly via `sqlite3` CLI. Tasks 7 + 9 reference `sqlite3` CLI invocation instead. Reopen this task if rebuild diagnostics get noisy and per-statement counts would meaningfully aid debugging — at that point `npm install --save-dev better-sqlite3` and create the `.mjs` runner per the original spec below.

**Files:**
- Create: `sqlite-smoke/scripts/rebuild_from_logs.mjs`

Wraps `queries/rebuild_from_logs.sql` with transaction-scoped `changes()` aggregation, recovering the row-count telemetry that the Snowflake stored procedure used to return. Pure-SQL execution via `sqlite3` CLI also works (the `.sql` file is a self-contained `BEGIN TRANSACTION; ...; COMMIT;` block) — this runner exists for the agent's run-log to capture the per-statement effect counts.

- [ ] **Step 1: Create `sqlite-smoke/scripts/rebuild_from_logs.mjs`**

```javascript
#!/usr/bin/env node
// Run sqlite-smoke/queries/rebuild_from_logs.sql against a target .db file.
// Aggregates changes() per statement to report what got written.
//
// Usage: node rebuild_from_logs.mjs <path-to-db>
//
// The .sql file is structured as a BEGIN TRANSACTION / ... / COMMIT block.
// We parse it into individual statements (semicolon-terminated, comments stripped),
// execute each within a single transaction, and report changes() per statement.

import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlPath = join(__dirname, '..', 'queries', 'rebuild_from_logs.sql');

const dbPath = process.argv[2];
if (!dbPath) {
  console.error('Usage: node rebuild_from_logs.mjs <path-to-db>');
  process.exit(1);
}

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

const raw = readFileSync(sqlPath, 'utf8');

// Strip comment lines; split on semicolons that terminate statements.
// Preserve semicolons inside string literals (none in this file, but defensive).
const stripped = raw
  .split('\n')
  .filter(line => !line.trim().startsWith('--'))
  .join('\n');

// Drop the outer BEGIN TRANSACTION / COMMIT — we wrap with better-sqlite3's transaction.
const inner = stripped
  .replace(/\bBEGIN\s+TRANSACTION\s*;/gi, '')
  .replace(/\bCOMMIT\s*;/gi, '');

const statements = inner
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0);

const summary = [];
const txn = db.transaction(() => {
  for (const stmt of statements) {
    const result = db.prepare(stmt).run();
    summary.push({ statement: stmt.slice(0, 60).replace(/\s+/g, ' '), changes: result.changes });
  }
});
txn();

const total = summary.reduce((acc, s) => acc + s.changes, 0);
console.log(`rebuild_from_logs: applied ${total} cache writes across ${summary.length} statements`);
for (const s of summary) {
  console.log(`  ${s.changes.toString().padStart(4)} | ${s.statement}...`);
}
db.close();
```

- [ ] **Step 2: Smoke-test against an empty DB (expects 0 writes; should not throw)**

```powershell
pwsh ./sqlite-smoke/scripts/setup_db.ps1 -UseCase rebuild_runner_test -DropFirst
node ./sqlite-smoke/scripts/rebuild_from_logs.mjs ./sqlite-smoke/dbs/tiles_rebuild_runner_test.db
# Expected: "rebuild_from_logs: applied 0 cache writes across N statements"
Remove-Item -Force ./sqlite-smoke/dbs/tiles_rebuild_runner_test.db
```

- [ ] **Step 3: Commit**

```powershell
git add sqlite-smoke/scripts/rebuild_from_logs.mjs
git commit -m "sqlite-smoke: add better-sqlite3 rebuild_from_logs runner"
```

---

## Task 7: Adapt `agent-instructions/run-loop.md` for SQLite

**Files:**
- Create: `sqlite-smoke/agent-instructions/run-loop.md`

Port `snowflake/agent-instructions/run-loop.md` to SQLite. Same loop structure; swap CLI invocations (`cortex sql -q` → `sqlite3 <db>`), swap `CALL rebuild_from_logs()` → run via the `.mjs` runner, swap spec reference to the SQLite spec.

- [ ] **Step 1: Create `sqlite-smoke/agent-instructions/run-loop.md`**

````markdown
# Smoke-test agent run loop

You are running a smoke test of the post-S6.5 TilesApp data model against one user-story-driven use case in your own SQLite `.db` file.

## Inputs

- **Your DB file:** `sqlite-smoke/dbs/tiles_<usecase>.db` — already provisioned with all migrations + views applied via `sqlite-smoke/scripts/setup_db.ps1`.
- **Use case file:** `snowflake/use-cases/<usecase>.md` — plain-language input from the user. Read this verbatim. (Re-used in place from the Snowflake harness; content is sandbox-independent.)
- **Run log destination:** `sqlite-smoke/runs/<usecase>-run.md` — write outcomes here as you go.

## Spec references (read once for context)

- `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md` — design doc.
- `docs/decisions/0014-item-property-storage-architecture.md` — B′ tables, write-path invariant, generic event_type vocab.
- `docs/decisions/0013-derivations-registry.md` — derivation views you have available.
- `sqlite-smoke/migrations/001_init.sql` — your baseline schema.
- `sqlite-smoke/README.md` §SQLite-vs-Snowflake translation notes — known TODOs (notably MEDIAN→AVG in v_soft_due_hint).

## Loop

For each scenario in the use case file, in order:

1. **Read the user's plain-language guidance for this scenario** (Setup, Insert intent, Question).
2. **Translate the Insert intent to SQL.** Write the inserts in DAO write order:
   - Create any missing `property_defs` row first (if a new property surfaces).
   - Insert/update `items` row.
   - Insert any required `behavior_types.required_properties` references already seeded — if one is missing, that's friction; append a migration in your DB.
   - Insert `action_logs` row(s) capturing the user's action(s). **Per dec-0014 write-path invariant: every state change requires an event.** Do not write to `item_properties` directly without a matching `field_set` event in `action_logs`. Do not write to `items.is_archived` or lineage cols without a matching `lifecycle` or `status_change` event.
   - The `rebuild_from_logs.sql` script will materialize the cache from your events when you run the smoke test at end of run.
3. **Execute the inserts** via `sqlite3 ./sqlite-smoke/dbs/tiles_<usecase>.db "..."` against your DB (or pipe a multi-statement script with `.read`). Use `PRAGMA foreign_keys=ON;` at the start of each session.
4. **Write the SQL query that answers the user's Question.** Use derivation views (`v_last_logged`, `v_done`, `v_goal_met`, etc.) where they fit; write ad-hoc SQL when they don't.
5. **Run the query.** Record output.
6. **Classify outcome:**
   - **Pass** — answer is clean, model held up.
   - **Awkward** — answer obtainable but query gymnastics required. Note the gymnastics in the run log.
   - **Blocked** — model can't answer; schema bend needed.
7. **If Blocked: append a migration in your DB** (`sqlite-smoke/migrations/005_<usecase>_<delta>.sql` or higher numbered file in your local copy — apply with `sqlite3 -bail -batch <db> ".read <path>"`). Retry the scenario. Increment your bend count.
8. **Give-up rule.** If a scenario requires a 4th migration to land, mark `Abandoned (3-bend limit)` in run log. Describe the third bend's shape. Move to the next scenario. Do not skip ahead until current scenario reaches Pass / Awkward / Blocked / Abandoned.
9. **Log everything** to `sqlite-smoke/runs/<usecase>-run.md` per the run log format below.

After the last scenario:

10. **Run the rebuild-from-log smoke test** (validates write-path invariant):
    ```powershell
    Get-Content -Raw ./sqlite-smoke/queries/smoke_test_rebuild.sql | sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db
    # ^ this snapshots cache, deletes from cache tables, nulls items lineage.
    Get-Content -Raw ./sqlite-smoke/queries/rebuild_from_logs.sql   | sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db
    # ^ replays action_logs into cache (self-contained BEGIN/COMMIT block; transactional).
    # Now run the diff queries from the bottom of smoke_test_rebuild.sql:
    sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db <<'SQL'
    SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties;
    SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties;
    SELECT * FROM _snap_label_assignments EXCEPT SELECT * FROM label_assignments;
    SELECT * FROM label_assignments EXCEPT SELECT * FROM _snap_label_assignments;
    SELECT * FROM _snap_items_lineage EXCEPT SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items;
    SQL
    # Each diff query should return zero rows.
    ```
11. **Log the rebuild result** in run log. If any diff returned non-zero rows, that's a bug — describe the diff and stop (do not move on).

## Run log format

```markdown
# Run log: <usecase>

**DB:** sqlite-smoke/dbs/tiles_<usecase>.db
**Started:** <ISO timestamp>
**Use case file:** snowflake/use-cases/<usecase>.md

## Scenario 1 — <label>

**Outcome:** Pass | Awkward | Blocked | Abandoned

**Insert SQL:**
```sql
INSERT INTO ...
```

**Query SQL (answers user's Question):**
```sql
SELECT ...
```

**Result:**
```
<query output>
```

**Notes:** <any awkwardness, model bend taken, retry count>

**Bends applied this scenario:** 0 | 1 | 2 | 3 (Abandoned at 3+)

---

## Scenario 2 ...
```

## Important rules

- **Pure isolation.** Do not coordinate with other agents during your run. If you hit friction another agent might also hit, push through independently. Compare phase will dedupe.
- **Append-only migrations.** Never edit a migration after applying it. Add a new numbered file.
- **Write-path invariant is non-negotiable.** Every cache write must trace back to an `action_logs` event. The rebuild smoke test catches violations.
- **Document every bend.** A schema migration you appended is a finding. Future you (and the coordinator) needs the why.
- **`PRAGMA foreign_keys=ON`** at the start of every `sqlite3` session you open. The apply scripts already do this; ad-hoc CLI sessions need it manually.
````

- [ ] **Step 2: Commit**

```powershell
git add sqlite-smoke/agent-instructions/run-loop.md
git commit -m "sqlite-smoke: add agent run-loop instructions"
```

---

## Task 8: Adapt `agent-instructions/coordinator.md` for SQLite

**Files:**
- Create: `sqlite-smoke/agent-instructions/coordinator.md`

Port `snowflake/agent-instructions/coordinator.md` to SQLite. Same compare-phase structure; swap CLI invocations and inspection methods (use `sqlite_master` and per-DB `_schema_history`-equivalent inspection rather than `INFORMATION_SCHEMA`).

- [ ] **Step 1: Create `sqlite-smoke/agent-instructions/coordinator.md`**

```markdown
# Coordinator agent — compare phase

You are running the compare phase after all use-case agents have completed their runs. Your job is to prepare a structured diff and friction aggregation for a brainstorm session between the user and Claude.

## Inputs

- **All run logs:** `sqlite-smoke/runs/*-run.md`
- **All baseline migrations:** `sqlite-smoke/migrations/001_init.sql` through `004_seed_property_defs.sql` (canonical baseline).
- **All per-DB migrations:** Each agent's DB has migrations 001–004 plus any agent-appended `005_*.sql` and higher. Pull these by listing files in `sqlite-smoke/migrations/` (agents append to this dir per their run-loop instructions). To verify what was actually applied to each DB, inspect `sqlite_master` for tables/views/indexes that match agent-added DDL — SQLite has no INFORMATION_SCHEMA; introspection is via `sqlite_master`.
- **Spec:** `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md` (compare phase + exit criterion sections).

## Output

Write to `sqlite-smoke/runs/_compare-phase.md` with these sections:

### 1. Schema diff matrix

For each agent's DB, list the migrations applied beyond baseline (`005_*.sql` and higher). Group by:

- **Shared deltas** — same delta (or semantically equivalent) appears in 2+ agent DBs. Candidate canonical migrations for `migrations/sqlite/`.
- **Use-case-unique deltas** — appears in only one agent DB. May be use-case-specific or may be a pre-finding the others would have hit later.

For each delta, note:
- File name + agent DB path.
- One-line description of what it adds/changes.
- Why it was bent (read the run log scenario that triggered it).

### 2. Friction aggregation

For each run log, parse the per-scenario outcome and bend count. Aggregate:

- **Awkward outcomes** — list `(usecase, scenario, awkwardness shape)`. Group by shape: are 3 agents all writing similar gymnastics? That's a derivation-view-shape gap.
- **Blocked outcomes that converted to Pass after a bend** — these are the canonical-schema-delta candidates.
- **Abandoned scenarios** — list with the third-bend shape. Highest priority for brainstorm.

### 3. Rebuild-test results

Summarize the rebuild-from-log diff result per agent DB. Any non-zero diffs are bugs (write-path invariant violations) that block canonicalization until resolved.

### 4. Recommended canonical migration set

Best read of the data:
- Shared deltas → propose adopting as canonical (drop into `migrations/sqlite/` continuing from the last existing migration number).
- Use-case-unique deltas → propose discussing.
- Friction patterns → propose either schema fix OR derivation view fix.
- Abandoned scenarios → propose discussion items.
- **Translation TODOs from 2026-05-09 port** — surface any that scenarios actually hit (notably v_soft_due_hint MEDIAN→AVG drift).

This is a recommendation, not a decision. The brainstorm session decides.

## Brainstorm session

After producing `_compare-phase.md`, hand it off:

> "Compare phase prepared at sqlite-smoke/runs/_compare-phase.md. Ready to brainstorm:
> 1. Walk shared deltas — adopt as canonical in migrations/sqlite/?
> 2. Walk divergent deltas — use-case-specific or real disagreement?
> 3. Walk abandoned scenarios — model bend, scope cut, or use-case reframe?
> 4. Lock the canonical migration set for production migrations/sqlite/."

The user + Claude run the brainstorm; coordinator's role ends.

## Tools you have

- `Read` — read run logs + migrations.
- `Grep` / `Glob` — find files, search content.
- `Bash` (PowerShell) — run `sqlite3` queries to inspect each DB's `sqlite_master` / state.
- `Write` — write `_compare-phase.md`.
```

- [ ] **Step 2: Commit**

```powershell
git add sqlite-smoke/agent-instructions/coordinator.md
git commit -m "sqlite-smoke: add coordinator agent instructions"
```

---

## Task 9: End-to-end harness validation

**Files:**
- None (validation only).

Validates the complete harness: bootstrap a DB, insert one synthetic scenario, run a derivation view, run the rebuild test, confirm zero diffs, drop. The "smoke test of the smoke-test harness" — establishes that the plumbing works before agent dispatch.

- [ ] **Step 1: Bootstrap a validation DB**

```powershell
pwsh ./sqlite-smoke/scripts/setup_db.ps1 -UseCase harness_validation -DropFirst
```

Expected: setup completes, prints "Use-case DB ready: ./sqlite-smoke/dbs/tiles_harness_validation.db".

- [ ] **Step 2: Insert one full scenario (item + property write + matching log events)**

```powershell
$db = "./sqlite-smoke/dbs/tiles_harness_validation.db"

sqlite3 -bail -batch $db @"
PRAGMA foreign_keys=ON;
INSERT INTO items (id, user_id, name, behaviors, behavior_config, created_at)
VALUES ('item-h1', 'u', 'harness migraine', '[\"loggable\"]', '{}', '2026-05-08T00:00:00Z');

INSERT INTO action_logs (id, item_id, user_id, actioned_at, event_type, behavior, source, payload)
VALUES
  ('log-h1', 'item-h1', 'u', '2026-05-08T10:00:00Z', 'tap', 'loggable', 'manual', NULL),
  ('log-h2', 'item-h1', 'u', '2026-05-08T10:00:00Z', 'field_set', 'loggable', 'manual', json_object('field','severity','value_type','num','value_num',7));

INSERT INTO item_properties (item_id, property_def_id, value_num, updated_at)
VALUES ('item-h1', 'pd-severity', 7, '2026-05-08T10:00:00Z');
"@
```

(`pd-severity` must already be seeded in `004_seed_property_defs.sql`. If not, the harness validation surfaces that as a Task 2 follow-up — append a `005_seed_severity.sql` in the validation DB only and document.)

- [ ] **Step 3: Run a derivation view + verify expected output**

```powershell
sqlite3 $db "SELECT * FROM v_last_logged WHERE item_id = 'item-h1';"
# Expected: 1 row, last_logged_at = '2026-05-08T10:00:00Z'.
```

- [ ] **Step 4: Run smoke-test rebuild + verify zero diffs**

```powershell
Get-Content -Raw ./sqlite-smoke/queries/smoke_test_rebuild.sql | sqlite3 -bail -batch $db
# ^ snapshots cache, deletes cache rows, nulls items lineage.

Get-Content -Raw ./sqlite-smoke/queries/rebuild_from_logs.sql   | sqlite3 -bail -batch $db
# ^ replays action_logs into cache (self-contained BEGIN/COMMIT block; transactional).

# Diff queries — each should return zero rows.
sqlite3 -bail -batch $db @"
SELECT 'item_properties_missing' AS diff, * FROM (SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties);
SELECT 'item_properties_extra'   AS diff, * FROM (SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties);
SELECT 'label_assignments_missing' AS diff, * FROM (SELECT * FROM _snap_label_assignments EXCEPT SELECT * FROM label_assignments);
SELECT 'label_assignments_extra'   AS diff, * FROM (SELECT * FROM label_assignments EXCEPT SELECT * FROM _snap_label_assignments);
SELECT 'items_lineage_missing' AS diff, * FROM (SELECT * FROM _snap_items_lineage EXCEPT SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items);
SELECT 'items_lineage_extra'   AS diff, * FROM (SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items EXCEPT SELECT * FROM _snap_items_lineage);
"@
# Expected: zero rows total across all six SELECTs.
```

If any diff is non-zero, the harness validation has surfaced a bug in the rebuild script or in the seed data; stop and triage before agent dispatch.

- [ ] **Step 5: Drop validation DB**

```powershell
Remove-Item -Force ./sqlite-smoke/dbs/tiles_harness_validation.db
Remove-Item -Force -ErrorAction SilentlyContinue ./sqlite-smoke/dbs/tiles_harness_validation.db-journal,./sqlite-smoke/dbs/tiles_harness_validation.db-wal,./sqlite-smoke/dbs/tiles_harness_validation.db-shm
```

- [ ] **Step 6: Tag the harness as ready**

```powershell
git tag -a sqlite-smoke-harness-v1 -m "sqlite smoke-test harness ready; baseline + views + rebuild runner validated end-to-end"
```

---

## Self-review

**Spec coverage:**
- §SQLite setup → Tasks 1, 3–6.
- §Schema port deltas → covered by upstream translation (Task 2 verifies).
- §Seed data plan → outside this plan's scope (user writes use-case files); template exists from brainstorm at `snowflake/use-cases/_TEMPLATE.md`; agent loop reads use cases per Task 7.
- §Query workload → covered by upstream translation (Task 2 verifies); ordered apply via Task 4.
- §Rebuild-from-log smoke test → upstream translation (`rebuild_from_logs.sql` + `smoke_test_rebuild.sql`) + Task 6 runner + Task 9 validation.
- §Iteration loop → Task 7 (run-loop.md).
- §Compare phase / convergence → Task 8 (coordinator.md).
- §Canonicalization path → covered in `sqlite-smoke/README.md` (Task 1) + coordinator.md (Task 8); no port-back step (production target).
- §Implementation decisions (4 carried from 2026-05-08) → all reflected in run-loop.md (give-up threshold, hybrid story source, independent runs) + coordinator.md (brainstorm at convergence).

**Translation TODOs surfaced:**
- `v_soft_due_hint.sql`: MEDIAN→AVG. Acceptable as first-cut heuristic; revisit if scenarios prove drift.
- `rebuild_from_logs.sql`: stored procedure → BEGIN/COMMIT block; row-count return recovered via `scripts/rebuild_from_logs.mjs` (Task 6).
- All other Snowflake-construct mappings are mechanical and documented in `sqlite-smoke/README.md`.

**Type consistency (SQLite-native):**
- `TEXT` (ISO 8601) for all datetime columns.
- `TEXT` (JSON-stringified per CR6) for all JSON columns.
- `INTEGER` (0/1) for all boolean columns.
- View names start `v_*`.
- `event_type` vocab kept consistent: `tap` · `field_set` · `status_change` · `lifecycle` (matches dec-0014).
- Property def IDs use `pd-*` prefix consistently.
- Behavior type IDs use `bt-*` prefix consistently.
- Label IDs use `lt-*` and `label-*` prefixes (mirrors production SQLite seed).

**FK enforcement:** every script that opens a SQLite connection sets `PRAGMA foreign_keys=ON`. Agents in run-loop.md are explicitly reminded.

**Placeholder scan:** No `TODO`, `TBD`, `implement later`, or hand-wavy "add error handling" entries beyond the upstream-translation TODOs catalogued in Task 2 + `sqlite-smoke/README.md`.
