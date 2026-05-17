# M1-S6.5 Schema Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the schema foundation for the M1-S6.5 split — two production renames, two empty B′ tables (`property_defs`, `item_properties`), five new `items` lineage columns + three indexes + a CHECK constraint, plus a `better-sqlite3` Jest test rig for migration round-trip and constraint verification. No DAO write-path changes; the existing six behaviors and `action_logs` write path stay functional.

**Architecture:** Append-only migrations `004_b_prime_tables_and_renames.sql` and `005_items_lineage.sql` ride on top of the three existing migrations. Production runtime continues using `expo-sqlite`; testing escalates per spec CR9-carve-out to `better-sqlite3` as a Node-only dev-dep so Jest can apply the raw `.sql` files to an in-memory DB and assert schema / CHECK behavior. Two new DAO stubs (`propertyDefsDao`, `itemPropertiesDao`) and an `itemsDao` read-side extension prepare the surface that S6.6 will start writing to.

**Tech Stack:** TypeScript, SQLite (production: `expo-sqlite` 16.x; test: `better-sqlite3` ~11.x), Jest + `ts-jest`, raw `.sql` files in `migrations/sqlite/`.

**Source spec:** [`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`](../specs/2026-05-16-m1-s6-foundation-split-design.md)

**Source prep:** [`docs/sessions/M1-S6.5-prep.md`](../../sessions/M1-S6.5-prep.md)

**Reference ADRs:** [0014](../../decisions/0014-item-property-storage-architecture.md) (B′ + write-path invariant), [0016](../../decisions/0016-item-lineage-architecture.md) (lineage), [0019](../../decisions/0019-occurrence-as-item.md) (kind enum + `original_slot`), [0020](../../decisions/0020-ui-object-storage.md) (UI object carve-out — NOT in this sprint, S6.9).

**Out of scope for this sprint** (lands in later S6.X per spec):
- S6.6: `action_logs` DROP+CREATE, behavior catalog reseed, uniform DAO write path, `pd-*` regular-kind seeds, rebuild canary phase 1.
- S6.7: `templates` side table, materialization handler, `lifecycle:cloned` writer, occurrence-only `pd-*` seeds, rebuild canary phase 2.
- S6.8: Derivations registry + first views, rebuild canary phase 3.
- S6.9: `objects` + `object_settings` tables + resolver, lt-scope label.

---

## File Structure

**Create:**
- `migrations/sqlite/migration_004_b_prime_tables_and_renames.sql` — renames `behavior_types.schema → schema_json` and `views → app_views`; creates empty `property_defs` and `item_properties` tables.
- `migrations/sqlite/migration_005_items_lineage.sql` — adds five lineage columns + three indexes + CHECK constraint to `items`.
- `src/db/__tests__/testDbHelper.ts` — pure-Node helper that loads `.sql` files via `fs` and applies them to an in-memory `better-sqlite3` DB with `PRAGMA foreign_keys = ON`.
- `src/db/__tests__/migrationRoundTrip.test.ts` — applies all five migrations forward on a clean DB, asserts schema shape and seed-data survival.
- `src/db/__tests__/itemsLineageConstraints.test.ts` — kill-case + happy-case inserts to verify the CHECK constraint and indexes.
- `src/db/propertyDefsDao.ts` — stub CRUD (create / get-by-id / get-by-name / list).
- `src/db/itemPropertiesDao.ts` — read-only stub (get one / list by item).

**Modify:**
- `src/db/migrate.ts` — append two `MIGRATIONS` entries.
- `src/db/itemsDao.ts` — extend `ItemRow` interface and `rowToItem` mapper for the five new columns; write paths unchanged.
- `src/types/index.ts` — rename `BehaviorType.schema` field to `schema_json`; add `ItemKind`, `PropertyDef`, `ItemProperty`, `PropertyDefType` types; extend `Item` interface with the five optional lineage fields.
- `package.json` — add `better-sqlite3` and `@types/better-sqlite3` to `devDependencies`.
- `docs/data-model.md` — flip "S6.5 NEW / RENAMED" status notes for what landed this sprint to "production" (drop the inline note); update DBML for `app_views` rename, `schema_json` rename, and items lineage cols whose status flips.
- `CONTEXT.md` — append `§4` blurbs for `property_defs`, `item_properties`, and the new `items` lineage cols.

**Untouched** (deliberately — these belong to S6.6+):
- `src/db/actionLogsDao.ts`
- `src/db/labelsDao.ts`
- `src/db/membershipsDao.ts`
- `src/db/nfcTagsDao.ts`
- `migrations/sqlite/migration_001..003`
- `src/types/index.ts` — `ActionLog` interface stays on its current `metadata` shape until S6.6.

---

## Prerequisites

- Node 18+ available locally (`node --version`).
- npm available (`npm --version`).
- Working tree clean before starting (`git status` shows no unstaged changes to `src/` or `migrations/`).
- Jest currently green on baseline (`npm test` passes the two existing `src/lib/*.test.ts` suites).

---

## Task 1: Add `better-sqlite3` dev-dep + test DB helper

**Files:**
- Modify: `package.json` (devDependencies block)
- Create: `src/db/__tests__/testDbHelper.ts`
- Create: `src/db/__tests__/migrationRoundTrip.test.ts` (initial sanity-check version only — full assertions land in Tasks 2 and 3)

- [ ] **Step 1: Install `better-sqlite3` + types as dev-deps**

Run from repo root:

```bash
npm install --save-dev better-sqlite3@^11.7.0 @types/better-sqlite3@^7.6.12
```

Expected: `package.json` `devDependencies` gains both entries; `node_modules/better-sqlite3/` exists.

- [ ] **Step 2: Verify install**

Run:

```bash
node -e "const Database = require('better-sqlite3'); const db = new Database(':memory:'); db.exec('CREATE TABLE t(x INTEGER)'); console.log('ok'); db.close();"
```

Expected stdout: `ok`. If you see a node-gyp / prebuild error, that's a native-build issue with `better-sqlite3` — reinstall with `npm rebuild better-sqlite3` before continuing; do NOT swap to another SQLite binding.

- [ ] **Step 3: Write the test DB helper**

Create `src/db/__tests__/testDbHelper.ts`:

```typescript
// Pure-Node test helper for the migration round-trip + constraint tests.
// Reads .sql files from migrations/sqlite/ and applies them in order to an
// in-memory better-sqlite3 DB. NOT used by production runtime — production
// loads .sql files as Metro assets via src/db/migrate.ts.

import Database, { type Database as DB } from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations', 'sqlite');

// Filenames in apply order. Must stay in sync with src/db/migrate.ts MIGRATIONS array.
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
  'migration_005_items_lineage.sql',
];

export function openTestDb(): DB {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  return db;
}

export function applyMigrations(db: DB, files: readonly string[] = MIGRATION_FILES): void {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    db.exec(sql);
  }
}

export function freshMigratedDb(files: readonly string[] = MIGRATION_FILES): DB {
  const db = openTestDb();
  applyMigrations(db, files);
  return db;
}
```

- [ ] **Step 4: Write the initial sanity test**

Create `src/db/__tests__/migrationRoundTrip.test.ts` with one test that proves the helper works against the THREE existing migrations only (004 and 005 don't exist yet — that's deliberate; this is the failing-state precursor for the migration tasks):

