# M1-S6.6 action_logs Rewrite + DAO Uniform Write Path Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the action_logs schema rewrite + uniform DAO write path foundation. Reshape `behavior_types` to the 7-behavior post-reshape catalog (`list` blocked on brainstorm). DROP+CREATE `action_logs` with the new event-typed shape (`field_set`/`lifecycle`, `occurrence_id`, `property_def_id` FK, typed value columns, `payload`). Seed 14 regular-kind system property_defs. Build `recordAction()` uniform write path that mints one `occurrence_id` per call and writes N typed `field_set` rows that simultaneously upsert into the `item_properties` cache. Add `regenBehaviorConfig()` to rebuild `items.behavior_config` from `item_properties`. Land rebuild canary phase 1 (drop cache → replay `field_set` logs → diff zero). Delete the old `logAction()` and its three callsites (Dashboard, ListDetail, nfc.ts) — dogfood gap begins here per spec §"Dogfood gap (CR8 conflict, accepted)".

**Architecture:** Append-only migrations 006/007/008 ride on top of M1-S6.5's 004/005. Migration 006 alters `behavior_types` and reseeds 7 rows; migration 007 DROP+CREATE `action_logs` (pre-launch, no data preservation); migration 008 seeds 14 regular-kind pds. `src/db/writePath.ts` is a new single-purpose module exporting `recordAction()` — the canonical write entry. `actionLogsDao.ts` keeps read helpers (reshaped row mapper) and exposes no public write helper. `itemPropertiesDao.ts` gains `upsertItemProperty()` called from inside `recordAction()`. `behaviorConfigCache.ts` is a new module exporting `regenBehaviorConfig()` (boot + on-demand). Canary phase 1 lives as a Jest test using existing `better-sqlite3` rig from S6.5.

**Tech Stack:** TypeScript, SQLite (production: `expo-sqlite` 16.x; test: `better-sqlite3` ~11.7 from S6.5), Jest + ts-jest, raw `.sql` files in `migrations/sqlite/`.

**Source spec:** [`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`](../specs/2026-05-16-m1-s6-foundation-split-design.md) §S6.6.

**Source prep:** [`docs/sessions/M1-S6.6-prep.md`](../../sessions/M1-S6.6-prep.md).

**Predecessor plan (M1-S6.5):** [`2026-05-16-m1-s6-5-schema-foundation.md`](2026-05-16-m1-s6-5-schema-foundation.md) — shipped the `property_defs` / `item_properties` empty tables, `items` lineage cols, and `better-sqlite3` Jest rig.

**Reference ADRs:** [0014](../../decisions/0014-item-property-storage-architecture.md) (B′ + write-path invariant + lifecycle vocab), [0017](../../decisions/0017-user-facing-creation-taxonomy.md) (8-behavior catalog incl `per-log-fields`; `loggable` / `checklist` / `recurring_habit` dropped), [0019](../../decisions/0019-occurrence-as-item.md) Amendment 2026-05-16 (`pd-recurrence` json_array shape; fragment grammar).

**Spec ambiguity resolved by this plan (flag for user review):**

S6.5-prep line 101 classifies `pd-tap` as **occurrence-only** (`allowed_kinds=[occurrence]`); spec §S6.7 row puts `pd-tap occurrence side` in 008-occurrence. Spec §S6.6 row simultaneously claims the write path "writes N field_set rows incl `pd-tap`" — which would require `pd-tap` to exist as an FK target by S6.6. This plan resolves the conflict by **interpreting S6.6's deliverable as schema + write-path SHAPE only**: `recordAction()` accepts an arbitrary `fields: []` list and writes typed rows; the "always pd-tap" rule is **not enforced in S6.6** because `pd-tap` is not seeded until S6.7 (with the materialization handler). Tests exercise the write path via configuration-pd writes (`pd-notes`, `pd-recurrence`). The three legacy bare-tap callsites (Dashboard, ListDetail, nfc.ts) are **deleted** in Task 10 — dogfood gap begins explicitly there; re-wire deferred to S6.10+ UI sprints where the user-facing creation taxonomy + tap-to-log gesture handler land.

**Out of scope for this sprint** (lands later per spec):
- S6.7: materialization handler, `templates` side table, `lifecycle:cloned` writer (3 modes), occurrence-only pds (`pd-tap`, `pd-scheduled_at`, `pd-actioned_at`, `pd-aura`, `pd-severity`, `pd-occurrence_color`), rebuild canary phase 2.
- S6.8: Derivations registry + first views, rebuild canary phase 3.
- S6.9: `objects` + `object_settings` tables + resolver, `lt-scope` label seed (migration 009).
- S6.10+: UI re-wires (Dashboard tap-to-log, NFC scan write, capture forms, +New picker, item-detail).
- `list` behavior seed (blocked on brainstorm-queue entry "List behavior — full management surface").

---

## File Structure

**Create:**
- `migrations/sqlite/migration_006_behaviors_reshape.sql` — DROP `recurring_habit` + `checklist` rows; ALTER ADD `required_properties` + `optional_properties` TEXT cols; INSERT 7 behavior rows.
- `migrations/sqlite/migration_007_action_logs_reshape.sql` — DROP TABLE `action_logs`; DROP its three indexes (auto-dropped on table drop; explicit re-create); CREATE new shape; CREATE 3 new indexes per spec line 100.
- `migrations/sqlite/migration_008_seed_pd_regular.sql` — INSERT 14 regular-kind `property_defs` rows per spec §S6.6 table.
- `src/db/writePath.ts` — exports `recordAction(input)`: mints `occurrence_id`, writes N `field_set` rows, upserts `item_properties` per row, returns `{ occurrenceId, logIds }`.
- `src/db/behaviorConfigCache.ts` — exports `regenBehaviorConfig(itemId)`: reads `item_properties` for known mutable behavior keys, rebuilds `items.behavior_config` JSON, writes back via UPDATE.
- `src/db/__tests__/writePath.test.ts` — round-trip per pd type (text/num/date/json); zero-field call writes zero rows; multi-field call writes N rows; `occurrence_id` shared across rows in one call.
- `src/db/__tests__/behaviorConfigRegen.test.ts` — write `pd-recurrence` via recordAction; regen; assert `behavior_config.scheduled.recurrence` matches.
- `src/db/__tests__/rebuildCanary.test.ts` — canary phase 1: seed items + pds; recordAction writes; truncate `item_properties`; replay `field_set` rows; assert `item_properties` matches snapshot.

**Modify:**
- `migrations/sqlite/migration_002_seed_behavior_types.sql` — **DO NOT EDIT.** Append-only discipline (CR5). 006 mutates the seeded rows.
- `src/db/migrate.ts` — append three `MIGRATIONS` entries (006, 007, 008).
- `src/db/__tests__/testDbHelper.ts` — append three filenames to `MIGRATION_FILES`.
- `src/db/__tests__/migrationRoundTrip.test.ts` — append three describe blocks for 006/007/008 schema assertions.
- `src/db/actionLogsDao.ts` — reshape `ActionLogRow` interface + `rowToActionLog` mapper for new columns; reshape `LogActionInput` removed; old `logAction` removed; keep `countByItemId`; rewrite `getLatestActionByItemIds` to query latest `actioned_at` regardless of event_type. **Public API:** read helpers only.
- `src/db/itemPropertiesDao.ts` — add `upsertItemProperty(input)`; read helpers unchanged.
- `src/types/index.ts` — reshape `ActionLog` interface; reshape `BehaviorName` enum (post-reshape catalog: 7 behaviors); extend `BehaviorType` with `required_properties` / `optional_properties` arrays; add `EventType` literal; add `ActionLogInput` shape used by recordAction.
- `src/screens/Dashboard.tsx` — delete tap-to-log handler / NFC-driven log writes that invoked `logAction`. Replace with a `console.warn('tap-to-log re-wires in S6.10+')` no-op or remove the gesture wire-up entirely; pick whichever is clearer to a maintainer (see Task 10 guidance).
- `src/screens/ListDetail.tsx` — same.
- `src/lib/nfc.ts` — same.
- `docs/data-model.md` — DBML refresh: `action_logs` new shape, `behavior_types` 7-row catalog + new cols, 14 regular pds in seed table. Re-cite dec-0014 Resolved refinements inline.
- `docs/sessions/M1-S6.6-prep.md` — Files-expected-to-change section filled in at start of work; resolved-decisions section filled in as decisions land.

**Untouched** (deliberately):
- `src/db/labelsDao.ts`, `src/db/membershipsDao.ts`, `src/db/nfcTagsDao.ts`, `src/db/itemsDao.ts` (write path), `src/db/propertyDefsDao.ts`.
- `migrations/sqlite/migration_001..005` (per CR5).
- `src/lib/id.ts`, `src/db/db.ts`.

---

## Prerequisites

- M1-S6.5 shipped (commit `78fe34c` or descendant on `dev`). Verify: `git log --oneline -1` shows S6.5 wrap commit.
- `better-sqlite3` dev-dep installed (verify: `node -e "require('better-sqlite3')"` exits 0).
- Working tree clean (`git status` shows no unstaged changes to `src/` or `migrations/`).
- Jest currently green on baseline: `npm test`. The S6.5 migration round-trip + lineage constraint suites all pass.

---

## Task 1: Migration 006 — behavior_types reshape

**Files:**
- Create: `migrations/sqlite/migration_006_behaviors_reshape.sql`
- Modify: `src/db/migrate.ts` (append MIGRATIONS entry)
- Modify: `src/db/__tests__/testDbHelper.ts` (append MIGRATION_FILES entry)
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts` (append describe block)

- [ ] **Step 1: Write the failing migration-006 tests**

Append at the end of `migrationRoundTrip.test.ts` (inside the outer `describe('migration round-trip', ...)`):

```typescript
  describe('migration 006 — behaviors reshape', () => {
    test('drops recurring_habit and checklist seed rows', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).not.toContain('recurring_habit');
      expect(names).not.toContain('checklist');
      db.close();
    });

    test('adds required_properties and optional_properties columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(byName.required_properties).toBeDefined();
      expect(byName.required_properties.type).toBe('TEXT');
      expect(byName.required_properties.dflt_value).toBe("'[]'");
      expect(byName.optional_properties).toBeDefined();
      expect(byName.optional_properties.type).toBe('TEXT');
      expect(byName.optional_properties.dflt_value).toBe("'[]'");
      db.close();
    });

    test('seeds 7 post-reshape behaviors (list excluded — blocked on brainstorm)', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).toEqual(
        ['alertable', 'completable', 'count-bounded', 'countable', 'date-bounded', 'per-log-fields', 'scheduled']
      );
      // 'list' is intentionally absent — blocked on brainstorm-queue entry
      // "List behavior — full management surface" per Window B story 24 review.
      expect(names).not.toContain('list');
    });

    test('per-log-fields row carries non-empty optional_properties', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare(
          "SELECT optional_properties FROM behavior_types WHERE name = 'per-log-fields'"
        )
        .get() as { optional_properties: string };
      const optional = JSON.parse(row.optional_properties) as string[];
      // Sanity — per-log-fields is the behavior that advertises a capture form.
      // Exact membership locks in S7+; for S6.6 the column must at least parse
      // as a JSON array.
      expect(Array.isArray(optional)).toBe(true);
    });
  });
