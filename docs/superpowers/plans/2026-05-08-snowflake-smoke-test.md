# Snowflake Smoke-Test Sandbox Implementation Plan

> **Superseded 2026-05-09 by:** [`docs/superpowers/plans/2026-05-09-sqlite-smoke-test.md`](2026-05-09-sqlite-smoke-test.md). Tasks 1-12 + 16-17 of this plan landed on `dev` (15 commits) before snow CLI was found non-functional in the Claude Code shell sandbox. SQL artifacts live under `snowflake/`; SQLite-ported equivalents live under `sqlite-smoke/`. Tasks 13-15 (PS apply scripts wrapping `cortex sql` / `snow sql`) and Task 18 (validation gate) never ran — fully rewritten in the SQLite plan against `sqlite3` CLI / `better-sqlite3`.
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Snowflake sandbox harness — schema, seed migrations, derivation views, rebuild-from-log procedure, agent execution scaffolding, coordinator brainstorm doc — so the user can write use-case files, dispatch parallel agents per use case, and converge findings before porting to SQLite.

**Architecture:** Snowflake (Approach A from the spec — single canonical schema port). Each use case runs in its own DB (`TILES_<USECASE>`) starting from the same baseline migrations. Agents append migrations in their own DB as friction demands. Direct SQL for data and views; Cortex Code for schema work. Compare phase = coordinator agent prepares N-way diff + aggregated friction, then user + Claude brainstorm canonical migrations.

**Tech Stack:** Snowflake (VARIANT, TIMESTAMP_NTZ, BOOLEAN, recursive CTEs, stored procedures via SQL scripting). Cortex Code CLI for schema DCM. Markdown for use-case input + run logs. PowerShell scripts for setup automation (Windows host).

**Scope check:** This plan builds the harness only. It does NOT include writing use-case files (`snowflake/use-cases/migraine.md` etc.) — that is user input, written after the harness is ready. It also does NOT include running the agents themselves — that is execution after handoff. The plan ends at "harness ready, agent dispatch instructions written, baseline DB validated."

**Source spec:** [`docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md`](../specs/2026-05-08-snowflake-smoke-test-design.md)

**Reference docs:**
- [`docs/decisions/0014-item-property-storage-architecture.md`](../../decisions/0014-item-property-storage-architecture.md) — B′ tables, write-path invariant, generic event_type vocab, T2 lineage orthogonality, checklist-as-property_def.
- [`docs/decisions/0013-derivations-registry.md`](../../decisions/0013-derivations-registry.md) — derivation views to build.
- [`migrations/sqlite/migration_001_init.sql`](../../../migrations/sqlite/migration_001_init.sql) — source schema being ported.
- [`migrations/sqlite/migration_002_seed_behavior_types.sql`](../../../migrations/sqlite/migration_002_seed_behavior_types.sql) — current behaviors seed (will be reshaped per S6.5).
- [`migrations/sqlite/migration_003_seed_label_types.sql`](../../../migrations/sqlite/migration_003_seed_label_types.sql) — label types seed (port unchanged).
- [`docs/sessions/M1-S6.5-prep.md`](../../sessions/M1-S6.5-prep.md) — S6.5 reshape scope.
- [`snowflake/use-cases/_TEMPLATE.md`](../../../snowflake/use-cases/_TEMPLATE.md) — already created during brainstorm; user writes per-use-case files from this template.

---

## File Structure

Files this plan creates or touches:

```
snowflake/
  README.md                                    Created — apply instructions, port-back path, gotchas
  .gitignore                                   Created — ignores runs/*.md (per-run output)
  migrations/
    001_init.sql                               Created — full baseline DDL (post-S6.5 + B′ + lineage + event_type)
    002_seed_behavior_types.sql                Created — 5 anchor behaviors + required_properties JSON
    003_seed_label_types.sql                   Created — port label_types + default labels from SQLite
    004_seed_property_defs.sql                 Created — system property_defs (checklist + a few common open fields)
  queries/
    v_last_logged.sql                          Created — lastLogged(item_id) derivation view
    v_done.sql                                 Created — done(item_id, asof) derivation view (3 contributors)
    v_period_count.sql                         Created — currentPeriodCount derivation view
    v_goal_met.sql                             Created — goalMet derivation view
    v_cycle_window.sql                         Created — cycle_window derivation view (Friday)
    v_aged_out.sql                             Created — list_aged_out derivation view (Friday)
    v_soft_due_hint.sql                        Created — soft_due_hint derivation view (Friday)
    rebuild_from_logs.sql                      Created — stored procedure replaying action_logs to cache
    smoke_test_rebuild.sql                     Created — diff queries comparing pre/post rebuild
  scripts/
    setup_db.ps1                               Created — bootstrap fresh use-case DB end-to-end
    apply_migrations.ps1                       Created — apply all migrations/*.sql in order to a target DB
    apply_views.ps1                            Created — apply all queries/*.sql (idempotent CREATE OR REPLACE)
  agent-instructions/
    run-loop.md                                Created — agent-readable run loop spec (insert → query → record)
    coordinator.md                             Created — coordinator agent's compare-phase instructions
  runs/                                        Directory — per-agent run logs land here at execution time
    .gitkeep                                   Created — preserve dir in git
  use-cases/                                   Directory — already exists; _TEMPLATE.md from brainstorm
```

**Why this layout:** `migrations/` is append-only schema (per CR5 mirror). `queries/` is idempotent (`CREATE OR REPLACE VIEW`) so re-running is safe. `scripts/` automates the sequence Cortex Code expects. `agent-instructions/` are Markdown so subagents can read them via `Read` tool. `runs/` and `use-cases/` are inputs/outputs of execution, not harness code.

---

## Prerequisites

- Snowflake account access (per Snowflake Cortex Code CLI setup — see `snowflake-cortex-code:cortex-setup` skill).
- Cortex Code CLI installed and authenticated. Verify with `cortex --version`. If not installed, run the setup skill before starting Task 1.
- A Snowflake role with `CREATE DATABASE`, `CREATE SCHEMA`, `CREATE TABLE`, `CREATE VIEW`, `CREATE PROCEDURE` privileges in the account.
- PowerShell 7+ (already required by the project per Windows host).

---

## Task 1: Scaffold snowflake/ directory

**Files:**
- Create: `snowflake/README.md`
- Create: `snowflake/.gitignore`
- Create: `snowflake/runs/.gitkeep`

- [ ] **Step 1: Create `snowflake/README.md` with the harness overview**

```markdown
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
```

- [ ] **Step 2: Create `snowflake/.gitignore`**

```
# Per-run outputs are write-once-per-execution; track shape (.gitkeep) but not content.
runs/*.md
!runs/.gitkeep
```

- [ ] **Step 3: Create `snowflake/runs/.gitkeep`**

```
# Preserve runs/ in git; per-run *.md files are gitignored.
```

- [ ] **Step 4: Verify directory structure**

Run: `Get-ChildItem -Path snowflake -Recurse -Force | Select-Object FullName`

Expected: paths for `snowflake/README.md`, `snowflake/.gitignore`, `snowflake/runs/.gitkeep`, and the existing `snowflake/use-cases/_TEMPLATE.md`.

- [ ] **Step 5: Commit**

```powershell
git add snowflake/README.md snowflake/.gitignore snowflake/runs/.gitkeep
git commit -m "snowflake: scaffold sandbox dir with README + gitignore"
```

---

## Task 2: Write baseline DDL — `migrations/001_init.sql`

**Files:**
- Create: `snowflake/migrations/001_init.sql`

This is the post-S6.5 schema in Snowflake-native syntax. It includes: behaviors-reshape-ready columns, B′ tables (`property_defs`, `item_properties`), T2 lineage columns on `items`, `action_logs.event_type` + `payload VARIANT`, all 10 baseline tables.

- [ ] **Step 1: Create `snowflake/migrations/001_init.sql`**

