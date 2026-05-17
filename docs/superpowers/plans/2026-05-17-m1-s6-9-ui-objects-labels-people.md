# M1-S6.9 — UI Objects + Label Additions + People Primitive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land four migrations (`009` lt-scope label, `012` objects+object_settings, `013` people+item_people, `014` pd-complete seed) plus DAOs (`peopleDao`, `itemPeopleDao`, `objectsDao`, `objectSettingsDao`) and a `uiSettingsResolver` so the S6.10+ UI sprints have a stable data layer for visibility scope, per-(surface × item) UI overrides, and stable identity for humans referenced by items. No user-facing screens this sprint — data + DAO surfaces only.

**Architecture:** All four migrations append-only per CR5. The `people` + `item_people` primitive (dec-0022) replaces the prior label-string workaround for "who is this item about / who performs it" with a first-class identity table + 6-role enum (2 axes: permission `{owner, editor, logger, viewer}` + semantic `{subject, actor}`). UI object storage (dec-0020) lands `objects` + `object_settings` as direct-mutation tables — explicit NS-4 carve-out per `inv-001`. `object_settings.item_id` + `object_settings.object_id` are both NULL-able and carry scope; `ON DELETE CASCADE` on both FKs fires on hard-delete only (soft-delete via `is_archived=1` preserves overrides). `lt-scope` label seeds the dec-0016 T4 visibility cascade. `pd-complete` seed unblocks the test-helper `seedPdComplete` carry-over from S6.8 and grounds the `done` derivation's `value_text === 'true' || value_num === 1` dual-read. DAOs follow the `templatesDao` test-seam pattern (`__setTestDb` injection). The resolver is a pure walker keyed by a hardcoded `PRECEDENCE: Record<settingKey, ResolveSource[]>` const — parallel to `src/lib/labelAssignment.ts`. Tests run against `better-sqlite3` in-memory per CR9 using the existing `testDbHelper.ts` (`freshMigratedDb`, `betterSqliteAsExpoApiAdapter`).

**Tech Stack:** TypeScript · `expo-sqlite` (production runtime) · `better-sqlite3` (test seam) · Jest. No React Native UI work in this sprint.

**North-star check (from sketch):**
- NS-1 reuse — 1× `object_settings` for all UI overrides; 1× `item_people` covers 6 roles. ✓
- NS-2 earn complexity — people trigger certain (dec-0022); UI override keys bounded (~10–30). ✓
- NS-3 user mental model — no user-facing surface this sprint. Neutral.
- NS-4 state from events — `objects` / `object_settings` direct-mutation per dec-0020 + `inv-001` carve-out. Documented carve-out, not violation.
- NS-5 constraints in code — `item_people.role CHECK` accepted as enum guard (foreign-key-style) per dec-0016 `items.kind` precedent. ✓

**Critical rules to honor:**
- **CR5** migrations append-only. Once `009 / 012 / 013 / 014` register in `migrate.ts`, never edit them; add new numbered files.
- **CR6** JSON in SQLite = `TEXT` columns. `JSON.stringify` on write, `JSON.parse` on read — at the DAO boundary.
- **CR9** tests for critical logic. DAO + resolver get Jest pure-logic + better-sqlite3 in-memory tests; no UI/component tests.
- **CR14** UI artifacts (surfaces, modes, arrangements) are `objects`, not `items`. `objects` + `object_settings` are NOT event-sourced.
- **Announce-first** for `docs/data-model.md` (Task 11): show proposed diff in chat, wait for confirmation, then write.

---

## File Structure

**Create:**

- `migrations/sqlite/migration_009_lt_scope_label.sql` — Task 1
- `migrations/sqlite/migration_012_ui_objects.sql` — Task 2
- `migrations/sqlite/migration_013_people.sql` — Task 3
- `migrations/sqlite/migration_014_seed_pd_complete.sql` — Task 4
- `src/db/peopleDao.ts` — Task 6
- `src/db/itemPeopleDao.ts` — Task 7
- `src/db/objectsDao.ts` — Task 8
- `src/db/objectSettingsDao.ts` — Task 9
- `src/lib/uiSettingsResolver.ts` — Task 10
- `src/db/__tests__/migration_009.test.ts` — Task 1
- `src/db/__tests__/migration_012.test.ts` — Task 2
- `src/db/__tests__/migration_013.test.ts` — Task 3
- `src/db/__tests__/migration_014.test.ts` — Task 4
- `src/db/__tests__/peopleDao.test.ts` — Task 6
- `src/db/__tests__/itemPeopleDao.test.ts` — Task 7
- `src/db/__tests__/objectsDao.test.ts` — Task 8
- `src/db/__tests__/objectSettingsDao.test.ts` — Task 9
- `src/lib/__tests__/uiSettingsResolver.test.ts` — Task 10

**Modify:**

- `src/db/migrate.ts` — register migrations 009 / 012 / 013 / 014 in `MIGRATIONS` array (Tasks 1–4)
- `src/db/__tests__/testDbHelper.ts` — append the same filenames to `MIGRATION_FILES` (Tasks 1–4)
- `src/types/index.ts` — add `Person`, `ItemPerson`, `RoleName`, `ObjectRow`, `ObjectSetting`, `ScopeLabelId` (Task 5)
- `src/derivations/__tests__/done.test.ts` — drop local `seedPdComplete` helper + `beforeEach` call (Task 4; migration_014 covers it)
- `docs/data-model.md` — add 4 entity blurbs + ER + DBML updates (Task 11, announce-first)

**Migration numbering rationale:** existing `migration_010_templates.sql` and `migration_011_action_logs_idempotency_index.sql` already shipped to user's dev device. Migration tracking in `_migrations` is by `name`, so out-of-order numerical addition is safe — the runner will skip already-applied names and apply only the new ones. New numbering: `009` (was reserved per `migration_010` comment), `012`, `013`, `014`. Place new entries in `MIGRATIONS` array at the numerically-sorted positions so future readers find them where they expect.

---

## Task 1: migration_009 — seed `lt-scope` label_type + scope labels

**Files:**
- Create: `migrations/sqlite/migration_009_lt_scope_label.sql`
- Create: `src/db/__tests__/migration_009.test.ts`
- Modify: `src/db/migrate.ts` (register migration after `008b`)
- Modify: `src/db/__tests__/testDbHelper.ts` (append filename to `MIGRATION_FILES` between `008b` and `010`)

**Context:** dec-0016 T4 walk locked scope-label cascade as the visibility-filter mechanism (`internal` / `external` member-add default). `migration_001_init.sql:74–105` defines `label_types`, `labels`, `label_assignments`. Mirror `migration_003_seed_label_types.sql` shape — same column order, same `'2026-05-17T00:00:00.000Z'` ISO timestamp constant.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/migration_009.test.ts`:

```ts
import { freshMigratedDb } from './testDbHelper';

describe('migration_009_lt_scope_label', () => {
  test('seeds the lt-scope label_type with the expected metadata', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT * FROM label_types WHERE id = ?')
      .get('lt-scope') as
      | {
          id: string;
          name: string;
          allows_multiple: number;
          applies_to: string;
          display_context: string;
          is_system: number;
        }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.name).toBe('scope');
    expect(row!.allows_multiple).toBe(0);
    expect(JSON.parse(row!.applies_to)).toEqual(['item']);
    expect(JSON.parse(row!.display_context)).toEqual(['filter_bar']);
    expect(row!.is_system).toBe(1);
    db.close();
  });

  test('seeds label-scope-internal + label-scope-external labels under lt-scope', () => {
    const db = freshMigratedDb();
    const rows = db
      .prepare('SELECT id, label_type_id, name, sort_order FROM labels WHERE label_type_id = ? ORDER BY sort_order ASC')
      .all('lt-scope') as Array<{ id: string; name: string; sort_order: number }>;
    expect(rows).toEqual([
      { id: 'label-scope-internal', name: 'Internal', sort_order: 0 },
      { id: 'label-scope-external', name: 'External', sort_order: 1 },
    ]);
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/migration_009.test.ts`
Expected: FAIL — `applyMigrations` throws "ENOENT: no such file" for `migration_009_lt_scope_label.sql` (file not yet created).

- [ ] **Step 3: Create the migration file**

Create `migrations/sqlite/migration_009_lt_scope_label.sql`:

```sql
-- M1-S6.9 — seed lt-scope label_type + internal/external labels.
-- dec-0016 T4 walk: behavior_config.list.child_visibility drives a "scope"
-- label_axis default at member-add (internal = default; external = opt-in).
-- Views filter via label_assignments JOIN, NOT by reading child_visibility
-- directly. Mirrors migration_003_seed_label_types.sql shape.

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at) VALUES
  ('lt-scope', 'local-user', 'scope', 0, '["item"]', '["filter_bar"]', 1, '2026-05-17T00:00:00.000Z');

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at) VALUES
  ('label-scope-internal', 'local-user', 'lt-scope', 'Internal', NULL, NULL, 0, '2026-05-17T00:00:00.000Z'),
  ('label-scope-external', 'local-user', 'lt-scope', 'External', NULL, NULL, 1, '2026-05-17T00:00:00.000Z');