```typescript
import { applyMigrations, openTestDb } from './testDbHelper';

describe('test DB helper — sanity check', () => {
  test('applies the three existing migrations against an in-memory DB', () => {
    const db = openTestDb();
    applyMigrations(db, [
      'migration_001_init.sql',
      'migration_002_seed_behavior_types.sql',
      'migration_003_seed_label_types.sql',
    ]);

    const behaviorCount = db
      .prepare('SELECT COUNT(*) AS n FROM behavior_types')
      .get() as { n: number };
    expect(behaviorCount.n).toBe(6);

    db.close();
  });
});
```

- [ ] **Step 5: Run the sanity test**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: PASS — one test, `behaviorCount.n === 6` from `migration_002_seed_behavior_types.sql` six INSERTs.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/db/__tests__/testDbHelper.ts src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.5: add better-sqlite3 dev-dep + test DB helper"
```

---

## Task 2: Migration 004 — renames + B′ tables (TDD)

**Files:**
- Create: `migrations/sqlite/migration_004_b_prime_tables_and_renames.sql`
- Modify: `src/db/migrate.ts` (append one MIGRATIONS entry)
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts` (add migration-004 assertions)

**Why this migration does multiple things in one file:** the two renames and the two new tables are all part of the same "shape" change — aligning production to the sandbox baseline (per `M1-S6.5-prep.md` 2026-05-11 Light decision) and introducing the B′ surface (per dec-0014). They commit and revert together; splitting them across files adds journaling overhead with no real isolation benefit (both apply pre-launch on the same migration run).

**SQLite version note:** `ALTER TABLE … RENAME COLUMN` requires SQLite 3.25+. expo-sqlite 16.x ships SQLite 3.45+ and better-sqlite3 11.x ships SQLite 3.45+. Safe in both runtimes.

- [ ] **Step 1: Extend the round-trip test with the migration-004 assertions (failing)**

Replace the whole body of `src/db/__tests__/migrationRoundTrip.test.ts` with:

```typescript
import { applyMigrations, freshMigratedDb, MIGRATION_FILES, openTestDb } from './testDbHelper';

describe('migration round-trip', () => {
  test('all migrations apply forward on a clean DB without error', () => {
    const db = freshMigratedDb();
    expect(() => db.exec('SELECT 1')).not.toThrow();
    db.close();
  });

  describe('migration 004 — renames + B′ tables', () => {
    test('behavior_types.schema is renamed to schema_json (column gone, new column present)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{ name: string }>;
      const names = cols.map((c) => c.name);
      expect(names).toContain('schema_json');
      expect(names).not.toContain('schema');
      db.close();
    });

    test('seeded behavior_types rows survive the rename (column data preserved)', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT id, name, schema_json FROM behavior_types WHERE name = 'list'")
        .get() as { id: string; name: string; schema_json: string | null };
      expect(row).toBeDefined();
      expect(row.id).toBe('bt-list');
      // schema column was NULL in migration_002 — preserved as NULL after rename.
      expect(row.schema_json).toBeNull();
      db.close();
    });

    test('views table is renamed to app_views (old name absent, new name present)', () => {
      const db = freshMigratedDb();
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>;
      const names = tables.map((t) => t.name);
      expect(names).toContain('app_views');
      expect(names).not.toContain('views');
      db.close();
    });

    test('property_defs table exists with expected columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        [
          'allowed_kinds',
          'allowed_values',
          'created_at',
          'defaulted_active_kinds',
          'id',
          'is_system',
          'name',
          'type',
          'validation',
        ].sort()
      );
      expect(byName.id.type).toBe('TEXT');
      expect(byName.name.notnull).toBe(1);
      expect(byName.allowed_kinds.notnull).toBe(1);
      expect(byName.allowed_kinds.dflt_value).toBe("'[]'");
      expect(byName.defaulted_active_kinds.dflt_value).toBe("'[]'");
      db.close();
    });

    test('property_defs.name has a UNIQUE constraint', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-a', 'duplicated', 'text', '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO property_defs (id, name, type, created_at)
                 VALUES ('pd-b', 'duplicated', 'text', '2026-05-16T00:00:00.000Z')`)
      ).toThrow(/UNIQUE/);
      db.close();
    });

    test('item_properties table exists with composite PK on (item_id, property_def_id)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(item_properties)`).all() as Array<{
        name: string;
        type: string;
        pk: number;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        ['item_id', 'property_def_id', 'updated_at', 'value_date', 'value_json', 'value_num', 'value_text'].sort()
      );
      // pk > 0 means part of primary key; the two PK columns will have pk in {1, 2}.
      expect(byName.item_id.pk).toBeGreaterThan(0);
      expect(byName.property_def_id.pk).toBeGreaterThan(0);
      expect(byName.value_num.pk).toBe(0);
      db.close();
    });
  });
});
```

- [ ] **Step 2: Run the test to confirm it fails the right way**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: all `migration 004 — renames + B′ tables` tests FAIL because `migration_004_b_prime_tables_and_renames.sql` does not exist yet — the first failure will be from `applyMigrations` (`ENOENT: no such file or directory`). The sanity test at the top should still PASS.

- [ ] **Step 3: Write the migration file**

Create `migrations/sqlite/migration_004_b_prime_tables_and_renames.sql`:

```sql
-- M1-S6.5 schema foundation.
-- 1) Production rename: behavior_types.schema → schema_json.
--    Aligns production with sqlite-smoke/ baseline (Snowflake-keyword-safe).
--    Source: M1-S6.5-prep.md 2026-05-11 Light decision.
-- 2) Production rename: views → app_views.
--    Same rationale.
-- 3) Create property_defs (empty). System rows seed in S6.6 / S6.7 per spec
--    (regular-kind pds in S6.6, occurrence-only pds in S6.7). See dec-0014 +
--    ADR 0019 for the cardinality → allowed_kinds reframe.
-- 4) Create item_properties (empty). Per-item value cache for ALL field_set
--    events (storage unification per dec-0014 Amendment 2026-05-14).

-- ── 1. behavior_types.schema → schema_json ───────────────────────────────────
ALTER TABLE behavior_types RENAME COLUMN schema TO schema_json;

-- ── 2. views → app_views ─────────────────────────────────────────────────────
ALTER TABLE views RENAME TO app_views;

-- ── 3. property_defs ─────────────────────────────────────────────────────────
-- allowed_kinds: JSON array of items.kind values where this pd CAN be set.
-- defaulted_active_kinds: subset where the pd auto-appears in default UI.
CREATE TABLE property_defs (
  id                      TEXT PRIMARY KEY,
  name                    TEXT NOT NULL UNIQUE,
  type                    TEXT NOT NULL,
  validation              TEXT,
  allowed_values          TEXT,
  allowed_kinds           TEXT NOT NULL DEFAULT '[]',
  defaulted_active_kinds  TEXT NOT NULL DEFAULT '[]',
  is_system               INTEGER NOT NULL DEFAULT 0,
  created_at              TEXT NOT NULL
);