```sql
-- Snowflake baseline schema (post-S6.5).
-- Mirrors migrations/sqlite/migration_001_init.sql with these deltas applied upfront:
--   - behavior_types extended with required_properties + optional_properties (B′ name refs).
--   - B′ tables added: property_defs, item_properties.
--   - items extended with T2 lineage cols: cloned_from_id, origin_id, is_template, tracking_depth.
--   - action_logs.metadata renamed to payload (VARIANT); event_type STRING NOT NULL added; behavior nullable.
-- See dec-0014 for B′ + write-path invariant.
-- See dec-0013 for derivations registry consumed by snowflake/queries/.
-- FK declarations are informational in Snowflake (not enforced); cycle detection is app-layer per CR3.

-- ============================================================================
-- ITEMS — universal entity (habit, task, list, container).
-- ============================================================================

CREATE TABLE items (
  id              STRING PRIMARY KEY,
  user_id         STRING NOT NULL,
  name            STRING NOT NULL,
  notes           STRING,
  behaviors       VARIANT NOT NULL,           -- JSON array of behavior names; default applied in app code
  behavior_config VARIANT NOT NULL,           -- JSON object keyed by behavior name
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  cloned_from_id  STRING,                     -- T2 lineage: immediate source clone
  origin_id       STRING,                     -- T2 lineage: root of lineage chain
  is_template     BOOLEAN NOT NULL DEFAULT FALSE,
  tracking_depth  INTEGER,                    -- 1=basic, 2=detailed, etc.; null = default
  created_at      TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_items_cloned_from FOREIGN KEY (cloned_from_id) REFERENCES items(id),
  CONSTRAINT fk_items_origin      FOREIGN KEY (origin_id)      REFERENCES items(id)
);

-- ============================================================================
-- BEHAVIOR_TYPES — canonical behavior metadata, defaults, schemas, UI hints.
-- Extended with required_properties + optional_properties for B′ name refs.
-- ============================================================================

CREATE TABLE behavior_types (
  id                   STRING PRIMARY KEY,
  name                 STRING NOT NULL UNIQUE,    -- 'loggable' | 'scheduled' | 'completable' | 'list' | 'alertable'
  description          STRING,
  default_config       VARIANT NOT NULL,
  schema_json          VARIANT,                   -- JSON Schema; named schema_json to avoid keyword clash
  ui_schema            VARIANT,
  required_properties  VARIANT,                   -- JSON array of property_defs.name strings; B′ ref by name
  optional_properties  VARIANT,                   -- JSON array of property_defs.name strings
  created_at           TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- ITEM_MEMBERSHIPS — directed graph edges; parent_id must reference a list-behavior item.
-- ============================================================================

CREATE TABLE item_memberships (
  id             STRING PRIMARY KEY,
  parent_id      STRING NOT NULL,
  child_id       STRING NOT NULL,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  display_config VARIANT,                          -- list-context overrides for the child
  added_at       TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_memberships_parent FOREIGN KEY (parent_id) REFERENCES items(id),
  CONSTRAINT fk_memberships_child  FOREIGN KEY (child_id)  REFERENCES items(id)
);

-- ============================================================================
-- GOALS — success criteria attached directly to one item.
-- ============================================================================

CREATE TABLE goals (
  id          STRING PRIMARY KEY,
  item_id     STRING NOT NULL,
  user_id     STRING NOT NULL,
  name        STRING,
  period      STRING NOT NULL,                    -- 'day' | 'week' | 'month' | 'custom'
  target      NUMBER NOT NULL,
  direction   STRING NOT NULL,                    -- 'higher' | 'lower'
  starts_at   TIMESTAMP_NTZ,
  ends_at     TIMESTAMP_NTZ,
  is_default  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_goals_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- ACTION_LOGS — append-only domain events. State derives from this stream.
-- event_type is the generic vocab from dec-0014 (tap | field_set | status_change | lifecycle).
-- behavior is nullable because lifecycle events (e.g. clone) have no behavior context.
-- payload (VARIANT) replaces the SQLite metadata TEXT column.
-- ============================================================================

CREATE TABLE action_logs (
  id              STRING PRIMARY KEY,
  item_id         STRING NOT NULL,
  user_id         STRING NOT NULL,
  actioned_at     TIMESTAMP_NTZ NOT NULL,
  event_type      STRING NOT NULL,                -- 'tap' | 'field_set' | 'status_change' | 'lifecycle'
  behavior        STRING,                         -- nullable; null for lifecycle events
  source          STRING NOT NULL,                -- 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api'
  source_list_id  STRING,                         -- analytics-only; nullable
  note            STRING,
  payload         VARIANT,
  CONSTRAINT fk_action_logs_item        FOREIGN KEY (item_id)        REFERENCES items(id),
  CONSTRAINT fk_action_logs_source_list FOREIGN KEY (source_list_id) REFERENCES items(id)
);

-- ============================================================================
-- PROPERTY_DEFS — B′ global registry. Named keys behaviors reference.
-- type ∈ {'text', 'number', 'date', 'json_array'} per dec-0014 + checklist note.
-- ============================================================================

CREATE TABLE property_defs (
  id              STRING PRIMARY KEY,
  name            STRING NOT NULL UNIQUE,         -- e.g. 'effort', 'severity', 'checklist'
  type            STRING NOT NULL,                -- 'text' | 'number' | 'date' | 'json_array'
  validation      VARIANT,                        -- shape rules (e.g. min/max for number; bullet shape for json_array)
  allowed_values  VARIANT,                        -- enumerated list when applicable; null otherwise
  is_system       BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE for app-shipped (e.g. checklist); FALSE for user-defined
  created_at      TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- ITEM_PROPERTIES — B′ per-item value cache. One row per (item, property_def).
-- Exactly one of value_text / value_num / value_date / value_json is populated;
-- the others are NULL. value_type column is redundant with property_defs.type, omitted.
-- ============================================================================

CREATE TABLE item_properties (
  item_id          STRING NOT NULL,
  property_def_id  STRING NOT NULL,
  value_text       STRING,
  value_num        NUMBER,
  value_date       TIMESTAMP_NTZ,
  value_json       VARIANT,
  updated_at       TIMESTAMP_NTZ NOT NULL,
  PRIMARY KEY (item_id, property_def_id),
  CONSTRAINT fk_item_props_item     FOREIGN KEY (item_id)         REFERENCES items(id),
  CONSTRAINT fk_item_props_def      FOREIGN KEY (property_def_id) REFERENCES property_defs(id)
);

-- ============================================================================
-- LABEL_TYPES — top of three-layer label pattern.
-- ============================================================================

CREATE TABLE label_types (
  id                STRING PRIMARY KEY,
  user_id           STRING NOT NULL,
  name              STRING NOT NULL,              -- 'tag' | 'priority' | 'status' | etc.
  allows_multiple   BOOLEAN NOT NULL DEFAULT TRUE,
  applies_to        VARIANT NOT NULL,             -- JSON array of entity types
  display_context   VARIANT NOT NULL,             -- JSON array of UI surfaces
  is_system         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- LABELS — instances under a label type.
-- ============================================================================

CREATE TABLE labels (
  id             STRING PRIMARY KEY,
  user_id        STRING NOT NULL,
  label_type_id  STRING NOT NULL,
  name           STRING NOT NULL,
  color          STRING,
  icon           STRING,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_labels_type FOREIGN KEY (label_type_id) REFERENCES label_types(id)
);

-- ============================================================================
-- LABEL_ASSIGNMENTS — many-to-many via (label_id, entity_id, entity_type).
-- entity_id is not FK'd because entity_type varies; validated app-side.
-- ============================================================================

CREATE TABLE label_assignments (
  label_id     STRING NOT NULL,
  entity_id    STRING NOT NULL,
  entity_type  STRING NOT NULL,                   -- 'item' | 'goal' | 'view'
  assigned_at  TIMESTAMP_NTZ NOT NULL,
  PRIMARY KEY (label_id, entity_id, entity_type),
  CONSTRAINT fk_label_assignments_label FOREIGN KEY (label_id) REFERENCES labels(id)
);

-- ============================================================================
-- NFC_TAGS — tag UID -> item mapping.
-- ============================================================================

CREATE TABLE nfc_tags (
  id          STRING PRIMARY KEY,
  tag_uid     STRING NOT NULL UNIQUE,
  item_id     STRING,
  user_id     STRING NOT NULL,
  label       STRING,
  created_at  TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_nfc_tags_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- VIEWS — saved filter trees + display configs.
-- scope_id intentionally not FK'd because the target depends on scope_type.
-- ============================================================================

CREATE TABLE app_views (
  id              STRING PRIMARY KEY,             -- table named app_views to avoid Snowflake VIEW keyword clash
  user_id         STRING NOT NULL,
  name            STRING NOT NULL,
  scope_type      STRING NOT NULL,                -- 'global' | 'list' | 'label'
  scope_id        STRING,
  filter_config   VARIANT NOT NULL,
  display_config  VARIANT NOT NULL,
  is_system       BOOLEAN NOT NULL DEFAULT FALSE,
  is_pinned       BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- INDEXES — Snowflake auto-clusters by default; explicit clustering keys only
-- when query patterns clearly demand it. M1 read patterns:
--   - action_logs by (item_id, actioned_at DESC) — derivation views.
--   - item_memberships by parent_id — list rendering.
-- Add CLUSTER BY clauses post-pilot if a hot query proves it needed.
-- ============================================================================

ALTER TABLE action_logs       CLUSTER BY (item_id, actioned_at);
ALTER TABLE item_memberships  CLUSTER BY (parent_id);
```

- [ ] **Step 2: Create a throwaway DB and apply the migration to validate DDL**

Run:

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_DDL_TEST; USE DATABASE TILES_DDL_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_DDL_TEST --schema APP
```

Expected: no errors. Cortex Code returns success per statement.

- [ ] **Step 3: Verify all 11 tables exist**

Run:

```powershell
cortex sql -q "SELECT table_name FROM TILES_DDL_TEST.INFORMATION_SCHEMA.TABLES WHERE table_schema = 'APP' ORDER BY table_name"
```

Expected output (11 rows): `ACTION_LOGS`, `APP_VIEWS`, `BEHAVIOR_TYPES`, `GOALS`, `ITEMS`, `ITEM_MEMBERSHIPS`, `ITEM_PROPERTIES`, `LABELS`, `LABEL_ASSIGNMENTS`, `LABEL_TYPES`, `NFC_TAGS`, `PROPERTY_DEFS`. (12 rows including PROPERTY_DEFS — re-count: that's 12 actually. Items, item_memberships, behavior_types, goals, action_logs, property_defs, item_properties, label_types, labels, label_assignments, nfc_tags, app_views = 12.)

- [ ] **Step 4: Drop the throwaway DB**

```powershell
cortex sql -q "DROP DATABASE TILES_DDL_TEST"
```

Expected: drop succeeds.

- [ ] **Step 5: Commit**

```powershell
git add snowflake/migrations/001_init.sql
git commit -m "snowflake: add baseline DDL with S6.5 deltas + B' tables"
```

---

## Task 3: Seed behavior_types — `migrations/002_seed_behavior_types.sql`

**Files:**
- Create: `snowflake/migrations/002_seed_behavior_types.sql`

Five anchor behaviors per S6.5 + Friday handoff (no `checklist` — that's a property_def per dec-0014; no `recurring_habit` — renamed to `loggable`; no `countable` — may collapse, omit until proven needed).

- [ ] **Step 1: Create `snowflake/migrations/002_seed_behavior_types.sql`**

```sql
-- Seed the five anchor behavior types (post-S6.5).
-- See dec-0014 (B′ name refs) and conversation-deepdive-item-types-handoff (S6.5 reshape).
-- required_properties and optional_properties are JSON arrays of property_defs.name strings.
-- These reference property_defs that land in 004_seed_property_defs.sql.