```

- [ ] **Step 4: Register migration in `migrate.ts`**

Edit `src/db/migrate.ts` `MIGRATIONS` array — insert `009_lt_scope_label` between `008b_seed_pd_occurrence` and `010_templates`:

```ts
const MIGRATIONS: Migration[] = [
  { name: '001_init', asset: require('../../migrations/sqlite/migration_001_init.sql') },
  { name: '002_seed_behavior_types', asset: require('../../migrations/sqlite/migration_002_seed_behavior_types.sql') },
  { name: '003_seed_label_types', asset: require('../../migrations/sqlite/migration_003_seed_label_types.sql') },
  { name: '004_b_prime_tables_and_renames', asset: require('../../migrations/sqlite/migration_004_b_prime_tables_and_renames.sql') },
  { name: '005_items_lineage', asset: require('../../migrations/sqlite/migration_005_items_lineage.sql') },
  { name: '006_behaviors_reshape', asset: require('../../migrations/sqlite/migration_006_behaviors_reshape.sql') },
  { name: '007_action_logs_reshape', asset: require('../../migrations/sqlite/migration_007_action_logs_reshape.sql') },
  { name: '008_seed_pd_regular', asset: require('../../migrations/sqlite/migration_008_seed_pd_regular.sql') },
  { name: '008b_seed_pd_occurrence', asset: require('../../migrations/sqlite/migration_008b_seed_pd_occurrence.sql') },
  { name: '009_lt_scope_label', asset: require('../../migrations/sqlite/migration_009_lt_scope_label.sql') },
  { name: '010_templates', asset: require('../../migrations/sqlite/migration_010_templates.sql') },
  { name: '011_action_logs_idempotency_index', asset: require('../../migrations/sqlite/migration_011_action_logs_idempotency_index.sql') },
];
```

- [ ] **Step 5: Register migration in `testDbHelper.ts`**

Edit `src/db/__tests__/testDbHelper.ts` `MIGRATION_FILES` array — insert `migration_009_lt_scope_label.sql` between `008b` and `010`:

```ts
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
  'migration_005_items_lineage.sql',
  'migration_006_behaviors_reshape.sql',
  'migration_007_action_logs_reshape.sql',
  'migration_008_seed_pd_regular.sql',
  'migration_008b_seed_pd_occurrence.sql',
  'migration_009_lt_scope_label.sql',
  'migration_010_templates.sql',
  'migration_011_action_logs_idempotency_index.sql',
];
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx jest src/db/__tests__/migration_009.test.ts`
Expected: PASS — both `test('seeds the lt-scope label_type...')` and `test('seeds label-scope-internal + label-scope-external...')` green.

- [ ] **Step 7: Run the full test suite to confirm no regression**

Run: `npx jest`
Expected: PASS — pre-existing tests (including `done.test.ts`) still green because `migration_009` only adds rows to `label_types` + `labels` — no existing tests assert on those table contents.

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_009_lt_scope_label.sql src/db/migrate.ts src/db/__tests__/testDbHelper.ts src/db/__tests__/migration_009.test.ts
git commit -m "S6.9: migration_009 — seed lt-scope label_type + internal/external labels (dec-0016 T4 visibility cascade vocabulary)"
```

---

## Task 2: migration_012 — `objects` + `object_settings` tables (dec-0020)

**Files:**
- Create: `migrations/sqlite/migration_012_ui_objects.sql`
- Create: `src/db/__tests__/migration_012.test.ts`
- Modify: `src/db/migrate.ts` (register after `011_action_logs_idempotency_index`)
- Modify: `src/db/__tests__/testDbHelper.ts` (append filename after `011`)

**Context:** dec-0020 locked 2-table model: `objects(id, type, name, user_id?, created_at)` + `object_settings(id, key, value_text|value_num|value_json, item_id?, object_id?, created_at)`. Both `item_id` + `object_id` are NULL-able — scope is encoded via which one(s) are populated. `ON DELETE CASCADE` on both FKs per Light decision 2026-05-17 in `M1-S6.9-prep.md`: hard-delete of items OR objects atomically removes dependent overrides; soft-delete (`is_archived=1`) does NOT fire FK (preserves overrides for un-archived items). `objects.type` is free-text (no CHECK) per dec-0020 lock.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/migration_012.test.ts`:

```ts
import { freshMigratedDb } from './testDbHelper';

describe('migration_012_ui_objects', () => {
  test('creates objects table with expected columns', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(objects)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['type']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['name']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['user_id']).toMatchObject({ type: 'TEXT', notnull: 0 });
    expect(byName['created_at']).toMatchObject({ type: 'TEXT', notnull: 1 });
    db.close();
  });

  test('creates object_settings table with nullable item_id + object_id', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(object_settings)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['key']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['value_text']).toMatchObject({ notnull: 0 });
    expect(byName['value_num']).toMatchObject({ type: 'REAL', notnull: 0 });
    expect(byName['value_json']).toMatchObject({ notnull: 0 });
    expect(byName['item_id']).toMatchObject({ notnull: 0 });
    expect(byName['object_id']).toMatchObject({ notnull: 0 });
    db.close();
  });

  test('object_settings.item_id FK cascades on items hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', 'it-1', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM object_settings').get()).toEqual({ c: 1 });
    db.prepare(`DELETE FROM items WHERE id = 'it-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM object_settings').get()).toEqual({ c: 0 });
    db.close();
  });

  test('object_settings.object_id FK cascades on objects hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO objects (id, type, name, user_id, created_at)
       VALUES ('obj-1', 'dashboard', 'Home', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', NULL, 'obj-1', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM objects WHERE id = 'obj-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM object_settings').get()).toEqual({ c: 0 });
    db.close();
  });

  test('object_settings does NOT cascade on items soft-delete (is_archived=1)', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', 'it-1', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`UPDATE items SET is_archived = 1 WHERE id = 'it-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM object_settings').get()).toEqual({ c: 1 });
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/migration_012.test.ts`
Expected: FAIL — `migration_012_ui_objects.sql` not yet on disk, so `applyMigrations` throws ENOENT.

- [ ] **Step 3: Create the migration file**

Create `migrations/sqlite/migration_012_ui_objects.sql`:

```sql
-- M1-S6.9 dec-0020 — UI object storage.
-- objects + object_settings = direct-mutation, NOT event-sourced
-- (inv-001 carve-out; CLAUDE.md Critical Rule 14).
-- object_settings.item_id + object_id are NULL-able; scope = which is set.
-- ON DELETE CASCADE on both FKs per M1-S6.9-prep.md Light decision
-- 2026-05-17: hard-delete of items OR objects atomically removes dependent
-- overrides. Soft-delete (is_archived=1) does NOT fire FK — overrides
-- persist for archived items so re-unarchive restores them.
-- objects.type is free-text (no CHECK constraint, no seed) per dec-0020 lock.