-- ── 4. item_properties ───────────────────────────────────────────────────────
-- Exactly one of value_text / value_num / value_date / value_json is populated
-- per row; the type is determined by the referenced property_defs.type.
CREATE TABLE item_properties (
  item_id          TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  property_def_id  TEXT NOT NULL REFERENCES property_defs(id) ON DELETE RESTRICT,
  value_text       TEXT,
  value_num        REAL,
  value_date       TEXT,
  value_json       TEXT,
  updated_at       TEXT NOT NULL,
  PRIMARY KEY (item_id, property_def_id)
);
```

- [ ] **Step 4: Register the migration in `migrate.ts`**

Open `src/db/migrate.ts`. Replace the `MIGRATIONS` array (currently three entries) with:

```typescript
// Append-only. Never edit a migration after it has run on a device — add a new
// numbered file (002, 003, ...) and a new entry below.
const MIGRATIONS: Migration[] = [
  { name: '001_init', asset: require('../../migrations/sqlite/migration_001_init.sql') },
  { name: '002_seed_behavior_types', asset: require('../../migrations/sqlite/migration_002_seed_behavior_types.sql') },
  { name: '003_seed_label_types', asset: require('../../migrations/sqlite/migration_003_seed_label_types.sql') },
  { name: '004_b_prime_tables_and_renames', asset: require('../../migrations/sqlite/migration_004_b_prime_tables_and_renames.sql') },
];
```

- [ ] **Step 4.5: Append the migration to `MIGRATION_FILES` in the test helper**

Open `src/db/__tests__/testDbHelper.ts`. The `MIGRATION_FILES` array currently has 3 entries (per T1 review fix `3b1cf5b`). Append the new file:

```typescript
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
];
```

This keeps `freshMigratedDb()` default-argument calls (used by the new T2 round-trip assertions) accurate.

- [ ] **Step 5: Run the test to confirm it now passes**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: ALL `migration 004 — renames + B′ tables` tests PASS. The `migration 005 — items lineage` describe block has not been written yet, so total test count matches what's defined.

- [ ] **Step 6: Commit**

```bash
git add migrations/sqlite/migration_004_b_prime_tables_and_renames.sql src/db/migrate.ts src/db/__tests__/migrationRoundTrip.test.ts src/db/__tests__/testDbHelper.ts
git commit -m "S6.5: migration 004 — rename behavior_types.schema → schema_json, views → app_views; add property_defs + item_properties"
```

---

## Task 3: Migration 005 — items lineage cols + indexes + CHECK (TDD)

**Files:**
- Create: `migrations/sqlite/migration_005_items_lineage.sql`
- Create: `src/db/__tests__/itemsLineageConstraints.test.ts`
- Modify: `src/db/migrate.ts` (append one MIGRATIONS entry)
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts` (add migration-005 describe block)

**Why CHECK is OK here** (NS-5 / "constraints in code" usually prefers TypeScript validation): `(kind, original_slot)` pairing is a structural identity invariant — every occurrence row needs the slot, every regular row must not have one. The CHECK is an additional belt against bugs, not a substitute for DAO validation. Per spec line 57 + `M1-S6.5-prep.md` migration 005 row.

**No UNIQUE index** on `(origin_id, original_slot) WHERE kind='occurrence'`. That index was dropped 2026-05-16 per ADR 0019 Amendment (fragment grammar) — race-safety moves to the app-level materialization handler in S6.7. Two stacked recurrence rules legitimately produce two child rows per slot. Do NOT add it.

- [ ] **Step 1: Add the migration-005 round-trip assertions (failing)**

Append the following `describe` block inside the top-level `describe('migration round-trip', () => { ... })` in `src/db/__tests__/migrationRoundTrip.test.ts`, AFTER the migration-004 describe block:

```typescript
  describe('migration 005 — items lineage', () => {
    test('items table has the five new lineage columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(items)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));

      expect(byName.kind).toBeDefined();
      expect(byName.kind.type).toBe('TEXT');
      expect(byName.kind.notnull).toBe(1);
      expect(byName.kind.dflt_value).toBe("'regular'");

      expect(byName.cloned_from_id).toBeDefined();
      expect(byName.cloned_from_id.type).toBe('TEXT');
      expect(byName.cloned_from_id.notnull).toBe(0);

      expect(byName.origin_id).toBeDefined();
      expect(byName.origin_id.type).toBe('TEXT');
      expect(byName.origin_id.notnull).toBe(0);

      expect(byName.original_slot).toBeDefined();
      expect(byName.original_slot.type).toBe('TEXT');
      expect(byName.original_slot.notnull).toBe(0);

      expect(byName.tracking_depth).toBeDefined();
      expect(byName.tracking_depth.type).toBe('INTEGER');
      expect(byName.tracking_depth.notnull).toBe(0);

      db.close();
    });

    test('items has the three new lineage indexes', () => {
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'items' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_items_kind');
      expect(names).toContain('idx_items_kind_origin');
      expect(names).toContain('idx_items_origin_id');
      db.close();
    });

    test('pre-existing migration_001 items indexes survive', () => {
      // Sanity — nothing in 005 should drop the action_logs or memberships indexes.
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_action_logs_item_actioned');
      expect(names).toContain('idx_item_memberships_parent');
      expect(names).toContain('idx_item_memberships_child');
      db.close();
    });
  });
```

- [ ] **Step 2: Write the constraint kill-case test file (failing)**

Create `src/db/__tests__/itemsLineageConstraints.test.ts`:

```typescript
import { freshMigratedDb } from './testDbHelper';

// Each test creates its own fresh DB so a failed INSERT from one test cannot
// pollute the next. The cost is small (in-memory DB, 5 .sql files, ~10 ms).

function insertItem(
  db: ReturnType<typeof freshMigratedDb>,
  overrides: Partial<{
    id: string;
    user_id: string;
    name: string;
    kind: string;
    original_slot: string | null;
    cloned_from_id: string | null;
    origin_id: string | null;
  }> = {}
): void {
  const row = {
    id: 'item-1',
    user_id: 'local-user',
    name: 'test',
    kind: 'regular',
    original_slot: null as string | null,
    cloned_from_id: null as string | null,
    origin_id: null as string | null,
    ...overrides,
  };
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, created_at,
        kind, original_slot, cloned_from_id, origin_id)
     VALUES (?, ?, ?, '[]', '{}', 0, '2026-05-16T00:00:00.000Z', ?, ?, ?, ?)`
  ).run(
    row.id,
    row.user_id,
    row.name,
    row.kind,
    row.original_slot,
    row.cloned_from_id,
    row.origin_id
  );
}