```

- [ ] **Step 2: Append migration filename to testDbHelper**

Edit `src/db/__tests__/testDbHelper.ts`:

```typescript
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
  'migration_005_items_lineage.sql',
  'migration_006_behaviors_reshape.sql',
];
```

- [ ] **Step 3: Run the new tests to verify they fail**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: all 4 new tests FAIL with `SQLITE_ERROR: no such file` or `ENOENT` on the migration file. The S6.5 tests still pass.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_006_behaviors_reshape.sql`:

```sql
-- M1-S6.6 behavior_types reshape.
-- Source: dec-0017 lock #5 (8-behavior catalog; loggable dropped); Window B
-- story 24 review 2026-05-12 (`list` BLOCKED on brainstorm-queue entry
-- "List behavior — full management surface" — seed 7 rows, not 8).
-- Sources: M1-S6.5-prep.md §"Behavior catalog reshape"; foundation-split spec
-- §S6.6 row.
--
-- 1) DROP the two retired seeds (recurring_habit + checklist; loggable was
--    never seeded in 002, so no DELETE needed for it).
-- 2) ADD required_properties + optional_properties JSON-array TEXT cols per
--    dec-0014 B′ (each behavior declares which pds it consumes).
-- 3) INSERT the 7 post-reshape behaviors (list blocked).

-- ── 1. Drop retired seeds ────────────────────────────────────────────────────
DELETE FROM behavior_types WHERE name IN ('recurring_habit', 'checklist');

-- ── 2. New columns ───────────────────────────────────────────────────────────
ALTER TABLE behavior_types ADD COLUMN required_properties TEXT NOT NULL DEFAULT '[]';
ALTER TABLE behavior_types ADD COLUMN optional_properties TEXT NOT NULL DEFAULT '[]';

-- ── 3. Insert post-reshape catalog (7 rows) ──────────────────────────────────
-- `scheduled` is already seeded by migration 002 — re-stating its row would
-- collide on the UNIQUE(name) constraint. UPDATE preserves the existing
-- `bt-scheduled` id; same for `alertable` and `countable`.
UPDATE behavior_types
   SET required_properties = '["pd-recurrence"]',
       optional_properties = '["pd-cadence","pd-start_date","pd-end_date","pd-recurs_with_parent"]'
 WHERE name = 'scheduled';

UPDATE behavior_types
   SET required_properties = '[]',
       optional_properties = '["pd-late_threshold_min","pd-early_threshold_min"]'
 WHERE name = 'alertable';

UPDATE behavior_types
   SET required_properties = '[]',
       optional_properties = '[]'
 WHERE name = 'countable';

-- The four new behaviors join the table. IDs follow `bt-<name>` convention
-- (note the dashes — TEXT column, no SQL constraint on hyphens).
INSERT INTO behavior_types (id, name, description, default_config, schema_json, ui_schema, required_properties, optional_properties, created_at) VALUES
  ('bt-completable',     'completable',     'Item carries a completion state; mark-done is the dispatch.',                  '{}', NULL, NULL, '[]',                                                                             '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-date-bounded',    'date-bounded',    'Item is gated by start / end dates; presence is the canonical signal.',        '{}', NULL, NULL, '["pd-start_date","pd-end_date"]',                                                '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-count-bounded',   'count-bounded',   'Item is gated by a target count; presence is the canonical signal.',           '{}', NULL, NULL, '["pd-count_target"]',                                                            '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-per-log-fields',  'per-log-fields',  'Item advertises a per-event capture form; carries optional tracker/habit pds.', '{}', NULL, NULL, '[]',                                                                             '["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color"]', '2026-05-16T00:00:00.000Z');
```

- [ ] **Step 5: Register migration in production runner**

Edit `src/db/migrate.ts` MIGRATIONS array — append after the 005 entry:

```typescript
  { name: '006_behaviors_reshape', asset: require('../../migrations/sqlite/migration_006_behaviors_reshape.sql') },
```

- [ ] **Step 6: Run tests to verify GREEN**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: all migration-006 tests pass; all prior S6.5 tests still pass.

- [ ] **Step 7: Commit**

```bash
git add migrations/sqlite/migration_006_behaviors_reshape.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.6: migration 006 — behaviors reshape (drop recurring_habit+checklist, add required/optional_properties, seed 7-row catalog)"
```

---

## Task 2: Migration 007 — action_logs DROP+CREATE

**Files:**
- Create: `migrations/sqlite/migration_007_action_logs_reshape.sql`
- Modify: `src/db/migrate.ts`
- Modify: `src/db/__tests__/testDbHelper.ts`
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts`

- [ ] **Step 1: Write the failing migration-007 tests**

Append at the end of `migrationRoundTrip.test.ts`:

```typescript
  describe('migration 007 — action_logs reshape', () => {
    test('action_logs has the new column shape', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(action_logs)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        [
          'actioned_at',
          'behavior',
          'created_at',
          'event_type',
          'id',
          'item_id',
          'occurrence_id',
          'payload',
          'property_def_id',
          'source',
          'user_id',
          'value_date',
          'value_json',
          'value_num',
          'value_text',
        ].sort()
      );
      expect(byName.id.type).toBe('TEXT');
      expect(byName.occurrence_id.notnull).toBe(1);
      expect(byName.event_type.notnull).toBe(1);
      // value_num is REAL per spec line 100.
      expect(byName.value_num.type).toBe('REAL');
      // behavior is nullable (lifecycle:label_assigned has no driving behavior).
      expect(byName.behavior.notnull).toBe(0);
      // property_def_id is nullable (lifecycle rows omit it).
      expect(byName.property_def_id.notnull).toBe(0);
    });

    test('event_type CHECK constraint rejects unknown values', () => {
      const db = freshMigratedDb();
      // Seed an item first so the FK is satisfied.
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7a', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id)
                 VALUES ('al-1', 'it-7a', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'status_change', 'manual', 'occ-1')`)
      ).toThrow(/CHECK/);
    });

    test('event_type accepts field_set and lifecycle', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7b', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, created_at)
               VALUES ('pd-test', 'test', 'text', '["regular"]', '["regular"]', '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, property_def_id, value_text)
                 VALUES ('al-2', 'it-7b', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'field_set', 'manual', 'occ-2', 'pd-test', 'hi')`)
      ).not.toThrow();
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, payload)
                 VALUES ('al-3', 'it-7b', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'lifecycle', 'manual', 'occ-3', '{"action":"archived"}')`)
      ).not.toThrow();
    });

    test('action_logs has the three new indexes from spec line 100', () => {
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'action_logs' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_action_logs_item_pd_actioned');
      expect(names).toContain('idx_action_logs_occurrence_pd');
      expect(names).toContain('idx_action_logs_item_actioned');
    });

    test('action_logs item_id FK cascades on items delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7c', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, payload)
               VALUES ('al-cascade', 'it-7c', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'lifecycle', 'manual', 'occ-c', '{}')`);
      db.exec(`DELETE FROM items WHERE id = 'it-7c'`);
      const n = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs WHERE item_id = 'it-7c'`).get() as { n: number }).n;
      expect(n).toBe(0);
    });
  });
```

- [ ] **Step 2: Append migration filename to testDbHelper**

Edit `src/db/__tests__/testDbHelper.ts` — append:

```typescript
  'migration_007_action_logs_reshape.sql',
```