INSERT INTO behavior_types (id, name, description, default_config, schema_json, ui_schema, required_properties, optional_properties, created_at)
SELECT 'bt-loggable',    'loggable',    'Tap to log; tracks streaks and frequency.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-scheduled',   'scheduled',   'Date-bounded; supports recurrence.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-completable', 'completable', 'Manual mark-done mechanic; bound completion via config.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('["abandoned_reason"]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-list',        'list',        'Container for other items; supports child_visibility.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-alertable',   'alertable',   'Fires a notification at threshold or schedule.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;
```

- [ ] **Step 2: Apply to a fresh validation DB and verify**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_DDL_TEST; USE DATABASE TILES_DDL_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_DDL_TEST --schema APP
cortex sql -f snowflake/migrations/002_seed_behavior_types.sql --database TILES_DDL_TEST --schema APP
cortex sql -q "SELECT name FROM TILES_DDL_TEST.APP.BEHAVIOR_TYPES ORDER BY name"
```

Expected output (5 rows): `alertable`, `completable`, `list`, `loggable`, `scheduled`.

- [ ] **Step 3: Drop validation DB**

```powershell
cortex sql -q "DROP DATABASE TILES_DDL_TEST"
```

- [ ] **Step 4: Commit**

```powershell
git add snowflake/migrations/002_seed_behavior_types.sql
git commit -m "snowflake: seed 5 anchor behavior_types (S6.5 reshape)"
```

---

## Task 4: Seed label_types + default labels — `migrations/003_seed_label_types.sql`

**Files:**
- Create: `snowflake/migrations/003_seed_label_types.sql`

Direct port of `migrations/sqlite/migration_003_seed_label_types.sql` to Snowflake-native types. Same row content, types swapped (BOOLEAN, VARIANT, TIMESTAMP_NTZ).

- [ ] **Step 1: Create `snowflake/migrations/003_seed_label_types.sql`**

```sql
-- Seed the three built-in label types and default labels.
-- See decisions/0001 (label is a developer concept) and 0002 (default types and seeds).
-- Direct port from migrations/sqlite/migration_003_seed_label_types.sql; types swapped to Snowflake-native.

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at)
SELECT 'lt-tag',      'local-user', 'tag',      TRUE,  PARSE_JSON('["item","goal","view"]'), PARSE_JSON('["card","filter_bar"]'), TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'lt-priority', 'local-user', 'priority', FALSE, PARSE_JSON('["item"]'), PARSE_JSON('["card","filter_bar"]'), TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'lt-status',   'local-user', 'status',   FALSE, PARSE_JSON('["item"]'), PARSE_JSON('["filter_bar"]'),         TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at)
SELECT 'label-priority-low',    'local-user', 'lt-priority', 'Low',    '#6b8a3a', NULL, 0, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-priority-medium', 'local-user', 'lt-priority', 'Medium', '#b8731a', NULL, 1, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-priority-high',   'local-user', 'lt-priority', 'High',   '#b84a3e', NULL, 2, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-status-open',     'local-user', 'lt-status',   'Open',   '#5a6b7d', NULL, 0, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-status-done',     'local-user', 'lt-status',   'Done',   '#2a8c87', NULL, 1, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;
```

- [ ] **Step 2: Apply + verify**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_DDL_TEST; USE DATABASE TILES_DDL_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_DDL_TEST --schema APP
cortex sql -f snowflake/migrations/002_seed_behavior_types.sql --database TILES_DDL_TEST --schema APP
cortex sql -f snowflake/migrations/003_seed_label_types.sql --database TILES_DDL_TEST --schema APP
cortex sql -q "SELECT (SELECT COUNT(*) FROM TILES_DDL_TEST.APP.LABEL_TYPES) AS lt, (SELECT COUNT(*) FROM TILES_DDL_TEST.APP.LABELS) AS lbl"
```

Expected: `LT=3, LBL=5`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_DDL_TEST"
git add snowflake/migrations/003_seed_label_types.sql
git commit -m "snowflake: seed default label_types + labels (port from sqlite)"
```

---

## Task 5: Seed system property_defs — `migrations/004_seed_property_defs.sql`

**Files:**
- Create: `snowflake/migrations/004_seed_property_defs.sql`

Seeds the system-defined property_defs that the app ships with. `checklist` is the headliner (per dec-0014 T1 supersede). A handful of common open fields (`effort`, `severity`, `notes_freeform`) are included as concrete examples — agents may add more during runs as friction surfaces (those become use-case migrations like `005_<usecase>_<prop>.sql` written by the agent in its own DB).

- [ ] **Step 1: Create `snowflake/migrations/004_seed_property_defs.sql`**

```sql
-- Seed system-defined property_defs.
-- See dec-0014 Notes: checklist is a system property_def (type=json_array), not a behavior.
-- 'effort' and 'severity' are common open fields used across multiple behaviors;
-- seeded here as examples. Agents add use-case-specific defs in their own DB
-- as numbered migrations during execution.

INSERT INTO property_defs (id, name, type, validation, allowed_values, is_system, created_at)
SELECT 'pd-checklist',
       'checklist',
       'json_array',
       PARSE_JSON('{"shape":[{"id":"string","text":"string","checked":"boolean","sort_order":"integer","parent_id":"string|null"}]}'),
       NULL,
       TRUE,
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'pd-effort',
       'effort',
       'number',
       PARSE_JSON('{"min":1,"max":5}'),
       NULL,
       TRUE,
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'pd-severity',
       'severity',
       'number',
       PARSE_JSON('{"min":1,"max":10}'),
       NULL,
       TRUE,
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'pd-notes_freeform',
       'notes_freeform',
       'text',
       NULL,
       NULL,
       TRUE,
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;
```

- [ ] **Step 2: Apply + verify**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_DDL_TEST; USE DATABASE TILES_DDL_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_DDL_TEST --schema APP
cortex sql -f snowflake/migrations/004_seed_property_defs.sql --database TILES_DDL_TEST --schema APP
cortex sql -q "SELECT name, type FROM TILES_DDL_TEST.APP.PROPERTY_DEFS ORDER BY name"
```

Expected output (4 rows): `checklist json_array`, `effort number`, `notes_freeform text`, `severity number`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_DDL_TEST"
git add snowflake/migrations/004_seed_property_defs.sql
git commit -m "snowflake: seed system property_defs (checklist + common open fields)"
```

---

## Task 6: Derivation view `v_last_logged`

**Files:**
- Create: `snowflake/queries/v_last_logged.sql`

Returns the latest `action_logs.actioned_at` per item. Per dec-0013 derivations registry: `lastLogged(item_id)`. Idempotent (`CREATE OR REPLACE VIEW`).

- [ ] **Step 1: Create `snowflake/queries/v_last_logged.sql`**

```sql
-- Derivation: lastLogged(item_id) — most recent action_logs.actioned_at per item.
-- Per dec-0013 derivations registry. Idempotent.

CREATE OR REPLACE VIEW v_last_logged AS
SELECT
  item_id,
  MAX(actioned_at) AS last_logged_at
FROM action_logs
GROUP BY item_id;
```

- [ ] **Step 2: Apply + smoke-test with a synthetic row**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_VIEW_TEST; USE DATABASE TILES_VIEW_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-test', 'u', 'test', PARSE_JSON('[]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source) SELECT 'log-1', 'item-test', 'u', '2026-05-01T10:00:00Z'::TIMESTAMP_NTZ, 'tap', 'loggable', 'manual' UNION ALL SELECT 'log-2', 'item-test', 'u', '2026-05-08T11:00:00Z'::TIMESTAMP_NTZ, 'tap', 'loggable', 'manual'"
cortex sql -f snowflake/queries/v_last_logged.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "SELECT * FROM TILES_VIEW_TEST.APP.V_LAST_LOGGED"
```

Expected: 1 row, `item_id=item-test, last_logged_at=2026-05-08 11:00:00.000`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_VIEW_TEST"
git add snowflake/queries/v_last_logged.sql
git commit -m "snowflake: add v_last_logged derivation view"
```

---

## Task 7: Derivation view `v_done`

**Files:**
- Create: `snowflake/queries/v_done.sql`

Returns `done` state per item. Per dec-0013 + deepdive notes: three contributors:
1. **Manual `completable` log** — most recent `status_change` event with `payload.to = 'done'`.
2. **Date-bounded `scheduled.ends_at`** — `behavior_config.scheduled.ends_at < now()`.
3. **Count-bounded** — `count(action_logs WHERE behavior='loggable')` >= `behavior_config.completable.count_target` when set.