CREATE TABLE objects (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL,
  name        TEXT NOT NULL,
  user_id     TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE object_settings (
  id          TEXT PRIMARY KEY,
  key         TEXT NOT NULL,
  value_text  TEXT,
  value_num   REAL,
  value_json  TEXT,
  item_id     TEXT REFERENCES items(id) ON DELETE CASCADE,
  object_id   TEXT REFERENCES objects(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL
);

CREATE INDEX idx_object_settings_key_item_object
  ON object_settings(key, item_id, object_id);

CREATE INDEX idx_object_settings_item ON object_settings(item_id);
CREATE INDEX idx_object_settings_object ON object_settings(object_id);
```

- [ ] **Step 4: Register migration in `migrate.ts`**

Append to `MIGRATIONS` array after `011_action_logs_idempotency_index`:

```ts
  { name: '012_ui_objects', asset: require('../../migrations/sqlite/migration_012_ui_objects.sql') },
```

- [ ] **Step 5: Register migration in `testDbHelper.ts`**

Append to `MIGRATION_FILES` array after `migration_011_action_logs_idempotency_index.sql`:

```ts
  'migration_012_ui_objects.sql',
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx jest src/db/__tests__/migration_012.test.ts`
Expected: PASS — all five tests green (table shape, both CASCADE paths, NO-cascade on soft-delete).

- [ ] **Step 7: Run full suite for regression**

Run: `npx jest`
Expected: PASS — no existing test reads from these new tables.

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_012_ui_objects.sql src/db/migrate.ts src/db/__tests__/testDbHelper.ts src/db/__tests__/migration_012.test.ts
git commit -m "S6.9: migration_012 — objects + object_settings (dec-0020 UI object storage; CASCADE on hard-delete only)"
```

---

## Task 3: migration_013 — `people` + `item_people` + role CHECK + `person-self` seed (dec-0022)

**Files:**
- Create: `migrations/sqlite/migration_013_people.sql`
- Create: `src/db/__tests__/migration_013.test.ts`
- Modify: `src/db/migrate.ts` (register after `012_ui_objects`)
- Modify: `src/db/__tests__/testDbHelper.ts` (append filename after `012`)

**Context:** dec-0022 locked `people(id, display_name, color?, user_id?, is_self, created_at)` + `item_people(item_id, person_id, role, created_at)` w/ PK `(item_id, person_id, role)` so multi-role per (item, person) is multi-row. Role enum CHECK at DB layer is the NS-5 carve-out (foreign-key-style guard, not business rule), explicitly accepted per dec-0016 `items.kind` precedent. Seed exactly one row in `people`: `('person-self', 'Me', NULL, NULL, 1, ...)`. Index `idx_item_people_person(person_id, role)` for the "all items where person P plays role R" hot read.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/migration_013.test.ts`:

```ts
import { freshMigratedDb } from './testDbHelper';

const ALL_ROLES = ['owner', 'editor', 'logger', 'viewer', 'subject', 'actor'] as const;

describe('migration_013_people', () => {
  test('creates people table w/ expected columns', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(people)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['display_name']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['color']).toMatchObject({ notnull: 0 });
    expect(byName['user_id']).toMatchObject({ notnull: 0 });
    expect(byName['is_self']).toMatchObject({ type: 'INTEGER', notnull: 1 });
    expect(byName['created_at']).toMatchObject({ type: 'TEXT', notnull: 1 });
    db.close();
  });

  test('creates item_people table w/ composite PK', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(item_people)').all() as Array<{
      name: string;
      pk: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['item_id'].pk).toBe(1);
    expect(byName['person_id'].pk).toBe(2);
    expect(byName['role'].pk).toBe(3);
    db.close();
  });

  test('seeds person-self row', () => {
    const db = freshMigratedDb();
    const row = db.prepare('SELECT * FROM people WHERE id = ?').get('person-self') as
      | { display_name: string; is_self: number; user_id: string | null }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.display_name).toBe('Me');
    expect(row!.is_self).toBe(1);
    expect(row!.user_id).toBeNull();
    db.close();
  });

  test('item_people accepts all six valid roles', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    for (const role of ALL_ROLES) {
      db.prepare(
        `INSERT INTO item_people (item_id, person_id, role, created_at)
         VALUES ('it-1', 'person-self', ?, '2026-05-17T00:00:00.000Z')`
      ).run(role);
    }
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people WHERE item_id = ?').get('it-1')).toEqual({ c: 6 });
    db.close();
  });

  test('item_people rejects an invalid role via CHECK constraint', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(() =>
      db.prepare(
        `INSERT INTO item_people (item_id, person_id, role, created_at)
         VALUES ('it-1', 'person-self', 'foobar', '2026-05-17T00:00:00.000Z')`
      ).run()
    ).toThrow(/CHECK/);
    db.close();
  });

  test('item_people.item_id FK cascades on items hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO item_people (item_id, person_id, role, created_at)
       VALUES ('it-1', 'person-self', 'owner', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM items WHERE id = 'it-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people').get()).toEqual({ c: 0 });
    db.close();
  });

  test('item_people.person_id FK cascades on people hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO people (id, display_name, color, user_id, is_self, created_at)
       VALUES ('p-1', 'Alice', NULL, NULL, 0, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO item_people (item_id, person_id, role, created_at)
       VALUES ('it-1', 'p-1', 'subject', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM people WHERE id = 'p-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people').get()).toEqual({ c: 0 });
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/migration_013.test.ts`
Expected: FAIL — ENOENT on `migration_013_people.sql`.

- [ ] **Step 3: Create the migration file**

Create `migrations/sqlite/migration_013_people.sql`:

```sql
-- M1-S6.9 dec-0022 — people + item_people identity primitive (M1 = data only).
-- people = WHO (identity, color, optional user_id link); labels = HOW DISPLAYED.
-- 6-role enum on 2 axes:
--   permission: {owner, editor, logger, viewer}
--   semantic:   {subject, actor}
-- One person × one item × one role per row; multi-role via multi-row.
-- CHECK at DB layer = NS-5 carve-out per dec-0016 items.kind precedent
-- (foreign-key-style enum guard, not business rule).
-- 'person-self' seed = hardcoded local identity; user_id NULL pre-auth.
-- M1 scope: identity + role declaration ONLY. Permissions enforcement,
-- UI, smart-defaults, backfill = M2 family-mode (dec-0022 leaves open).

CREATE TABLE people (
  id            TEXT PRIMARY KEY,
  display_name  TEXT NOT NULL,
  color         TEXT,
  user_id       TEXT,
  is_self       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE item_people (
  item_id     TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  person_id   TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK(role IN ('owner','editor','logger','viewer','subject','actor')),
  created_at  TEXT NOT NULL,
  PRIMARY KEY (item_id, person_id, role)
);

CREATE INDEX idx_item_people_person ON item_people(person_id, role);

INSERT INTO people (id, display_name, color, user_id, is_self, created_at) VALUES
  ('person-self', 'Me', NULL, NULL, 1, '2026-05-17T00:00:00.000Z');
```

- [ ] **Step 4: Register in `migrate.ts`**

Append after `012_ui_objects`:

```ts
  { name: '013_people', asset: require('../../migrations/sqlite/migration_013_people.sql') },
```

- [ ] **Step 5: Register in `testDbHelper.ts`**

Append after `migration_012_ui_objects.sql`:

```ts
  'migration_013_people.sql',
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx jest src/db/__tests__/migration_013.test.ts`
Expected: PASS — all seven tests green.

- [ ] **Step 7: Run full suite for regression**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_013_people.sql src/db/migrate.ts src/db/__tests__/testDbHelper.ts src/db/__tests__/migration_013.test.ts
git commit -m "S6.9: migration_013 — people + item_people identity primitive + 6-role CHECK + person-self seed (dec-0022)"
```

---

## Task 4: migration_014 — `pd-complete` seed + drop local `seedPdComplete` from `done.test.ts`

**Files:**
- Create: `migrations/sqlite/migration_014_seed_pd_complete.sql`
- Create: `src/db/__tests__/migration_014.test.ts`
- Modify: `src/db/migrate.ts` (register after `013_people`)
- Modify: `src/db/__tests__/testDbHelper.ts` (append filename after `013`)
- Modify: `src/derivations/__tests__/done.test.ts` (drop local helper + beforeEach call)

**Context:** S6.8 Task 10 implementer had to seed `pd-complete` locally because no migration covered it. `done.ts:24–28` reads both `value_text === 'true'` and `value_num === 1`. M1-S6.9-prep.md Light decision 2026-05-17 locked the seed shape: `type='number'`, `validation='{"min":0,"max":1}'`, `allowed_kinds=['regular','occurrence']`, `defaulted_active_kinds=['regular']`, `is_system=1`. The `value_text === 'true'` branch in `done.ts` becomes dead-on-read but harmless; cleanup deferred. Including `occurrence` in `allowed_kinds` lets `done.ts:23` `effectiveProperty` origin-walk work on occurrences (per dec-0013 amendment Q1 lock).

**Sequencing:** the migration + the `done.test.ts` cleanup MUST land in the same commit. Migration_014 inserts `pd-complete`; the local `seedPdComplete` helper in `done.test.ts` ALSO inserts `pd-complete`; running them together collides on PRIMARY KEY. Drop the helper as part of this task.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/migration_014.test.ts`:

```ts
import { freshMigratedDb } from './testDbHelper';

describe('migration_014_seed_pd_complete', () => {
  test('seeds pd-complete property_def w/ locked shape', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT * FROM property_defs WHERE id = ?')
      .get('pd-complete') as
      | {
          name: string;
          type: string;
          validation: string | null;
          allowed_kinds: string;
          defaulted_active_kinds: string;
          is_system: number;
        }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.name).toBe('complete');
    expect(row!.type).toBe('number');
    expect(JSON.parse(row!.validation!)).toEqual({ min: 0, max: 1 });
    expect(JSON.parse(row!.allowed_kinds)).toEqual(['regular', 'occurrence']);
    expect(JSON.parse(row!.defaulted_active_kinds)).toEqual(['regular']);
    expect(row!.is_system).toBe(1);
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/migration_014.test.ts`
Expected: FAIL — ENOENT on `migration_014_seed_pd_complete.sql`.

- [ ] **Step 3: Create the migration file**

Create `migrations/sqlite/migration_014_seed_pd_complete.sql`:

```sql
-- M1-S6.9 — seed pd-complete property_def.
-- Shape locked in M1-S6.9-prep.md Light decisions 2026-05-17:
--   type='number' matches migration_008 precedent for boolean pds
--     (pd-recurs_with_parent, pd-is_adhoc).
--   validation={min:0,max:1}.
--   allowed_kinds=['regular','occurrence'] — occurrence inclusion supports
--     done.ts:23 effectiveProperty origin-walk on occurrences.
--   defaulted_active_kinds=['regular'] — occurrence-side complete is opt-in.
--   is_system=1.
-- done.ts:24–28 reads both value_text==='true' (legacy local-seed branch,
-- dead-on-read after this migration) and value_num===1 (canonical).
-- Cleanup of dead branch deferred (harmless).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-complete', 'complete', 'number', '{"min":0,"max":1}', NULL, '["regular","occurrence"]', '["regular"]', 1, '2026-05-17T00:00:00.000Z');
```

- [ ] **Step 4: Register in `migrate.ts`**

Append after `013_people`:

```ts
  { name: '014_seed_pd_complete', asset: require('../../migrations/sqlite/migration_014_seed_pd_complete.sql') },
```

- [ ] **Step 5: Register in `testDbHelper.ts`**

Append after `migration_013_people.sql`:

```ts
  'migration_014_seed_pd_complete.sql',
```

- [ ] **Step 6: Drop local `seedPdComplete` helper from `done.test.ts`**

Edit `src/derivations/__tests__/done.test.ts`:

Remove the `seedPdComplete` function definition (lines ~48–56):

```ts
// REMOVE this block:
// pd-complete is not seeded in migration_008 as of S6.7 (verified
// 2026-05-17). Seed it locally so effectiveProperty's allowed_kinds gate
// passes for the self-complete branch. When pd-complete graduates into a
// migration seed (separate backlog), this local seed can be removed.
function seedPdComplete(db: DB): void {
  db.prepare(
    `INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, is_system, created_at)
     VALUES ('pd-complete', 'complete', 'text', '["regular","occurrence"]', '["regular"]', 1, '2026-05-17T00:00:00.000Z')`
  ).run();
}
```

And remove the `seedPdComplete(db);` call inside `beforeEach`:

```ts
// BEFORE:
beforeEach(() => {
  db = freshMigratedDb();
  seedPdComplete(db);
  ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-18T20:00:00.000Z' };
});

// AFTER:
beforeEach(() => {
  db = freshMigratedDb();
  ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-18T20:00:00.000Z' };
});
```

- [ ] **Step 7: Run all relevant tests to verify**

Run: `npx jest src/db/__tests__/migration_014.test.ts src/derivations/__tests__/done.test.ts`
Expected: PASS — `migration_014.test.ts` confirms seed; `done.test.ts` continues to pass because `migration_014` now seeds `pd-complete` for every `freshMigratedDb()` call. The existing tests use `setComplete(db, item_id)` which writes `value_text='true'`; the `done.ts` legacy branch still reads `value_text === 'true'`, so tests stay green.

- [ ] **Step 8: Run full suite for regression**

Run: `npx jest`
Expected: PASS — all tests green; `pd-complete` collision risk neutralized by helper removal.

- [ ] **Step 9: Commit**

```bash
git add migrations/sqlite/migration_014_seed_pd_complete.sql src/db/migrate.ts src/db/__tests__/testDbHelper.ts src/db/__tests__/migration_014.test.ts src/derivations/__tests__/done.test.ts
git commit -m "S6.9: migration_014 — seed pd-complete (type=number, allowed_kinds includes occurrence); drop local seedPdComplete helper from done.test.ts"
```

---

## Task 5: TypeScript types — `Person`, `ItemPerson`, `RoleName`, `ObjectRow`, `ObjectSetting`, `ScopeLabelId`

**Files:**
- Modify: `src/types/index.ts` — append new types at the end of the file

**Context:** Types feed downstream DAOs + resolver. Add a `RoleName` string union for the dec-0022 6-role enum (mirrors `ItemKind`'s `'regular' | 'occurrence'` shape). `Person` matches the `people` table 1:1. `ItemPerson` matches `item_people` 1:1. `ObjectRow` + `ObjectSetting` match the dec-0020 tables. `ScopeLabelId` is a typed string-literal alias for the migration_009 seed IDs — used at sites that participate in the visibility cascade (DAO call sites in S6.10+ will switch on it).

- [ ] **Step 1: Add types to `src/types/index.ts`**

Append at the end of the file (after the last existing type):

```ts
// ── M1-S6.9 dec-0022 people primitive ───────────────────────────────────────

// 2-axis role enum.
//   Permission axis: owner > editor > logger > viewer
//   Semantic axis:   subject (item is ABOUT this person)
//                    actor   (this person performs the activity)
// Multi-role per (item, person) via multi-row in item_people.
export type RoleName =
  | 'owner'
  | 'editor'
  | 'logger'
  | 'viewer'
  | 'subject'
  | 'actor';

// people row — identity primitive (NOT a label_type, NOT an items-variant per
// inv-002). Seed includes 'person-self' (display_name='Me', is_self=1).
export interface Person {
  id: ID;
  display_name: string;
  color?: string | null;
  user_id?: ID | null;
  is_self: boolean;
  created_at: string;
}

// item_people junction. PK = (item_id, person_id, role) — multi-row encoding
// of multi-role-per-(item, person).
export interface ItemPerson {
  item_id: ID;
  person_id: ID;
  role: RoleName;
  created_at: string;
}

// ── M1-S6.9 dec-0020 UI object storage ──────────────────────────────────────

// objects row — surfaces / modes / dashboards / arrangements.
// `type` is free-text by lock (e.g. 'dashboard' | 'mode' | 'scheme').
// Direct-mutation per inv-001 carve-out — NOT event-sourced.
export interface ObjectRow {
  id: ID;
  type: string;
  name: string;
  user_id?: ID | null;
  created_at: string;
}

// object_settings row — per-(scope) UI overrides.
// Scope = which of item_id / object_id is non-null.
// Exactly one of value_text / value_num / value_json is populated per row
// (DAO-enforced, NOT a DB CHECK — NS-5).
export interface ObjectSetting {
  id: ID;
  key: string;
  value_text?: string | null;
  value_num?: number | null;
  value_json?: JSONValue | null;
  item_id?: ID | null;
  object_id?: ID | null;
  created_at: string;
}

// ── M1-S6.9 lt-scope label seed (migration_009) ─────────────────────────────

// Typed alias for the seeded scope label IDs. dec-0016 T4 visibility cascade
// vocabulary: 'label-scope-internal' = default; 'label-scope-external' = opt-in.
export type ScopeLabelId = 'label-scope-internal' | 'label-scope-external';
```

- [ ] **Step 2: Confirm the types compile**

Run: `npx tsc --noEmit`
Expected: PASS — no type errors. The additions are new exports; no existing call site needs to change.

- [ ] **Step 3: Run full test suite**

Run: `npx jest`
Expected: PASS — no behavior change.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts
git commit -m "S6.9: types — Person, ItemPerson, RoleName, ObjectRow, ObjectSetting, ScopeLabelId"
```

---

## Task 6: `peopleDao` — CRUD on `people`

**Files:**
- Create: `src/db/peopleDao.ts`
- Create: `src/db/__tests__/peopleDao.test.ts`

**Context:** Mirror `templatesDao.ts` test-seam pattern (`__setTestDb` / `__clearTestDb`). DAO surface = `create`, `getById`, `list`, `update` (display_name + color only — id/is_self locked after seed), `delete`. Migration_013 already seeds `'person-self'` so the empty-state of `list()` is one row.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/peopleDao.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as peopleDao from '../peopleDao';

describe('peopleDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    peopleDao.__setTestDb(adapter as unknown as Parameters<typeof peopleDao.__setTestDb>[0]);
  });

  afterEach(() => {
    peopleDao.__clearTestDb();
    db.close();
  });

  test('migration_013 seeds person-self; list() returns it', async () => {
    const rows = await peopleDao.list();
    expect(rows).toEqual([
      expect.objectContaining({
        id: 'person-self',
        display_name: 'Me',
        is_self: true,
        user_id: null,
        color: null,
      }),
    ]);
  });

  test('create round-trips and getById returns the row', async () => {
    const p = await peopleDao.create({
      id: 'p-alice',
      display_name: 'Alice',
      color: '#aabbcc',
      user_id: null,
      is_self: false,
    });
    expect(p.display_name).toBe('Alice');
    expect(p.is_self).toBe(false);
    const fetched = await peopleDao.getById('p-alice');
    expect(fetched).toEqual(p);
  });

  test('list returns all rows ordered by created_at ASC', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'A', is_self: false });
    await peopleDao.create({ id: 'p-2', display_name: 'B', is_self: false });
    const rows = await peopleDao.list();
    expect(rows.map((r) => r.id)).toEqual(['person-self', 'p-1', 'p-2']);
  });

  test('update changes display_name + color', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'Old', is_self: false });
    await peopleDao.update('p-1', { display_name: 'New', color: '#112233' });
    const row = await peopleDao.getById('p-1');
    expect(row?.display_name).toBe('New');
    expect(row?.color).toBe('#112233');
  });

  test('delete removes the row', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'A', is_self: false });
    await peopleDao.delete('p-1');
    expect(await peopleDao.getById('p-1')).toBeNull();
  });

  test('getById returns null for unknown id', async () => {
    expect(await peopleDao.getById('p-missing')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/peopleDao.test.ts`
Expected: FAIL — `Cannot find module '../peopleDao'`.

- [ ] **Step 3: Create the DAO**

Create `src/db/peopleDao.ts`:

```ts
import type { ID, Person } from '../types';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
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

interface PersonRow {
  id: string;
  display_name: string;
  color: string | null;
  user_id: string | null;
  is_self: number;
  created_at: string;
}

function rowToPerson(row: PersonRow): Person {
  return {
    id: row.id,
    display_name: row.display_name,
    color: row.color,
    user_id: row.user_id,
    is_self: row.is_self === 1,
    created_at: row.created_at,
  };
}

export interface CreatePersonInput {
  id: ID;
  display_name: string;
  color?: string | null;
  user_id?: ID | null;
  is_self: boolean;
  created_at?: string;
}

export async function create(input: CreatePersonInput): Promise<Person> {
  const handle = await db();
  const created_at = input.created_at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO people (id, display_name, color, user_id, is_self, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    input.id,
    input.display_name,
    input.color ?? null,
    input.user_id ?? null,
    input.is_self ? 1 : 0,
    created_at
  );
  return {
    id: input.id,
    display_name: input.display_name,
    color: input.color ?? null,
    user_id: input.user_id ?? null,
    is_self: input.is_self,
    created_at,
  };
}

export async function getById(id: ID): Promise<Person | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<PersonRow>(
    `SELECT id, display_name, color, user_id, is_self, created_at
       FROM people WHERE id = ?`,
    id
  );
  return row ? rowToPerson(row) : null;
}

export async function list(): Promise<Person[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<PersonRow>(
    `SELECT id, display_name, color, user_id, is_self, created_at
       FROM people ORDER BY created_at ASC, id ASC`
  );
  return rows.map(rowToPerson);
}

export interface UpdatePersonInput {
  display_name?: string;
  color?: string | null;
}

export async function update(id: ID, input: UpdatePersonInput): Promise<void> {
  const handle = await db();
  const sets: string[] = [];
  const params: unknown[] = [];
  if (input.display_name !== undefined) {
    sets.push('display_name = ?');
    params.push(input.display_name);
  }
  if (input.color !== undefined) {
    sets.push('color = ?');
    params.push(input.color);
  }
  if (sets.length === 0) return;
  params.push(id);
  await handle.runAsync(`UPDATE people SET ${sets.join(', ')} WHERE id = ?`, ...params);
}

// eslint-disable-next-line @typescript-eslint/no-restricted-syntax
async function deletePerson(id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM people WHERE id = ?`, id);
}

export { deletePerson as delete };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/peopleDao.test.ts`
Expected: PASS — all six tests green.

- [ ] **Step 5: Run full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/db/peopleDao.ts src/db/__tests__/peopleDao.test.ts
git commit -m "S6.9: peopleDao — CRUD on people (templatesDao test-seam pattern)"
```

---

## Task 7: `itemPeopleDao` — `assign`, `unassign`, `queryByItem`, `queryByPerson`, `queryByRole`

**Files:**
- Create: `src/db/itemPeopleDao.ts`
- Create: `src/db/__tests__/itemPeopleDao.test.ts`

**Context:** Multi-role per (item, person) via multi-row. PK is `(item_id, person_id, role)`. `assign` is idempotent (already-existing row = no-op, no throw). Role CHECK at DB layer catches invalid roles; DAO surfaces the resulting SQLITE error verbatim. `queryByItem(item_id)` returns all (person, role) pairs on that item; `queryByPerson(person_id)` returns all (item, role); `queryByRole(role)` returns all (item, person).

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/itemPeopleDao.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as itemPeopleDao from '../itemPeopleDao';
import * as peopleDao from '../peopleDao';
import type { RoleName } from '../../types';

const ALL_ROLES: RoleName[] = ['owner', 'editor', 'logger', 'viewer', 'subject', 'actor'];

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('itemPeopleDao', () => {
  let db: DB;

  beforeEach(async () => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemPeopleDao.__setTestDb(adapter as unknown as Parameters<typeof itemPeopleDao.__setTestDb>[0]);
    peopleDao.__setTestDb(adapter as unknown as Parameters<typeof peopleDao.__setTestDb>[0]);
    seedItem(db, 'it-1');
    await peopleDao.create({ id: 'p-alice', display_name: 'Alice', is_self: false });
  });

  afterEach(() => {
    itemPeopleDao.__clearTestDb();
    peopleDao.__clearTestDb();
    db.close();
  });

  test('assign + queryByItem round-trip', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toEqual([
      expect.objectContaining({ item_id: 'it-1', person_id: 'p-alice', role: 'subject' }),
    ]);
  });

  test('assign is idempotent — duplicate assign does not throw, row count stays 1', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toHaveLength(1);
  });

  test('one item × 6 roles × mixed people round-trips', async () => {
    await peopleDao.create({ id: 'p-bob', display_name: 'Bob', is_self: false });
    // person-self gets owner + actor; alice gets subject; bob gets editor + logger + viewer.
    await itemPeopleDao.assign('it-1', 'person-self', 'owner');
    await itemPeopleDao.assign('it-1', 'person-self', 'actor');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-bob', 'editor');
    await itemPeopleDao.assign('it-1', 'p-bob', 'logger');
    await itemPeopleDao.assign('it-1', 'p-bob', 'viewer');
    const rows = await itemPeopleDao.queryByItem('it-1');
    const roleByPerson: Record<string, string[]> = {};
    for (const r of rows) {
      (roleByPerson[r.person_id] ??= []).push(r.role);
    }
    expect(roleByPerson['person-self'].sort()).toEqual(['actor', 'owner']);
    expect(roleByPerson['p-alice']).toEqual(['subject']);
    expect(roleByPerson['p-bob'].sort()).toEqual(['editor', 'logger', 'viewer']);
    expect(rows).toHaveLength(6);
  });

  test('assign throws on invalid role (CHECK constraint)', async () => {
    await expect(
      itemPeopleDao.assign('it-1', 'p-alice', 'foobar' as RoleName)
    ).rejects.toThrow(/CHECK/);
  });

  test('unassign removes one (item, person, role) row only', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-alice', 'actor');
    await itemPeopleDao.unassign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toEqual([
      expect.objectContaining({ person_id: 'p-alice', role: 'actor' }),
    ]);
  });

  test('queryByPerson returns all items × roles for a person', async () => {
    seedItem(db, 'it-2');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-2', 'p-alice', 'owner');
    const rows = await itemPeopleDao.queryByPerson('p-alice');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => `${r.item_id}:${r.role}`).sort()).toEqual([
      'it-1:subject',
      'it-2:owner',
    ]);
  });

  test('queryByRole returns all (item, person) pairs for that role', async () => {
    seedItem(db, 'it-2');
    await peopleDao.create({ id: 'p-bob', display_name: 'Bob', is_self: false });
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-2', 'p-bob', 'subject');
    await itemPeopleDao.assign('it-1', 'p-bob', 'owner');
    const rows = await itemPeopleDao.queryByRole('subject');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => `${r.item_id}:${r.person_id}`).sort()).toEqual([
      'it-1:p-alice',
      'it-2:p-bob',
    ]);
  });

  test('unassign on missing row is no-op (does not throw)', async () => {
    await expect(itemPeopleDao.unassign('it-1', 'p-alice', 'subject')).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/itemPeopleDao.test.ts`
Expected: FAIL — `Cannot find module '../itemPeopleDao'`.

- [ ] **Step 3: Create the DAO**

Create `src/db/itemPeopleDao.ts`:

```ts
import type { ID, ItemPerson, RoleName } from '../types';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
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

interface ItemPersonRow {
  item_id: string;
  person_id: string;
  role: string;
  created_at: string;
}

function rowToItemPerson(row: ItemPersonRow): ItemPerson {
  return {
    item_id: row.item_id,
    person_id: row.person_id,
    role: row.role as RoleName,
    created_at: row.created_at,
  };
}

// Idempotent: duplicate (item, person, role) silently no-ops.
// Invalid role propagates the SQLITE_CONSTRAINT_CHECK error from the DB.
export async function assign(
  item_id: ID,
  person_id: ID,
  role: RoleName,
  at?: string
): Promise<void> {
  const handle = await db();
  const created_at = at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT OR IGNORE INTO item_people (item_id, person_id, role, created_at)
     VALUES (?, ?, ?, ?)`,
    item_id,
    person_id,
    role,
    created_at
  );
  // INSERT OR IGNORE swallows the CHECK violation in some SQLite builds;
  // verify the row exists with the requested role to surface CHECK kills.
  const row = await handle.getFirstAsync<{ role: string }>(
    `SELECT role FROM item_people WHERE item_id = ? AND person_id = ? AND role = ?`,
    item_id,
    person_id,
    role
  );
  if (!row) {
    throw new Error(`CHECK constraint failed: role '${role}' is not a valid RoleName`);
  }
}

export async function unassign(
  item_id: ID,
  person_id: ID,
  role: RoleName
): Promise<void> {
  const handle = await db();
  await handle.runAsync(
    `DELETE FROM item_people WHERE item_id = ? AND person_id = ? AND role = ?`,
    item_id,
    person_id,
    role
  );
}

export async function queryByItem(item_id: ID): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE item_id = ?
       ORDER BY created_at ASC, person_id ASC, role ASC`,
    item_id
  );
  return rows.map(rowToItemPerson);
}

export async function queryByPerson(person_id: ID): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE person_id = ?
       ORDER BY created_at ASC, item_id ASC, role ASC`,
    person_id
  );
  return rows.map(rowToItemPerson);
}