describe('items CHECK constraint — kind / original_slot pairing', () => {
  test('regular item with NULL original_slot is accepted', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, { id: 'i-reg', kind: 'regular', original_slot: null })
    ).not.toThrow();
    db.close();
  });

  test('occurrence item with a frozen slot is accepted', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, {
        id: 'i-occ',
        kind: 'occurrence',
        original_slot: '2026-05-16T08:00:00.000Z',
      })
    ).not.toThrow();
    db.close();
  });

  test('occurrence item with NULL original_slot is rejected', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, { id: 'i-bad-occ', kind: 'occurrence', original_slot: null })
    ).toThrow(/CHECK/);
    db.close();
  });

  test('regular item with a non-null original_slot is rejected', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, {
        id: 'i-bad-reg',
        kind: 'regular',
        original_slot: '2026-05-16T08:00:00.000Z',
      })
    ).toThrow(/CHECK/);
    db.close();
  });

  test('items.kind value outside enum is rejected', () => {
    const db = freshMigratedDb();
    expect(() => insertItem(db, { id: 'i-bad-kind', kind: 'template' })).toThrow(/CHECK/);
    expect(() => insertItem(db, { id: 'i-bad-kind-2', kind: 'other' })).toThrow(/CHECK/);
    db.close();
  });

  test('items.kind defaults to "regular" when omitted at insert', () => {
    const db = freshMigratedDb();
    // Insert without specifying kind — should pick up DEFAULT 'regular'.
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
       VALUES (?, ?, ?, '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`
    ).run('i-default', 'local-user', 'no-kind-specified');

    const row = db
      .prepare('SELECT kind, original_slot FROM items WHERE id = ?')
      .get('i-default') as { kind: string; original_slot: string | null };
    expect(row.kind).toBe('regular');
    expect(row.original_slot).toBeNull();
    db.close();
  });
});
```

- [ ] **Step 3: Run both test files to confirm they fail**

Run:

```bash
npm test -- migrationRoundTrip itemsLineageConstraints
```

Expected: every `migration 005` test in `migrationRoundTrip.test.ts` FAILS (missing `migration_005_items_lineage.sql`), and every test in `itemsLineageConstraints.test.ts` FAILS for the same reason. Tasks 1 and 2 tests still PASS.

- [ ] **Step 4: Write the migration file**

Create `migrations/sqlite/migration_005_items_lineage.sql`:

```sql
-- M1-S6.5 items lineage columns.
-- Source: ADR 0019 §key_locks + dec-0016 Amendment 2026-05-14 + M1-S6.5-prep.md.
--
-- Five new columns on items:
--   - kind                  enum {regular | occurrence}, NOT NULL DEFAULT 'regular'.
--                           Replaces is_template INTEGER (Path B+C lock 2026-05-14:
--                           template intent migrates to a templates side table that
--                           lands in S6.7).
--   - cloned_from_id        FK to items.id; immediate source clone OR parent of
--                           materialized occurrence (kind disambiguates).
--   - origin_id             FK to items.id; root of lineage chain OR parent
--                           definition of materialized occurrence.
--   - original_slot         ISO 8601 datetime — frozen rule-slot at materialization
--                           time. NULL for kind='regular', NOT NULL for
--                           kind='occurrence' (enforced by CHECK below).
--   - tracking_depth        nullable integer; 1=basic, 2=detailed, etc.
--
-- Three indexes for the M1 hot read paths (dashboard kind=regular; calendar
-- kind=occurrence AND origin_id=X; lineage aggregate id=X OR origin_id=X).
--
-- CHECK: kind ∈ {regular, occurrence} AND (kind='regular' AND original_slot IS
-- NULL) OR (kind='occurrence' AND original_slot IS NOT NULL).
-- NS-5 carve-out: structural identity invariant (per spec line 57), not
-- business-rule validation.
--
-- NO UNIQUE partial index on (origin_id, original_slot) — dropped 2026-05-16
-- per ADR 0019 Amendment (fragment grammar). Race-safety moves to the app-level
-- materialization handler in S6.7.

ALTER TABLE items ADD COLUMN cloned_from_id TEXT REFERENCES items(id);
ALTER TABLE items ADD COLUMN origin_id      TEXT REFERENCES items(id);
ALTER TABLE items ADD COLUMN original_slot  TEXT;
ALTER TABLE items ADD COLUMN tracking_depth INTEGER;
ALTER TABLE items ADD COLUMN kind           TEXT NOT NULL DEFAULT 'regular'
  CHECK (
    kind IN ('regular', 'occurrence')
    AND (
         (kind = 'regular'    AND original_slot IS NULL)
      OR (kind = 'occurrence' AND original_slot IS NOT NULL)
    )
  );

CREATE INDEX idx_items_kind        ON items(kind);
CREATE INDEX idx_items_kind_origin ON items(kind, origin_id);
CREATE INDEX idx_items_origin_id   ON items(origin_id);
```

**Why `kind` is added last with the CHECK** (not first): the CHECK references `original_slot`, which must exist on the table before the constraint is evaluated. SQLite parses CHECK at insert time, but defensively adding the dependent column first keeps the file readable and avoids any version-specific ordering surprises.

- [ ] **Step 5: Register the migration**

In `src/db/migrate.ts`, replace the `MIGRATIONS` array (from Task 2) with:

```typescript
const MIGRATIONS: Migration[] = [
  { name: '001_init', asset: require('../../migrations/sqlite/migration_001_init.sql') },
  { name: '002_seed_behavior_types', asset: require('../../migrations/sqlite/migration_002_seed_behavior_types.sql') },
  { name: '003_seed_label_types', asset: require('../../migrations/sqlite/migration_003_seed_label_types.sql') },
  { name: '004_b_prime_tables_and_renames', asset: require('../../migrations/sqlite/migration_004_b_prime_tables_and_renames.sql') },
  { name: '005_items_lineage', asset: require('../../migrations/sqlite/migration_005_items_lineage.sql') },
];
```

- [ ] **Step 5.5: Append the migration to `MIGRATION_FILES` in the test helper**

Open `src/db/__tests__/testDbHelper.ts`. Append the new file (4 entries after T2; this becomes the 5th):

```typescript
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
  'migration_005_items_lineage.sql',
];
```

- [ ] **Step 6: Run both test files to confirm they now pass**

Run:

```bash
npm test -- migrationRoundTrip itemsLineageConstraints
```

Expected: every test PASSES.

- [ ] **Step 7: Run the full test suite to confirm no regressions**

Run:

```bash
npm test
```

Expected: all suites pass — the two pre-existing (`cycleCheck`, `labelAssignment`) plus the two new ones (`migrationRoundTrip`, `itemsLineageConstraints`).

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_005_items_lineage.sql src/db/migrate.ts src/db/__tests__/migrationRoundTrip.test.ts src/db/__tests__/itemsLineageConstraints.test.ts src/db/__tests__/testDbHelper.ts
git commit -m "S6.5: migration 005 — items lineage cols + indexes + kind CHECK"
```

---

## Task 4: Rename `BehaviorType.schema` → `schema_json` in TypeScript types

**Files:**
- Modify: `src/types/index.ts`

**Why this is its own micro-task:** the SQL column rename in migration 004 must be mirrored in the TypeScript surface or any future DAO code that maps `behavior_types` rows will silently read `undefined`. There is no `behaviorTypesDao.ts` yet (no consumer) so this is a pure forward-compat rename — no test required, but tsc must still pass.

- [ ] **Step 1: Confirm no current consumers read `BehaviorType.schema`**

Run:

```bash
npx tsc --noEmit
```

Expected: PASS (baseline). Then:

```bash
```

Use the Grep tool to search the repo (excluding `node_modules`, `.claude/worktrees/`, `docs/`) for `BehaviorType` and for `\.schema\b` on a `BehaviorType` value. Confirm the only mention of `BehaviorType` is the `src/types/index.ts` declaration itself.

- [ ] **Step 2: Apply the rename**

In `src/types/index.ts`, find:

```typescript
// Behavior type metadata stored centrally.
export interface BehaviorType {
  id: ID;
  name: BehaviorName;
  description?: string | null;
  default_config: JSONObject;
  schema?: JSONObject;
  ui_schema?: JSONObject;
  created_at: string;
}
```

Replace with:

```typescript
// Behavior type metadata stored centrally.
// `schema_json` mirrors the column rename in migration_004
// (was `schema` — Snowflake-keyword-collision dodge per M1-S6.5-prep.md Light decision).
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

- [ ] **Step 3: Confirm tsc still passes**

Run:

```bash
npx tsc --noEmit
```

Expected: PASS — no consumers existed.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts
git commit -m "S6.5: rename BehaviorType.schema → schema_json (mirror migration 004)"
```

---

## Task 5: Add `PropertyDef` type + `propertyDefsDao` stub

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/db/propertyDefsDao.ts`

**Scope:** stub CRUD per spec — `create`, `getById`, `getByName`, `list`. `update` and `delete` deferred (no caller yet; the seed migrations in S6.6 / S6.7 only need `create` + reads). DAO follows the existing pattern in `itemsDao.ts` and `labelsDao.ts`: row interface + `rowTo*` mapper + `getDatabase()` from `db.ts`. No unit test — stub has no logic worth verifying alone; S6.6 canary will exercise it.

- [ ] **Step 1: Add the types**

In `src/types/index.ts`, append after the existing `BehaviorType` interface:

```typescript
// dec-0019 / ADR 0019 reframe: every item is exactly one of these two.
// `template` is NOT in the enum — template intent migrates to a side table
// (lands S6.7).
export type ItemKind = 'regular' | 'occurrence';

export type PropertyDefType = 'text' | 'number' | 'date' | 'json_array';

// Global property registry. One row per named property. Behaviors reference
// these by name via behavior_types.required_properties / optional_properties.
export interface PropertyDef {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds: ItemKind[];
  defaulted_active_kinds: ItemKind[];
  is_system: boolean;
  created_at: string;
}
```

- [ ] **Step 2: Write the DAO stub**

Create `src/db/propertyDefsDao.ts`:

```typescript
// property_defs DAO — global property registry. S6.5 stub: create + reads only.
// Update/delete deferred until a caller earns the surface (no consumer in M1
// per dec-0014; system pds are seeded via migrations 008-* in S6.6/S6.7).
//
// Storage model: see CONTEXT.md §4 + dec-0014 / ADR 0019.

import type { ID, ItemKind, JSONObject, JSONValue, PropertyDef, PropertyDefType } from '../types';
import { getDatabase } from './db';

interface PropertyDefRow {
  id: string;
  name: string;
  type: string;
  validation: string | null;
  allowed_values: string | null;
  allowed_kinds: string;
  defaulted_active_kinds: string;
  is_system: number;
  created_at: string;
}

function rowToPropertyDef(row: PropertyDefRow): PropertyDef {
  return {
    id: row.id,
    name: row.name,
    type: row.type as PropertyDefType,
    validation: row.validation ? (JSON.parse(row.validation) as JSONObject) : null,
    allowed_values: row.allowed_values ? (JSON.parse(row.allowed_values) as JSONValue[]) : null,
    allowed_kinds: JSON.parse(row.allowed_kinds) as ItemKind[],
    defaulted_active_kinds: JSON.parse(row.defaulted_active_kinds) as ItemKind[],
    is_system: row.is_system === 1,
    created_at: row.created_at,
  };
}

export interface CreatePropertyDefInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
  defaulted_active_kinds?: ItemKind[];
  is_system?: boolean;
  created_at?: string;
}

export async function createPropertyDef(input: CreatePropertyDefInput): Promise<PropertyDef> {
  const db = await getDatabase();
  const created_at = input.created_at ?? new Date().toISOString();
  const allowed_kinds = input.allowed_kinds ?? [];
  const defaulted_active_kinds = input.defaulted_active_kinds ?? [];
  const is_system = input.is_system ?? false;

  await db.runAsync(
    `INSERT INTO property_defs
       (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.name,
    input.type,
    input.validation ? JSON.stringify(input.validation) : null,
    input.allowed_values ? JSON.stringify(input.allowed_values) : null,
    JSON.stringify(allowed_kinds),
    JSON.stringify(defaulted_active_kinds),
    is_system ? 1 : 0,
    created_at
  );

  return {
    id: input.id,
    name: input.name,
    type: input.type,
    validation: input.validation ?? null,
    allowed_values: input.allowed_values ?? null,
    allowed_kinds,
    defaulted_active_kinds,
    is_system,
    created_at,
  };
}

export async function getPropertyDefById(id: ID): Promise<PropertyDef | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE id = ?',
    id
  );
  return row ? rowToPropertyDef(row) : null;
}

export async function getPropertyDefByName(name: string): Promise<PropertyDef | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE name = ?',
    name
  );
  return row ? rowToPropertyDef(row) : null;
}

export interface ListPropertyDefsOptions {
  is_system?: boolean;
}

export async function listPropertyDefs(
  opts: ListPropertyDefsOptions = {}
): Promise<PropertyDef[]> {
  const db = await getDatabase();
  if (opts.is_system === undefined) {
    const rows = await db.getAllAsync<PropertyDefRow>(
      'SELECT * FROM property_defs ORDER BY name ASC'
    );
    return rows.map(rowToPropertyDef);
  }
  const rows = await db.getAllAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE is_system = ? ORDER BY name ASC',
    opts.is_system ? 1 : 0
  );
  return rows.map(rowToPropertyDef);
}
```

- [ ] **Step 3: Confirm tsc passes**

Run:

```bash
npx tsc --noEmit
```

Expected: PASS.

- [ ] **Step 4: Run the full test suite to confirm nothing regressed**

Run:

```bash
npm test
```

Expected: all four suites pass.

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/db/propertyDefsDao.ts
git commit -m "S6.5: add PropertyDef type + propertyDefsDao stub (create + reads)"
```

---

## Task 6: Add `ItemProperty` type + `itemPropertiesDao` stub (read-only)

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/db/itemPropertiesDao.ts`

**Scope:** read-only stub per spec. Writes land in S6.6 with the uniform write path (every user "I did this" action mints an `occurrence_id`, writes N `field_set` rows, upserts `item_properties`). Writing here in S6.5 with no event-log path would violate inv-001 (state without a corresponding log event). So: reads only.

- [ ] **Step 1: Add the type**

In `src/types/index.ts`, append after the `PropertyDef` interface:

```typescript
// Per-item value cache (one row per item × property_def). Derived from
// action_logs field_set events — rebuildable by replaying the log. Read-only
// surface in S6.5; writes land in S6.6 under the uniform write path.
// Exactly one of value_text / value_num / value_date / value_json is populated
// per row; which one is determined by the referenced property_def.type.
export interface ItemProperty {
  item_id: ID;
  property_def_id: ID;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
  updated_at: string;
}
```

- [ ] **Step 2: Write the DAO stub**

Create `src/db/itemPropertiesDao.ts`:

```typescript
// item_properties DAO — read-only stub in S6.5.
// Writes land in S6.6 under the uniform write path (every user action mints an
// occurrence_id, writes N field_set rows to action_logs, upserts item_properties
// per row). Writing here without the event-log path would violate dec-0014's
// write-path invariant — see inv-001 in docs/invariants.md.

import type { ID, ItemProperty, JSONValue } from '../types';
import { getDatabase } from './db';

interface ItemPropertyRow {
  item_id: string;
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  updated_at: string;
}

function rowToItemProperty(row: ItemPropertyRow): ItemProperty {
  return {
    item_id: row.item_id,
    property_def_id: row.property_def_id,
    value_text: row.value_text,
    value_num: row.value_num,
    value_date: row.value_date,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    updated_at: row.updated_at,
  };
}

export async function getItemProperty(
  item_id: ID,
  property_def_id: ID
): Promise<ItemProperty | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ItemPropertyRow>(
    'SELECT * FROM item_properties WHERE item_id = ? AND property_def_id = ?',
    item_id,
    property_def_id
  );
  return row ? rowToItemProperty(row) : null;
}

export async function listItemProperties(item_id: ID): Promise<ItemProperty[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ItemPropertyRow>(
    'SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC',
    item_id
  );
  return rows.map(rowToItemProperty);
}
```

- [ ] **Step 3: Confirm tsc + tests pass**

Run:

```bash
npx tsc --noEmit && npm test
```

Expected: tsc passes; all four Jest suites pass.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts src/db/itemPropertiesDao.ts
git commit -m "S6.5: add ItemProperty type + itemPropertiesDao read-only stub"
```

---

## Task 7: Extend `Item` type + make `itemsDao` read-aware of new columns

**Files:**
- Modify: `src/types/index.ts`
- Modify: `src/db/itemsDao.ts`

**Scope:** SELECT path only. Existing `createItem` / `updateItem` / `archiveItem` / `unarchiveItem` / `deleteItem` are NOT touched — `items.kind` defaults to `'regular'` at the SQL layer, so existing INSERTs continue to satisfy the CHECK constraint without any change. Writes for `kind='occurrence'` and the lineage cols land in S6.7 with the materialization handler.

- [ ] **Step 1: Extend the `Item` interface**

In `src/types/index.ts`, find:

```typescript
// Central item entity.
export interface Item {
  id: ID;
  user_id: ID;
  name: string;
  notes?: string | null;
  behaviors: BehaviorName[];
  behavior_config: JSONObject;
  is_archived: boolean;
  created_at: string;
}
```

Replace with:

```typescript
// Central item entity. The five lineage fields (kind, cloned_from_id,
// origin_id, original_slot, tracking_depth) are S6.5 additions per ADR 0019 /
// dec-0016. Writes for kind='occurrence' and the lineage cols land S6.7 with
// the materialization handler; S6.5 writes continue to default kind='regular'.
export interface Item {
  id: ID;
  user_id: ID;
  name: string;
  notes?: string | null;
  behaviors: BehaviorName[];
  behavior_config: JSONObject;
  is_archived: boolean;
  kind: ItemKind;
  cloned_from_id?: ID | null;
  origin_id?: ID | null;
  original_slot?: string | null;
  tracking_depth?: number | null;
  created_at: string;
}
```

- [ ] **Step 2: Extend `ItemRow` and `rowToItem` in the DAO**

In `src/db/itemsDao.ts`, find:

```typescript
interface ItemRow {
  id: string;
  user_id: string;
  name: string;
  notes: string | null;
  behaviors: string;
  behavior_config: string;
  is_archived: number;
  created_at: string;
}

function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    notes: row.notes,
    behaviors: JSON.parse(row.behaviors) as BehaviorName[],
    behavior_config: JSON.parse(row.behavior_config) as JSONObject,
    is_archived: row.is_archived === 1,
    created_at: row.created_at,
  };
}
```

Replace with:

```typescript
interface ItemRow {
  id: string;
  user_id: string;
  name: string;
  notes: string | null;
  behaviors: string;
  behavior_config: string;
  is_archived: number;
  kind: string;
  cloned_from_id: string | null;
  origin_id: string | null;
  original_slot: string | null;
  tracking_depth: number | null;
  created_at: string;
}