The view returns `is_done BOOLEAN` and `done_via STRING` (which contributor fired). For an `asof` parameter, this is implemented as a function-style view that accepts a parameter via WHERE clause filtering — Snowflake doesn't support parameterized views directly, so we expose `is_done_at(item_id, asof)` via a UDF in a follow-up task if needed. For M1 the "now()" form is enough.

- [ ] **Step 1: Create `snowflake/queries/v_done.sql`**

```sql
-- Derivation: done(item_id) — three contributors per dec-0013 + deepdive.
-- (1) Manual completable: latest status_change event with payload.to = 'done'.
-- (2) Date-bound: behavior_config.scheduled.ends_at < CURRENT_TIMESTAMP.
-- (3) Count-bound: COUNT(loggable taps) >= behavior_config.completable.count_target.
-- For "as-of historical" queries, parameterize via UDF in a follow-up if scenarios demand it.

CREATE OR REPLACE VIEW v_done AS
WITH manual_done AS (
  SELECT
    al.item_id,
    MAX(al.actioned_at) AS done_at,
    'manual' AS done_via
  FROM action_logs al
  WHERE al.event_type = 'status_change'
    AND al.payload:to::STRING = 'done'
  GROUP BY al.item_id
),
date_bound AS (
  SELECT
    i.id AS item_id,
    i.behavior_config:scheduled:ends_at::TIMESTAMP_NTZ AS done_at,
    'date_bound' AS done_via
  FROM items i
  WHERE i.behavior_config:scheduled:ends_at IS NOT NULL
    AND i.behavior_config:scheduled:ends_at::TIMESTAMP_NTZ < CURRENT_TIMESTAMP()
),
count_bound AS (
  SELECT
    i.id AS item_id,
    MAX(al.actioned_at) AS done_at,
    'count_bound' AS done_via
  FROM items i
  JOIN action_logs al
    ON al.item_id = i.id
   AND al.behavior = 'loggable'
   AND al.event_type = 'tap'
  WHERE i.behavior_config:completable:count_target IS NOT NULL
  GROUP BY i.id, i.behavior_config:completable:count_target
  HAVING COUNT(*) >= i.behavior_config:completable:count_target::INTEGER
),
all_contributors AS (
  SELECT * FROM manual_done
  UNION ALL SELECT * FROM date_bound
  UNION ALL SELECT * FROM count_bound
)
SELECT
  item_id,
  TRUE AS is_done,
  MIN(done_at) AS done_at,                  -- earliest contributor wins
  ARRAY_AGG(done_via) WITHIN GROUP (ORDER BY done_at) AS done_via_chain
FROM all_contributors
GROUP BY item_id;
```

- [ ] **Step 2: Apply + smoke-test all three contributors**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_VIEW_TEST; USE DATABASE TILES_VIEW_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_VIEW_TEST --schema APP

