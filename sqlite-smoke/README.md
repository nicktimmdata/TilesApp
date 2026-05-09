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