function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    notes: row.notes,
    behaviors: JSON.parse(row.behaviors) as BehaviorName[],
    behavior_config: JSON.parse(row.behavior_config) as JSONObject,
    is_archived: row.is_archived === 1,
    kind: row.kind as ItemKind,
    cloned_from_id: row.cloned_from_id,
    origin_id: row.origin_id,
    original_slot: row.original_slot,
    tracking_depth: row.tracking_depth,
    created_at: row.created_at,
  };
}
```

Also update the existing imports at the top of `src/db/itemsDao.ts` to include `ItemKind`. Find:

```typescript
import type { BehaviorName, ID, Item, JSONObject } from '../types';
```

Replace with:

```typescript
import type { BehaviorName, ID, Item, ItemKind, JSONObject } from '../types';
```

- [ ] **Step 3: Update `createItem`'s returned object to populate the new defaults**

Right now `createItem` returns an `Item` constructed from `input` + the inserted row's known defaults. After the type change, the returned object must include the five new fields. Find the `return` block in `createItem`:

```typescript
  return {
    id,
    user_id: input.user_id,
    name: input.name,
    notes: input.notes ?? null,
    behaviors,
    behavior_config,
    is_archived: false,
    created_at,
  };
```

Replace with:

```typescript
  return {
    id,
    user_id: input.user_id,
    name: input.name,
    notes: input.notes ?? null,
    behaviors,
    behavior_config,
    is_archived: false,
    kind: 'regular',
    cloned_from_id: null,
    origin_id: null,
    original_slot: null,
    tracking_depth: null,
    created_at,
  };
```

**Why hard-coded `'regular'` here:** `CreateItemInput` does not (yet) accept a `kind` parameter — the column DEFAULT carries the value at the SQL layer, and the in-memory return mirrors that. When S6.7 adds occurrence creation via the materialization handler, the handler will pass `kind: 'occurrence'` to a new lower-level insert path; this `createItem` surface stays regular-only.

Also update the membership join row in `membershipsDao.ts` — the SELECT in `listChildren` and `listParents` builds an `Item` from columns, and the new columns must come back too.

Find this block in `src/db/membershipsDao.ts`:

```typescript
interface ChildJoinRow {
  m_id: string;
  m_parent_id: string;
  m_child_id: string;
  m_sort_order: number;
  m_display_config: string | null;
  m_added_at: string;
  i_id: string;
  i_user_id: string;
  i_name: string;
  i_notes: string | null;
  i_behaviors: string;
  i_behavior_config: string;
  i_is_archived: number;
  i_created_at: string;
}
```

Replace with:

```typescript
interface ChildJoinRow {
  m_id: string;
  m_parent_id: string;
  m_child_id: string;
  m_sort_order: number;
  m_display_config: string | null;
  m_added_at: string;
  i_id: string;
  i_user_id: string;
  i_name: string;
  i_notes: string | null;
  i_behaviors: string;
  i_behavior_config: string;
  i_is_archived: number;
  i_kind: string;
  i_cloned_from_id: string | null;
  i_origin_id: string | null;
  i_original_slot: string | null;
  i_tracking_depth: number | null;
  i_created_at: string;
}
```

Find `joinRowToPair` and replace the `item` block:

```typescript
    item: {
      id: r.i_id,
      user_id: r.i_user_id,
      name: r.i_name,
      notes: r.i_notes,
      behaviors: JSON.parse(r.i_behaviors),
      behavior_config: JSON.parse(r.i_behavior_config) as JSONObject,
      is_archived: r.i_is_archived === 1,
      created_at: r.i_created_at,
    },