- [ ] **Step 3: Run tests to verify FAIL**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: migration-007 tests fail with `ENOENT` on the migration file.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_007_action_logs_reshape.sql`:

```sql
-- M1-S6.6 action_logs DROP+CREATE.
-- Source: dec-0014 Resolved refinements + Amendment 2026-05-12 (event_type
-- collapsed to {field_set, lifecycle}); dec-0014 Amendment 2026-05-14
-- (payload extended to field_set rows w/ nested namespace); ADR 0019 Amendment
-- 2026-05-16 (`pd-recurrence` json_array — stored via this table's value_json);
-- M1-S6.5-prep.md §"New schema work" line 100; foundation-split spec §S6.6.
--
-- Pre-launch — no data preservation per spec line 100. DROP TABLE wipes any
-- legacy 001-shape rows.
--
-- New columns vs 001:
--   - created_at       — when the row was written (vs actioned_at = when the
--                        user did the thing). Difference signals a backfill.
--   - event_type       — enum {field_set, lifecycle} via CHECK.
--   - occurrence_id    — NOT NULL; minted per recordAction() call; correlates
--                        all rows for one user action (dec-0018 canonical
--                        event-correlation field).
--   - property_def_id  — FK to property_defs(id); nullable (lifecycle rows
--                        carry no pd). REFERENCES property_defs ON DELETE
--                        RESTRICT mirrors item_properties.
--   - value_text/num/date/json — typed value columns per dec-0014 B′. Exactly
--                        one populated per field_set row; all NULL on
--                        lifecycle.
--   - payload          — TEXT, nested namespaced JSON shape
--                        {source_details, history, <future_ns>} (2026-05-14
--                        lock). Empty = NULL. Lifecycle rows carry their
--                        action enum + per-action keys here.
-- behavior / source / source_list_id rebalanced — behavior now NULLABLE
-- because lifecycle:label_assigned carries no driving behavior; source still
-- present; source_list_id moved into payload.source_details to keep the
-- main row narrow.

DROP TABLE IF EXISTS action_logs;

CREATE TABLE action_logs (
  id              TEXT PRIMARY KEY,
  item_id         TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL,
  actioned_at     TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  event_type      TEXT NOT NULL CHECK (event_type IN ('field_set', 'lifecycle')),
  behavior        TEXT,
  source          TEXT NOT NULL,
  occurrence_id   TEXT NOT NULL,
  property_def_id TEXT REFERENCES property_defs(id) ON DELETE RESTRICT,
  value_text      TEXT,
  value_num       REAL,
  value_date      TEXT,
  value_json      TEXT,
  payload         TEXT
);

-- Indexes per spec line 100.
-- (item, pd, actioned_at) — derivation hot read ("latest value of pd-X on
-- item-Y").
CREATE INDEX idx_action_logs_item_pd_actioned ON action_logs(item_id, property_def_id, actioned_at);
-- (occurrence, pd) — engagement queries linking notifications to responses
-- via shared occurrence_id (dec-0018).
CREATE INDEX idx_action_logs_occurrence_pd ON action_logs(occurrence_id, property_def_id);
-- (item, actioned_at) — used by countByItemId + getLatestActionByItemIds.
CREATE INDEX idx_action_logs_item_actioned ON action_logs(item_id, actioned_at);
```

- [ ] **Step 5: Register migration**

Edit `src/db/migrate.ts` — append:

```typescript
  { name: '007_action_logs_reshape', asset: require('../../migrations/sqlite/migration_007_action_logs_reshape.sql') },
```

- [ ] **Step 6: Run tests to verify GREEN**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: migration-007 tests pass; all prior tests still pass. **Note:** existing tests that INSERT into the old `action_logs` shape (e.g. in `actionLogsDao` unit tests if any existed) would break here — none exist in S6.5 baseline, but if Task 6 surfaces stragglers, address them there.

- [ ] **Step 7: Commit**

```bash
git add migrations/sqlite/migration_007_action_logs_reshape.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.6: migration 007 — action_logs DROP+CREATE (event_type + occurrence_id + typed value cols + payload)"
```

---

## Task 3: Migration 008 — seed 14 regular-kind property_defs

**Files:**
- Create: `migrations/sqlite/migration_008_seed_pd_regular.sql`
- Modify: `src/db/migrate.ts`
- Modify: `src/db/__tests__/testDbHelper.ts`
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts`

- [ ] **Step 1: Write failing migration-008 tests**

Append to `migrationRoundTrip.test.ts`:

```typescript
  describe('migration 008 — seed regular-kind property_defs', () => {
    const expectedPds = [
      'pd-notes',
      'pd-checklist',
      'pd-recurs_with_parent',
      'pd-recurrence',
      'pd-cadence',
      'pd-start_date',
      'pd-end_date',
      'pd-late_threshold_min',
      'pd-early_threshold_min',
      'pd-count_target',
      'pd-tracked_properties',
      'pd-is_adhoc',
      'pd-auto_extension_rule',
      'pd-tracker_color',
    ];

    test('seeds 14 regular-kind system pds', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT id FROM property_defs WHERE is_system = 1 ORDER BY id ASC")
        .all() as Array<{ id: string }>;
      const ids = rows.map((r) => r.id);
      expect(ids.sort()).toEqual([...expectedPds].sort());
    });

    test('every seeded pd has allowed_kinds containing "regular"', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT id, allowed_kinds FROM property_defs WHERE is_system = 1")
        .all() as Array<{ id: string; allowed_kinds: string }>;
      for (const row of rows) {
        const kinds = JSON.parse(row.allowed_kinds) as string[];
        expect(kinds).toContain('regular');
      }
    });

    test('pd-recurrence is json_array type', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT type FROM property_defs WHERE id = 'pd-recurrence'")
        .get() as { type: string };
      expect(row.type).toBe('json_array');
    });

    test('pd-recurs_with_parent is number type', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT type FROM property_defs WHERE id = 'pd-recurs_with_parent'")
        .get() as { type: string };
      expect(row.type).toBe('number');
    });

    test('pd-auto_extension_rule has allowed_values {strict,user_confirm,fixed}', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT allowed_values FROM property_defs WHERE id = 'pd-auto_extension_rule'")
        .get() as { allowed_values: string };
      const vals = JSON.parse(row.allowed_values) as string[];
      expect(vals.sort()).toEqual(['fixed', 'strict', 'user_confirm']);
    });

    test('pd-bound is NOT seeded (presence of date-bounded/count-bounded in behaviors[] is canonical)', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT COUNT(*) AS n FROM property_defs WHERE id = 'pd-bound'")
        .get() as { n: number };
      expect(row.n).toBe(0);
    });

    test('pd-tap is NOT seeded in S6.6 (occurrence-only — lands S6.7 008-occurrence)', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT COUNT(*) AS n FROM property_defs WHERE id = 'pd-tap'")
        .get() as { n: number };
      expect(row.n).toBe(0);
    });
  });
```

- [ ] **Step 2: Append migration filename to testDbHelper**

```typescript
  'migration_008_seed_pd_regular.sql',
```

- [ ] **Step 3: Run tests to verify FAIL**

```bash
npm test -- migrationRoundTrip
```

Expected: migration-008 tests fail with `ENOENT`.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_008_seed_pd_regular.sql`:

```sql
-- M1-S6.6 seed 14 regular-kind system property_defs.
-- Source: M1-S6.5-prep.md line 101 (post-smoke-test scope addition row for
-- migration 008); foundation-split spec §S6.6 row.
--
-- Per occurrence-as-item reframe (ADR 0019 2026-05-14):
--   - `cardinality` column DROPPED in migration 004 — replaced by
--     allowed_kinds JSON + defaulted_active_kinds JSON.
--   - This file seeds regular-kind pds only; occurrence-only pds (pd-tap,
--     pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color)
--     seed in S6.7's 011_seed_pd_occurrence.sql (split-convention decided at
--     S6.6 plan dispatch: separate file numbered 011 to keep 008 single-purpose
--     for regular kind).
--
-- `pd-bound` DROPPED entirely (Window B story 22 review 2026-05-12) — presence
-- of date-bounded / count-bounded in items.behaviors[] is the canonical signal.
--
-- `pd-recurrence` shape per ADR 0019 Amendment 2026-05-16 — json_array of
-- RuleObj fragments. Single-rule case writes `[{rule}]`; each fragment has a
-- stable uuid id inside value_json.
--
-- `pd-auto_extension_rule` default = strict (Window B story 20 review 2026-05-12).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-notes',                 'notes',                 'text',       NULL,                                                NULL,                                            '["regular","occurrence"]', '["regular","occurrence"]', 1, '2026-05-16T00:00:00.000Z'),
  ('pd-checklist',             'checklist',             'json_array', '{"shape":"bullet"}',                                NULL,                                            '["regular","occurrence"]', '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-recurs_with_parent',    'recurs_with_parent',    'number',     '{"min":0,"max":1}',                                 NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-recurrence',            'recurrence',            'json_array', '{"shape":"array<RuleObj>","empty_means_no_recurrence":true}', NULL,                                 '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-cadence',               'cadence',               'text',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-start_date',            'start_date',            'date',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-end_date',              'end_date',              'date',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-late_threshold_min',    'late_threshold_min',    'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-early_threshold_min',   'early_threshold_min',   'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-count_target',          'count_target',          'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-tracked_properties',    'tracked_properties',    'json_array', NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-is_adhoc',              'is_adhoc',              'number',     '{"min":0,"max":1}',                                 NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-auto_extension_rule',   'auto_extension_rule',   'text',       NULL,                                                '["strict","user_confirm","fixed"]',             '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-tracker_color',         'tracker_color',         'text',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z');
```

- [ ] **Step 5: Register migration**

Edit `src/db/migrate.ts` — append:

```typescript
  { name: '008_seed_pd_regular', asset: require('../../migrations/sqlite/migration_008_seed_pd_regular.sql') },
```

- [ ] **Step 6: Run tests to verify GREEN**

```bash
npm test -- migrationRoundTrip
```

Expected: migration-008 tests pass; all prior pass.

- [ ] **Step 7: Commit**

```bash
git add migrations/sqlite/migration_008_seed_pd_regular.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.6: migration 008 — seed 14 regular-kind system property_defs"
```

---

## Task 4: Type reshape — ActionLog, BehaviorType, BehaviorName

**Files:**
- Modify: `src/types/index.ts`

This task is pure type-level; no test changes. `tsc --noEmit` is the gate.

- [ ] **Step 1: Reshape src/types/index.ts**

Replace the `BehaviorName` union, the `BehaviorType` interface, and the `ActionLog` interface. Add `EventType` literal and `ActionLogInput` shape.

In `src/types/index.ts`, replace:

```typescript
export type BehaviorName =
  | 'list'
  | 'recurring_habit'
  | 'checklist'
  | 'alertable'
  | 'scheduled'
  | 'countable';
```

with:

```typescript
// Post-S6.6 reshape catalog. `recurring_habit`, `checklist`, `loggable` dropped
// (dec-0017 lock #5 + dec-0014 R'). `list` not yet seeded — blocked on
// brainstorm-queue "List behavior — full management surface" entry; left in
// the union as a forward-compatible label so consumers (item types, picker)
// can name it even before the row exists.
export type BehaviorName =
  | 'scheduled'
  | 'completable'
  | 'list'
  | 'alertable'
  | 'countable'
  | 'date-bounded'
  | 'count-bounded'
  | 'per-log-fields';
```

Replace:

```typescript
export interface BehaviorType {
  id: ID;
  name: BehaviorName;
  description?: string | null;
  default_config: JSONObject;
  schema_json?: JSONObject;
  ui_schema?: JSONObject;
  created_at: string;
}
```

with:

```typescript
// behavior_types row — central metadata + property contract.
// `required_properties` / `optional_properties` declare which pds the
// behavior consumes (dec-0014 B′). Both arrays of property_def names.
export interface BehaviorType {
  id: ID;
  name: BehaviorName;
  description?: string | null;
  default_config: JSONObject;
  schema_json?: JSONObject;
  ui_schema?: JSONObject;
  required_properties: string[];
  optional_properties: string[];
  created_at: string;
}
```

Replace:

```typescript
// Immutable domain event.
export interface ActionLog {
  id: ID;
  item_id: ID;
  user_id: ID;
  actioned_at: string;
  behavior: BehaviorName;
  source: SourceName;
  source_list_id?: ID | null;
  note?: string | null;
  metadata?: JSONObject;
}
```

with:

```typescript
// Event type discriminator post-migration 007.
// `field_set` rows carry a property_def_id + exactly one value_* column.
// `lifecycle` rows carry payload + no value cols.
export type EventType = 'field_set' | 'lifecycle';

// Immutable domain event (action_logs row) — S6.6 shape per migration 007.
// `behavior` nullable because lifecycle:label_assigned has no driving
// behavior. `property_def_id` nullable for lifecycle rows. Exactly one of
// value_text/value_num/value_date/value_json populated on field_set rows;
// all null on lifecycle.
export interface ActionLog {
  id: ID;
  item_id: ID;
  user_id: ID;
  actioned_at: string;
  created_at: string;
  event_type: EventType;
  behavior?: BehaviorName | null;
  source: SourceName;
  occurrence_id: ID;
  property_def_id?: ID | null;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
  payload?: JSONObject | null;
}

// recordAction() input — one user action = one occurrence_id = N field rows.
// `fields` may be empty (a pure lifecycle event); writePath handles the
// distinction internally.
export interface RecordActionFieldInput {
  property_def_id: ID;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
}

export interface RecordActionInput {
  item_id: ID;
  user_id: ID;
  source: SourceName;
  behavior?: BehaviorName | null;
  actioned_at?: string;
  fields?: RecordActionFieldInput[];
  // lifecycle-only: when present, writePath emits ONE lifecycle row with this
  // payload and no field_set rows (ignores fields[]).
  lifecycle_payload?: JSONObject;
}

export interface RecordActionResult {
  occurrence_id: ID;
  log_ids: ID[];
}
```

- [ ] **Step 2: Run tsc to surface type errors**

```bash
npx tsc --noEmit
```

Expected: type errors surface in `src/db/actionLogsDao.ts` (references to removed `LogActionInput`, removed `metadata`, removed `note`, removed `source_list_id`, behavior-as-required vs nullable, etc.). These get fixed in Task 6.

Also surfaces errors in the three callsites (`Dashboard.tsx`, `ListDetail.tsx`, `nfc.ts`) and in `migration_002_seed_behavior_types.sql` consumers if any. The seed migration 002 itself is untouched; only TypeScript consumers of `BehaviorName` that referenced `'recurring_habit'` / `'checklist'` break. Note the count for handoff to Task 6 / Task 10.

- [ ] **Step 3: Commit (type reshape only — broken state intentional)**

The repo will not `tsc` clean after this commit. That's expected: the rewrite is a multi-file boundary cross, and the cleanest commit log records type shape first, then implementation flips behind it. Tasks 5-10 restore green.

```bash
git add src/types/index.ts
git commit -m "S6.6: reshape ActionLog / BehaviorType / BehaviorName types (tsc red until Task 10)"
```

---

## Task 5: itemPropertiesDao — add upsertItemProperty

**Files:**
- Modify: `src/db/itemPropertiesDao.ts`

- [ ] **Step 1: Append upsert function**

Open `src/db/itemPropertiesDao.ts`. After `listItemProperties`, append:

```typescript
export interface UpsertItemPropertyInput {
  item_id: ID;
  property_def_id: ID;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
  updated_at?: string;
}

// Upsert a single (item, pd) row. Caller passes EXACTLY ONE of the four
// value_* fields; the rest stay null in the row regardless of any default
// they carried before. Used by writePath.recordAction() to keep the
// item_properties cache in sync with action_logs field_set events.
export async function upsertItemProperty(input: UpsertItemPropertyInput): Promise<void> {
  const db = await getDatabase();
  const updated_at = input.updated_at ?? new Date().toISOString();
  const value_json =
    input.value_json === undefined || input.value_json === null
      ? null
      : JSON.stringify(input.value_json);

  await db.runAsync(
    `INSERT INTO item_properties
       (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(item_id, property_def_id) DO UPDATE SET
       value_text = excluded.value_text,
       value_num  = excluded.value_num,
       value_date = excluded.value_date,
       value_json = excluded.value_json,
       updated_at = excluded.updated_at`,
    input.item_id,
    input.property_def_id,
    input.value_text ?? null,
    input.value_num ?? null,
    input.value_date ?? null,
    value_json,
    updated_at
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/db/itemPropertiesDao.ts
git commit -m "S6.6: itemPropertiesDao — add upsertItemProperty for writePath"
```

---

## Task 6: actionLogsDao rewrite — read-only post-S6.6 (with test-DB seam)

**Files:**
- Modify: `src/db/actionLogsDao.ts`

Writes are now owned by `writePath.ts` (Task 7) — it inlines the INSERT so the DAO module stays read-only and trivially testable. `actionLogsDao` keeps read helpers + a `__setTestDb` seam so Jest can swap in the better-sqlite3 adapter for `listFieldSetRows` (called by the rebuild canary in Task 9).

- [ ] **Step 1: Replace the whole file**

Replace `src/db/actionLogsDao.ts` with:

```typescript
import type { ActionLog, BehaviorName, EventType, ID, JSONObject, JSONValue, SourceName } from '../types';
import { getDatabase } from './db';

// Post-S6.6 action_logs DAO — READ helpers only. Writes go through
// src/db/writePath.ts (recordAction), which inlines the INSERT and the
// item_properties upsert in one transaction.

interface ActionLogRow {
  id: string;
  item_id: string;
  user_id: string;
  actioned_at: string;
  created_at: string;
  event_type: string;
  behavior: string | null;
  source: string;
  occurrence_id: string;
  property_def_id: string | null;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  payload: string | null;
}

function rowToActionLog(row: ActionLogRow): ActionLog {
  return {
    id: row.id,
    item_id: row.item_id,
    user_id: row.user_id,
    actioned_at: row.actioned_at,
    created_at: row.created_at,
    event_type: row.event_type as EventType,
    behavior: row.behavior as BehaviorName | null,
    source: row.source as SourceName,
    occurrence_id: row.occurrence_id,
    property_def_id: row.property_def_id,
    value_text: row.value_text,
    value_num: row.value_num,
    value_date: row.value_date,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    payload: row.payload ? (JSON.parse(row.payload) as JSONObject) : null,
  };
}

// ── Test seam ────────────────────────────────────────────────────────────────
// Production: db handle resolves via getDatabase(). Tests: inject a
// better-sqlite3 adapter via __setTestDb() so read helpers hit the same
// in-memory DB writePath wrote to. Underscore-prefixed = test-only API.
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function db(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

// Total log count for one item — used by the QuickActionSheet stats line
// (CONTEXT.md gestures, decision 0006). The (item_id, actioned_at) index
// covers it.
export async function countByItemId(item_id: ID): Promise<number> {
  const handle = await db();
  const row = await handle.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM action_logs WHERE item_id = ?',
    item_id
  );
  return row?.n ?? 0;
}

// Latest action per item, keyed by item_id. Items with no logs are absent.
// Uses the (item_id, actioned_at) index. event_type is not filtered — the
// latest row of ANY type is returned (consumer interprets).
export async function getLatestActionByItemIds(
  item_ids: ID[]
): Promise<Map<ID, ActionLog>> {
  if (item_ids.length === 0) return new Map();
  const handle = await db();
  const placeholders = item_ids.map(() => '?').join(',');
  const rows = await handle.getAllAsync<ActionLogRow>(
    `SELECT a.* FROM action_logs a
     JOIN (
       SELECT item_id, MAX(actioned_at) AS max_at
       FROM action_logs
       WHERE item_id IN (${placeholders})
       GROUP BY item_id
     ) m ON m.item_id = a.item_id AND m.max_at = a.actioned_at`,
    ...item_ids
  );
  const out = new Map<ID, ActionLog>();
  for (const r of rows) out.set(r.item_id, rowToActionLog(r));
  return out;
}

// All field_set rows in actioned_at ASC order — used by the rebuild canary
// (replay logs into item_properties cache). NOT a hot path — fine for full
// scans at canary time.
export async function listFieldSetRows(): Promise<ActionLog[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ActionLogRow>(
    `SELECT * FROM action_logs WHERE event_type = 'field_set' ORDER BY actioned_at ASC`
  );
  return rows.map(rowToActionLog);
}
```

- [ ] **Step 2: Run tsc**

```bash
npx tsc --noEmit
```

Expected: errors in `actionLogsDao.ts` itself are gone. Errors remain only in the three callsites (Dashboard / ListDetail / nfc.ts) — these get cleared in Task 10.

- [ ] **Step 3: Commit**

```bash
git add src/db/actionLogsDao.ts
git commit -m "S6.6: actionLogsDao — read-only post-rewrite (new row shape mapper + listFieldSetRows + test seam)"
```

---

## Task 7: writePath — recordAction

**Files:**
- Create: `src/db/writePath.ts`
- Create: `src/db/__tests__/writePath.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/db/__tests__/writePath.test.ts`:

```typescript
import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb } from './testDbHelper';

// The writePath module talks to expo-sqlite via getDatabase(). For pure-Node
// tests we hand-write a thin adapter over better-sqlite3 that mirrors the
// (run|get|getAll)Async surface recordAction uses. Production runs unchanged.

import * as writePath from '../writePath';

// Inject a better-sqlite3 DB through the same getDatabase contract.
// The implementation in src/db/writePath.ts must accept this for testability —
// see Step 2.
let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  writePath.__setTestDb(adaptBetterSqliteForExpoApi(db));
  // Seed one item for the tests below.
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-w1', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
});

afterAll(() => {
  writePath.__clearTestDb();
  db.close();
});

describe('recordAction', () => {
  test('zero-field call writes zero rows (and returns no log_ids)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [],
    });
    const after = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    expect(after - before).toBe(0);
    expect(result.log_ids).toEqual([]);
    expect(result.occurrence_id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test('single text field writes one field_set row + upserts item_properties', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-notes', value_text: 'felt sluggish' }],
    });
    expect(result.log_ids).toHaveLength(1);
    const log = db
      .prepare('SELECT * FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as Record<string, unknown>;
    expect(log.event_type).toBe('field_set');
    expect(log.property_def_id).toBe('pd-notes');
    expect(log.value_text).toBe('felt sluggish');
    expect(log.occurrence_id).toBe(result.occurrence_id);

    const prop = db
      .prepare('SELECT value_text FROM item_properties WHERE item_id = ? AND property_def_id = ?')
      .get('it-w1', 'pd-notes') as { value_text: string };
    expect(prop.value_text).toBe('felt sluggish');
  });

  test('number / date / json types round-trip', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-count_target', value_num: 8 },
        { property_def_id: 'pd-start_date', value_date: '2026-06-01' },
        { property_def_id: 'pd-recurrence', value_json: [{ id: 'rule-1', freq: 'daily' }] },
      ],
    });
    expect(result.log_ids).toHaveLength(3);
    expect(new Set(result.log_ids).size).toBe(3); // distinct ids

    const numLog = db
      .prepare("SELECT value_num FROM action_logs WHERE id = ?")
      .get(result.log_ids[0]) as { value_num: number };
    expect(numLog.value_num).toBe(8);

    const dateProp = db
      .prepare("SELECT value_date FROM item_properties WHERE property_def_id = 'pd-start_date' AND item_id = 'it-w1'")
      .get() as { value_date: string };
    expect(dateProp.value_date).toBe('2026-06-01');

    const jsonProp = db
      .prepare("SELECT value_json FROM item_properties WHERE property_def_id = 'pd-recurrence' AND item_id = 'it-w1'")
      .get() as { value_json: string };
    expect(JSON.parse(jsonProp.value_json)).toEqual([{ id: 'rule-1', freq: 'daily' }]);
  });

  test('all rows in one call share one occurrence_id', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-notes', value_text: 'a' },
        { property_def_id: 'pd-cadence', value_text: 'daily' },
      ],
    });
    const occs = db
      .prepare(`SELECT DISTINCT occurrence_id FROM action_logs WHERE id IN (?, ?)`)
      .all(result.log_ids[0], result.log_ids[1]) as Array<{ occurrence_id: string }>;
    expect(occs).toHaveLength(1);
    expect(occs[0].occurrence_id).toBe(result.occurrence_id);
  });

  test('lifecycle_payload writes exactly one lifecycle row (fields ignored)', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      lifecycle_payload: { action: 'archived', reason: 'aged_out' },
      fields: [{ property_def_id: 'pd-notes', value_text: 'should be ignored' }],
    });
    expect(result.log_ids).toHaveLength(1);
    const log = db
      .prepare('SELECT event_type, payload, property_def_id, value_text FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as { event_type: string; payload: string; property_def_id: string | null; value_text: string | null };
    expect(log.event_type).toBe('lifecycle');
    expect(JSON.parse(log.payload)).toEqual({ action: 'archived', reason: 'aged_out' });
    expect(log.property_def_id).toBeNull();
    expect(log.value_text).toBeNull();
  });

  // ── Use-case-locked lifecycle payload shapes (M1-S6.5-prep.md lines 141, 147) ─
  // These tests pin three conventions the write path must round-trip cleanly.
  // No schema-level validation in S6.6 — payload is opaque TEXT; the contracts
  // are caller-respected. Tests document the expected shapes so a future
  // validator (S6.10+ capture forms) has reference assertions to lean on.

  test('cycle_skipped lifecycle payload round-trips (M1-S6.5-prep.md line 141)', async () => {
    // Skip-a-weekend lifecycle event shape (weekend S9 walk):
    //   event_type='lifecycle'
    //   payload.action='cycle_skipped'
    //   payload.reason_category ∈ {holiday, vacation, other}
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      lifecycle_payload: { action: 'cycle_skipped', reason_category: 'holiday' },
    });
    expect(result.log_ids).toHaveLength(1);
    const log = db
      .prepare('SELECT event_type, payload FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as { event_type: string; payload: string };
    expect(log.event_type).toBe('lifecycle');
    const payload = JSON.parse(log.payload) as { action: string; reason_category: string };
    expect(payload.action).toBe('cycle_skipped');
    expect(['holiday', 'vacation', 'other']).toContain(payload.reason_category);
  });

  test('lifecycle:archived is user-initiated only — no auto-archive emitter exists (M1-S6.5-prep.md line 147)', async () => {
    // Three end-states mutually exclusive: complete / archived / windowClosed.
    // Manual archive emits `lifecycle:archived`; no auto-archive lifecycle
    // rule on bound-met / completion (Window B story 20 review 2026-05-12).
    // This test enforces the invariant by absence: scan writePath.ts for any
    // internal emitter of action='archived' driven by derivation state. The
    // only path is the caller-passed lifecycle_payload branch — proven by
    // the previous "lifecycle_payload writes exactly one lifecycle row" test.
    //
    // Negative check: writePath module exports recordAction only. No
    // auto-archive helper. If a future commit adds one, this test must fail.
    const exports = Object.keys(writePath).filter((k) => !k.startsWith('__'));
    expect(exports.sort()).toEqual(['recordAction']);
  });

  test('actioned_at distinct from created_at round-trips — backfill signal (M1-S6.5-prep.md lines 148, 150)', async () => {
    // dec-0014 R' invariant: `created_at != actioned_at` = backfill signal.
    // Backfilled-marker = cycle-relative for scheduled items (line 148).
    // Backfill via actioned_at credits the cycle containing the event,
    // even if the cycle is closed (line 150). Stats refresh retroactively.
    // S6.6 write-path scope: accept past-dated actioned_at; round-trip
    // distinct from created_at. Cycle-attribution math lives in S6.8
    // derivation views — out of scope here.
    const pastActionedAt = '2026-04-01T08:00:00.000Z';
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: pastActionedAt,
      fields: [{ property_def_id: 'pd-notes', value_text: 'backfilled yesterday' }],
    });
    const log = db
      .prepare('SELECT actioned_at, created_at FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as { actioned_at: string; created_at: string };
    expect(log.actioned_at).toBe(pastActionedAt);
    // created_at is now-ish — must be strictly after actioned_at.
    expect(new Date(log.created_at).getTime()).toBeGreaterThan(new Date(pastActionedAt).getTime());
    // Mirror invariant on the item_properties cache row: updated_at uses
    // actioned_at (not now) — see recordAction implementation. This is the
    // signal a downstream cycle-window derivation will join on.
    const prop = db
      .prepare("SELECT updated_at FROM item_properties WHERE item_id = 'it-w1' AND property_def_id = 'pd-notes'")
      .get() as { updated_at: string };
    expect(prop.updated_at).toBe(pastActionedAt);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Adapter: present the same surface getDatabase() returns from expo-sqlite,
// backed by a better-sqlite3 instance. Only the methods recordAction calls
// need to be implemented.
function adaptBetterSqliteForExpoApi(better: DB): {
  runAsync: (sql: string, ...params: unknown[]) => Promise<void>;
  getFirstAsync: <T>(sql: string, ...params: unknown[]) => Promise<T | null>;
  getAllAsync: <T>(sql: string, ...params: unknown[]) => Promise<T[]>;
  withTransactionAsync: (fn: () => Promise<void>) => Promise<void>;
} {
  return {
    runAsync: async (sql, ...params) => {
      better.prepare(sql).run(...(params as never[]));
    },
    getFirstAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return (better.prepare(sql).get(...(params as never[])) as T) ?? null;
    },
    getAllAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return better.prepare(sql).all(...(params as never[])) as T[];
    },
    withTransactionAsync: async (fn) => {
      const tx = better.transaction(() => {
        // Run the async function synchronously — recordAction's body is
        // sequential awaits over the adapter's already-synchronous calls, so
        // this works for tests. Production uses expo-sqlite's real impl.
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        fn();
      });
      tx();
    },
  };
}
```

- [ ] **Step 2: Run test to verify FAIL**

```bash
npm test -- writePath
```

Expected: `Cannot find module '../writePath'`.

- [ ] **Step 3: Implement writePath**

Create `src/db/writePath.ts`:

```typescript
import type {
  RecordActionInput,
  RecordActionResult,
} from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