export async function queryByRole(role: RoleName): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE role = ?
       ORDER BY created_at ASC, item_id ASC, person_id ASC`,
    role
  );
  return rows.map(rowToItemPerson);
}
```

**Implementation note:** `INSERT OR IGNORE` is used so duplicate `(item, person, role)` inserts silently no-op (idempotent assign). However some SQLite builds let `OR IGNORE` also swallow CHECK constraint violations, which would mean an invalid role never surfaces. The follow-up `SELECT ... WHERE role = ?` confirms the row landed; if not, the DAO throws so the caller sees the CHECK kill. Tested in `migration_013.test.ts` (raw INSERT throws) and `itemPeopleDao.test.ts` (DAO path throws).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/itemPeopleDao.test.ts`
Expected: PASS — all eight tests green.

- [ ] **Step 5: Run full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/db/itemPeopleDao.ts src/db/__tests__/itemPeopleDao.test.ts
git commit -m "S6.9: itemPeopleDao — assign/unassign/queryByItem/queryByPerson/queryByRole; CHECK kills surfaced past INSERT OR IGNORE"
```

---

## Task 8: `objectsDao` — CRUD on `objects`

**Files:**
- Create: `src/db/objectsDao.ts`
- Create: `src/db/__tests__/objectsDao.test.ts`