```

with:

```typescript
    item: {
      id: r.i_id,
      user_id: r.i_user_id,
      name: r.i_name,
      notes: r.i_notes,
      behaviors: JSON.parse(r.i_behaviors),
      behavior_config: JSON.parse(r.i_behavior_config) as JSONObject,
      is_archived: r.i_is_archived === 1,
      kind: r.i_kind as ItemKind,
      cloned_from_id: r.i_cloned_from_id,
      origin_id: r.i_origin_id,
      original_slot: r.i_original_slot,
      tracking_depth: r.i_tracking_depth,
      created_at: r.i_created_at,
    },
```

Update the SELECT statement in `listChildren`. Find:

```typescript
    `SELECT
       m.id AS m_id, m.parent_id AS m_parent_id, m.child_id AS m_child_id,
       m.sort_order AS m_sort_order, m.display_config AS m_display_config,
       m.added_at AS m_added_at,
       i.id AS i_id, i.user_id AS i_user_id, i.name AS i_name,
       i.notes AS i_notes, i.behaviors AS i_behaviors,
       i.behavior_config AS i_behavior_config,
       i.is_archived AS i_is_archived, i.created_at AS i_created_at
     FROM item_memberships m
     JOIN items i ON i.id = m.child_id
     WHERE m.parent_id = ? AND i.is_archived = 0
     ORDER BY m.sort_order ASC, m.added_at ASC`,
```

Replace with:

```typescript
    `SELECT
       m.id AS m_id, m.parent_id AS m_parent_id, m.child_id AS m_child_id,
       m.sort_order AS m_sort_order, m.display_config AS m_display_config,
       m.added_at AS m_added_at,
       i.id AS i_id, i.user_id AS i_user_id, i.name AS i_name,
       i.notes AS i_notes, i.behaviors AS i_behaviors,
       i.behavior_config AS i_behavior_config,
       i.is_archived AS i_is_archived,
       i.kind AS i_kind,
       i.cloned_from_id AS i_cloned_from_id,
       i.origin_id AS i_origin_id,
       i.original_slot AS i_original_slot,
       i.tracking_depth AS i_tracking_depth,
       i.created_at AS i_created_at
     FROM item_memberships m
     JOIN items i ON i.id = m.child_id
     WHERE m.parent_id = ? AND i.is_archived = 0
     ORDER BY m.sort_order ASC, m.added_at ASC`,
```

Also fix `listParents` in the same file. Find:

```typescript
  const rows = await db.getAllAsync<{
    id: string;
    user_id: string;
    name: string;
    notes: string | null;
    behaviors: string;
    behavior_config: string;
    is_archived: number;
    created_at: string;
  }>(
    `SELECT i.* FROM items i
     JOIN item_memberships m ON m.parent_id = i.id
     WHERE m.child_id = ? AND i.is_archived = 0
     ORDER BY i.name COLLATE NOCASE ASC`,
    child_id
  );
  return rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    name: r.name,
    notes: r.notes,
    behaviors: JSON.parse(r.behaviors),
    behavior_config: JSON.parse(r.behavior_config) as JSONObject,
    is_archived: r.is_archived === 1,
    created_at: r.created_at,
  }));
```

Replace with:

```typescript
  const rows = await db.getAllAsync<{
    id: string;
    user_id: string;
    name: string;
    notes: string | null;
    behaviors: string;
    behavior_config: string;
    is_archived: number;
    kind: string;
    cloned_from_id: string | null;
    origin_id: string | null;
    original_slot: string | null;
    tracking_depth: number | null;
    created_at: string;
  }>(
    `SELECT i.* FROM items i
     JOIN item_memberships m ON m.parent_id = i.id
     WHERE m.child_id = ? AND i.is_archived = 0
     ORDER BY i.name COLLATE NOCASE ASC`,
    child_id
  );
  return rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    name: r.name,
    notes: r.notes,
    behaviors: JSON.parse(r.behaviors),
    behavior_config: JSON.parse(r.behavior_config) as JSONObject,
    is_archived: r.is_archived === 1,
    kind: r.kind as ItemKind,
    cloned_from_id: r.cloned_from_id,
    origin_id: r.origin_id,
    original_slot: r.original_slot,
    tracking_depth: r.tracking_depth,
    created_at: r.created_at,
  }));
```

Update the imports at the top of `src/db/membershipsDao.ts`. Find:

```typescript
import type { ID, Item, ItemMembership, JSONObject } from '../types';
```

Replace with:

```typescript
import type { ID, Item, ItemKind, ItemMembership, JSONObject } from '../types';
```

- [ ] **Step 4: Confirm tsc passes**

Run:

```bash
npx tsc --noEmit
```

Expected: PASS — every place that constructs an `Item` now populates the five new fields.

- [ ] **Step 5: Run the full test suite**

Run:

```bash
npm test
```

Expected: all four suites pass. `cycleCheck.test.ts` and `labelAssignment.test.ts` don't touch the new fields, so they continue to pass unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/types/index.ts src/db/itemsDao.ts src/db/membershipsDao.ts
git commit -m "S6.5: extend Item type + itemsDao/membershipsDao read-aware of lineage cols"
```

---

## Task 8: Doc updates — `data-model.md` + `CONTEXT.md`

**Files:**
- Modify: `docs/data-model.md`
- Modify: `CONTEXT.md`

**Scope:** flip the `S6.5 NEW` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` status notes in `data-model.md` for the things that landed this sprint to production (drop the inline note). Status notes for things that land in S6.6+ (templates, action_logs reshape, behavior_types.required_properties/optional_properties, etc.) stay.

Per CR1, `CONTEXT.md` §4 should mention the new tables and the new lineage cols at a one-paragraph level. The detailed shape is already in `data-model.md`; `CONTEXT.md` should only acquire a brief addendum.

The status-note convention is documented in `docs/data-model.md` lines 56-64; re-read it before editing if unsure.

- [ ] **Step 1: `docs/data-model.md` — the `items` table**

Currently includes status notes like `note: 'S6.5 NEW (T2 lineage): immediate source clone. ...'`. For the five lineage cols + the three new indexes, drop the `S6.5 NEW` prefix; keep the rest of the note (the substantive rationale). Example:

Before:

```dbml
  cloned_from_id text [ref: > items.id, note: 'S6.5 NEW (T2 lineage): immediate source clone. System-set at clone time; user never edits. Direct column not property — FK semantics + hot read path per dec-0014. DUAL-PURPOSE per ADR 0019: also references parent on materialized occurrence rows (kind disambiguates).']
```

After:

```dbml
  cloned_from_id text [ref: > items.id, note: 'T2 lineage: immediate source clone. System-set at clone time; user never edits. Direct column not property — FK semantics + hot read path per dec-0014. DUAL-PURPOSE per ADR 0019: also references parent on materialized occurrence rows (kind disambiguates).']
```

Apply the same `S6.5 NEW … → …` strip-the-prefix edit to `origin_id`, `kind`, `original_slot`, `tracking_depth`, and the three indexes (`idx_items_kind`, `idx_items_kind_origin`, `idx_items_origin_id`).

For the `behavior_config` field, change the status note from `S6.5 SCOPE NARROWED` to `SCOPE NARROWED` (drop only the `S6.5` prefix — the narrowing applied this sprint; the column is now production-current). Actually — the scope-narrowing is a documentation note about future intent (canonical values still need to migrate). Until S6.6 lands the move to `pd-*` writes, the narrowing is *aspirational*. Keep the status note as-is for this sprint; flip in S6.6 when it's actually true.

- [ ] **Step 2: `docs/data-model.md` — `behavior_types`**

Before:

```dbml
  schema text [note: 'JSON Schema for behavior_config validation']