// ── Test seam ────────────────────────────────────────────────────────────────
// Production: writePath uses the singleton expo-sqlite DB via getDatabase().
// Tests: inject a better-sqlite3 adapter via __setTestDb() before calling.
// Underscore-prefixed = test-only API.
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function db(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

// Canonical write entry: every "I did this" action funnels through here.
//
// Contract (dec-0014 R' + storage unification 2026-05-14):
//   - One call = one occurrence_id (uuid v4).
//   - Each `fields` entry mints one action_logs row with event_type='field_set'
//     and exactly one of value_text/value_num/value_date/value_json populated.
//   - Each field_set row also upserts (item_id, property_def_id) into
//     item_properties — the cache is rebuildable from logs (rebuild canary
//     phase 1).
//   - If `lifecycle_payload` is set, writePath emits ONE lifecycle row with
//     payload set, NO field_set rows, and IGNORES the fields[] array.
//   - Empty `fields` + no `lifecycle_payload` = zero rows written.
//
// Lifecycle payload conventions (M1-S6.5-prep.md "Use-case-locked conventions"):
//   - `payload.action='cycle_skipped'` + `payload.reason_category ∈ {holiday,
//     vacation, other}` is the skip-a-weekend shape (line 141).
//   - `payload.action='archived'` is USER-INITIATED ONLY (line 147). The 3
//     end-states (complete / archived / windowClosed) are mutually exclusive;
//     bound-met / completion auto-archive collapses to view semantics
//     (`done` derivation in dec-0013), NOT to a system-emitted lifecycle row.
//     writePath has no auto-archive emitter — the only `lifecycle:archived`
//     path is a caller passing `lifecycle_payload={action:'archived',...}`.
//
// Backfill semantics (dec-0014 R'; M1-S6.5-prep.md lines 148, 150):
//   - `actioned_at` (when in user's life) and `created_at` (when DB recorded)
//     are distinct; their inequality IS the backfill signal.
//   - Caller may pass past-dated `actioned_at` for backfilled marks; the
//     cache row's `updated_at` MUST be set to `actioned_at` (not `now`) so
//     downstream cycle-window derivations (S6.8) attribute the credit to
//     the cycle containing the event, even if that cycle is already closed
//     (line 150). `created_at` is always now-ish — sourced inside recordAction.
//
// `pd-tap` injection (S6.5-prep line 109 "ALWAYS including a pd-tap row") is
// NOT implemented in S6.6 — pd-tap is occurrence-only and lands in S6.7's
// 011_seed_pd_occurrence.sql alongside the materialization handler. S6.6's
// write-path SHAPE supports the future injection without further DAO change.
//
// SQL is inlined here (not delegated to actionLogsDao / itemPropertiesDao
// helpers) so writes are a single, atomic transaction against ONE injected
// handle — keeping the test seam to one module and the production
// transaction boundary tight.
export async function recordAction(
  input: RecordActionInput
): Promise<RecordActionResult> {
  const now = new Date().toISOString();
  const actioned_at = input.actioned_at ?? now;
  const occurrence_id = newId();
  const log_ids: string[] = [];

  const handle = await db();

  await handle.withTransactionAsync(async () => {
    if (input.lifecycle_payload !== undefined) {
      // Lifecycle branch — one row, payload set, no value cols, no upsert.
      const id = newId();
      log_ids.push(id);
      await handle.runAsync(
        `INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
            source, occurrence_id, property_def_id, value_text, value_num,
            value_date, value_json, payload)
         VALUES (?, ?, ?, ?, ?, 'lifecycle', ?, ?, ?, NULL, NULL, NULL, NULL, NULL, ?)`,
        id,
        input.item_id,
        input.user_id,
        actioned_at,
        now,
        input.behavior ?? null,
        input.source,
        occurrence_id,
        JSON.stringify(input.lifecycle_payload)
      );
      return;
    }

    // field_set branch — one INSERT + one UPSERT per field.
    const fields = input.fields ?? [];
    for (const f of fields) {
      const id = newId();
      log_ids.push(id);
      const value_json =
        f.value_json === undefined || f.value_json === null
          ? null
          : JSON.stringify(f.value_json);

      await handle.runAsync(
        `INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
            source, occurrence_id, property_def_id, value_text, value_num,
            value_date, value_json, payload)
         VALUES (?, ?, ?, ?, ?, 'field_set', ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        id,
        input.item_id,
        input.user_id,
        actioned_at,
        now,
        input.behavior ?? null,
        input.source,
        occurrence_id,
        f.property_def_id,
        f.value_text ?? null,
        f.value_num ?? null,
        f.value_date ?? null,
        value_json
      );

      await handle.runAsync(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`,
        input.item_id,
        f.property_def_id,
        f.value_text ?? null,
        f.value_num ?? null,
        f.value_date ?? null,
        value_json,
        actioned_at
      );
    }
  });

  return { occurrence_id, log_ids };
}
```

The `__setTestDb` / `__clearTestDb` exports are intentionally underscore-prefixed (test-only) and accept the DB shape returned by `getDatabase`. Production code never calls them.

- [ ] **Step 4: Run tests to verify GREEN**

```bash
npm test -- writePath
```

Expected: all writePath tests pass.

- [ ] **Step 5: Verify pre-existing tests still green**

```bash
npm test
```

Expected: all suites pass.

- [ ] **Step 6: Commit**

```bash
git add src/db/writePath.ts src/db/__tests__/writePath.test.ts
git commit -m "S6.6: writePath.recordAction — uniform write path mints occurrence_id, writes field_set or lifecycle rows + upserts item_properties cache"
```

---

## Task 7a: Audit behavior_config keys — classify per_item vs immutable (M1-S6.5-prep.md line 161)

**Files:**
- Modify: `docs/superpowers/plans/2026-05-16-m1-s6-6-action-logs-rewrite.md` (this file — append audit table inline below)

This task adds NO code. It is a planning sub-step that MUST run before Task 8 so the `PD_TO_BEHAVIOR_KEY` map in `behaviorConfigCache.ts` has a justified key-by-key origin. Source: M1-S6.5-prep.md "Open at sprint dispatch" line 161 — *"Cardinality migration for existing `behavior_config` keys: which keys are PER_ITEM, which are immutable rules (most are per_item per R′; immutable shape = behavior schema declaration, not a property)."*

dec-0014 R′ posits: per_item keys move to `property_defs` + `item_properties`; immutable rules stay declared inside `behavior_types.schema_json`. The regen helper in Task 8 only surfaces per_item keys — it must not over-collect (no immutable keys leaking into the cache) and must not under-collect (every per_item key the live app sets via writePath must be re-derivable).

- [ ] **Step 1: Enumerate every `behavior_config.*` key referenced today**

Run:

```bash
git grep -nE "behavior_config\.[a-z_]+|behavior_config\[['\"][^'\"]+['\"]\]" src/ docs/
```

Build the universe of keys mentioned anywhere (code, docs, ADRs, tests). Expected sources: `dec-0013`, `dec-0014`, `dec-0016`, `dec-0017`, `docs/data-model.md`, plus any code references surviving S6.5. Capture the raw list before classifying — don't filter yet.

- [ ] **Step 2: Classify each key — per_item vs immutable rule**

For each key, decide:

- **per_item** — value varies item-to-item; user-editable; canonical storage is `property_defs` + `item_properties`. Surfaces under the matching behavior in regenerated `behavior_config`. Examples (expected): `scheduled.recurrence`, `scheduled.cadence`, `scheduled.start_date`, `scheduled.end_date`, `alertable.late_threshold_min`, `alertable.early_threshold_min`, `count-bounded.count_target`, `per-log-fields.tracked_properties`, `per-log-fields.is_adhoc`, `per-log-fields.auto_extension_rule`, `per-log-fields.tracker_color`.

- **immutable rule** — value is a property of the behavior itself; does not vary per item; lives in `behavior_types.schema_json` declaration. The regen helper IGNORES it (never writes it). Examples (expected): none in M1 catalog post-reshape, but the slot exists for keys like `countable.unit_axis` if surfaces later.

- **deferred** — key references a behavior not yet seeded (`list`) or a pd not yet landed (`pd-tap` occurrence side). Note the deferring sprint (`list` → brainstorm; pd-tap → S6.7) and exclude from the S6.6 map.

- [ ] **Step 3: Append audit table to this plan**

At the bottom of this Task 7a block (replacing the placeholder below at commit time), add a table in this shape:

```markdown
| key | classification | source(s) | S6.6 map entry? |
|---|---|---|---|
| scheduled.recurrence | per_item | dec-0014 R'; ADR 0019 Amendment 2026-05-16 | yes — pd-recurrence |
| scheduled.cadence | per_item | dec-0014 R' | yes — pd-cadence |
| scheduled.start_date | per_item | dec-0014 R' | yes — pd-start_date |
| scheduled.end_date | per_item | dec-0014 R' | yes — pd-end_date |
| alertable.late_threshold_min | per_item | dec-0014 R' | yes — pd-late_threshold_min |
| alertable.early_threshold_min | per_item | dec-0014 R' | yes — pd-early_threshold_min |
| count-bounded.count_target | per_item | dec-0014 R' | yes — pd-count_target |
| per-log-fields.tracked_properties | per_item | dec-0014 R' | yes — pd-tracked_properties |
| per-log-fields.is_adhoc | per_item | dec-0014 R' | yes — pd-is_adhoc |
| per-log-fields.auto_extension_rule | per_item | Window B story 20 review 2026-05-12 | yes — pd-auto_extension_rule |
| per-log-fields.tracker_color | per_item | dec-0014 R' | yes — pd-tracker_color |
| ... | ... | ... | ... |
```

The table is the contract Task 8's `PD_TO_BEHAVIOR_KEY` map MUST mirror — every "yes" row corresponds to exactly one map entry. Mismatches between this table and the map in `behaviorConfigCache.ts` are a planning bug; resolve here, not in code.

- [ ] **Step 4: Flag open questions to user before Task 8**

If any key resists classification (e.g. `scheduled.recurs_with_parent` — is it per_item user toggle, or immutable derived-from-membership flag?), flag inline in the table with `??` and surface to the user as a one-line question. Do NOT proceed to Task 8 until each row is `per_item` / `immutable` / `deferred`.

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/plans/2026-05-16-m1-s6-6-action-logs-rewrite.md
git commit -m "S6.6: audit behavior_config keys — classify per_item vs immutable before regen helper (M1-S6.5-prep line 161)"
```

---

## Task 8: behaviorConfigCache — regenBehaviorConfig

**Files:**
- Create: `src/db/behaviorConfigCache.ts`
- Create: `src/db/__tests__/behaviorConfigRegen.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/behaviorConfigRegen.test.ts`:

```typescript
import { freshMigratedDb } from './testDbHelper';
import * as writePath from '../writePath';
import { regenBehaviorConfig, __setTestDb as setRegenDb, __clearTestDb as clearRegenDb } from '../behaviorConfigCache';

describe('regenBehaviorConfig', () => {
  let db: ReturnType<typeof freshMigratedDb>;

  beforeAll(() => {
    db = freshMigratedDb();
    const adapter = makeAdapter(db);
    writePath.__setTestDb(adapter);
    setRegenDb(adapter);

    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-r1', 'local-user', 'p',
                     '["scheduled"]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
  });

  afterAll(() => {
    writePath.__clearTestDb();
    clearRegenDb();
    db.close();
  });

  test('pd-recurrence write surfaces in behavior_config.scheduled.recurrence', async () => {
    const rule = [{ id: 'rule-r1', freq: 'daily' }];
    await writePath.recordAction({
      item_id: 'it-r1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-recurrence', value_json: rule }],
    });
    await regenBehaviorConfig('it-r1');
    const row = db.prepare("SELECT behavior_config FROM items WHERE id = 'it-r1'").get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config.scheduled).toBeDefined();
    expect(config.scheduled.recurrence).toEqual(rule);
  });

  test('pd-count_target write surfaces in behavior_config.scheduled.count_target', async () => {
    // Behaviors are determined by items.behaviors[]; behavior_config keys
    // are written only when a known mapping (pd-* → behavior.key) exists.
    // pd-count_target maps to count-bounded.count_target.
    db.exec(`UPDATE items SET behaviors = '["scheduled","count-bounded"]' WHERE id = 'it-r1'`);
    await writePath.recordAction({
      item_id: 'it-r1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-count_target', value_num: 12 }],
    });
    await regenBehaviorConfig('it-r1');
    const row = db.prepare("SELECT behavior_config FROM items WHERE id = 'it-r1'").get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config['count-bounded']).toBeDefined();
    expect(config['count-bounded'].count_target).toBe(12);
  });
});

function makeAdapter(better: ReturnType<typeof freshMigratedDb>) {
  return {
    runAsync: async (sql: string, ...params: unknown[]) => {
      better.prepare(sql).run(...(params as never[]));
    },
    getFirstAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return (better.prepare(sql).get(...(params as never[])) as T) ?? null;
    },
    getAllAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return better.prepare(sql).all(...(params as never[])) as T[];
    },
    withTransactionAsync: async (fn: () => Promise<void>) => {
      const tx = better.transaction(() => {
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        fn();
      });
      tx();
    },
  };
}
```

- [ ] **Step 2: Run test to verify FAIL**

```bash
npm test -- behaviorConfigRegen
```

Expected: `Cannot find module '../behaviorConfigCache'`.

- [ ] **Step 3: Implement behaviorConfigCache**

Create `src/db/behaviorConfigCache.ts`:

```typescript
import type { ID, JSONObject, JSONValue } from '../types';
import { getDatabase } from './db';

// Regenerate items.behavior_config (denormalized read cache) from
// item_properties. Per dec-0014 R' (CONTEXT.md §4) behavior_config STAYS as a
// column on items but mutable behavior keys are not mutated directly — the
// canonical values live in pd-* property defs, and the column rebuilds from
// them on demand (or at boot).
//
// Mapping table is dev-controlled — adding a new behavior key requires
// editing PD_TO_BEHAVIOR_KEY below. No catalog table in M1.
//
// PROVENANCE: Every entry below traces to the per_item classification audit
// in Task 7a of this sprint's plan (M1-S6.5-prep.md line 161 carry-over).
// Immutable-rule keys (declared inside behavior_types.schema_json) are
// intentionally absent — the regen helper surfaces ONLY per_item state.

const PD_TO_BEHAVIOR_KEY: Record<string, { behavior: string; key: string }> = {
  // scheduled
  'pd-recurrence': { behavior: 'scheduled', key: 'recurrence' },
  'pd-cadence':    { behavior: 'scheduled', key: 'cadence' },
  'pd-start_date': { behavior: 'scheduled', key: 'start_date' },
  'pd-end_date':   { behavior: 'scheduled', key: 'end_date' },
  // alertable
  'pd-late_threshold_min':  { behavior: 'alertable', key: 'late_threshold_min' },
  'pd-early_threshold_min': { behavior: 'alertable', key: 'early_threshold_min' },
  // count-bounded
  'pd-count_target': { behavior: 'count-bounded', key: 'count_target' },
  // per-log-fields
  'pd-tracked_properties':  { behavior: 'per-log-fields', key: 'tracked_properties' },
  'pd-is_adhoc':            { behavior: 'per-log-fields', key: 'is_adhoc' },
  'pd-auto_extension_rule': { behavior: 'per-log-fields', key: 'auto_extension_rule' },
  'pd-tracker_color':       { behavior: 'per-log-fields', key: 'tracker_color' },
  // date-bounded — start_date / end_date may also surface as date-bounded
  // keys; resolved by which behavior is present on items.behaviors[]. See
  // resolution rule below.
};

type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function db(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

interface ItemBehaviorsRow {
  behaviors: string;
}

interface ItemPropertyRow {
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
}

function rowToTypedValue(row: ItemPropertyRow): JSONValue {
  if (row.value_text !== null) return row.value_text;
  if (row.value_num !== null) return row.value_num;
  if (row.value_date !== null) return row.value_date;
  if (row.value_json !== null) return JSON.parse(row.value_json) as JSONValue;
  return null;
}

export async function regenBehaviorConfig(item_id: ID): Promise<void> {
  const handle = await db();

  const itemRow = await handle.getFirstAsync<ItemBehaviorsRow>(
    'SELECT behaviors FROM items WHERE id = ?',
    item_id
  );
  if (!itemRow) return;
  const behaviors = new Set(JSON.parse(itemRow.behaviors) as string[]);

  const propRows = await handle.getAllAsync<ItemPropertyRow>(
    `SELECT property_def_id, value_text, value_num, value_date, value_json
       FROM item_properties WHERE item_id = ?`,
    item_id
  );

  const config: JSONObject = {};
  for (const prop of propRows) {
    const mapping = PD_TO_BEHAVIOR_KEY[prop.property_def_id];
    if (!mapping) continue;
    // Only surface the key under a behavior the item actually has.
    if (!behaviors.has(mapping.behavior)) continue;
    if (!config[mapping.behavior] || typeof config[mapping.behavior] !== 'object') {
      config[mapping.behavior] = {};
    }
    (config[mapping.behavior] as JSONObject)[mapping.key] = rowToTypedValue(prop);
  }

  await handle.runAsync(
    'UPDATE items SET behavior_config = ? WHERE id = ?',
    JSON.stringify(config),
    item_id
  );
}
```

- [ ] **Step 4: Run tests to verify GREEN**

```bash
npm test -- behaviorConfigRegen
```

Expected: both behaviorConfigRegen tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/behaviorConfigCache.ts src/db/__tests__/behaviorConfigRegen.test.ts
git commit -m "S6.6: behaviorConfigCache.regenBehaviorConfig — rebuild items.behavior_config from item_properties via dev-controlled pd→behavior-key map"
```

---

## Task 9: Rebuild canary phase 1 (field_set handler)

**Files:**
- Create: `src/db/__tests__/rebuildCanary.test.ts`

This task adds NO production code — the canary is purely a test that exercises existing modules end-to-end. It proves the dec-0014 R' write-path invariant for the field_set handler.

- [ ] **Step 1: Write the canary test**

Create `src/db/__tests__/rebuildCanary.test.ts`:

```typescript
import { freshMigratedDb } from './testDbHelper';
import * as writePath from '../writePath';
import * as actionLogsDao from '../actionLogsDao';
import { listFieldSetRows } from '../actionLogsDao';

// Rebuild canary — phase 1 (S6.6 scope: field_set handler).
//
// Invariant under test (dec-0014 R'): the item_properties cache is fully
// reconstructible from the action_logs field_set stream. Wiping the cache
// and replaying every field_set row in actioned_at order MUST produce a
// snapshot identical to what the live write path produced.
//
// Phase 2 (lifecycle:cloned 3 modes + lifecycle:label_assigned + archived)
// lands in S6.7. Phase 3 (derivation re-resolution) lands in S6.8.

describe('rebuild canary phase 1 — field_set handler', () => {
  let db: ReturnType<typeof freshMigratedDb>;

  beforeAll(() => {
    db = freshMigratedDb();
    const adapter = makeAdapter(db);
    writePath.__setTestDb(adapter);
    actionLogsDao.__setTestDb(adapter);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-c1', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
  });

  afterAll(() => {
    writePath.__clearTestDb();
    actionLogsDao.__clearTestDb();
    db.close();
  });

  test('replay field_set rows reproduces item_properties exactly', async () => {
    // Drive a sequence of writes through the canonical write path.
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-notes', value_text: 'first' }],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T11:00:00.000Z',
      fields: [
        { property_def_id: 'pd-notes', value_text: 'second (overwrites first)' },
        { property_def_id: 'pd-count_target', value_num: 5 },
      ],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T12:00:00.000Z',
      fields: [{ property_def_id: 'pd-recurrence', value_json: [{ id: 'r1', freq: 'weekly' }] }],
    });

    // Snapshot the live cache.
    const liveCache = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');

    // Wipe the cache.
    db.exec(`DELETE FROM item_properties WHERE item_id = 'it-c1'`);
    expect(
      (db.prepare('SELECT COUNT(*) AS n FROM item_properties WHERE item_id = ?').get('it-c1') as { n: number }).n
    ).toBe(0);

    // Replay field_set rows in actioned_at order. The upsert ON CONFLICT
    // resolves to the latest value because rows are applied in chronological
    // order.
    const rows = await listFieldSetRows();
    for (const row of rows) {
      if (!row.property_def_id) continue;
      db.prepare(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`
      ).run(
        row.item_id,
        row.property_def_id,
        row.value_text ?? null,
        row.value_num ?? null,
        row.value_date ?? null,
        row.value_json === null || row.value_json === undefined ? null : JSON.stringify(row.value_json),
        row.actioned_at
      );
    }

    // Compare reconstructed cache against the snapshot. Both should match
    // row-for-row, column-for-column.
    const rebuilt = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');
    expect(rebuilt).toEqual(liveCache);
  });
});

function makeAdapter(better: ReturnType<typeof freshMigratedDb>) {
  return {
    runAsync: async (sql: string, ...params: unknown[]) => {
      better.prepare(sql).run(...(params as never[]));
    },
    getFirstAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return (better.prepare(sql).get(...(params as never[])) as T) ?? null;
    },
    getAllAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return better.prepare(sql).all(...(params as never[])) as T[];
    },
    withTransactionAsync: async (fn: () => Promise<void>) => {
      const tx = better.transaction(() => {
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        fn();
      });
      tx();
    },
  };
}
```

`listFieldSetRows` is the read helper already exported by Task 6.

- [ ] **Step 2: Run test to verify GREEN**

```bash
npm test -- rebuildCanary
```

Expected: canary passes.

- [ ] **Step 3: Verify all suites still green**

```bash
npm test
```

Expected: every suite passes. The three callsite consumers (Dashboard / ListDetail / nfc.ts) are still broken at the TypeScript level; jest may still pass because no test imports them. Confirm with `npx tsc --noEmit` — expect errors limited to the three files, addressed in Task 10.

- [ ] **Step 4: Commit**

```bash
git add src/db/__tests__/rebuildCanary.test.ts
git commit -m "S6.6: rebuild canary phase 1 — replay field_set logs reproduces item_properties cache (dec-0014 R' invariant)"
```

---

## Task 10: Delete legacy bare-tap callsites

**Files:**
- Modify: `src/screens/Dashboard.tsx`
- Modify: `src/screens/ListDetail.tsx`
- Modify: `src/lib/nfc.ts`

This is the explicit start of the **dogfood gap** per spec §"Dogfood gap (CR8 conflict, accepted)". The old `logAction()` write path is removed; bare-tap user actions in the app stop functioning end-to-end. Re-wire is scheduled for S6.10+ UI sprints where the tap-to-log gesture handler + occurrence model land together.

**Approach:** for each callsite, replace the body of the call with a `console.warn` no-op AND a `// TODO(S6.10): wire to writePath.recordAction with pd-tap (occurrence)`. Keep the surrounding gesture / event-handler shell intact so the screen still renders; the user just sees no log entries appear.

The three files are likely small; read each first, find the `logAction(...)` call, and replace surgically. Do NOT delete the surrounding handler function — leaving the shell in place keeps the call graph trivially auditable when re-wire lands.

- [ ] **Step 1: Find every callsite**

```bash
git grep -n 'logAction' src/
```

Expected output (today): 3 call lines plus the (already-deleted-in-Task-6) export site.

- [ ] **Step 2: Read each file, identify the call lines**

Read `src/screens/Dashboard.tsx`, find the `logAction({ ... })` call. Replace the call with:

```typescript
// TODO(S6.10): wire to writePath.recordAction once pd-tap (occurrence-only)
// is seeded in S6.7 and the tap-to-log gesture handler lands per dec-0014
// amendment 2026-05-15. Dogfood gap per foundation-split spec §S6.6 row.
console.warn('Dashboard tap-to-log disabled during S6.6+ foundation phase — pending S6.10+ re-wire.');
```

Remove any imports of `logAction` / `LogActionInput` from the file's import block.

Repeat for `src/screens/ListDetail.tsx` and `src/lib/nfc.ts` — substitute the appropriate "ListDetail" / "NFC scan" in the warning text.

- [ ] **Step 3: Run tsc to verify clean**

```bash
npx tsc --noEmit
```

Expected: zero errors. The repo type-checks for the first time since Task 4.

- [ ] **Step 4: Run full test suite**

```bash
npm test
```

Expected: every suite passes. Migration round-trip, writePath, behaviorConfigRegen, rebuild canary, and the pre-existing S6.5 itemsLineageConstraints suite all green.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Dashboard.tsx src/screens/ListDetail.tsx src/lib/nfc.ts
git commit -m "S6.6: stub bare-tap callsites (Dashboard / ListDetail / NFC) — dogfood gap begins; re-wire deferred to S6.10+"
```

---

## Task 11: Documentation refresh

**Files:**
- Modify: `docs/data-model.md`
- Modify: `docs/sessions/M1-S6.6-prep.md`

- [ ] **Step 1: Update data-model.md**

Open `docs/data-model.md`. Find the `action_logs` DBML block and rewrite it to match migration 007's shape. Find the `behavior_types` block and update:
- DBML cols: add `required_properties TEXT NOT NULL DEFAULT '[]'`, `optional_properties TEXT NOT NULL DEFAULT '[]'`.
- Seed table (if present): list the 7 post-reshape behaviors; drop the `recurring_habit` + `checklist` rows; annotate `list` row as BLOCKED.

Find the `property_defs` blurb. Update the system-pd seed table or list to enumerate the 14 regular-kind pds seeded in S6.6, with a footnote that occurrence-only pds land in S6.7.

Re-cite dec-0014 Resolved refinements inline at the top of `§ action_logs` so the data-model points back to the ADR for the write-path invariant + storage-unification lock.

The exact DBML / Mermaid lines depend on the live file format — author edits should match existing style (predecessor used inline DBML blocks; refresh in place).

- [ ] **Step 2: Update M1-S6.6-prep.md**

Open `docs/sessions/M1-S6.6-prep.md`. Fill in the two sections deferred at sprint open:

```markdown
## Resolved decisions

- **Migration 008 split convention** (carved out at S6.6 plan dispatch per
  spec line 118): single file per kind. S6.6 ships
  `migration_008_seed_pd_regular.sql` (14 regular-kind pds). S6.7 ships
  `migration_011_seed_pd_occurrence.sql` (occurrence-only pds incl pd-tap).
  Rejected: 008a/008b split (less clear numbering for future grep).
- **DAO refactor strategy**: in-place rewrite of `actionLogsDao.ts` (read
  helpers only post-rewrite) + NEW `writePath.ts` module exporting the
  uniform `recordAction()` entry. Old `logAction()` deleted; callsites
  stubbed via Task 10 with TODO(S6.10) markers. Carried-over question from
  S6.5-prep line 159 → resolved per spec §"Alternative rejected" (dual-write
  rejected pre-launch).
- **pd-tap classification clarified** (spec line 101 vs line 69 conflict): S6.6
  builds the write-path SHAPE without enforcing the "always pd-tap" rule.
  pd-tap is seeded in S6.7's `migration_011_seed_pd_occurrence.sql` once the
  materialization handler lands. S6.6 callsites are deleted (dogfood gap);
  re-wire to writePath.recordAction with pd-tap occurs in S6.10+ UI sprints.

## Files expected to change → SHIPPED

(See git log on this sprint: 11 commits across migrations 006/007/008,
writePath.ts, behaviorConfigCache.ts, rebuild canary, callsite stubs,
data-model.md refresh.)
```

- [ ] **Step 3: Commit**

```bash
git add docs/data-model.md docs/sessions/M1-S6.6-prep.md
git commit -m "S6.6: doc updates — data-model.md DBML refresh (action_logs new shape, behaviors 7-row catalog, pd seed table) + prep doc resolved-decisions"
```

---

## Task 12: Final verification gate

**Files:** (none — verification only)

- [ ] **Step 1: tsc clean**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 2: Full jest run**

```bash
npm test
```

Expected: every suite passes — `migrationRoundTrip`, `itemsLineageConstraints`, `writePath`, `behaviorConfigRegen`, `rebuildCanary`, plus any pre-existing `src/lib/*.test.ts` units.

Capture the per-suite passing counts for the sprint wrap (count of tests added per file).

- [ ] **Step 3: Verify migrations apply cleanly on a synthetic fresh DB**

Round-trip is already covered by `migrationRoundTrip.test.ts`. The forward-only spec gate is satisfied if Step 2 passed.

- [ ] **Step 4: Verify no prior-canary regression**

S6.5 had no rebuild canary (this sprint introduces phase 1). The check reduces to: every test that passed at the start of the sprint still passes. Step 2 confirms.

- [ ] **Step 5: Sprint-wrap handoff**

The sprint is now READY for `/pm-sprint-wrap`. Do NOT invoke wrap as part of this plan — it's the user's gate. Surface to the user:

```
M1-S6.6 implementation complete.

Gate status (per spec §"Test gates per sprint"):
  ✓ Migrations 006/007/008 apply forward on clean DB (better-sqlite3 round-trip green)
  ✓ DAO surface tests pass for files touched this sprint
  ✓ Rebuild canary phase 1 green (field_set handler)
  ✓ No prior-canary regression

Dogfood gap active: bare-tap callsites stubbed (Task 10).

Ready for /pm-sprint-wrap.
```

---

## Self-review checklist (post-authoring; for the planner, not the executor)

- **Spec coverage:** every bullet in spec §S6.6 row maps to a Task above (006 → T1, 007 → T2, 008-regular → T3, types → T4, itemProperties upsert → T5, actionLogsDao rewrite → T6, recordAction → T7, behavior_config key audit → T7a, behavior_config R′ regen → T8, canary phase 1 → T9, dogfood gap → T10, data-model.md refresh → T11, sprint wrap-ready → T12). Use-case-locked conventions from M1-S6.5-prep absorbed via Amendments 2026-05-16 (below).
- **Placeholder scan:** no "TBD" / "implement later" / vague-error-handling steps. The Task 10 stub uses `console.warn` with a precise TODO sprint marker rather than ad-hoc comments.
- **Type consistency:** `recordAction` signature in Task 7 matches `RecordActionInput` in Task 4; `regenBehaviorConfig` signature matches the Task 8 test; `insertActionLogRow` parameter shape matches the rewrite in Task 6.
- **CR coverage:** CR5 (append-only) — three new migrations; CR6 (JSON in TEXT) — value_json/payload always JSON-stringified at DAO boundary; CR9 (Jest for critical logic) — recordAction, regenBehaviorConfig, rebuild canary all have unit tests; CR8 — single sprint deliverable explicit + the dogfood-gap consequence is named in Task 10.
- **Spec ambiguity flagged in header** so user reviews before executor runs Task 3 + Task 10.

---

## Amendments 2026-05-16

Five gap items from M1-S6 foundation-split design-review notes (`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design-review-notes.md` items 7, 9, 10, 12, and prep §"Open at sprint dispatch" line 161) absorbed into this plan after the original draft:

1. **Skip-a-weekend lifecycle event shape** (M1-S6.5-prep.md line 141) — Extended Task 7's writePath test suite with `cycle_skipped lifecycle payload round-trips` assertion (`payload.action='cycle_skipped'`, `payload.reason_category ∈ {holiday, vacation, other}`). No schema-level validation in S6.6 — payload is opaque TEXT; the convention is documented in `recordAction`'s contract block ("Lifecycle payload conventions") so future validators have a single reference.

2. **3 end-states mutually exclusive — no auto-archive emitter** (M1-S6.5-prep.md line 147) — Extended Task 7 with `lifecycle:archived is user-initiated only` test enforcing the invariant by absence (`writePath` module exports only `recordAction`; no auto-archive helper). Documented in `recordAction`'s contract block — the only `lifecycle:archived` path is a caller passing `lifecycle_payload`. Auto-archive collapses to view semantics (dec-0013 `done` derivation), never a system-emitted row.

3. **`created_at != actioned_at` = backfill signal** (M1-S6.5-prep.md line 148; dec-0014 R') — Extended Task 7 with `actioned_at distinct from created_at round-trips` test. Documented in `recordAction`'s contract block ("Backfill semantics"). Implementation already passes `actioned_at` (not `now`) as `item_properties.updated_at` — the cache row's `updated_at` is the signal a downstream cycle-window derivation joins on.

4. **Backfill via `actioned_at` credits cycle containing the event** (M1-S6.5-prep.md line 150) — Same test as item 3 (consolidated; covers both the round-trip and the cache-cell semantics). Cycle-attribution math lives in S6.8 derivation views — out of scope for S6.6; this plan only locks the write-path semantic that makes attribution possible.

5. **`behavior_config` key cardinality audit** (M1-S6.5-prep.md line 161) — Inserted as new **Task 7a** between recordAction (T7) and the regen helper (T8). Audit enumerates every `behavior_config.*` key, classifies as per_item / immutable / deferred, and writes the result table inline to this plan. Task 8's `PD_TO_BEHAVIOR_KEY` map must mirror the "yes" rows of the table — a `PROVENANCE` comment in `behaviorConfigCache.ts` cites the audit as origin.

No tasks renumbered. Five existing references shifted only by the insertion of Task 7a (Task 8 onwards unchanged in their step numbering; only the position in the file shifted).