**Context:** Smaller surface than `peopleDao` — `create`, `getById`, `list({ type? })`, `update({ name? })`, `delete`. `objects.type` is free-text so no enum validation. Mirror `templatesDao.ts` test-seam pattern.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/objectsDao.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as objectsDao from '../objectsDao';

describe('objectsDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
  });

  afterEach(() => {
    objectsDao.__clearTestDb();
    db.close();
  });

  test('create round-trips and getById returns the row', async () => {
    const obj = await objectsDao.create({
      id: 'obj-home',
      type: 'dashboard',
      name: 'Home',
      user_id: null,
    });
    expect(obj.type).toBe('dashboard');
    expect(obj.name).toBe('Home');
    expect(await objectsDao.getById('obj-home')).toEqual(obj);
  });

  test('list returns all rows; list({type}) filters', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D1' });
    await objectsDao.create({ id: 'obj-2', type: 'mode', name: 'M1' });
    await objectsDao.create({ id: 'obj-3', type: 'dashboard', name: 'D2' });
    expect((await objectsDao.list()).length).toBe(3);
    expect((await objectsDao.list({ type: 'dashboard' })).map((o) => o.id).sort()).toEqual([
      'obj-1',
      'obj-3',
    ]);
    expect((await objectsDao.list({ type: 'mode' })).map((o) => o.id)).toEqual(['obj-2']);
  });

  test('update changes name', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'Old' });
    await objectsDao.update('obj-1', { name: 'New' });
    const row = await objectsDao.getById('obj-1');
    expect(row?.name).toBe('New');
  });

  test('delete removes the row', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectsDao.delete('obj-1');
    expect(await objectsDao.getById('obj-1')).toBeNull();
  });

  test('getById returns null for unknown id', async () => {
    expect(await objectsDao.getById('obj-missing')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/objectsDao.test.ts`
Expected: FAIL — `Cannot find module '../objectsDao'`.

- [ ] **Step 3: Create the DAO**

Create `src/db/objectsDao.ts`:

```ts
import type { ID, ObjectRow } from '../types';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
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

interface ObjectRowDb {
  id: string;
  type: string;
  name: string;
  user_id: string | null;
  created_at: string;
}

function rowToObject(row: ObjectRowDb): ObjectRow {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    user_id: row.user_id,
    created_at: row.created_at,
  };
}

export interface CreateObjectInput {
  id: ID;
  type: string;
  name: string;
  user_id?: ID | null;
  created_at?: string;
}

export async function create(input: CreateObjectInput): Promise<ObjectRow> {
  const handle = await db();
  const created_at = input.created_at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO objects (id, type, name, user_id, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    input.id,
    input.type,
    input.name,
    input.user_id ?? null,
    created_at
  );
  return {
    id: input.id,
    type: input.type,
    name: input.name,
    user_id: input.user_id ?? null,
    created_at,
  };
}

export async function getById(id: ID): Promise<ObjectRow | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<ObjectRowDb>(
    `SELECT id, type, name, user_id, created_at FROM objects WHERE id = ?`,
    id
  );
  return row ? rowToObject(row) : null;
}

export interface ListOptions {
  type?: string;
}

export async function list(opts: ListOptions = {}): Promise<ObjectRow[]> {
  const handle = await db();
  if (opts.type !== undefined) {
    const rows = await handle.getAllAsync<ObjectRowDb>(
      `SELECT id, type, name, user_id, created_at FROM objects
         WHERE type = ? ORDER BY created_at ASC, id ASC`,
      opts.type
    );
    return rows.map(rowToObject);
  }
  const rows = await handle.getAllAsync<ObjectRowDb>(
    `SELECT id, type, name, user_id, created_at FROM objects
       ORDER BY created_at ASC, id ASC`
  );
  return rows.map(rowToObject);
}

export interface UpdateObjectInput {
  name?: string;
}

export async function update(id: ID, input: UpdateObjectInput): Promise<void> {
  if (input.name === undefined) return;
  const handle = await db();
  await handle.runAsync(`UPDATE objects SET name = ? WHERE id = ?`, input.name, id);
}

async function deleteObject(id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM objects WHERE id = ?`, id);
}

export { deleteObject as delete };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/objectsDao.test.ts`
Expected: PASS.

- [ ] **Step 5: Run full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/db/objectsDao.ts src/db/__tests__/objectsDao.test.ts
git commit -m "S6.9: objectsDao — CRUD on objects (dec-0020, free-text type)"
```

---

## Task 9: `objectSettingsDao` — `upsert`, `get`, `deleteByItem`, `deleteByObject`

**Files:**
- Create: `src/db/objectSettingsDao.ts`
- Create: `src/db/__tests__/objectSettingsDao.test.ts`

**Context:** Scope = which of `item_id` / `object_id` is non-null. `upsert` keys on `(key, item_id, object_id)` — if a row with the same triplet exists, replaces value. `get` mirrors the same triplet shape. `deleteByItem(item_id)` / `deleteByObject(object_id)` are utility methods for explicit cascades from the app layer (the FK CASCADE handles hard-delete, but the app may want to clean up settings when an object is "deactivated" without deleting the row). Exactly one of `value_text` / `value_num` / `value_json` populated per row — DAO enforces (rejects multi-value inputs). NULL-aware SQL via `IS` operator.

- [ ] **Step 1: Write the failing test**

Create `src/db/__tests__/objectSettingsDao.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as objectSettingsDao from '../objectSettingsDao';
import * as objectsDao from '../objectsDao';

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('objectSettingsDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectSettingsDao.__setTestDb(adapter as unknown as Parameters<typeof objectSettingsDao.__setTestDb>[0]);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
  });

  afterEach(() => {
    objectSettingsDao.__clearTestDb();
    objectsDao.__clearTestDb();
    db.close();
  });

  test('upsert + get with item_id scope', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({
      key: 'density',
      item_id: 'it-1',
      object_id: null,
      value_text: 'compact',
    });
    const got = await objectSettingsDao.get({ key: 'density', item_id: 'it-1', object_id: null });
    expect(got?.value_text).toBe('compact');
  });

  test('upsert replaces value for same (key, item_id, object_id)', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({ key: 'density', item_id: 'it-1', object_id: null, value_text: 'compact' });
    await objectSettingsDao.upsert({ key: 'density', item_id: 'it-1', object_id: null, value_text: 'spacious' });
    const got = await objectSettingsDao.get({ key: 'density', item_id: 'it-1', object_id: null });
    expect(got?.value_text).toBe('spacious');
    const all = db.prepare('SELECT COUNT(*) AS c FROM object_settings').get() as { c: number };
    expect(all.c).toBe(1);
  });

  test('upsert with object_id scope only', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectSettingsDao.upsert({
      key: 'theme',
      item_id: null,
      object_id: 'obj-1',
      value_text: 'dark',
    });
    const got = await objectSettingsDao.get({ key: 'theme', item_id: null, object_id: 'obj-1' });
    expect(got?.value_text).toBe('dark');
  });

  test('upsert with both item_id AND object_id (per-(surface × item) override)', async () => {
    seedItem(db, 'it-1');
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectSettingsDao.upsert({
      key: 'pin',
      item_id: 'it-1',
      object_id: 'obj-1',
      value_num: 1,
    });
    const got = await objectSettingsDao.get({ key: 'pin', item_id: 'it-1', object_id: 'obj-1' });
    expect(got?.value_num).toBe(1);
  });

  test('upsert with value_json round-trips through JSON.stringify/parse', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({
      key: 'cfg',
      item_id: 'it-1',
      object_id: null,
      value_json: { mode: 'auto', threshold: 7 },
    });
    const got = await objectSettingsDao.get({ key: 'cfg', item_id: 'it-1', object_id: null });
    expect(got?.value_json).toEqual({ mode: 'auto', threshold: 7 });
  });

  test('upsert rejects multi-value input (more than one of value_text/value_num/value_json)', async () => {
    seedItem(db, 'it-1');
    await expect(
      objectSettingsDao.upsert({
        key: 'k',
        item_id: 'it-1',
        object_id: null,
        value_text: 'a',
        value_num: 1,
      })
    ).rejects.toThrow(/exactly one/i);
  });

  test('upsert rejects when neither item_id nor object_id set (no scope)', async () => {
    await expect(
      objectSettingsDao.upsert({
        key: 'k',
        item_id: null,
        object_id: null,
        value_text: 'a',
      })
    ).rejects.toThrow(/scope/i);
  });

  test('get returns null when no matching row', async () => {
    seedItem(db, 'it-1');
    expect(await objectSettingsDao.get({ key: 'missing', item_id: 'it-1', object_id: null })).toBeNull();
  });

  test('deleteByItem removes only settings with matching item_id', async () => {
    seedItem(db, 'it-1');
    seedItem(db, 'it-2');
    await objectSettingsDao.upsert({ key: 'k1', item_id: 'it-1', object_id: null, value_text: 'a' });
    await objectSettingsDao.upsert({ key: 'k2', item_id: 'it-2', object_id: null, value_text: 'b' });
    await objectSettingsDao.deleteByItem('it-1');
    expect(await objectSettingsDao.get({ key: 'k1', item_id: 'it-1', object_id: null })).toBeNull();
    expect(
      (await objectSettingsDao.get({ key: 'k2', item_id: 'it-2', object_id: null }))?.value_text
    ).toBe('b');
  });

  test('deleteByObject removes only settings with matching object_id', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D1' });
    await objectsDao.create({ id: 'obj-2', type: 'dashboard', name: 'D2' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'a' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-2', value_text: 'b' });
    await objectSettingsDao.deleteByObject('obj-1');
    expect(await objectSettingsDao.get({ key: 'k', item_id: null, object_id: 'obj-1' })).toBeNull();
    expect((await objectSettingsDao.get({ key: 'k', item_id: null, object_id: 'obj-2' }))?.value_text).toBe('b');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/objectSettingsDao.test.ts`
Expected: FAIL — `Cannot find module '../objectSettingsDao'`.

- [ ] **Step 3: Create the DAO**

Create `src/db/objectSettingsDao.ts`:

```ts
import type { ID, JSONValue, ObjectSetting } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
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

interface ObjectSettingRow {
  id: string;
  key: string;
  value_text: string | null;
  value_num: number | null;
  value_json: string | null;
  item_id: string | null;
  object_id: string | null;
  created_at: string;
}

function rowToObjectSetting(row: ObjectSettingRow): ObjectSetting {
  return {
    id: row.id,
    key: row.key,
    value_text: row.value_text,
    value_num: row.value_num,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    item_id: row.item_id,
    object_id: row.object_id,
    created_at: row.created_at,
  };
}

export interface UpsertObjectSettingInput {
  key: string;
  item_id: ID | null;
  object_id: ID | null;
  value_text?: string | null;
  value_num?: number | null;
  value_json?: JSONValue | null;
  created_at?: string;
}

export async function upsert(input: UpsertObjectSettingInput): Promise<ObjectSetting> {
  const valuesProvided = [
    input.value_text !== undefined && input.value_text !== null,
    input.value_num !== undefined && input.value_num !== null,
    input.value_json !== undefined && input.value_json !== null,
  ].filter(Boolean).length;
  if (valuesProvided !== 1) {
    throw new Error(
      `objectSettingsDao.upsert: exactly one of value_text/value_num/value_json must be set (got ${valuesProvided})`
    );
  }
  if (input.item_id === null && input.object_id === null) {
    throw new Error(
      `objectSettingsDao.upsert: scope required — at least one of item_id or object_id must be non-null`
    );
  }

  const handle = await db();
  const existing = await get({
    key: input.key,
    item_id: input.item_id,
    object_id: input.object_id,
  });
  const created_at = existing?.created_at ?? input.created_at ?? new Date().toISOString();
  const id = existing?.id ?? newId();
  const value_text = input.value_text ?? null;
  const value_num = input.value_num ?? null;
  const value_json_str = input.value_json !== undefined && input.value_json !== null ? JSON.stringify(input.value_json) : null;

  if (existing) {
    await handle.runAsync(
      `UPDATE object_settings
          SET value_text = ?, value_num = ?, value_json = ?
        WHERE id = ?`,
      value_text,
      value_num,
      value_json_str,
      id
    );
  } else {
    await handle.runAsync(
      `INSERT INTO object_settings
         (id, key, value_text, value_num, value_json, item_id, object_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.key,
      value_text,
      value_num,
      value_json_str,
      input.item_id,
      input.object_id,
      created_at
    );
  }

  return {
    id,
    key: input.key,
    value_text,
    value_num,
    value_json: input.value_json ?? null,
    item_id: input.item_id,
    object_id: input.object_id,
    created_at,
  };
}

export interface GetObjectSettingFilter {
  key: string;
  item_id: ID | null;
  object_id: ID | null;
}

// SQLite-friendly NULL-aware match: `WHERE col IS ?` works with null params.
export async function get(filter: GetObjectSettingFilter): Promise<ObjectSetting | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<ObjectSettingRow>(
    `SELECT id, key, value_text, value_num, value_json, item_id, object_id, created_at
       FROM object_settings
      WHERE key = ?
        AND item_id IS ?
        AND object_id IS ?`,
    filter.key,
    filter.item_id,
    filter.object_id
  );
  return row ? rowToObjectSetting(row) : null;
}

export async function deleteByItem(item_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM object_settings WHERE item_id = ?`, item_id);
}

export async function deleteByObject(object_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM object_settings WHERE object_id = ?`, object_id);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/objectSettingsDao.test.ts`
Expected: PASS — all ten tests green.

- [ ] **Step 5: Run full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/db/objectSettingsDao.ts src/db/__tests__/objectSettingsDao.test.ts
git commit -m "S6.9: objectSettingsDao — upsert/get/deleteByItem/deleteByObject; NULL-aware (key, item_id, object_id) keying"
```

---

## Task 10: `uiSettingsResolver` — `PRECEDENCE` const + `resolveUiSetting`

**Files:**
- Create: `src/lib/uiSettingsResolver.ts`
- Create: `src/lib/__tests__/uiSettingsResolver.test.ts`

**Context:** Pure walker, parallel to `src/lib/labelAssignment.ts`. `PRECEDENCE: Record<string, ResolveSource[]>` declares per-key lookup chains. `ResolveSource` enumerates the (item × object) scope combinations: `'item_object'` (both set — most specific), `'item'` (item-only), `'object'` (object-only), `'default'` (terminal — returns the supplied default). Default chain when a key isn't in `PRECEDENCE`: `['item_object', 'item', 'object', 'default']`. Phase 1 ships zero seeded entries in `PRECEDENCE` — concrete keys land case-by-case in S6.10+. First non-null hit wins.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/uiSettingsResolver.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import * as objectSettingsDao from '../../db/objectSettingsDao';
import * as objectsDao from '../../db/objectsDao';
import { PRECEDENCE, resolveUiSetting } from '../uiSettingsResolver';

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('uiSettingsResolver', () => {
  let db: DB;

  beforeEach(async () => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectSettingsDao.__setTestDb(adapter as unknown as Parameters<typeof objectSettingsDao.__setTestDb>[0]);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
    seedItem(db, 'it-1');
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
  });

  afterEach(() => {
    objectSettingsDao.__clearTestDb();
    objectsDao.__clearTestDb();
    db.close();
  });

  test('returns default when no setting exists', async () => {
    const v = await resolveUiSetting<string>({
      key: 'unset_key',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('fallback');
  });

  test('per-(item × object) override wins over item-only', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: 'obj-1', value_text: 'item-and-object' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-and-object');
  });

  test('item-only wins over object-only when no per-(item × object) override exists', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-only');
  });

  test('object-only used when no item override exists', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object-only');
  });

  test('value_num returns as number', async () => {
    await objectSettingsDao.upsert({ key: 'thresh', item_id: 'it-1', object_id: null, value_num: 7 });
    const v = await resolveUiSetting<number>({
      key: 'thresh',
      ctx: { item_id: 'it-1', object_id: null },
      default: 0,
    });
    expect(v).toBe(7);
  });

  test('value_json returns as parsed object', async () => {
    await objectSettingsDao.upsert({
      key: 'cfg',
      item_id: 'it-1',
      object_id: null,
      value_json: { mode: 'auto' },
    });
    const v = await resolveUiSetting<{ mode: string }>({
      key: 'cfg',
      ctx: { item_id: 'it-1', object_id: null },
      default: { mode: 'manual' },
    });
    expect(v).toEqual({ mode: 'auto' });
  });

  test('custom PRECEDENCE for a key takes effect', async () => {
    // Inject a chain that puts object before item (override default order).
    PRECEDENCE['object_first_key'] = ['object', 'item', 'default'];
    await objectSettingsDao.upsert({ key: 'object_first_key', item_id: 'it-1', object_id: null, value_text: 'item' });
    await objectSettingsDao.upsert({ key: 'object_first_key', item_id: null, object_id: 'obj-1', value_text: 'object' });
    const v = await resolveUiSetting<string>({
      key: 'object_first_key',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object');
    delete PRECEDENCE['object_first_key'];
  });

  test('ctx missing item_id skips item sources without failing', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object-only');
  });

  test('ctx missing object_id skips object sources without failing', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-only');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/uiSettingsResolver.test.ts`
Expected: FAIL — `Cannot find module '../uiSettingsResolver'`.

- [ ] **Step 3: Create the resolver**

Create `src/lib/uiSettingsResolver.ts`:

```ts
// Pure walker for per-key UI override resolution.
// Mirrors src/lib/labelAssignment.ts as a pure-logic helper at the
// app/render boundary. dec-0020 §"Resolver carries policy."
//
// Chain semantics: `PRECEDENCE[key]` is the ordered list of scope sources
// to walk. First non-null hit wins. When a key isn't in PRECEDENCE, the
// default chain ['item_object','item','object','default'] applies.
//
// Phase 1 ships zero seeded entries. Concrete keys land case-by-case in
// S6.10+ when consumers introduce them.

import type { ID, JSONValue } from '../types';
import { get as getObjectSetting } from '../db/objectSettingsDao';

export type ResolveSource = 'item_object' | 'item' | 'object' | 'default';

export interface ResolveContext {
  item_id?: ID | null;
  object_id?: ID | null;
}

export interface ResolverInput<T> {
  key: string;
  ctx: ResolveContext;
  default: T;
}

export const PRECEDENCE: Record<string, ResolveSource[]> = {};

const DEFAULT_CHAIN: ResolveSource[] = ['item_object', 'item', 'object', 'default'];

export async function resolveUiSetting<T extends JSONValue | unknown>(
  input: ResolverInput<T>
): Promise<T> {
  const chain = PRECEDENCE[input.key] ?? DEFAULT_CHAIN;
  for (const source of chain) {
    if (source === 'default') return input.default;
    const value = await tryResolve(input.key, input.ctx, source);
    if (value !== null && value !== undefined) {
      return value as T;
    }
  }
  return input.default;
}

async function tryResolve(
  key: string,
  ctx: ResolveContext,
  source: ResolveSource
): Promise<JSONValue | null> {
  const item_id = ctx.item_id ?? null;
  const object_id = ctx.object_id ?? null;

  if (source === 'item_object') {
    if (!item_id || !object_id) return null;
    const row = await getObjectSetting({ key, item_id, object_id });
    return extractValue(row);
  }
  if (source === 'item') {
    if (!item_id) return null;
    const row = await getObjectSetting({ key, item_id, object_id: null });
    return extractValue(row);
  }
  if (source === 'object') {
    if (!object_id) return null;
    const row = await getObjectSetting({ key, item_id: null, object_id });
    return extractValue(row);
  }
  return null;
}

function extractValue(
  row: { value_text?: string | null; value_num?: number | null; value_json?: JSONValue | null } | null
): JSONValue | null {
  if (!row) return null;
  if (row.value_text !== null && row.value_text !== undefined) return row.value_text;
  if (row.value_num !== null && row.value_num !== undefined) return row.value_num;
  if (row.value_json !== null && row.value_json !== undefined) return row.value_json;
  return null;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/uiSettingsResolver.test.ts`
Expected: PASS — all nine tests green.

- [ ] **Step 5: Run full suite**

Run: `npx jest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/uiSettingsResolver.ts src/lib/__tests__/uiSettingsResolver.test.ts
git commit -m "S6.9: uiSettingsResolver — PRECEDENCE-keyed scope walker (dec-0020); default chain item_object > item > object > default"
```

---

## Task 11: `docs/data-model.md` updates (ANNOUNCE-first)

**Files:**
- Modify: `docs/data-model.md` — add 4 entity blurbs (`people`, `item_people`, `objects`, `object_settings`) + ER diagram updates + DBML block updates + `lt-scope` label_type note

**Context:** Workflow rules require announce-first for `docs/data-model.md`. The executor must propose the diff in chat, wait for user confirmation (or amendment instructions), then apply.

- [ ] **Step 1: Read the current state of `docs/data-model.md`**

Run: `cat docs/data-model.md` (or use the Read tool) — locate the entity-blurb section, the Mermaid ER diagram, and the DBML block. The new entries integrate next to existing entity blurbs (e.g., next to `templates`, `nfc_tags`, `goals`).

- [ ] **Step 2: Draft the proposed diff**

In chat, present the proposed additions to:
1. **Entity blurbs** — one short paragraph per new table (`people`, `item_people`, `objects`, `object_settings`) covering: shape, FK relationships, NS-4 carve-out where applicable, role enum semantics, scope nullability.
2. **Mermaid ER diagram** — add nodes for `people`, `item_people`, `objects`, `object_settings`; edges from `items` to `item_people` + `object_settings`; from `people` to `item_people`; from `objects` to `object_settings`. Mark `object_settings.item_id` + `object_id` as optional (`o|` notation).
3. **DBML block** — add `Table people`, `Table item_people`, `Table objects`, `Table object_settings` matching the migration_012 + migration_013 column definitions. Mark FKs and the role CHECK.
4. **lt-scope note** — short addendum to the existing `label_types` blurb noting the new seeded type + its dec-0016 T4 visibility-cascade purpose.

Format each section as a fenced diff block so the user can review before approval.

- [ ] **Step 3: Wait for user confirmation**

Halt. The user may approve, request edits, or defer. Do not write to `docs/data-model.md` until the user explicitly approves.

- [ ] **Step 4: Apply the approved diff**

After user approves, write the changes via `Edit` (preferred over `Write` since `data-model.md` is large and the change is localized).

- [ ] **Step 5: Confirm doc-format hasn't broken**

Run: `npx markdownlint docs/data-model.md` (if the project lints docs; if not, visually re-read).
Expected: no lint errors; Mermaid block parses (verify by rendering or by visual scan that the diagram syntax stays valid).

- [ ] **Step 6: Commit**

```bash
git add docs/data-model.md
git commit -m "S6.9: data-model — add people, item_people, objects, object_settings entity blurbs + ER + DBML; note lt-scope label_type"
```

---

## Won't do this sprint (sketch §"Won't do"):

- People management UI (M2 family-mode)
- Permission/ACL enforcement (M2 — role rows = capability declarations only)
- Backfill US-010/US-011 label-string workarounds (M2 — zero workaround data in M1)
- `items.behavior_config` keys → `object_settings` migration (case-by-case post-S6.9, not bulk)
- Bound-branch derivations (`windowClosed` / `targetReached` / `isPaused`) — S6.10+ per dec-0013 Q1 lock
- Tap-dispatcher `pd-tap` fix (S6.10 forward-plan; see `M1-S6.10-prep.md`)
- `appliesTo` union / intersection re-litigation (S6.10 deep exploration)
- `dec-0020` frontmatter amendment (formal `open_specifics` strike) — S6.9 wrap via `/pm-decision-explore`

---

## Sprint-wrap reminders (executed at `/pm-sprint-wrap` time)

- Update `CLAUDE.md` Current Status block to reflect S6.9 completion.
- Update `docs/decisions/0020-ui-object-storage.md` frontmatter via `/pm-decision-explore`:
  - `open_specifics` strike: "Foreign-key on `object_settings.item_id` ... cascade-delete on parent removal, or null + GC pass?" → resolved (CASCADE both).
  - `open_specifics` strike: "`pd-ui-*` family convention deprecation" → resolved (kept; coexistence locked; per-setting precedence written at use-time).
- Update `docs/decisions/0013-derivations-registry.md` open_specifics: re-read `appliesTo` union/intersection gate at S6.10 dispatch (not S6.9 — S6.9 ships zero new derivations).
- Resolve `M1-S6.9-prep.md` forward-plan notes (people primitive, pd-ui-* graduation, `pd-complete` seed, `appliesTo` review gate).
- Update `docs/brainstorm-queue.md` "Person / role assignment" entry → `promoted-to-dec-0022`.
- Update `docs/backlog.md` "People primitive" entry → "M1-S6.9 identity-only landed; permissions/UI = M2".
- File forward-plan note in `M1-S6.10-prep.md` if any S6.9 work surfaced new questions for the next sprint.