```

After:

```dbml
  schema_json text [note: 'JSON Schema for behavior_config validation. Column renamed from `schema` in migration 004 to dodge Snowflake reserved-word collision in the cloud port.']
```

The `required_properties` and `optional_properties` notes keep `S6.5 NEW` — they don't ship until migration 006 in S6.6.

- [ ] **Step 3: `docs/data-model.md` — `app_views` table rename**

Find the `Table views { ... }` block (around line 298). Rename to `Table app_views { ... }`. Update any in-file references to it (Mermaid section + walked example, if applicable).

- [ ] **Step 4: `docs/data-model.md` — `property_defs` and `item_properties` tables**

For both table blocks, strip the `S6.5 NEW:` prefix from each column's note (the table itself is now production). Keep the substantive notes about the column's role.

The cross-reference notes that mention `S6.5 NEW` from `action_logs` (e.g. `property_def_id` on `action_logs`) stay — `action_logs` itself doesn't get the new shape until S6.6.

- [ ] **Step 5: `docs/data-model.md` — Mermaid diagram**

Find the `items |o..o{ object_settings ...` line (kept — S6.9). The `items |o--o| templates : "promoted_to_template (S6.5 NEW, ADR 0019)"` line keeps its `S6.5 NEW` annotation — templates table lands S6.7. The `items ||--o{ items : "origin_id / cloned_from_id (clone-of AND occurrence-of, kind disambiguates, ADR 0019)"` line drops the `(S6.5 NEW…)` cue if any.

Also: the `property_defs ||--o{ item_properties : "property_def_id"` and `items ||--o{ item_properties : "item_id"` Mermaid edges are now production. The `property_defs ||--o{ action_logs : "property_def_id (field_set events; payload allowed per dec-0014 Amendment 2026-05-14)"` edge stays as-is — the FK on `action_logs.property_def_id` doesn't exist until migration 007 lands in S6.6.

- [ ] **Step 6: `docs/data-model.md` — diagram-reading bullets**

Lines 38-44 currently say things like "The `property_defs → action_logs` edge is S6.5 NEW: required for `event_type='field_set'` rows, NULL for lifecycle events (per dec-0014 Amendment 2026-05-12)." Keep this as-is — it describes the post-S6.6 state, not what S6.5 ships.

The lines describing `items → items` lineage edge (`origin_id` / `cloned_from_id` dual-purpose) — strip any `S6.5 NEW` cue. The edge is now real.

- [ ] **Step 7: `CONTEXT.md` §4 — add property_defs blurb**

Find the section heading just after the `### The \`nfc_tags\` row` blurb (or the end of §4 — look for where new sub-headers naturally fit). Insert a new sub-section:

```markdown
### The `property_defs` row

**Global property registry** (S6.5 NEW per dec-0014 B′). Named typed values that behaviors reference by `name` (via `behavior_types.required_properties` / `optional_properties` once S6.6 lands the column reseed). Per dec-0019 / ADR 0019 reframe, `cardinality` was dropped — `allowed_kinds` JSON now declares which `items.kind` values can carry the property; `defaulted_active_kinds` is the subset that auto-appears in the default UI. The same `pd-` def is reusable across kinds (e.g. `pd-notes` lives on both `regular` and `occurrence` items — NS-1 win).

Seeded system pds land across S6.6 (regular-kind: `pd-notes`, `pd-checklist`, `pd-recurrence`, `pd-cadence`, …) and S6.7 (occurrence-only: `pd-tap`, `pd-scheduled_at`, `pd-actioned_at`, `pd-aura`, `pd-severity`, …). S6.5 ships the table empty.

### The `item_properties` row

**Per-item value cache** (S6.5 NEW per dec-0014 B′). One row per (item × property_def). Exactly one of `value_text` / `value_num` / `value_date` / `value_json` is populated; the type is determined by the referenced `property_defs.type`. Derived from `action_logs` `field_set` events — rebuildable by dropping the cache and replaying the log (the dec-0014 write-path invariant). S6.5 ships the table empty; S6.6's uniform write path will upsert into it on every `field_set` event.

### Items lineage columns

The five S6.5 additions on `items`:

- `kind` — enum `regular` | `occurrence`, NOT NULL DEFAULT `regular`. Replaces the dropped `is_template` flag (template intent migrates to a side table in S6.7).
- `cloned_from_id` — FK to `items.id`. Immediate source clone OR parent of a materialized occurrence (kind disambiguates).
- `origin_id` — FK to `items.id`. Root of the lineage chain OR parent definition of a materialized occurrence.
- `original_slot` — ISO 8601 datetime, frozen rule-slot at materialization. NULL for `kind=regular`, NOT NULL for `kind=occurrence` (CHECK constraint enforces the pairing).
- `tracking_depth` — nullable integer; 1=basic, 2=detailed, etc.

Three new indexes: `idx_items_kind` (dashboard hot read), `idx_items_kind_origin` (calendar children of a parent), `idx_items_origin_id` (lineage aggregate).

No UNIQUE partial index on `(origin_id, original_slot)` — race-safety lives in the materialization handler (lands S6.7) per ADR 0019 Amendment 2026-05-16 (fragment grammar lock).
```

- [ ] **Step 8: Verify the doc edits**

Open both files in a markdown previewer (or `gh markdown` if available) to confirm the Mermaid diagram still renders. The diagram is sensitive to syntax — a stray hyphen or quote in a label can break the entire render.

Run:

```bash
git diff --stat docs/data-model.md CONTEXT.md
```

Expected: both files show modifications; no other files in the diff.

- [ ] **Step 9: Commit**

```bash
git add docs/data-model.md CONTEXT.md
git commit -m "S6.5: doc updates — data-model.md status-note flip + CONTEXT.md §4 blurbs"
```

---

## Post-sprint checklist (run before wrap)

These do NOT introduce new code; they verify the sprint is shippable.

- [ ] `npm test` — all four suites pass (`cycleCheck`, `labelAssignment`, `migrationRoundTrip`, `itemsLineageConstraints`).
- [ ] `npx tsc --noEmit` — no type errors.
- [ ] `git log --oneline | head -10` — eight new commits with `S6.5:` prefix.
- [ ] `git status` — clean working tree.
- [ ] Smoke: run the app once on dev-client (`npx expo start --dev-client`) — create one item, archive it, verify the dashboard still renders. The five new columns surface as `null` / `'regular'` defaults; no UI work in this sprint, so visual changes should be zero.
- [ ] If the smoke fails with `expo-sqlite` raising a CHECK violation on a pre-existing item, that means an existing row in your local dev DB has a `kind` value the constraint rejects — the column DEFAULT only applies to INSERTs, not to existing rows during `ALTER TABLE ADD COLUMN`. Inspect with `expo-sqlite` `db.getAllAsync('SELECT id, kind, original_slot FROM items WHERE kind != \'regular\' OR original_slot IS NOT NULL')`. Expected count: 0 (all pre-S6.5 rows are kind='regular' by default, original_slot=NULL by default — CHECK passes). If somehow non-zero, that's a data issue not a migration bug.

Wrap the sprint via `/pm-sprint-wrap`. Next sprint plan = S6.6 (action_logs rewrite + DAO uniform write path) — invoke `superpowers:writing-plans` after this sprint closes.