# Item A: manual done
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-A', 'u', 'manual', PARSE_JSON('[\"completable\"]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source, payload) SELECT 'log-A', 'item-A', 'u', '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ, 'status_change', 'completable', 'manual', PARSE_JSON('{\"to\":\"done\"}')"

# Item B: date-bound (ends_at in the past)
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-B', 'u', 'date', PARSE_JSON('[\"scheduled\"]'), PARSE_JSON('{\"scheduled\":{\"ends_at\":\"2026-04-01T00:00:00Z\"}}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"

# Item C: count-bound (target=2, two taps)
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-C', 'u', 'count', PARSE_JSON('[\"loggable\",\"completable\"]'), PARSE_JSON('{\"completable\":{\"count_target\":2}}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source) SELECT 'log-C1', 'item-C', 'u', '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ, 'tap', 'loggable', 'manual' UNION ALL SELECT 'log-C2', 'item-C', 'u', '2026-05-08T11:00:00Z'::TIMESTAMP_NTZ, 'tap', 'loggable', 'manual'"

cortex sql -f snowflake/queries/v_done.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "SELECT item_id, is_done, done_via_chain FROM TILES_VIEW_TEST.APP.V_DONE ORDER BY item_id"
```

Expected: 3 rows. `item-A` via `[manual]`. `item-B` via `[date_bound]`. `item-C` via `[count_bound]`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_VIEW_TEST"
git add snowflake/queries/v_done.sql
git commit -m "snowflake: add v_done derivation (3 contributors per dec-0013)"
```

---

## Task 8: Derivation view `v_period_count`

**Files:**
- Create: `snowflake/queries/v_period_count.sql`

Returns `currentPeriodCount(item_id, period)` — the count of `loggable` taps in the current period. `period ∈ {day, week, month}`. Implemented as three CTE branches; consumer filters by `period`.

- [ ] **Step 1: Create `snowflake/queries/v_period_count.sql`**

```sql
-- Derivation: currentPeriodCount(item_id, period) — taps in current calendar period.
-- Per dec-0013 derivations registry. Snowflake DATE_TRUNC handles boundary alignment.
-- 'custom' periods deferred until a goal/scenario actually needs them.

CREATE OR REPLACE VIEW v_period_count AS
SELECT
  item_id,
  'day' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('day', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('day', actioned_at) = DATE_TRUNC('day', CURRENT_TIMESTAMP())
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'week' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('week', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('week', actioned_at) = DATE_TRUNC('week', CURRENT_TIMESTAMP())
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'month' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('month', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('month', actioned_at) = DATE_TRUNC('month', CURRENT_TIMESTAMP())
GROUP BY item_id;
```

- [ ] **Step 2: Apply + smoke-test**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_VIEW_TEST; USE DATABASE TILES_VIEW_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-water', 'u', 'water', PARSE_JSON('[\"loggable\"]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source) SELECT 'log-w1', 'item-water', 'u', CURRENT_TIMESTAMP(), 'tap', 'loggable', 'manual' UNION ALL SELECT 'log-w2', 'item-water', 'u', CURRENT_TIMESTAMP(), 'tap', 'loggable', 'manual'"
cortex sql -f snowflake/queries/v_period_count.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "SELECT period, period_count FROM TILES_VIEW_TEST.APP.V_PERIOD_COUNT WHERE item_id = 'item-water' ORDER BY period"
```

Expected: 3 rows, all with `period_count = 2` (today's two taps fall into day, week, month).

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_VIEW_TEST"
git add snowflake/queries/v_period_count.sql
git commit -m "snowflake: add v_period_count derivation"
```

---

## Task 9: Derivation view `v_goal_met`

**Files:**
- Create: `snowflake/queries/v_goal_met.sql`

Returns `goalMet(item_id, period)` — the active goal joined with its current period count. Active-goal resolution per CONTEXT.md §4: highest target if `direction='higher'`, lowest if `'lower'`, among rows whose date window includes now.

- [ ] **Step 1: Create `snowflake/queries/v_goal_met.sql`**

```sql
-- Derivation: goalMet(item_id, period) — active goal joined w/ current period count.
-- Per dec-0013 + CONTEXT.md §4 active-goal resolution.

CREATE OR REPLACE VIEW v_goal_met AS
WITH active_goals AS (
  SELECT
    g.item_id,
    g.period,
    g.target,
    g.direction,
    g.id AS goal_id,
    g.name AS goal_name,
    ROW_NUMBER() OVER (
      PARTITION BY g.item_id, g.period
      ORDER BY
        CASE WHEN g.direction = 'higher' THEN g.target END DESC NULLS LAST,
        CASE WHEN g.direction = 'lower'  THEN g.target END ASC  NULLS LAST
    ) AS rn
  FROM goals g
  WHERE (g.starts_at IS NULL OR g.starts_at <= CURRENT_TIMESTAMP())
    AND (g.ends_at   IS NULL OR g.ends_at   >  CURRENT_TIMESTAMP())
)
SELECT
  ag.item_id,
  ag.period,
  ag.goal_id,
  ag.goal_name,
  ag.target,
  ag.direction,
  COALESCE(pc.period_count, 0) AS period_count,
  CASE
    WHEN ag.direction = 'higher' AND COALESCE(pc.period_count, 0) >= ag.target THEN TRUE
    WHEN ag.direction = 'lower'  AND COALESCE(pc.period_count, 0) <= ag.target THEN TRUE
    ELSE FALSE
  END AS goal_met
FROM active_goals ag
LEFT JOIN v_period_count pc
  ON pc.item_id = ag.item_id AND pc.period = ag.period
WHERE ag.rn = 1;
```

- [ ] **Step 2: Apply + smoke-test (requires v_period_count to exist)**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_VIEW_TEST; USE DATABASE TILES_VIEW_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-water', 'u', 'water', PARSE_JSON('[\"loggable\"]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.GOALS (id, item_id, user_id, name, period, target, direction, created_at) SELECT 'g-1', 'item-water', 'u', 'daily 8 glasses', 'day', 8, 'higher', '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_VIEW_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source) SELECT 'log-w' || seq4(), 'item-water', 'u', CURRENT_TIMESTAMP(), 'tap', 'loggable', 'manual' FROM TABLE(GENERATOR(ROWCOUNT => 9))"
cortex sql -f snowflake/queries/v_period_count.sql --database TILES_VIEW_TEST --schema APP
cortex sql -f snowflake/queries/v_goal_met.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "SELECT item_id, period, target, period_count, goal_met FROM TILES_VIEW_TEST.APP.V_GOAL_MET WHERE item_id = 'item-water'"
```

Expected: 1 row, `period=day, target=8, period_count=9, goal_met=TRUE`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_VIEW_TEST"
git add snowflake/queries/v_goal_met.sql
git commit -m "snowflake: add v_goal_met derivation w/ active-goal resolution"
```

---

## Task 10: Friday-additions derivation views — `v_cycle_window`, `v_aged_out`, `v_soft_due_hint`

**Files:**
- Create: `snowflake/queries/v_cycle_window.sql`
- Create: `snowflake/queries/v_aged_out.sql`
- Create: `snowflake/queries/v_soft_due_hint.sql`

Friday handoff named these. Each is a thin first cut. Agents will exercise + refine them during runs.

- [ ] **Step 1: Create `snowflake/queries/v_cycle_window.sql`**

```sql
-- Derivation: cycle_window(item_id, asof) — which scheduled cycle covers now.
-- For items with behavior_config.scheduled.recurrence (cron-like JSON), this returns the
-- (cycle_start, cycle_end) window containing CURRENT_TIMESTAMP. Initial cut: weekly only;
-- monthly/custom cadences extend during agent runs.

CREATE OR REPLACE VIEW v_cycle_window AS
SELECT
  i.id AS item_id,
  i.behavior_config:scheduled:recurrence:cadence::STRING AS cadence,
  CASE
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
      THEN DATE_TRUNC('week', CURRENT_TIMESTAMP())
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'monthly'
      THEN DATE_TRUNC('month', CURRENT_TIMESTAMP())
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'daily'
      THEN DATE_TRUNC('day', CURRENT_TIMESTAMP())
    ELSE NULL
  END AS cycle_start,
  CASE
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
      THEN DATEADD('week', 1, DATE_TRUNC('week', CURRENT_TIMESTAMP()))
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'monthly'
      THEN DATEADD('month', 1, DATE_TRUNC('month', CURRENT_TIMESTAMP()))
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'daily'
      THEN DATEADD('day', 1, DATE_TRUNC('day', CURRENT_TIMESTAMP()))
    ELSE NULL
  END AS cycle_end
FROM items i
WHERE i.behavior_config:scheduled:recurrence IS NOT NULL;
```

- [ ] **Step 2: Create `snowflake/queries/v_aged_out.sql`**

```sql
-- Derivation: list_aged_out(item_id) — did the cycle close untouched?
-- A list with scheduled.recurrence is aged out for the prior cycle if there are no
-- action_logs against any of its children (per item_memberships) within that cycle window.
-- Initial cut: weekly cadence only; refines during agent runs.

CREATE OR REPLACE VIEW v_aged_out AS
WITH prior_cycle AS (
  SELECT
    i.id AS list_id,
    DATEADD('week', -1, DATE_TRUNC('week', CURRENT_TIMESTAMP())) AS cycle_start,
    DATE_TRUNC('week', CURRENT_TIMESTAMP())                     AS cycle_end
  FROM items i
  WHERE i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
    AND ARRAY_CONTAINS('list'::VARIANT, i.behaviors)
),
child_activity AS (
  SELECT
    pc.list_id,
    COUNT(*) AS log_count
  FROM prior_cycle pc
  JOIN item_memberships im ON im.parent_id = pc.list_id
  LEFT JOIN action_logs al
    ON al.item_id = im.child_id
   AND al.actioned_at >= pc.cycle_start
   AND al.actioned_at <  pc.cycle_end
  GROUP BY pc.list_id
)
SELECT
  ca.list_id AS item_id,
  CASE WHEN ca.log_count = 0 THEN TRUE ELSE FALSE END AS aged_out,
  ca.log_count AS prior_cycle_log_count
FROM child_activity ca;
```

- [ ] **Step 3: Create `snowflake/queries/v_soft_due_hint.sql`**

```sql
-- Derivation: soft_due_hint(item_id) — "due soon" without a hard deadline.
-- For loggable items with a typical cadence (median gap between logs), returns
-- "due_soon = TRUE" when the time since lastLogged exceeds the median gap.
-- This is a heuristic, not a deadline — surface as a hint, not an alert.

CREATE OR REPLACE VIEW v_soft_due_hint AS
WITH gap_stats AS (
  SELECT
    item_id,
    MEDIAN(DATEDIFF('hour', LAG(actioned_at) OVER (PARTITION BY item_id ORDER BY actioned_at), actioned_at)) AS median_gap_hours
  FROM action_logs
  WHERE event_type = 'tap'
  GROUP BY item_id
)
SELECT
  ll.item_id,
  ll.last_logged_at,
  gs.median_gap_hours,
  DATEDIFF('hour', ll.last_logged_at, CURRENT_TIMESTAMP()) AS hours_since_last,
  CASE
    WHEN gs.median_gap_hours IS NULL THEN FALSE
    WHEN DATEDIFF('hour', ll.last_logged_at, CURRENT_TIMESTAMP()) > gs.median_gap_hours THEN TRUE
    ELSE FALSE
  END AS due_soon
FROM v_last_logged ll
LEFT JOIN gap_stats gs ON gs.item_id = ll.item_id;
```

- [ ] **Step 4: Apply all three + verify each compiles**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_VIEW_TEST; USE DATABASE TILES_VIEW_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_VIEW_TEST --schema APP
cortex sql -f snowflake/queries/v_last_logged.sql --database TILES_VIEW_TEST --schema APP
cortex sql -f snowflake/queries/v_cycle_window.sql --database TILES_VIEW_TEST --schema APP
cortex sql -f snowflake/queries/v_aged_out.sql --database TILES_VIEW_TEST --schema APP
cortex sql -f snowflake/queries/v_soft_due_hint.sql --database TILES_VIEW_TEST --schema APP
cortex sql -q "SELECT table_name FROM TILES_VIEW_TEST.INFORMATION_SCHEMA.VIEWS WHERE table_schema = 'APP' ORDER BY table_name"
```

Expected: 4 rows including `V_AGED_OUT`, `V_CYCLE_WINDOW`, `V_LAST_LOGGED`, `V_SOFT_DUE_HINT`.

- [ ] **Step 5: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_VIEW_TEST"
git add snowflake/queries/v_cycle_window.sql snowflake/queries/v_aged_out.sql snowflake/queries/v_soft_due_hint.sql
git commit -m "snowflake: add Friday-additions derivation views (cycle_window, aged_out, soft_due_hint)"
```

---

## Task 11: Stored procedure `rebuild_from_logs`

**Files:**
- Create: `snowflake/queries/rebuild_from_logs.sql`

Stored procedure that walks `action_logs` ordered by `actioned_at` and rebuilds the cache tables (`item_properties`, `label_assignments`, `items` lineage cols, `is_archived`). The canary that validates the dec-0014 write-path invariant.

The procedure dispatches per `event_type`:
- `tap` — no cache effect (read at query time via `v_last_logged`, `v_period_count`).
- `field_set` — upsert `item_properties` row from `payload.{field, value, value_type}`.
- `status_change` — apply to relevant cache (`items.is_archived`, `behavior_config` status, etc).
- `lifecycle` — apply to `items` lineage columns or label_assignments per `payload.action`.

For Phase A this implements `tap` + `field_set` + minimal `lifecycle:cloned` + `status_change` for archive. Other lifecycle actions get added as agent runs surface them.

- [ ] **Step 1: Create `snowflake/queries/rebuild_from_logs.sql`**

```sql
-- Stored procedure: rebuild_from_logs() — replay action_logs to rebuild cache tables.
-- Validates the dec-0014 write-path invariant: drop cache, replay log, get same state.
-- Phase A: handles tap (no-op), field_set, lifecycle:cloned, status_change (archive).
-- Extend as agent runs surface new event payloads.

CREATE OR REPLACE PROCEDURE rebuild_from_logs()
RETURNS STRING
LANGUAGE SQL
AS
$$
DECLARE
  rebuilt_count INTEGER DEFAULT 0;
BEGIN
  -- field_set: upsert item_properties from payload.
  -- payload shape: {field: string, value_type: 'text'|'num'|'date'|'json', value_text/num/date/json: ...}
  MERGE INTO item_properties tgt
  USING (
    SELECT
      al.item_id,
      pd.id AS property_def_id,
      al.payload:value_text::STRING AS value_text,
      al.payload:value_num::NUMBER AS value_num,
      al.payload:value_date::TIMESTAMP_NTZ AS value_date,
      al.payload:value_json AS value_json,
      al.actioned_at AS updated_at,
      ROW_NUMBER() OVER (
        PARTITION BY al.item_id, al.payload:field::STRING
        ORDER BY al.actioned_at DESC
      ) AS rn
    FROM action_logs al
    JOIN property_defs pd ON pd.name = al.payload:field::STRING
    WHERE al.event_type = 'field_set'
  ) src
  ON tgt.item_id = src.item_id AND tgt.property_def_id = src.property_def_id
  WHEN MATCHED AND src.rn = 1 THEN UPDATE SET
    value_text = src.value_text,
    value_num  = src.value_num,
    value_date = src.value_date,
    value_json = src.value_json,
    updated_at = src.updated_at
  WHEN NOT MATCHED AND src.rn = 1 THEN INSERT (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
    VALUES (src.item_id, src.property_def_id, src.value_text, src.value_num, src.value_date, src.value_json, src.updated_at);

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  -- lifecycle:cloned: set items.cloned_from_id + origin_id.
  -- payload shape: {action: 'cloned', from: parent_id, origin: origin_id}
  UPDATE items tgt
  SET
    cloned_from_id = src.from_id,
    origin_id      = src.origin
  FROM (
    SELECT
      al.item_id,
      al.payload:from::STRING AS from_id,
      al.payload:origin::STRING AS origin,
      ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at) AS rn
    FROM action_logs al
    WHERE al.event_type = 'lifecycle' AND al.payload:action::STRING = 'cloned'
  ) src
  WHERE tgt.id = src.item_id AND src.rn = 1;

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  -- status_change: archive flag (extend other status changes as scenarios surface).
  -- payload shape: {to: 'archived'|'active'|'done'|...}
  UPDATE items tgt
  SET is_archived = TRUE
  FROM (
    SELECT al.item_id
    FROM action_logs al
    WHERE al.event_type = 'status_change'
      AND al.payload:to::STRING = 'archived'
    QUALIFY ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at DESC) = 1
  ) src
  WHERE tgt.id = src.item_id;

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  RETURN 'rebuild_from_logs: applied ' || rebuilt_count || ' cache writes';
END;
$$;
```

- [ ] **Step 2: Apply + smoke-test by replaying a synthetic log set**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_PROC_TEST; USE DATABASE TILES_PROC_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
cortex sql -f snowflake/migrations/001_init.sql --database TILES_PROC_TEST --schema APP
cortex sql -f snowflake/migrations/004_seed_property_defs.sql --database TILES_PROC_TEST --schema APP
cortex sql -q "INSERT INTO TILES_PROC_TEST.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at) SELECT 'item-mig', 'u', 'migraine', PARSE_JSON('[\"loggable\"]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ"
cortex sql -q "INSERT INTO TILES_PROC_TEST.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source, payload) SELECT 'log-fs', 'item-mig', 'u', '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ, 'field_set', 'loggable', 'manual', PARSE_JSON('{\"field\":\"severity\",\"value_num\":7}')"
cortex sql -f snowflake/queries/rebuild_from_logs.sql --database TILES_PROC_TEST --schema APP
cortex sql -q "CALL rebuild_from_logs()"
cortex sql -q "SELECT ip.item_id, pd.name, ip.value_num FROM TILES_PROC_TEST.APP.ITEM_PROPERTIES ip JOIN TILES_PROC_TEST.APP.PROPERTY_DEFS pd ON pd.id = ip.property_def_id"
```

Expected: 1 row, `item-mig | severity | 7`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_PROC_TEST"
git add snowflake/queries/rebuild_from_logs.sql
git commit -m "snowflake: add rebuild_from_logs procedure (write-path invariant canary)"
```

---

## Task 12: Smoke-test diff queries `smoke_test_rebuild.sql`

**Files:**
- Create: `snowflake/queries/smoke_test_rebuild.sql`

Diff queries that compare pre/post-rebuild state. Zero rows = invariant holds.

- [ ] **Step 1: Create `snowflake/queries/smoke_test_rebuild.sql`**

```sql
-- Smoke test: snapshot cache, truncate, rebuild, diff. Zero rows from each diff = invariant holds.
-- Run this AFTER inserting all scenario data for a use case.
-- Usage:
--   1. Run snapshot statements.
--   2. Run truncate / null-out statements.
--   3. CALL rebuild_from_logs();
--   4. Run diff queries; each should return zero rows.

-- ============================================================================
-- 1. SNAPSHOT (run before rebuild).
-- ============================================================================

CREATE OR REPLACE TABLE _snap_item_properties AS SELECT * FROM item_properties;
CREATE OR REPLACE TABLE _snap_label_assignments AS SELECT * FROM label_assignments;
CREATE OR REPLACE TABLE _snap_items_lineage AS
  SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items;

-- ============================================================================
-- 2. TRUNCATE / NULL-OUT (clears cache so rebuild has work to do).
-- ============================================================================

TRUNCATE TABLE item_properties;
TRUNCATE TABLE label_assignments;
UPDATE items SET cloned_from_id = NULL, origin_id = NULL, is_template = FALSE, tracking_depth = NULL, is_archived = FALSE;

-- ============================================================================
-- 3. REBUILD (run separately).
--    CALL rebuild_from_logs();
-- ============================================================================

-- ============================================================================
-- 4. DIFFS (each should return 0 rows; non-zero rows = write-path skipped logging an event).
-- ============================================================================

-- item_properties: pre minus post
SELECT 'pre_minus_post.item_properties' AS diff_set, *
FROM (SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties);

-- item_properties: post minus pre
SELECT 'post_minus_pre.item_properties' AS diff_set, *
FROM (SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties);

-- label_assignments
SELECT 'pre_minus_post.label_assignments' AS diff_set, *
FROM (SELECT * FROM _snap_label_assignments EXCEPT SELECT * FROM label_assignments);
SELECT 'post_minus_pre.label_assignments' AS diff_set, *
FROM (SELECT * FROM label_assignments EXCEPT SELECT * FROM _snap_label_assignments);

-- items lineage
SELECT 'pre_minus_post.items_lineage' AS diff_set,
       sni.id AS pre_id, sni.cloned_from_id AS pre_cfid, sni.origin_id AS pre_oid,
       i.id AS post_id, i.cloned_from_id AS post_cfid, i.origin_id AS post_oid
FROM _snap_items_lineage sni
LEFT JOIN items i ON i.id = sni.id
WHERE sni.cloned_from_id IS DISTINCT FROM i.cloned_from_id
   OR sni.origin_id      IS DISTINCT FROM i.origin_id
   OR sni.is_template    IS DISTINCT FROM i.is_template
   OR sni.tracking_depth IS DISTINCT FROM i.tracking_depth
   OR sni.is_archived    IS DISTINCT FROM i.is_archived;
```

- [ ] **Step 2: Commit**

```powershell
git add snowflake/queries/smoke_test_rebuild.sql
git commit -m "snowflake: add smoke_test_rebuild diff queries"
```

---

## Task 13: PowerShell — `apply_migrations.ps1`

**Files:**
- Create: `snowflake/scripts/apply_migrations.ps1`

Applies all `migrations/*.sql` to a target DB in numeric order.

- [ ] **Step 1: Create `snowflake/scripts/apply_migrations.ps1`**

```powershell
<#
.SYNOPSIS
  Apply all snowflake/migrations/*.sql in numeric order to a target DB.

.PARAMETER Database
  Target Snowflake database name (e.g. TILES_MIGRAINE).

.PARAMETER Schema
  Target schema name. Defaults to APP.

.EXAMPLE
  pwsh ./apply_migrations.ps1 -Database TILES_MIGRAINE
#>

param(
  [Parameter(Mandatory=$true)] [string] $Database,
  [string] $Schema = 'APP'
)

$ErrorActionPreference = 'Stop'
$migrationsDir = Join-Path $PSScriptRoot '..' 'migrations'

if (-not (Test-Path $migrationsDir)) {
  throw "Migrations dir not found: $migrationsDir"
}

$files = Get-ChildItem -Path $migrationsDir -Filter '*.sql' | Sort-Object Name

foreach ($file in $files) {
  Write-Host "Applying $($file.Name) to $Database.$Schema..."
  & cortex sql -f $file.FullName --database $Database --schema $Schema
  if ($LASTEXITCODE -ne 0) {
    throw "Migration failed: $($file.Name) (exit $LASTEXITCODE)"
  }
}

Write-Host "All migrations applied to $Database.$Schema."
```

- [ ] **Step 2: Smoke-test the script**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_SCRIPT_TEST; USE DATABASE TILES_SCRIPT_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
pwsh ./snowflake/scripts/apply_migrations.ps1 -Database TILES_SCRIPT_TEST
cortex sql -q "SELECT COUNT(*) AS table_count FROM TILES_SCRIPT_TEST.INFORMATION_SCHEMA.TABLES WHERE table_schema = 'APP'"
```

Expected: `TABLE_COUNT=12` (11 base tables + nothing else; rebuild snapshots haven't run).

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_SCRIPT_TEST"
git add snowflake/scripts/apply_migrations.ps1
git commit -m "snowflake: add apply_migrations.ps1 script"
```

---

## Task 14: PowerShell — `apply_views.ps1`

**Files:**
- Create: `snowflake/scripts/apply_views.ps1`

Applies all `queries/*.sql` (idempotent — `CREATE OR REPLACE`).

- [ ] **Step 1: Create `snowflake/scripts/apply_views.ps1`**

```powershell
<#
.SYNOPSIS
  Apply all snowflake/queries/*.sql to a target DB (idempotent).
  Includes derivation views and the rebuild_from_logs procedure.
  Excludes smoke_test_rebuild.sql (run manually as part of the smoke test sequence).

.PARAMETER Database
  Target Snowflake database name.

.PARAMETER Schema
  Target schema. Defaults to APP.
#>

param(
  [Parameter(Mandatory=$true)] [string] $Database,
  [string] $Schema = 'APP'
)

$ErrorActionPreference = 'Stop'
$queriesDir = Join-Path $PSScriptRoot '..' 'queries'

if (-not (Test-Path $queriesDir)) {
  throw "Queries dir not found: $queriesDir"
}

# Apply derivation views first (they don't depend on each other except v_goal_met depending on v_period_count).
# Snowflake CREATE OR REPLACE handles dependency order via parse-time checks; we order alphabetically with v_period_count
# and v_last_logged moved before v_goal_met and v_soft_due_hint respectively.

$ordered = @(
  'v_last_logged.sql',
  'v_period_count.sql',
  'v_done.sql',
  'v_goal_met.sql',
  'v_cycle_window.sql',
  'v_aged_out.sql',
  'v_soft_due_hint.sql',
  'rebuild_from_logs.sql'
)

foreach ($name in $ordered) {
  $path = Join-Path $queriesDir $name
  if (-not (Test-Path $path)) {
    Write-Warning "Skipping missing $name"
    continue
  }
  Write-Host "Applying $name to $Database.$Schema..."
  & cortex sql -f $path --database $Database --schema $Schema
  if ($LASTEXITCODE -ne 0) {
    throw "Apply failed: $name (exit $LASTEXITCODE)"
  }
}

Write-Host "All views + procedure applied to $Database.$Schema."
```

- [ ] **Step 2: Smoke-test**

```powershell
cortex sql -q "CREATE DATABASE IF NOT EXISTS TILES_SCRIPT_TEST; USE DATABASE TILES_SCRIPT_TEST; CREATE SCHEMA IF NOT EXISTS APP; USE SCHEMA APP;"
pwsh ./snowflake/scripts/apply_migrations.ps1 -Database TILES_SCRIPT_TEST
pwsh ./snowflake/scripts/apply_views.ps1 -Database TILES_SCRIPT_TEST
cortex sql -q "SELECT COUNT(*) AS view_count FROM TILES_SCRIPT_TEST.INFORMATION_SCHEMA.VIEWS WHERE table_schema = 'APP'"
cortex sql -q "SELECT COUNT(*) AS proc_count FROM TILES_SCRIPT_TEST.INFORMATION_SCHEMA.PROCEDURES WHERE procedure_schema = 'APP'"
```

Expected: `VIEW_COUNT=7` (v_last_logged, v_period_count, v_done, v_goal_met, v_cycle_window, v_aged_out, v_soft_due_hint) and `PROC_COUNT=1`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_SCRIPT_TEST"
git add snowflake/scripts/apply_views.ps1
git commit -m "snowflake: add apply_views.ps1 script"
```

---

## Task 15: PowerShell — `setup_db.ps1` (one-shot bootstrap)

**Files:**
- Create: `snowflake/scripts/setup_db.ps1`

Spins up a fresh use-case DB end-to-end: CREATE DATABASE → CREATE SCHEMA → migrations → views/procedure. Single command per use case.

- [ ] **Step 1: Create `snowflake/scripts/setup_db.ps1`**

```powershell
<#
.SYNOPSIS
  Bootstrap a fresh Snowflake use-case DB end-to-end.

.PARAMETER UseCase
  Slug for this use case (e.g. 'migraine'). DB name is TILES_<UPPERCASE_SLUG>.
  Schema is always APP.

.PARAMETER DropFirst
  If set, drop any existing DB with the same name before creating.

.EXAMPLE
  pwsh ./setup_db.ps1 -UseCase migraine
  pwsh ./setup_db.ps1 -UseCase amoxicillin -DropFirst
#>

param(
  [Parameter(Mandatory=$true)] [string] $UseCase,
  [switch] $DropFirst
)

$ErrorActionPreference = 'Stop'
$db = "TILES_$($UseCase.ToUpper())"
$schema = 'APP'

if ($DropFirst) {
  Write-Host "Dropping $db..."
  & cortex sql -q "DROP DATABASE IF EXISTS $db"
}

Write-Host "Creating $db.$schema..."
& cortex sql -q "CREATE DATABASE IF NOT EXISTS $db; USE DATABASE $db; CREATE SCHEMA IF NOT EXISTS $schema; USE SCHEMA $schema;"
if ($LASTEXITCODE -ne 0) { throw "DB create failed (exit $LASTEXITCODE)" }

& (Join-Path $PSScriptRoot 'apply_migrations.ps1') -Database $db -Schema $schema
& (Join-Path $PSScriptRoot 'apply_views.ps1')      -Database $db -Schema $schema

Write-Host ""
Write-Host "Use-case DB ready: $db.$schema"
Write-Host "Next: hand snowflake/use-cases/$UseCase.md and snowflake/agent-instructions/run-loop.md to the agent."
```

- [ ] **Step 2: Smoke-test the full bootstrap**

```powershell
pwsh ./snowflake/scripts/setup_db.ps1 -UseCase smoketest -DropFirst
cortex sql -q "SELECT (SELECT COUNT(*) FROM TILES_SMOKETEST.INFORMATION_SCHEMA.TABLES WHERE table_schema = 'APP') AS tables, (SELECT COUNT(*) FROM TILES_SMOKETEST.INFORMATION_SCHEMA.VIEWS WHERE table_schema = 'APP') AS views, (SELECT COUNT(*) FROM TILES_SMOKETEST.INFORMATION_SCHEMA.PROCEDURES WHERE procedure_schema = 'APP') AS procs"
```

Expected: `TABLES=12, VIEWS=7, PROCS=1`.

- [ ] **Step 3: Drop validation DB + commit**

```powershell
cortex sql -q "DROP DATABASE TILES_SMOKETEST"
git add snowflake/scripts/setup_db.ps1
git commit -m "snowflake: add setup_db.ps1 one-shot bootstrap"
```

---

## Task 16: Agent run-loop instructions — `agent-instructions/run-loop.md`

**Files:**
- Create: `snowflake/agent-instructions/run-loop.md`

Markdown the smoke-test agent reads as its execution guide.

- [ ] **Step 1: Create `snowflake/agent-instructions/run-loop.md`**

```markdown
# Smoke-test agent run loop

You are running a smoke test of the post-S6.5 TilesApp data model against one user-story-driven use case in your own Snowflake DB.

## Inputs

- **Your DB name:** `TILES_<USECASE>` — already provisioned with all migrations + views + procedure applied.
- **Use case file:** `snowflake/use-cases/<usecase>.md` — plain-language input from the user. Read this verbatim.
- **Run log destination:** `snowflake/runs/<usecase>-run.md` — write outcomes here as you go.

## Spec references (read once for context)

- `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` — design doc.
- `docs/decisions/0014-item-property-storage-architecture.md` — B′ tables, write-path invariant, generic event_type vocab.
- `docs/decisions/0013-derivations-registry.md` — derivation views you have available.
- `snowflake/migrations/001_init.sql` — your baseline schema.

## Loop

For each scenario in the use case file, in order:

1. **Read the user's plain-language guidance for this scenario** (Setup, Insert intent, Question).
2. **Translate the Insert intent to SQL.** Write the inserts in DAO write order:
   - Create any missing `property_defs` row first (if a new property surfaces).
   - Insert/update `items` row.
   - Insert any required `behavior_types.required_properties` references already seeded — if one is missing, that's friction; append a migration in your DB.
   - Insert `action_logs` row(s) capturing the user's action(s). **Per dec-0014 write-path invariant: every state change requires an event.** Do not write to `item_properties` directly without a matching `field_set` event in `action_logs`. Do not write to `items.is_archived` or lineage cols without a matching `lifecycle` or `status_change` event.
   - The `rebuild_from_logs()` procedure will materialize the cache from your events when you run the smoke test at end of run.
3. **Execute the inserts** via `cortex sql -q "..."` against your DB.
4. **Write the SQL query that answers the user's Question.** Use derivation views (`v_last_logged`, `v_done`, `v_goal_met`, etc.) where they fit; write ad-hoc SQL when they don't.
5. **Run the query.** Record output.
6. **Classify outcome:**
   - **Pass** — answer is clean, model held up.
   - **Awkward** — answer obtainable but query gymnastics required. Note the gymnastics in the run log.
   - **Blocked** — model can't answer; schema bend needed.
7. **If Blocked: append a migration in your DB** (`snowflake/migrations/005_<usecase>_<delta>.sql` or higher numbered file in your local copy — use `cortex sql -f` to apply). Retry the scenario. Increment your bend count.
8. **Give-up rule.** If a scenario requires a 4th migration to land, mark `Abandoned (3-bend limit)` in run log. Describe the third bend's shape. Move to the next scenario. Do not skip ahead until current scenario reaches Pass / Awkward / Blocked / Abandoned.
9. **Log everything** to `snowflake/runs/<usecase>-run.md` per the run log format below.

After the last scenario:

10. **Run the rebuild-from-log smoke test** (validates write-path invariant):
    ```powershell
    cortex sql -f snowflake/queries/smoke_test_rebuild.sql --database TILES_<USECASE> --schema APP   # snapshot + truncate
    cortex sql -q "CALL rebuild_from_logs()" --database TILES_<USECASE> --schema APP                  # rebuild
    # Re-run the diff statements from smoke_test_rebuild.sql sections 4 (the SELECT statements);
    # each diff query should return zero rows.
    ```
11. **Log the rebuild result** in run log. If any diff returned non-zero rows, that's a bug — describe the diff and stop (do not move on).

## Run log format

```markdown
# Run log: <usecase>

**DB:** TILES_<USECASE>
**Started:** <ISO timestamp>
**Use case file:** snowflake/use-cases/<usecase>.md

## Scenario 1 — <label>

**Outcome:** Pass | Awkward | Blocked | Abandoned

**Insert SQL:**
\`\`\`sql
INSERT INTO ...
\`\`\`

**Query SQL (answers user's Question):**
\`\`\`sql
SELECT ...
\`\`\`

**Result:**
\`\`\`
<query output>
\`\`\`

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
```

- [ ] **Step 2: Commit**

```powershell
git add snowflake/agent-instructions/run-loop.md
git commit -m "snowflake: add agent run-loop instructions"
```

---

## Task 17: Coordinator instructions — `agent-instructions/coordinator.md`

**Files:**
- Create: `snowflake/agent-instructions/coordinator.md`

Markdown the coordinator agent reads at compare phase.

- [ ] **Step 1: Create `snowflake/agent-instructions/coordinator.md`**

```markdown
# Coordinator agent — compare phase

You are running the compare phase after all use-case agents have completed their runs. Your job is to prepare a structured diff and friction aggregation for a brainstorm session between the user and Claude.

## Inputs

- **All run logs:** `snowflake/runs/*-run.md`
- **All baseline migrations:** `snowflake/migrations/001_init.sql` through `004_seed_property_defs.sql` (canonical baseline).
- **All per-DB migrations:** Each agent's DB has migrations 001–004 plus any agent-appended `005_*.sql` and higher. Pull these by listing migration files via Cortex Code (`cortex sql -q "SHOW STAGES"` or query INFORMATION_SCHEMA — TBD: select method that surfaces files actually applied to each DB).
- **Spec:** `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` (compare phase + exit criterion sections).

## Output

Write to `snowflake/runs/_compare-phase.md` with these sections:

### 1. Schema diff matrix

For each agent's DB, list the migrations applied beyond baseline (`005_*.sql` and higher). Group by:

- **Shared deltas** — same delta (or semantically equivalent) appears in 2+ agent DBs. Candidate canonical migrations for SQLite port.
- **Use-case-unique deltas** — appears in only one agent DB. May be use-case-specific or may be a pre-finding the others would have hit later.

For each delta, note:
- File name + agent DB.
- One-line description of what it adds/changes.
- Why it was bent (read the run log scenario that triggered it).

### 2. Friction aggregation

For each run log, parse the per-scenario outcome and bend count. Aggregate:

- **Awkward outcomes** — list `(usecase, scenario, awkwardness shape)`. Group by shape: are 3 agents all writing similar gymnastics? That's a derivation-view-shape gap.
- **Blocked outcomes that converted to Pass after a bend** — these are the canonical-schema-delta candidates.
- **Abandoned scenarios** — list with the third-bend shape. Highest priority for brainstorm.

### 3. Rebuild-test results

Summarize the rebuild-from-log diff result per agent DB. Any non-zero diffs are bugs (write-path invariant violations) that block port-back until resolved.

### 4. Recommended canonical migration set

Best read of the data:
- Shared deltas → propose adopting as canonical.
- Use-case-unique deltas → propose discussing.
- Friction patterns → propose either schema fix OR derivation view fix.
- Abandoned scenarios → propose discussion items.

This is a recommendation, not a decision. The brainstorm session decides.

## Brainstorm session

After producing `_compare-phase.md`, hand it off:

> "Compare phase prepared at snowflake/runs/_compare-phase.md. Ready to brainstorm:
> 1. Walk shared deltas — adopt canonical?
> 2. Walk divergent deltas — use-case-specific or real disagreement?
> 3. Walk abandoned scenarios — model bend, scope cut, or use-case reframe?
> 4. Lock the canonical migration set for SQLite port-back."

The user + Claude run the brainstorm; coordinator's role ends.

## Tools you have

- `Read` — read run logs + migrations.
- `Grep` / `Glob` — find files, search content.
- `Bash` (PowerShell) — run `cortex sql` queries to inspect each DB's applied migrations / state.
- `Write` — write `_compare-phase.md`.
```

- [ ] **Step 2: Commit**

```powershell
git add snowflake/agent-instructions/coordinator.md
git commit -m "snowflake: add coordinator agent instructions"
```

---

## Task 18: End-to-end harness validation

**Files:**
- None (validation only)

Validates the complete harness: bootstrap a DB, insert one synthetic scenario, run the rebuild test, confirm zero diffs, drop. This is the "smoke test of the smoke-test harness" — establishes that the plumbing works before the user writes use-case files.

- [ ] **Step 1: Bootstrap a validation DB**

```powershell
pwsh ./snowflake/scripts/setup_db.ps1 -UseCase harness_validation -DropFirst
```

Expected: setup completes, prints "Use-case DB ready: TILES_HARNESS_VALIDATION.APP".

- [ ] **Step 2: Insert one full scenario (item + property write)**

```powershell
cortex sql -q @"
INSERT INTO TILES_HARNESS_VALIDATION.APP.ITEMS (id, user_id, name, behaviors, behavior_config, created_at)
SELECT 'item-h1', 'u', 'harness migraine', PARSE_JSON('[\"loggable\"]'), PARSE_JSON('{}'), '2026-05-08T00:00:00Z'::TIMESTAMP_NTZ;

INSERT INTO TILES_HARNESS_VALIDATION.APP.ACTION_LOGS (id, item_id, user_id, actioned_at, event_type, behavior, source, payload)
SELECT 'log-h1', 'item-h1', 'u', '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ, 'tap', 'loggable', 'manual', NULL
UNION ALL SELECT 'log-h2', 'item-h1', 'u', '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ, 'field_set', 'loggable', 'manual', PARSE_JSON('{\"field\":\"severity\",\"value_num\":7}');

INSERT INTO TILES_HARNESS_VALIDATION.APP.ITEM_PROPERTIES (item_id, property_def_id, value_num, updated_at)
SELECT 'item-h1', 'pd-severity', 7, '2026-05-08T10:00:00Z'::TIMESTAMP_NTZ;
"@
```

- [ ] **Step 3: Run derivation views + verify each returns expected**

```powershell
cortex sql -q "SELECT * FROM TILES_HARNESS_VALIDATION.APP.V_LAST_LOGGED WHERE item_id = 'item-h1'"
```

Expected: 1 row, `last_logged_at = 2026-05-08 10:00:00.000`.

- [ ] **Step 4: Run smoke test rebuild + verify zero diffs**

```powershell
cortex sql -f snowflake/queries/smoke_test_rebuild.sql --database TILES_HARNESS_VALIDATION --schema APP
cortex sql -q "CALL TILES_HARNESS_VALIDATION.APP.rebuild_from_logs()"
cortex sql -q @"
SELECT * FROM (SELECT * FROM TILES_HARNESS_VALIDATION.APP._snap_item_properties EXCEPT SELECT * FROM TILES_HARNESS_VALIDATION.APP.item_properties);
SELECT * FROM (SELECT * FROM TILES_HARNESS_VALIDATION.APP.item_properties EXCEPT SELECT * FROM TILES_HARNESS_VALIDATION.APP._snap_item_properties);
"@
```

Expected: both diff queries return 0 rows.

- [ ] **Step 5: Drop validation DB**

```powershell
cortex sql -q "DROP DATABASE TILES_HARNESS_VALIDATION"
```

- [ ] **Step 6: Commit a tag for "harness ready"**

```powershell
git tag -a snowflake-harness-v1 -m "snowflake smoke-test harness ready; baseline + views + rebuild proc validated end-to-end"
```

---

## Self-review

**Spec coverage:**
- §Snowflake setup → Tasks 1–5, 13–15.
- §Schema port deltas → Task 2 (DDL) + Tasks 3–5 (seeds).
- §Seed data plan → outside this plan's scope (user writes use-case files); template exists from brainstorm; agent loop reads them per Task 16.
- §Query workload → Tasks 6–10 (derivation views).
- §Rebuild-from-log smoke test → Tasks 11–12.
- §Iteration loop → Task 16 (run-loop.md).
- §Compare phase / convergence → Task 17 (coordinator.md).
- §Port-back path → covered in `snowflake/README.md` (Task 1) as a reference; actual port executes after compare-phase brainstorm, not part of harness build.
- §Implementation decisions (4 locked) → all reflected in run-loop.md (give-up threshold, hybrid story source, independent runs) + coordinator.md (brainstorm at convergence).
- §Open implementation questions → resolved in spec; nothing left for plan to address.

**Placeholder scan:** No `TODO`, `TBD`, `implement later`, or hand-wavy "add error handling" entries. The "TBD: select method that surfaces files actually applied to each DB" inside Task 17 is intentional — coordinator agent makes the call at compare time using INFORMATION_SCHEMA introspection. Acceptable as written.

**Type consistency:**
- `TIMESTAMP_NTZ` used uniformly for all datetime columns.
- `VARIANT` used uniformly for all JSON columns.
- `STRING` used uniformly for all text/UUID columns.
- `BOOLEAN` used uniformly for all boolean columns (true/false, not 0/1).
- View names start `v_*`; procedure name is `rebuild_from_logs` consistently across Tasks 11, 14, 16, 17, 18.
- `event_type` vocab kept consistent: `tap` · `field_set` · `status_change` · `lifecycle` (matches dec-0014).
- Property def IDs use `pd-*` prefix consistently.
- Behavior type IDs use `bt-*` prefix consistently.
- Label IDs use `lt-*` and `label-*` prefixes (mirrors SQLite seed).

No drift detected.
