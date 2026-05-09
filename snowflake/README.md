# Snowflake smoke-test sandbox

Sandbox for iterating the post-S6.5 TilesApp data model against real user-story scenarios before porting to SQLite. Runs in Snowflake. One database per use case (`TILES_<USECASE>`). Per-agent isolation; compare phase reconciles.

## Layout

- `migrations/NNN_*.sql` — append-only schema; applied in numeric order to a fresh DB. Mirrors `migrations/sqlite/` convention.
- `queries/v_*.sql` — derivation views over `action_logs` + cache tables. Idempotent (`CREATE OR REPLACE VIEW`).
- `queries/rebuild_from_logs.sql` — stored procedure that replays `action_logs` to rebuild cache tables; the canary that validates the dec-0014 write-path invariant.
- `queries/smoke_test_rebuild.sql` — diff queries comparing pre/post rebuild snapshots; zero rows = invariant holds.
- `scripts/setup_db.ps1` — bootstrap a fresh use-case DB end-to-end (CREATE DATABASE → migrations → views → procedure).
- `scripts/apply_migrations.ps1` — apply migrations in order to a target DB.
- `scripts/apply_views.ps1` — apply all view + procedure files (idempotent).
- `agent-instructions/run-loop.md` — per-agent execution loop (insert → query → record).
- `agent-instructions/coordinator.md` — compare-phase instructions for the coordinator agent.
- `use-cases/<slug>.md` — user-authored plain-language input per use case. Template at `_TEMPLATE.md`.
- `runs/<slug>-run.md` — per-agent run log; written at execution time.

## How to apply (manual)

1. `pwsh ./scripts/setup_db.ps1 -UseCase migraine` — creates `TILES_MIGRAINE`, applies all migrations, creates views, registers procedure.
2. Hand the path of `use-cases/migraine.md` and `agent-instructions/run-loop.md` to the agent assigned this use case.
3. Agent runs through the use case, writing `runs/migraine-run.md` as it goes.
4. After all agents complete, dispatch coordinator agent per `agent-instructions/coordinator.md`.

## Port-back path (post-convergence)

Mechanical swaps from Snowflake DDL → SQLite (per spec §Port-back path):

| Snowflake | SQLite |
|---|---|
| `VARIANT` | `TEXT` (JSON stringified at DAO boundary, per CR6) |
| `TIMESTAMP_NTZ` | `TEXT` (ISO 8601 UTC) |
| `BOOLEAN` | `INTEGER` (0 or 1) |
| `payload:field::int` | `json_extract(payload, '$.field')` |
| `WITH RECURSIVE` (CTE) | unchanged |

Canonical migrations identified by the compare phase land as numbered files in `migrations/sqlite/` continuing from the last existing migration number.
