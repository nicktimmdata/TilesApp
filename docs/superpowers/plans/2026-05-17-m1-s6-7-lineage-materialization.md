# M1-S6.7 Lineage + Materialization Handler + Tap Dispatcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the materialization handler that turns abstract "next slot of recurring item" into a concrete `items` row when needed, with exactly-once semantics under concurrent writes. Plus the full tap dispatcher that branches by behavior composition (completable / per-log-fields / countable) so every tap source (NFC, widget, log button, future integrations) funnels through one path. Plus the templates side table + 3-mode clone API + cascade-on-delete + cascade-at-write APIs. Plus rebuild canary phase 2 covering all new lifecycle modes. Foundation phase 3rd sprint — dogfood gap continues; UI rewire begins S6.10+.

**Architecture:** Append-only migrations 008b/010/011 ride on top of S6.6's 006/007/008. Migration 008b seeds 6 occurrence-only property_defs (pd-tap, pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color). Migration 010 adds `templates` side table + `idx_templates_last_cloned`. Migration 011 adds composite index on `action_logs` to keep idempotency-scan O(log n). `src/db/materializationHandler.ts` is a new module: global Promise-chain serializer (per dec-0023 lock) + stateless `action_logs` scan for idempotency check, exporting `materializeIfNeeded(origin_id, rule_id, slot)`. `src/db/templatesDao.ts` exports promote/demote + clone_count bump (for use-template + duplicate modes only — materialize_occurrence does NOT bump). `src/db/itemsDao.ts` gains a `clone(source_id, mode, options)` that writes the child row + emits `lifecycle:cloned` via writePath, plus `deleteItem({past, stats})` and `editAncestor({change, cascade})` cascade APIs (replacing the existing simple deleteItem). `src/db/tapDispatcher.ts` exports `dispatchTap(item_id, tap_timestamp, gesture)` that branches by behavior composition; internal helpers per branch (tapMatchCompletable / tapMatchPerLogFields / tapMatchCountable). Canary phase 2 extends S6.6's phase 1 test file.

**Tech Stack:** TypeScript, SQLite (production: `expo-sqlite` 16.x; test: `better-sqlite3` ~11.7 from S6.5), Jest + ts-jest, raw `.sql` files in `migrations/sqlite/`.

**Source spec:** [`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`](../specs/2026-05-16-m1-s6-foundation-split-design.md) §S6.7 row (line 75) + §Amendments 2026-05-17 §S6.7 amendment (line 203).

**Source prep:** [`docs/sessions/M1-S6.7-prep.md`](../../sessions/M1-S6.7-prep.md).

**Predecessor plan (M1-S6.6):** [`2026-05-16-m1-s6-6-action-logs-rewrite.md`](2026-05-16-m1-s6-6-action-logs-rewrite.md) — shipped writePath.recordAction (commit `a974912`), 7-behavior catalog, 14 regular pds, action_logs reshape, rebuild canary phase 1 (field_set).

**Reference ADRs:**
- [0023](../../decisions/0023-materialization-handler-arch.md) — **LOCKED** handler architecture (global queue + event-log scan, idempotency key `(origin_id, rule_id, original_slot)`)
- [0019](../../decisions/0019-occurrence-as-item.md) Amendment 2026-05-16 (`pd-recurrence` json_array fragment grammar; UNIQUE index dropped; race-safety moves to handler)
- [0016](../../decisions/0016-item-lineage-architecture.md) (lineage cols, 3 clone modes, `lifecycle:cloned.mode` enum)
- [0018](../../decisions/0018-notification-trigger-architecture.md) (notifications — receives target_item_id reframe this sprint)
- [0014](../../decisions/0014-item-property-storage-architecture.md) Amendment 2026-05-15 (tap-to-log dispatch principle — implementation lands this sprint)
- [0017](../../decisions/0017-user-facing-creation-taxonomy.md) lock #5 (`loggable` dropped → dispatcher branches)

**Plan-spawned decisions resolved inline 2026-05-17:**

| Carve-out | Resolution |
|---|---|
| dec-0016 cascade amendment | CONFIRMED → defer to mid-sprint `/pm-decision-explore` at code time (Task 16) |
| dec-0018 target_occurrence_id amendment | CONFIRMED → defer to mid-sprint `/pm-decision-explore` (Task 16) |
| Migration filename for occurrence pds | CONFIRMED `008b_seed_pd_occurrence.sql` (sibling pairing w/ S6.6's `008_seed_pd_regular.sql`; 011 reserved for S6.9 people primitive — bumped to 012 if conflict surfaces at sprint wrap) |
| Tap dispatcher scope | EXPANDED from "tap-matching ±10% window helper" to full dispatcher branching by behavior composition. Principle locked dec-0014 Amendment 2026-05-15 + dec-0017 lock #5; this sprint implements the principle. File: `src/db/tapDispatcher.ts` at DAO layer (NS-8 single write path — NFC/widget/integrations share path per CONTEXT.md §2 NFC-as-integration-simulator). |

**Out of scope for this sprint** (lands later per spec):
- UI for cascade delete/edit prompts (S6.10+ consumer)
- Notification consumers wiring target_item_id (S6.10+; doc amendment only)
- Derivations consumer of effectiveOccurrences (S6.8 owns derivations registry)
- `list` behavior seed (still blocked on brainstorm-queue)
- Multi-process coordination (M2)
- Per-origin queue parallelism (M2 maybe per dec-0023 open_specifics)
- In-memory map cache for idempotency (M2 maybe per dec-0023 open_specifics)
- Materialization-cache side table opt-out (M2 maybe)
- Direct UI tap-handler wiring (S6.10+; dispatcher just exposes API)

**Risk profile:** HIGHEST RISK SPRINT per foundation-split spec line 85 — concurrency-adjacent, race-safety entirely app-layer post-UNIQUE-drop. Handler architecture LOCKED but implementation specifics (queue impl shape, exact index syntax, fault-injection test scaffold) decided at code time per dec-0023 open_specifics.

---

## File Structure

**Create:**
- `migrations/sqlite/migration_008b_seed_pd_occurrence.sql` — INSERT 6 occurrence-only `property_defs` rows.
- `migrations/sqlite/migration_010_templates.sql` — CREATE TABLE `templates` + `idx_templates_last_cloned`.
- `migrations/sqlite/migration_011_action_logs_idempotency_index.sql` — composite index covering idempotency-scan predicate (event_type, payload→mode, payload→rule_id, payload→original_slot).
- `src/db/materializationHandler.ts` — exports `materializeIfNeeded(origin_id, rule_id, slot)`. Internal: global Promise-chain `enqueue` + `scanForExistingMaterialization`.
- `src/db/templatesDao.ts` — exports `promoteToTemplate`, `demoteFromTemplate`, `bumpCloneCount`, `getTemplateByItemId`.
- `src/db/tapDispatcher.ts` — exports `dispatchTap(item_id, tap_timestamp, gesture)` returning `{target_item_id, fields, reject_reason?}`. Internal: `tapMatchCompletable`, `tapMatchPerLogFields`, `tapMatchCountable`.
- `src/db/__tests__/materializationHandler.test.ts` — race (concurrent calls), idempotency (replay), payload shape.
- `src/db/__tests__/templatesDao.test.ts` — promote/demote round-trip, clone_count bump on use-template + duplicate only.
- `src/db/__tests__/tapDispatcher.test.ts` — all 3 branches × recurring/non-recurring × combo behaviors; ±10% window boundary; range-gate reject.
- `src/db/__tests__/cascadeDelete.test.ts` — `deleteItem({past, stats})` 4-variant matrix.
- `src/db/__tests__/cascadeEdit.test.ts` — `editAncestor({change, cascade})` 3 modes (forward, all, none).

**Modify:**
- `src/db/migrate.ts` — append three `MIGRATIONS` entries (008b, 010, 011).
- `src/db/__tests__/testDbHelper.ts` — append three filenames to `MIGRATION_FILES`.
- `src/db/__tests__/migrationRoundTrip.test.ts` — append three describe blocks for 008b/010/011 schema assertions.
- `src/db/itemsDao.ts` — REPLACE existing `deleteItem(id)` with `deleteItem(id, options)`; ADD `clone(source_id, mode, options)`; ADD `editAncestor(id, change, options)`.
- `src/db/writePath.ts` — comment fix: line 39 references `011_seed_pd_occurrence.sql` (stale); update to `008b_seed_pd_occurrence.sql`. No code change.
- `src/db/__tests__/rebuildCanary.test.ts` (S6.6 shipped phase 1) — extend to phase 2: `lifecycle:cloned` 3 modes + `lifecycle:label_assigned` + `lifecycle:archived` replay.
- `src/types/index.ts` — add `TemplateRow`, `LifecycleClonedPayload`, `LifecycleArchivedPayload`, `LifecycleLabelAssignedPayload`, `CloneMode`, `TapGesture`, `TapDispatchResult`, `CascadeMode`, `CascadeDeleteOptions`, `CascadeEditOptions`.
- `docs/data-model.md` — DBML refresh: `templates` table, 6 occurrence pds added to property_defs catalog, action_logs composite index annotation. Entity blurbs for templates + dispatcher.
- `docs/sessions/M1-S6.7-prep.md` — strikethrough resolved Open decisions.
- `docs/decisions/0014-item-property-storage-architecture.md` — small amendment via `/pm-decision-explore`: cite tap dispatcher file location.
- `docs/decisions/0016-item-lineage-architecture.md` — amendment via `/pm-decision-explore`: cite cascade invariants.
- `docs/decisions/0018-notification-trigger-architecture.md` — amendment via `/pm-decision-explore`: target_item_id reframe.

**Untouched** (deliberately):
- `migrations/sqlite/migration_001..008` (per CR5).
- `src/db/writePath.ts` code body (comment-only edit; lifecycle_payload branch already supports `lifecycle:cloned` per S6.6).
- `src/db/labelsDao.ts`, `src/db/membershipsDao.ts`, `src/db/nfcTagsDao.ts`, `src/db/propertyDefsDao.ts`, `src/db/itemPropertiesDao.ts`, `src/db/behaviorConfigCache.ts`, `src/db/actionLogsDao.ts`.
- `src/screens/*`, `src/lib/nfc.ts` (UI rewire is S6.10+; dispatcher is callable but no callers).

---

## Prerequisites

- M1-S6.6 shipped (commit `a974912` or descendant on `dev`). Verify: `git log --oneline -1` shows S6.6 wrap commit.
- Working tree clean (`git status` shows no unstaged changes to `src/` or `migrations/`).
- Jest currently green on baseline: `npm test`. The S6.6 writePath / behaviorConfigRegen / rebuildCanary suites all pass.
- `better-sqlite3` dev-dep installed (verify: `node -e "require('better-sqlite3')"` exits 0).

---

## Task 1: Migration 008b — seed occurrence-only property_defs

**Files:**
- Create: `migrations/sqlite/migration_008b_seed_pd_occurrence.sql`
- Modify: `src/db/migrate.ts` (append MIGRATIONS entry)
- Modify: `src/db/__tests__/testDbHelper.ts` (append MIGRATION_FILES entry)
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts` (append describe block)

- [ ] **Step 1: Write failing migration-008b tests**

Append to `migrationRoundTrip.test.ts` inside the outer `describe('migration round-trip', ...)`:

```typescript
  describe('migration 008b — occurrence pd seeds', () => {
    test('seeds 6 occurrence-only property_defs', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id, name, type FROM property_defs
           WHERE id IN ('pd-tap','pd-scheduled_at','pd-actioned_at',
                        'pd-aura','pd-severity','pd-occurrence_color')
           ORDER BY id ASC`
        )
        .all() as Array<{ id: string; name: string; type: string }>;
      expect(rows).toHaveLength(6);
      const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
      expect(byId['pd-tap'].type).toBe('text');
      expect(byId['pd-scheduled_at'].type).toBe('date');
      expect(byId['pd-actioned_at'].type).toBe('date');
      expect(byId['pd-aura'].type).toBe('text');
      expect(byId['pd-severity'].type).toBe('number');
      expect(byId['pd-occurrence_color'].type).toBe('text');
      db.close();
    });

    test('occurrence pds carry allowed_kinds=["occurrence"]', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id, allowed_kinds FROM property_defs
           WHERE id IN ('pd-tap','pd-scheduled_at','pd-actioned_at',
                        'pd-aura','pd-severity','pd-occurrence_color')`
        )
        .all() as Array<{ id: string; allowed_kinds: string }>;
      for (const r of rows) {
        const kinds = JSON.parse(r.allowed_kinds) as string[];
        expect(kinds).toEqual(['occurrence']);
      }
      db.close();
    });

    test('pd-tap is_system flag set', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT is_system FROM property_defs WHERE id = 'pd-tap'")
        .get() as { is_system: number };
      expect(row.is_system).toBe(1);
      db.close();
    });

    test('pd-severity validation enforces 0..5 range', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT validation FROM property_defs WHERE id = 'pd-severity'")
        .get() as { validation: string };
      const v = JSON.parse(row.validation) as { min: number; max: number };
      expect(v.min).toBe(0);
      expect(v.max).toBe(5);
      db.close();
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
  'migration_007_action_logs_reshape.sql',
  'migration_008_seed_pd_regular.sql',
  'migration_008b_seed_pd_occurrence.sql',
];
```

- [ ] **Step 3: Run tests to verify failure**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: 4 new tests FAIL with `ENOENT` on the migration file. All prior S6.5/S6.6 tests still pass.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_008b_seed_pd_occurrence.sql`:

```sql
-- M1-S6.7 seed 6 occurrence-only system property_defs.
-- Source: foundation-split spec §S6.7 row (line 79); M1-S6.5-prep.md line 101
-- (post-smoke-test scope addition); dec-0019 (occurrence-as-item).
--
-- Filename note: prior plan drafts referenced `011_seed_pd_occurrence.sql`.
-- Renamed to `008b` at S6.7 plan dispatch — sibling pairing with S6.6's
-- `008_seed_pd_regular.sql` for grep clarity; 011 reserved for S6.9 people
-- primitive per foundation-split spec Amendments 2026-05-17 §S6.9.
--
-- Per occurrence-as-item reframe (ADR 0019 2026-05-14):
--   - allowed_kinds=["occurrence"] gates these pds to occurrence rows.
--   - defaulted_active_kinds=["occurrence"] auto-surfaces them in occurrence UI.
--
-- pd-tap: the "this slot was tapped" signal. value_text carries source
--   ("manual" | "nfc" | "widget" | ...). Recorded on every materialize via
--   tapDispatcher → writePath.recordAction (S6.7 wiring).
-- pd-scheduled_at: original slot datetime the occurrence represents.
--   Mirrors items.original_slot for fast pd-keyed queries.
-- pd-actioned_at: when the user actually did it (separate from pd-scheduled_at
--   for late/early backfill analytics).
-- pd-aura: free-text mood/context tag. Carry-over from per-log capture forms.
-- pd-severity: 0..5 numeric severity (skip/late/early/on-time/early-bonus
--   semantics decided at UI sprint).
-- pd-occurrence_color: optional per-occurrence color tag for calendar
--   surfaces (overrides parent's tracker_color if set).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-tap',              'tap',              'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-scheduled_at',     'scheduled_at',     'date',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-actioned_at',      'actioned_at',      'date',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-aura',             'aura',             'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-severity',         'severity',         'number', '{"min":0,"max":5}', NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-occurrence_color', 'occurrence_color', 'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z');
```

- [ ] **Step 5: Register migration in production runner**

Edit `src/db/migrate.ts` MIGRATIONS array — append after the 008 entry:

```typescript
  { name: '008b_seed_pd_occurrence', asset: require('../../migrations/sqlite/migration_008b_seed_pd_occurrence.sql') },
```

- [ ] **Step 6: Fix stale comment in writePath.ts**

Edit `src/db/writePath.ts` line 39 — replace the stale `011_seed_pd_occurrence.sql` reference with `008b_seed_pd_occurrence.sql`:

```typescript
// `pd-tap` injection (S6.5-prep line 109 "ALWAYS including a pd-tap row") is
// NOT implemented in S6.6 — pd-tap is occurrence-only and lands in S6.7's
// 008b_seed_pd_occurrence.sql alongside the materialization handler. S6.6's
// write-path SHAPE supports the future injection without further DAO change.
```

- [ ] **Step 7: Run tests to verify GREEN**

Run:

```bash
npm test -- migrationRoundTrip
```

Expected: all migration-008b tests pass; all prior tests still pass.

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_008b_seed_pd_occurrence.sql \
        src/db/migrate.ts \
        src/db/writePath.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.7: migration 008b — seed 6 occurrence pds (pd-tap, pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color)"
```

---

## Task 2: Migration 010 — templates side table

**Files:**
- Create: `migrations/sqlite/migration_010_templates.sql`
- Modify: `src/db/migrate.ts` (append MIGRATIONS entry)
- Modify: `src/db/__tests__/testDbHelper.ts` (append MIGRATION_FILES entry)
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts` (append describe block)

- [ ] **Step 1: Write failing migration-010 tests**

Append to `migrationRoundTrip.test.ts`:

```typescript
  describe('migration 010 — templates side table', () => {
    test('templates table exists with expected columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(templates)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(byName.id).toBeDefined();
      expect(byName.id.type).toBe('TEXT');
      expect(byName.item_id).toBeDefined();
      expect(byName.item_id.type).toBe('TEXT');
      expect(byName.item_id.notnull).toBe(1);
      expect(byName.clone_count).toBeDefined();
      expect(byName.clone_count.type).toBe('INTEGER');
      expect(byName.clone_count.dflt_value).toBe('0');
      expect(byName.last_cloned_at).toBeDefined();
      expect(byName.last_cloned_at.type).toBe('TEXT');
      expect(byName.created_at).toBeDefined();
      expect(byName.created_at.notnull).toBe(1);
      db.close();
    });

    test('templates.item_id is UNIQUE', () => {
      const db = freshMigratedDb();
      // Seed two items, attempt to template both against the same item_id.
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-1','u-1','Pizza recipe','[]','{}',0,'2026-05-17T00:00:00.000Z');`
      );
      db.prepare(
        `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
         VALUES (?, ?, 0, NULL, ?)`
      ).run('tpl-1', 'itm-1', '2026-05-17T00:00:00.000Z');
      expect(() => {
        db.prepare(
          `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
           VALUES (?, ?, 0, NULL, ?)`
        ).run('tpl-2', 'itm-1', '2026-05-17T00:00:00.000Z');
      }).toThrow(/UNIQUE/);
      db.close();
    });

    test('idx_templates_last_cloned index exists', () => {
      const db = freshMigratedDb();
      const idx = db
        .prepare(
          `SELECT name FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_templates_last_cloned'`
        )
        .get();
      expect(idx).toBeDefined();
      db.close();
    });

    test('templates.item_id FK CASCADE deletes template row when item deleted', () => {
      const db = freshMigratedDb();
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-2','u-1','Email template','[]','{}',0,'2026-05-17T00:00:00.000Z');`
      );
      db.prepare(
        `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
         VALUES (?, ?, 0, NULL, ?)`
      ).run('tpl-3', 'itm-2', '2026-05-17T00:00:00.000Z');
      db.prepare(`DELETE FROM items WHERE id = ?`).run('itm-2');
      const survivors = db
        .prepare(`SELECT COUNT(*) AS n FROM templates WHERE item_id = 'itm-2'`)
        .get() as { n: number };
      expect(survivors.n).toBe(0);
      db.close();
    });
  });
```

- [ ] **Step 2: Append migration filename to testDbHelper**

```typescript
  'migration_008b_seed_pd_occurrence.sql',
  'migration_010_templates.sql',
```

- [ ] **Step 3: Run tests to verify failure**

```bash
npm test -- migrationRoundTrip
```

Expected: all 4 new templates tests FAIL with `ENOENT` or `no such table: templates`.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_010_templates.sql`:

```sql
-- M1-S6.7 templates side table.
-- Source: dec-0016 §key_locks (template intent migrated from items.is_template
-- flag to side table — Path B+C 2026-05-14); foundation-split spec §S6.7 row
-- (DAO line 80: "templatesDao (promote/demote, clone_count bump on
-- use-template + duplicate only — NOT on materialize_occurrence)").
--
-- Why a side table (vs items.is_template flag):
--   - Most items are NOT templates; an items column wastes width.
--   - Promote-to-template + demote-from-template = direct mutation on this
--     row, NOT event-sourced. NS-4 carve-out per dec-0020 framing (UI
--     artifact rather than domain event). Lineage of cloned children still
--     event-sourced via lifecycle:cloned writes (dec-0019).
--   - clone_count + last_cloned_at are aggregate cache fields rebuildable
--     from action_logs lifecycle:cloned events at any time.
--
-- Numbering: 010 (skipped 009 — reserved for S6.9 lt-scope label_type +
-- internal/external labels per foundation-split spec §S6.9 row).

CREATE TABLE templates (
  id              TEXT PRIMARY KEY,
  item_id         TEXT NOT NULL UNIQUE REFERENCES items(id) ON DELETE CASCADE,
  clone_count     INTEGER NOT NULL DEFAULT 0,
  last_cloned_at  TEXT,
  created_at      TEXT NOT NULL
);

CREATE INDEX idx_templates_last_cloned ON templates(last_cloned_at DESC);
```

- [ ] **Step 5: Register migration in production runner**

```typescript
  { name: '010_templates', asset: require('../../migrations/sqlite/migration_010_templates.sql') },
```

- [ ] **Step 6: Run tests GREEN**

```bash
npm test -- migrationRoundTrip
```

Expected: all 4 templates tests pass; all prior tests still pass.

- [ ] **Step 7: Commit**

```bash
git add migrations/sqlite/migration_010_templates.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.7: migration 010 — templates side table (promote/demote intent; clone_count + last_cloned_at cache)"
```

---

## Task 3: Migration 011 — action_logs idempotency-scan index

**Files:**
- Create: `migrations/sqlite/migration_011_action_logs_idempotency_index.sql`
- Modify: `src/db/migrate.ts`
- Modify: `src/db/__tests__/testDbHelper.ts`
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts`

**Context (dec-0023 open_specifics):** expression index on `json_extract(payload, '$.mode')` etc. vs generated-column-backed equivalent. Decided at code time per expo-sqlite capability. SQLite 3.31+ supports both `json_extract` expression indexes AND generated columns; both `better-sqlite3` 11.x and `expo-sqlite` 16.x ship a sufficient SQLite. **Pick: expression index** — fewer columns to maintain, scan predicate maps directly to index keys.

- [ ] **Step 1: Write failing migration-011 tests**

Append to `migrationRoundTrip.test.ts`:

```typescript
  describe('migration 011 — action_logs idempotency-scan index', () => {
    test('composite expression index exists', () => {
      const db = freshMigratedDb();
      const idx = db
        .prepare(
          `SELECT name FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_action_logs_materialize_idem'`
        )
        .get();
      expect(idx).toBeDefined();
      db.close();
    });

    test('index covers expected expressions', () => {
      const db = freshMigratedDb();
      const sql = db
        .prepare(
          `SELECT sql FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_action_logs_materialize_idem'`
        )
        .get() as { sql: string };
      expect(sql.sql).toContain('event_type');
      expect(sql.sql).toContain("json_extract(payload, '$.mode')");
      expect(sql.sql).toContain("json_extract(payload, '$.rule_id')");
      expect(sql.sql).toContain("json_extract(payload, '$.original_slot')");
      db.close();
    });

    test('EXPLAIN QUERY PLAN uses the index for idempotency scan', () => {
      const db = freshMigratedDb();
      // Need at least one row to encourage planner to consider the index.
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-x','u-1','Parent','["scheduled"]','{}',0,'2026-05-17T00:00:00.000Z');
         INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior, source, occurrence_id, payload)
         VALUES ('al-1','itm-x','u-1','2026-05-17T07:00:00.000Z','2026-05-17T07:00:00.000Z',
                 'lifecycle','scheduled','manual','occ-1',
                 '{"mode":"materialize_occurrence","rule_id":"r-1","original_slot":"2026-05-17T07:00:00.000Z"}');`
      );
      const plan = db
        .prepare(
          `EXPLAIN QUERY PLAN
           SELECT item_id FROM action_logs
            WHERE event_type = 'lifecycle'
              AND json_extract(payload, '$.mode') = 'materialize_occurrence'
              AND json_extract(payload, '$.rule_id') = ?
              AND json_extract(payload, '$.original_slot') = ?`
        )
        .all('r-1', '2026-05-17T07:00:00.000Z') as Array<{ detail: string }>;
      const planText = plan.map((r) => r.detail).join(' | ');
      expect(planText).toMatch(/idx_action_logs_materialize_idem/);
      db.close();
    });
  });
```

- [ ] **Step 2: Append filename**

```typescript
  'migration_010_templates.sql',
  'migration_011_action_logs_idempotency_index.sql',
```

- [ ] **Step 3: Run tests to verify failure**

```bash
npm test -- migrationRoundTrip
```

Expected: 3 new index tests FAIL.

- [ ] **Step 4: Author the migration**

Create `migrations/sqlite/migration_011_action_logs_idempotency_index.sql`:

```sql
-- M1-S6.7 composite index on action_logs for materialize_occurrence
-- idempotency scan.
-- Source: dec-0023 §key_locks line "Index requirement on action_logs for
-- O(log n) scan: composite index on (event_type, json_extract(payload,
-- '$.mode'), json_extract(payload, '$.rule_id'), json_extract(payload,
-- '$.original_slot')) via expression index OR generated-column-backed
-- equivalent."
--
-- Choice: expression index. Both better-sqlite3 11.x + expo-sqlite 16.x
-- ship SQLite 3.40+ which supports json_extract() in CREATE INDEX directly.
-- Generated-column path would add 3 cols to the wide action_logs row for
-- no scan-cost advantage — rejected.
--
-- Scan predicate (materializationHandler.scanForExistingMaterialization):
--   SELECT item_id FROM action_logs
--    WHERE event_type = 'lifecycle'
--      AND json_extract(payload, '$.mode') = 'materialize_occurrence'
--      AND json_extract(payload, '$.rule_id') = ?
--      AND json_extract(payload, '$.original_slot') = ?
--    LIMIT 1
--
-- The index covers all four predicates left-to-right. Lookups are O(log n).

CREATE INDEX idx_action_logs_materialize_idem
  ON action_logs(
    event_type,
    json_extract(payload, '$.mode'),
    json_extract(payload, '$.rule_id'),
    json_extract(payload, '$.original_slot')
  );
```

- [ ] **Step 5: Register migration**

```typescript
  { name: '011_action_logs_idempotency_index', asset: require('../../migrations/sqlite/migration_011_action_logs_idempotency_index.sql') },
```

- [ ] **Step 6: Run tests GREEN**

```bash
npm test -- migrationRoundTrip
```

Expected: all 3 tests pass. If `EXPLAIN QUERY PLAN` test fails — SQLite is choosing a different scan order. Verify the SQL pattern in `scanForExistingMaterialization` (Task 7) emits the predicate exactly as written above and matches index column order.

- [ ] **Step 7: Commit**

```bash
git add migrations/sqlite/migration_011_action_logs_idempotency_index.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.7: migration 011 — composite expression index on action_logs for materialize_occurrence idempotency scan"
```

---

## Task 4: Type additions in src/types/index.ts

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Append types to src/types/index.ts**

Append after the existing exports (after `RecordActionResult`, before label types — keep entity-shape types grouped):

```typescript
// ── M1-S6.7 lineage + materialization + dispatcher types ────────────────────

// Templates side table row (migration 010). Promote-to-template + clone_count
// bump are direct mutations on this row (NS-4 carve-out — UI artifact rather
// than domain event); lineage of cloned children still flows through
// lifecycle:cloned in action_logs.
export interface TemplateRow {
  id: ID;
  item_id: ID;
  clone_count: number;
  last_cloned_at?: string | null;
  created_at: string;
}

// lifecycle:cloned.mode enum (dec-0016 §key_locks; dec-0019 amendment 2026-05-14
// added 'materialize_occurrence'). Payload shape varies per mode.
export type CloneMode = 'use-template' | 'duplicate' | 'materialize_occurrence';

// Payload of a lifecycle:cloned action_logs row. `rule_id` + `original_slot`
// present iff mode='materialize_occurrence'. `source_item_id` present iff
// mode∈{use-template,duplicate}.
export interface LifecycleClonedPayload extends JSONObject {
  mode: CloneMode;
  rule_id?: string;
  original_slot?: string;
  source_item_id?: ID;
}

// Other lifecycle payloads covered by rebuild canary phase 2 (Task 15).
export interface LifecycleArchivedPayload extends JSONObject {
  reason?: 'user_initiated';
}

export interface LifecycleLabelAssignedPayload extends JSONObject {
  label_id: ID;
  assignment_id: ID;
  // 'attached' = new edge, 'detached' = edge removed.
  direction: 'attached' | 'detached';
}

// Tap gesture context (CONTEXT.md §"Interaction model"). Drives dispatcher
// branch via behavior composition.
export type TapGesture =
  | 'right_half_tap'
  | 'nfc'
  | 'log_button'
  | 'widget'
  | 'webhook'
  | 'api';

// dispatchTap return. `target_item_id=null` AND `reject_reason` set =
// dispatcher decided not to record (e.g. per-log-fields outside range).
// Caller never calls writePath.recordAction in that case; surfaces the
// reason to the user in S6.10+ UI sprints.
export interface TapDispatchResult {
  target_item_id: ID | null;
  fields: RecordActionFieldInput[];
  // Optional lifecycle_payload returned for callers that need to emit
  // a lifecycle row (e.g. on first materialize). dispatcher does NOT call
  // writePath itself — caller composes the RecordActionInput.
  lifecycle_payload?: LifecycleClonedPayload;
  // Suggested behavior tag for the action_logs row.
  behavior?: BehaviorName | null;
  // When target_item_id=null, why? "out_of_range" | "no_behavior_handler" | ...
  reject_reason?: string;
}

// Cascade modes for deleteItem + editAncestor (foundation-split §Amendments
// 2026-05-17 §S6.7 amendment). past/stats independent axes on delete.
export interface CascadeDeleteOptions {
  // past: keep past materialized occurrences (default) OR drop them.
  past: 'keep' | 'drop';
  // stats: preserve action_logs of past occurrences (default) OR drop them.
  // Only meaningful when past='drop'; otherwise stats unused.
  stats: 'preserve' | 'drop';
}

// Cascade modes for editAncestor — edit fans out to descendants.
// forward = only future-dated occurrences (default per delete-forward lock)
// all     = past + future
// none    = only the ancestor itself
export type CascadeMode = 'forward' | 'all' | 'none';

export interface CascadeEditOptions {
  cascade: CascadeMode;
  // ISO 8601 datetime — boundary for 'forward'. Default = now().
  cutoff?: string;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run:

```bash
npx tsc --noEmit
```

Expected: no errors. Types are forward-declared (no runtime impact).

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "S6.7: add lineage/materialization/dispatcher types (TemplateRow, CloneMode, TapDispatchResult, CascadeDeleteOptions, CascadeEditOptions, lifecycle payload shapes)"
```

---

## Task 5: templatesDao.ts — promote/demote/clone_count

**Files:**
- Create: `src/db/templatesDao.ts`
- Create: `src/db/__tests__/templatesDao.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/db/__tests__/templatesDao.test.ts`:

```typescript
import * as templatesDao from '../templatesDao';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function seedItem(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>, id: string, name: string): Promise<void> {
  return adapter.runAsync(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, '2026-05-17T00:00:00.000Z')`,
    id, name
  );
}

describe('templatesDao', () => {
  test('promoteToTemplate creates one row per item, idempotent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-recipe', 'Pizza recipe');

    const first = await templatesDao.promoteToTemplate('itm-recipe');
    expect(first.item_id).toBe('itm-recipe');
    expect(first.clone_count).toBe(0);
    expect(first.last_cloned_at).toBeNull();

    // Idempotent: second call returns the existing template row.
    const second = await templatesDao.promoteToTemplate('itm-recipe');
    expect(second.id).toBe(first.id);

    templatesDao.__clearTestDb();
    db.close();
  });

  test('demoteFromTemplate deletes the row', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-x', 'Stuff');
    await templatesDao.promoteToTemplate('itm-x');
    expect(await templatesDao.getTemplateByItemId('itm-x')).not.toBeNull();
    await templatesDao.demoteFromTemplate('itm-x');
    expect(await templatesDao.getTemplateByItemId('itm-x')).toBeNull();
    templatesDao.__clearTestDb();
    db.close();
  });

  test('bumpCloneCount increments clone_count and sets last_cloned_at', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-y', 'Template');
    await templatesDao.promoteToTemplate('itm-y');
    const now = '2026-05-17T08:00:00.000Z';
    await templatesDao.bumpCloneCount('itm-y', now);
    const row = await templatesDao.getTemplateByItemId('itm-y');
    expect(row!.clone_count).toBe(1);
    expect(row!.last_cloned_at).toBe(now);

    const later = '2026-05-17T09:00:00.000Z';
    await templatesDao.bumpCloneCount('itm-y', later);
    const row2 = await templatesDao.getTemplateByItemId('itm-y');
    expect(row2!.clone_count).toBe(2);
    expect(row2!.last_cloned_at).toBe(later);
    templatesDao.__clearTestDb();
    db.close();
  });

  test('bumpCloneCount on non-template item throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-z', 'Not a template');
    await expect(templatesDao.bumpCloneCount('itm-z', '2026-05-17T08:00:00.000Z'))
      .rejects.toThrow(/not a template/i);
    templatesDao.__clearTestDb();
    db.close();
  });

  test('FK cascade — deleting the item drops its template row', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-a', 'Doomed');
    await templatesDao.promoteToTemplate('itm-a');
    await adapter.runAsync(`DELETE FROM items WHERE id = ?`, 'itm-a');
    expect(await templatesDao.getTemplateByItemId('itm-a')).toBeNull();
    templatesDao.__clearTestDb();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- templatesDao
```

Expected: all 5 tests FAIL with `Cannot find module '../templatesDao'`.

- [ ] **Step 3: Write minimal implementation**

Create `src/db/templatesDao.ts`:

```typescript
import type { TemplateRow, ID } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

// ── Test seam (matches writePath/itemPropertiesDao pattern from S6.6) ────────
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

interface TemplateRowDb {
  id: string;
  item_id: string;
  clone_count: number;
  last_cloned_at: string | null;
  created_at: string;
}

function rowToTemplate(row: TemplateRowDb): TemplateRow {
  return {
    id: row.id,
    item_id: row.item_id,
    clone_count: row.clone_count,
    last_cloned_at: row.last_cloned_at,
    created_at: row.created_at,
  };
}

export async function getTemplateByItemId(item_id: ID): Promise<TemplateRow | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<TemplateRowDb>(
    `SELECT id, item_id, clone_count, last_cloned_at, created_at
       FROM templates WHERE item_id = ?`,
    item_id
  );
  return row ? rowToTemplate(row) : null;
}

// Idempotent: if the item is already a template, returns the existing row
// rather than throwing on the UNIQUE(item_id) constraint.
export async function promoteToTemplate(item_id: ID): Promise<TemplateRow> {
  const existing = await getTemplateByItemId(item_id);
  if (existing) return existing;
  const handle = await db();
  const id = newId();
  const created_at = new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
     VALUES (?, ?, 0, NULL, ?)`,
    id,
    item_id,
    created_at
  );
  return { id, item_id, clone_count: 0, last_cloned_at: null, created_at };
}

export async function demoteFromTemplate(item_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM templates WHERE item_id = ?`, item_id);
}

// Increment clone_count and set last_cloned_at. Caller passes the timestamp
// (typically the actioned_at of the lifecycle:cloned event) so this DAO has no
// implicit clock — keeps tests deterministic.
//
// Throws if the item is not a template. Callers MUST promoteToTemplate first
// for use-template clones, OR skip the bump for materialize_occurrence (which
// per spec line 80 does NOT bump clone_count regardless of template status).
export async function bumpCloneCount(item_id: ID, at: string): Promise<void> {
  const handle = await db();
  const existing = await getTemplateByItemId(item_id);
  if (!existing) {
    throw new Error(`bumpCloneCount: item ${item_id} is not a template`);
  }
  await handle.runAsync(
    `UPDATE templates
        SET clone_count = clone_count + 1,
            last_cloned_at = ?
      WHERE item_id = ?`,
    at,
    item_id
  );
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- templatesDao
```

Expected: all 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/templatesDao.ts src/db/__tests__/templatesDao.test.ts
git commit -m "S6.7: templatesDao — promote/demote/bumpCloneCount + getTemplateByItemId (NS-4 carve-out: direct mutation; lineage still event-sourced)"
```

---

## Task 6: itemsDao.clone() — 3 modes

**Files:**
- Modify: `src/db/itemsDao.ts`
- Create test rows inline in this task; full cascade/dispatcher tests follow in Tasks 7–14.

**Contract:**
- `clone(source_id, mode, options)` returns the new child `Item`.
- For `mode='use-template'`: child is a fresh independent regular-kind copy of source; bump source's clone_count.
- For `mode='duplicate'`: same as use-template but does NOT require source to be a template; bump only if source IS a template.
- For `mode='materialize_occurrence'`: child is kind='occurrence', `cloned_from_id=source.id`, `origin_id=source.origin_id ?? source.id`, `original_slot=options.original_slot` (required), NO clone_count bump regardless.
- Every clone writes ONE `lifecycle:cloned` event via `writePath.recordAction({ lifecycle_payload: {...} })`.

- [ ] **Step 1: Write failing clone tests**

Append to a NEW file `src/db/__tests__/itemsDaoClone.test.ts`:

```typescript
import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as writePath from '../writePath';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  templatesDao.__clearTestDb();
  writePath.__clearTestDb();
}

describe('itemsDao.clone', () => {
  test('use-template: makes a regular independent copy + bumps clone_count', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Pizza recipe',
      behaviors: ['per-log-fields'],
      behavior_config: { 'per-log-fields': { intent: 'tracker' } },
    });
    await templatesDao.promoteToTemplate(source.id);

    const child = await itemsDao.clone(source.id, 'use-template', {
      user_id: 'u-1',
    });
    expect(child.kind).toBe('regular');
    expect(child.cloned_from_id).toBe(source.id);
    expect(child.origin_id).toBe(source.id);
    expect(child.original_slot).toBeNull();
    expect(child.name).toBe(source.name);
    expect(child.behaviors).toEqual(source.behaviors);

    const tpl = await templatesDao.getTemplateByItemId(source.id);
    expect(tpl!.clone_count).toBe(1);
    expect(tpl!.last_cloned_at).not.toBeNull();

    const logs = await adapter.getAllAsync<{
      event_type: string;
      payload: string;
    }>(`SELECT event_type, payload FROM action_logs WHERE item_id = ?`, child.id);
    expect(logs).toHaveLength(1);
    expect(logs[0].event_type).toBe('lifecycle');
    const payload = JSON.parse(logs[0].payload);
    expect(payload.mode).toBe('use-template');
    expect(payload.source_item_id).toBe(source.id);

    clearAll();
    db.close();
  });

  test('duplicate: copies source even when source is NOT a template (no bump)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'One-off' });
    const child = await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });
    expect(child.cloned_from_id).toBe(source.id);
    expect(child.origin_id).toBe(source.id);
    expect(await templatesDao.getTemplateByItemId(source.id)).toBeNull();

    clearAll();
    db.close();
  });

  test('duplicate: bumps clone_count when source IS a template', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'Tpl' });
    await templatesDao.promoteToTemplate(source.id);
    await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });
    const tpl = await templatesDao.getTemplateByItemId(source.id);
    expect(tpl!.clone_count).toBe(1);

    clearAll();
    db.close();
  });

  test('materialize_occurrence: child kind=occurrence + original_slot + origin_id chain', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
    });
    await templatesDao.promoteToTemplate(parent.id);

    const child = await itemsDao.clone(parent.id, 'materialize_occurrence', {
      user_id: 'u-1',
      original_slot: '2026-05-17T07:00:00.000Z',
      rule_id: 'rule-abc',
    });
    expect(child.kind).toBe('occurrence');
    expect(child.original_slot).toBe('2026-05-17T07:00:00.000Z');
    expect(child.origin_id).toBe(parent.id);

    // Per spec line 80: materialize_occurrence does NOT bump clone_count.
    const tpl = await templatesDao.getTemplateByItemId(parent.id);
    expect(tpl!.clone_count).toBe(0);

    const logs = await adapter.getAllAsync<{
      event_type: string;
      payload: string;
    }>(`SELECT event_type, payload FROM action_logs WHERE item_id = ?`, child.id);
    expect(logs).toHaveLength(1);
    const payload = JSON.parse(logs[0].payload);
    expect(payload.mode).toBe('materialize_occurrence');
    expect(payload.rule_id).toBe('rule-abc');
    expect(payload.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('materialize_occurrence chains origin_id (grandchild points at root)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const root = await itemsDao.createItem({ user_id: 'u-1', name: 'Root' });
    const mid = await itemsDao.clone(root.id, 'duplicate', { user_id: 'u-1' });
    // mid.origin_id = root.id by duplicate-mode contract.
    const grand = await itemsDao.clone(mid.id, 'materialize_occurrence', {
      user_id: 'u-1',
      original_slot: '2026-05-17T08:00:00.000Z',
      rule_id: 'rule-x',
    });
    expect(grand.cloned_from_id).toBe(mid.id);
    expect(grand.origin_id).toBe(root.id); // chained through mid.origin_id

    clearAll();
    db.close();
  });

  test('materialize_occurrence without original_slot throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({ user_id: 'u-1', name: 'Daily' });
    await expect(
      // @ts-expect-error — deliberate missing required field.
      itemsDao.clone(parent.id, 'materialize_occurrence', { user_id: 'u-1' })
    ).rejects.toThrow(/original_slot/);

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- itemsDaoClone
```

Expected: all 6 tests FAIL with `itemsDao.clone is not a function`.

- [ ] **Step 3: Implement clone() in itemsDao.ts**

Add to the top of `src/db/itemsDao.ts`, replacing the current import block and appending the test seam + clone helper:

```typescript
import type { SQLiteBindValue } from 'expo-sqlite';
import type {
  BehaviorName,
  CloneMode,
  ID,
  Item,
  ItemKind,
  JSONObject,
  LifecycleClonedPayload,
} from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';
import * as templatesDao from './templatesDao';
import * as writePath from './writePath';

// ── Test seam (parity w/ writePath / templatesDao) ──────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}
```

Then update `getItemById` / `listItems` / `createItem` / `updateItem` / `archiveItem` / `unarchiveItem` to call `dbHandle()` instead of `getDatabase()` directly. (Pure refactor — production behavior unchanged; tests gain a seam.)

Then append the clone helper:

```typescript
export interface CloneOptionsBase {
  user_id: ID;
}

export interface UseTemplateOptions extends CloneOptionsBase {
  // Optional: override child's name. Default = source's name.
  name?: string;
}

export interface DuplicateOptions extends CloneOptionsBase {
  name?: string;
}

export interface MaterializeOccurrenceOptions extends CloneOptionsBase {
  original_slot: string; // ISO 8601; REQUIRED for materialize_occurrence.
  rule_id: string;       // Fragment uuid from pd-recurrence.
}

export type CloneOptions =
  | UseTemplateOptions
  | DuplicateOptions
  | MaterializeOccurrenceOptions;

// 3-mode clone. Writes child row + ONE lifecycle:cloned event.
// Caller MUST inject test handles before calling under tests (itemsDao,
// templatesDao, writePath). In production, all three modules resolve to the
// same singleton expo-sqlite DB.
export async function clone(
  source_id: ID,
  mode: CloneMode,
  options: CloneOptions
): Promise<Item> {
  const source = await getItemById(source_id);
  if (!source) throw new Error(`clone: source item ${source_id} not found`);

  if (mode === 'materialize_occurrence') {
    const opts = options as MaterializeOccurrenceOptions;
    if (!opts.original_slot) {
      throw new Error('clone: materialize_occurrence requires original_slot');
    }
    if (!opts.rule_id) {
      throw new Error('clone: materialize_occurrence requires rule_id');
    }
  }

  const handle = await dbHandle();
  const child_id = newId();
  const created_at = new Date().toISOString();

  // Lineage cols:
  //   cloned_from_id = source.id always.
  //   origin_id      = source.origin_id ?? source.id (chains lineage).
  //   kind           = 'occurrence' iff mode='materialize_occurrence'.
  //   original_slot  = options.original_slot iff occurrence.
  const isOccurrence = mode === 'materialize_occurrence';
  const childKind: ItemKind = isOccurrence ? 'occurrence' : 'regular';
  const originId = source.origin_id ?? source.id;
  const original_slot = isOccurrence
    ? (options as MaterializeOccurrenceOptions).original_slot
    : null;
  const childName =
    (options as UseTemplateOptions | DuplicateOptions).name ?? source.name;

  await handle.runAsync(
    `INSERT INTO items
       (id, user_id, name, notes, behaviors, behavior_config, is_archived,
        kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, NULL, ?)`,
    child_id,
    options.user_id,
    childName,
    source.notes ?? null,
    JSON.stringify(source.behaviors),
    JSON.stringify(source.behavior_config),
    childKind,
    source.id,
    originId,
    original_slot,
    created_at
  );

  // Compose lifecycle:cloned payload per CloneMode (dec-0019 amendment).
  const payload: LifecycleClonedPayload = isOccurrence
    ? {
        mode: 'materialize_occurrence',
        rule_id: (options as MaterializeOccurrenceOptions).rule_id,
        original_slot: original_slot!,
      }
    : { mode, source_item_id: source.id };

  await writePath.recordAction({
    item_id: child_id,
    user_id: options.user_id,
    source: 'api',
    behavior: null,
    actioned_at: created_at,
    lifecycle_payload: payload as JSONObject,
  });

  // clone_count bump (use-template + duplicate only; NOT materialize_occurrence).
  if (!isOccurrence) {
    const tpl = await templatesDao.getTemplateByItemId(source.id);
    if (tpl) {
      await templatesDao.bumpCloneCount(source.id, created_at);
    }
    // If duplicate-mode + source not a template, no bump. That's by design.
  }

  const child = await getItemById(child_id);
  if (!child) throw new Error(`clone: failed to read back child ${child_id}`);
  return child;
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- itemsDaoClone
```

Expected: all 6 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/itemsDao.ts src/db/__tests__/itemsDaoClone.test.ts
git commit -m "S6.7: itemsDao.clone(source, mode, options) — 3 modes (use-template, duplicate, materialize_occurrence); writes lifecycle:cloned via writePath; bumps clone_count for non-occurrence modes"
```

---

## Task 7: materializationHandler.ts — global queue + materializeIfNeeded

**Files:**
- Create: `src/db/materializationHandler.ts`

Per dec-0023:
- Global Promise-chain serializer (no per-origin queues).
- Stateless `action_logs` scan (no in-memory map).
- Idempotency key: `(origin_id, rule_id, original_slot)`.
- Single critical section per call: scan → if hit return existing item_id, else `clone(...materialize_occurrence)` + return new child.

- [ ] **Step 1: Write minimal materializeIfNeeded test (single-call happy path)**

Create `src/db/__tests__/materializationHandler.test.ts`:

```typescript
import * as handler from '../materializationHandler';
import * as itemsDao from '../itemsDao';
import * as writePath from '../writePath';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
}

describe('materializationHandler.materializeIfNeeded', () => {
  test('first call materializes a new occurrence child', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
    });

    const child_id = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-7am-daily',
      original_slot: '2026-05-17T07:00:00.000Z',
    });

    const child = await itemsDao.getItemById(child_id);
    expect(child).not.toBeNull();
    expect(child!.kind).toBe('occurrence');
    expect(child!.origin_id).toBe(parent.id);
    expect(child!.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('second call w/ same (origin_id, rule_id, slot) returns SAME child_id (idempotent)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });

    const a = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-x',
      original_slot: '2026-05-17T07:00:00.000Z',
    });
    const b = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-x',
      original_slot: '2026-05-17T07:00:00.000Z',
    });

    expect(b).toBe(a);

    // One child row, one lifecycle:cloned event.
    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    const events = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') = 'materialize_occurrence'
          AND json_extract(payload, '$.rule_id') = ?
          AND json_extract(payload, '$.original_slot') = ?`,
      'rule-x',
      '2026-05-17T07:00:00.000Z'
    );
    expect(events).toHaveLength(1);

    clearAll();
    db.close();
  });

  test('different rule_ids at same slot legitimately produce two children', async () => {
    // Stacked rules: vitamin 7am daily + Tue/Thu extra dose, both fire same slot.
    // Per dec-0019 amendment 2026-05-16 + dec-0023 idempotency key, rule_id
    // discriminates — 2 children, no collision.
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin',
      behaviors: ['scheduled'],
    });
    const c1 = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-daily-7am',
      original_slot: '2026-05-19T07:00:00.000Z',
    });
    const c2 = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-tue-thu-extra',
      original_slot: '2026-05-19T07:00:00.000Z',
    });

    expect(c2).not.toBe(c1);
    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(2);

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- materializationHandler
```

Expected: 3 tests FAIL with `Cannot find module '../materializationHandler'`.

- [ ] **Step 3: Write minimal implementation**

Create `src/db/materializationHandler.ts`:

```typescript
import type { ID } from '../types';
import { getDatabase } from './db';
import * as itemsDao from './itemsDao';

// ── Test seam ───────────────────────────────────────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

// ── Global queue (dec-0023 §key_locks "Queue scope = global") ───────────────
// Single Promise-chain serializer across ALL origins. Per-origin parallel
// queues FORECLOSED for M1 (single-user local-first, zero contention to
// localize). Sequential processing per JS event-loop — each enqueue()d fn
// awaits the prior chain link before proceeding.
//
// Errors propagate per-call but do NOT break the chain (.catch swallows after
// rethrow so subsequent enqueues remain serialized).
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn); // run regardless of prior failure
  // Keep the chain serialized but swallow errors on the shared variable so a
  // single failure doesn't poison subsequent enqueues. Callers still get the
  // rejection via the returned promise.
  queue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

// Test-only: drop the in-flight chain. Use in test teardown to avoid cross-
// test contamination of pending materialize calls.
export function __resetQueue(): void {
  queue = Promise.resolve();
}

// ── Idempotency scan (dec-0023 §key_locks "Idempotency check = event-log scan") ──
async function scanForExistingMaterialization(
  origin_id: ID,
  rule_id: string,
  original_slot: string
): Promise<ID | null> {
  const handle = await dbHandle();
  // The scan target is the lifecycle:cloned event itself (not the child item)
  // — we look for the durable record per dec-0023, then return its item_id.
  const row = await handle.getFirstAsync<{ item_id: string }>(
    `SELECT item_id FROM action_logs
      WHERE event_type = 'lifecycle'
        AND json_extract(payload, '$.mode') = 'materialize_occurrence'
        AND json_extract(payload, '$.rule_id') = ?
        AND json_extract(payload, '$.original_slot') = ?
      LIMIT 1`,
    rule_id,
    original_slot
  );
  return row ? row.item_id : null;
}

export interface MaterializeIfNeededInput {
  user_id: ID;
  origin_id: ID;
  rule_id: string;
  original_slot: string; // ISO 8601 datetime; the frozen rule-slot.
}

// Returns the occurrence child item_id for (origin_id, rule_id, original_slot).
// Creates one if it doesn't exist; returns existing one if it does.
//
// Atomicity: scan → maybe-INSERT lives inside the global queue's critical
// section. Concurrent callers see consistent state because all enqueue on the
// same chain (JS event-loop = single-threaded).
//
// The child INSERT + lifecycle:cloned event write happen inside writePath's
// SQLite transaction (transitively via itemsDao.clone); the queue serializes
// the *scan→maybe-clone* sequence so two concurrent callers never both pass
// the scan-miss check.
export async function materializeIfNeeded(
  input: MaterializeIfNeededInput
): Promise<ID> {
  return enqueue(async () => {
    const existing = await scanForExistingMaterialization(
      input.origin_id,
      input.rule_id,
      input.original_slot
    );
    if (existing) return existing;

    const child = await itemsDao.clone(input.origin_id, 'materialize_occurrence', {
      user_id: input.user_id,
      original_slot: input.original_slot,
      rule_id: input.rule_id,
    });
    return child.id;
  });
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- materializationHandler
```

Expected: all 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/materializationHandler.ts src/db/__tests__/materializationHandler.test.ts
git commit -m "S6.7: materializationHandler.materializeIfNeeded — global Promise-chain queue + stateless event-log scan (per dec-0023 LOCKED architecture)"
```

---

## Task 8: materializationHandler race-safety test (fault injection)

**Files:**
- Modify: `src/db/__tests__/materializationHandler.test.ts`

Fault-injection test (dec-0023 §open_specifics "Fault injection test surface"): two concurrent `materializeIfNeeded` calls on the same `(origin_id, rule_id, slot)` must produce exactly one child row, one lifecycle:cloned event, and BOTH calls must return the SAME child_id.

- [ ] **Step 1: Add race-safety test**

Append to `src/db/__tests__/materializationHandler.test.ts` inside the existing `describe('materializationHandler.materializeIfNeeded', ...)`:

```typescript
  test('race: 2 concurrent calls on same (origin, rule, slot) → 1 child', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });

    const inputs = {
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-race',
      original_slot: '2026-05-17T07:00:00.000Z',
    };

    // Fire both before awaiting either — they enqueue back-to-back on the
    // global Promise chain. Per dec-0023, the queue serializes the scan→
    // clone sequence; the second call sees the first's lifecycle:cloned
    // row and returns its child_id.
    const [a, b] = await Promise.all([
      handler.materializeIfNeeded(inputs),
      handler.materializeIfNeeded(inputs),
    ]);

    expect(b).toBe(a);

    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    const events = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') = 'materialize_occurrence'`
    );
    expect(events).toHaveLength(1);

    clearAll();
    db.close();
  });

  test('race: 10 concurrent calls all return the same child_id', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });
    const inputs = {
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-storm',
      original_slot: '2026-05-17T08:00:00.000Z',
    };

    const results = await Promise.all(
      Array.from({ length: 10 }, () => handler.materializeIfNeeded(inputs))
    );
    expect(new Set(results).size).toBe(1);

    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    clearAll();
    db.close();
  });
```

- [ ] **Step 2: Run tests GREEN**

```bash
npm test -- materializationHandler
```

Expected: 5 tests pass (3 from Task 7 + 2 race tests). If 10-concurrent fails with multiple children: the global queue is not serializing — verify `enqueue` returns the `.then`-chained promise AND mutates the shared `queue` variable.

- [ ] **Step 3: Commit**

```bash
git add src/db/__tests__/materializationHandler.test.ts
git commit -m "S6.7: materializationHandler race-safety tests (2-call + 10-call concurrent storm — global queue serializes scan→clone)"
```

---

## Task 9: tapDispatcher — basic shape + tapMatchCompletable

**Files:**
- Create: `src/db/tapDispatcher.ts`
- Create: `src/db/__tests__/tapDispatcher.test.ts`

**Contract:** `dispatchTap({item_id, tap_timestamp, gesture})` returns `{target_item_id, fields, lifecycle_payload?, behavior?, reject_reason?}`. Caller composes a `RecordActionInput` from this result + invokes `writePath.recordAction`. Dispatcher itself NEVER writes — pure function over the current items state.

**Branches (dec-0014 Amendment 2026-05-15 + dec-0017 lock #5):**
- `completable` in behaviors → tapMatchCompletable (±10% backfill window for recurring; direct mark for non-recurring)
- `per-log-fields` in behaviors → tapMatchPerLogFields (range gate for recurring; direct capture for non-recurring)
- `countable` in behaviors → tapMatchCountable (+1 tally, no slot-matching)

If multiple behaviors match, precedence: `completable > per-log-fields > countable` (completable is the most "user did the structured thing"; tracker logs are softer; tally is the floor).

- [ ] **Step 1: Write tests for completable branch**

Create `src/db/__tests__/tapDispatcher.test.ts`:

```typescript
import * as dispatcher from '../tapDispatcher';
import * as itemsDao from '../itemsDao';
import * as writePath from '../writePath';
import * as handler from '../materializationHandler';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
  dispatcher.__setTestDb(adapter as unknown as Parameters<typeof dispatcher.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
  dispatcher.__clearTestDb();
}

describe('tapDispatcher — completable branch', () => {
  test('non-recurring completable: direct mark on parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Buy milk',
      behaviors: ['completable'],
    });

    const result = await dispatcher.dispatchTap({
      item_id: todo.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(todo.id);
    expect(result.behavior).toBe('completable');
    const fieldPdIds = result.fields.map((f) => f.property_def_id);
    expect(fieldPdIds).toContain('pd-tap');
    expect(result.lifecycle_payload).toBeUndefined();

    clearAll();
    db.close();
  });

  test('recurring completable, tap inside ±10% of slot → materialize past slot', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    // Daily 7am vitamin. Recurrence interval = 86_400_000 ms.
    // 10% window = ±2_592_000 ms = ±43.2 minutes around the slot.
    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Tap at 6:30am — 30 minutes before the 7am slot. Within ±43.2 min window.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T06:30:00.000Z',
      gesture: 'right_half_tap',
    });

    expect(result.target_item_id).not.toBeNull();
    expect(result.target_item_id).not.toBe(parent.id); // a materialized child
    const child = await itemsDao.getItemById(result.target_item_id!);
    expect(child!.kind).toBe('occurrence');
    expect(child!.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('recurring completable, tap OUTSIDE ±10% → next slot (no backfill)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Tap at 9:00am — 2hr after 7am slot. Outside the ±43.2-min window.
    // Expected: bind to NEXT slot (tomorrow 7am), backfilling treats today's
    // 7am as missed.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T09:00:00.000Z',
      gesture: 'right_half_tap',
    });

    expect(result.target_item_id).not.toBeNull();
    const child = await itemsDao.getItemById(result.target_item_id!);
    expect(child!.original_slot).toBe('2026-05-18T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('completable already-completed past slot → tap maps to next slot', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Pre-materialize today's slot AND mark it completed.
    const child_id = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-7am-daily',
      original_slot: '2026-05-17T07:00:00.000Z',
    });
    await writePath.recordAction({
      item_id: child_id,
      user_id: 'u-1',
      source: 'manual',
      behavior: 'completable',
      actioned_at: '2026-05-17T07:05:00.000Z',
      fields: [
        { property_def_id: 'pd-actioned_at', value_date: '2026-05-17T07:05:00.000Z' },
        { property_def_id: 'pd-tap', value_text: 'manual' },
      ],
    });

    // Tap again at 6:30am the same day — today's slot is already complete,
    // expected: bind to TOMORROW's slot, NOT re-complete today's.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T06:30:00.000Z',
      gesture: 'right_half_tap',
    });

    const newChild = await itemsDao.getItemById(result.target_item_id!);
    expect(newChild!.original_slot).toBe('2026-05-18T07:00:00.000Z');

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- tapDispatcher
```

Expected: 4 tests FAIL with `Cannot find module '../tapDispatcher'`.

- [ ] **Step 3: Implement tapDispatcher.ts (completable branch only — other branches in Task 10)**

Create `src/db/tapDispatcher.ts`:

```typescript
import type {
  BehaviorName,
  ID,
  Item,
  JSONObject,
  RecordActionFieldInput,
  SourceName,
  TapDispatchResult,
  TapGesture,
} from '../types';
import { getDatabase } from './db';
import * as itemsDao from './itemsDao';
import * as handler from './materializationHandler';

// ── Test seam ───────────────────────────────────────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

// ── Dispatch entry ──────────────────────────────────────────────────────────
export interface DispatchTapInput {
  item_id: ID;
  tap_timestamp: string; // ISO 8601
  gesture: TapGesture;
  user_id?: ID; // Pulled from item if omitted (test convenience).
  // Optional explicit source for the eventual recordAction. Default derived
  // from gesture: nfc→'nfc', widget→'widget', else 'manual'.
  source?: SourceName;
}

export async function dispatchTap(input: DispatchTapInput): Promise<TapDispatchResult> {
  const item = await itemsDao.getItemById(input.item_id);
  if (!item) {
    return { target_item_id: null, fields: [], reject_reason: 'item_not_found' };
  }

  // Precedence (NS-3 user mental model): completable > per-log-fields > countable.
  if (item.behaviors.includes('completable')) {
    return tapMatchCompletable(item, input);
  }
  if (item.behaviors.includes('per-log-fields')) {
    return tapMatchPerLogFields(item, input);
  }
  if (item.behaviors.includes('countable')) {
    return tapMatchCountable(item, input);
  }
  return { target_item_id: null, fields: [], reject_reason: 'no_behavior_handler' };
}

// ── completable branch ──────────────────────────────────────────────────────
// Recurring (has scheduled + rule_id + interval_ms in behavior_config.scheduled):
//   1. Find candidate slot near tap_timestamp via slots[] + recurrence.
//   2. If tap is within ±10% of interval around that slot AND the slot isn't
//      already completed, materialize that slot and return.
//   3. Otherwise, materialize the NEXT slot relative to tap_timestamp.
// Non-recurring:
//   Direct mark on the parent item itself (no materialization).
async function tapMatchCompletable(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  const tapAtMs = Date.parse(input.tap_timestamp);
  const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? null;
  const interval_ms = (sched?.interval_ms as number | undefined) ?? null;
  const rule_id = (sched?.rule_id as string | undefined) ?? null;
  const slotsRaw = (sched?.slots as string[] | undefined) ?? null;

  const isRecurring =
    item.behaviors.includes('scheduled') &&
    interval_ms != null &&
    rule_id != null &&
    slotsRaw != null &&
    slotsRaw.length > 0;

  if (!isRecurring) {
    // Direct mark on parent — no materialization, no slot.
    return {
      target_item_id: item.id,
      fields: completableFields(input),
      behavior: 'completable',
    };
  }

  const window_ms = Math.round(interval_ms! * 0.1);
  const candidate = nearestSlot(tapAtMs, slotsRaw!, interval_ms!);
  const candidateMs = Date.parse(candidate);
  const inWindow = Math.abs(tapAtMs - candidateMs) <= window_ms;

  // Choose the slot to bind to.
  let chosen_slot: string;
  if (inWindow && !(await slotCompleted(item.origin_id ?? item.id, rule_id!, candidate))) {
    chosen_slot = candidate;
  } else {
    chosen_slot = nextSlotAfter(tapAtMs, slotsRaw!, interval_ms!);
  }

  const child_id = await handler.materializeIfNeeded({
    user_id: input.user_id ?? item.user_id,
    origin_id: item.origin_id ?? item.id,
    rule_id: rule_id!,
    original_slot: chosen_slot,
  });

  return {
    target_item_id: child_id,
    fields: completableFields(input),
    behavior: 'completable',
  };
}

function completableFields(input: DispatchTapInput): RecordActionFieldInput[] {
  const source =
    input.source ??
    (input.gesture === 'nfc'
      ? 'nfc'
      : input.gesture === 'widget'
      ? 'widget'
      : 'manual');
  return [
    { property_def_id: 'pd-tap', value_text: source },
    { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
  ];
}

// Returns the slot (within today's slots[] expanded by interval_ms) that is
// numerically closest to tapAtMs. Slot strings are 'HH:MM' relative to tap day.
function nearestSlot(tapAtMs: number, slots: string[], interval_ms: number): string {
  const tap = new Date(tapAtMs);
  const baseDay = new Date(Date.UTC(tap.getUTCFullYear(), tap.getUTCMonth(), tap.getUTCDate()));
  // Build candidate slots from -1 day, 0, +1 day, so we capture nearest slot
  // across day boundary (e.g. tap at 23:50 closest to 00:10 next day).
  const candidates: number[] = [];
  for (const dayOffset of [-1, 0, 1]) {
    const offsetDayMs = dayOffset * 86_400_000;
    for (const slot of slots) {
      const [h, m] = slot.split(':').map((n) => Number(n));
      const slotMs = baseDay.getTime() + offsetDayMs + h * 3_600_000 + m * 60_000;
      candidates.push(slotMs);
    }
  }
  candidates.sort((a, b) => Math.abs(a - tapAtMs) - Math.abs(b - tapAtMs));
  return new Date(candidates[0]).toISOString();
}

function nextSlotAfter(tapAtMs: number, slots: string[], _interval_ms: number): string {
  const tap = new Date(tapAtMs);
  const baseDay = new Date(Date.UTC(tap.getUTCFullYear(), tap.getUTCMonth(), tap.getUTCDate()));
  for (const dayOffset of [0, 1, 2]) {
    const offsetDayMs = dayOffset * 86_400_000;
    for (const slot of slots) {
      const [h, m] = slot.split(':').map((n) => Number(n));
      const slotMs = baseDay.getTime() + offsetDayMs + h * 3_600_000 + m * 60_000;
      if (slotMs > tapAtMs) return new Date(slotMs).toISOString();
    }
  }
  // Shouldn't happen unless slots[] is empty (which the caller already guarded).
  throw new Error('nextSlotAfter: no slot found within +2 days');
}

// Has the child for (origin_id, rule_id, slot) recorded a pd-actioned_at?
async function slotCompleted(
  origin_id: ID,
  rule_id: string,
  slot: string
): Promise<boolean> {
  const handle = await dbHandle();
  const row = await handle.getFirstAsync<{ id: string }>(
    `SELECT al.id
       FROM action_logs al
       JOIN items child
         ON child.id = al.item_id
        AND child.kind = 'occurrence'
        AND child.origin_id = ?
        AND child.original_slot = ?
      WHERE al.event_type = 'field_set'
        AND al.property_def_id = 'pd-actioned_at'
      LIMIT 1`,
    origin_id,
    slot
  );
  // We also need the (origin_id, rule_id, slot) match — the child row alone
  // doesn't carry rule_id, but the lifecycle:cloned event does. For now the
  // slot uniqueness within (origin, rule) is enforced by handler; querying
  // by (origin_id, slot) alone covers the single-rule case (overwhelmingly
  // common). Stacked-rules same-slot is rare and acceptable to over-detect
  // here (treats one stacked rule's completion as gating the other's binding
  // window — conservative; UI-sprint can refine).
  void rule_id;
  return row != null;
}

// ── Stubs for per-log-fields + countable branches (filled in Task 10) ──────
async function tapMatchPerLogFields(
  _item: Item,
  _input: DispatchTapInput
): Promise<TapDispatchResult> {
  return { target_item_id: null, fields: [], reject_reason: 'not_implemented' };
}

async function tapMatchCountable(
  _item: Item,
  _input: DispatchTapInput
): Promise<TapDispatchResult> {
  return { target_item_id: null, fields: [], reject_reason: 'not_implemented' };
}
```

- [ ] **Step 4: Run completable tests GREEN**

```bash
npm test -- tapDispatcher
```

Expected: all 4 completable tests pass. If the "already-completed" test fails — verify `slotCompleted` is finding the pd-actioned_at row written in the test setup.

- [ ] **Step 5: Commit**

```bash
git add src/db/tapDispatcher.ts src/db/__tests__/tapDispatcher.test.ts
git commit -m "S6.7: tapDispatcher.dispatchTap — completable branch (±10% backfill window; recurring vs non-recurring; already-complete slot skip)"
```

---

## Task 10: tapDispatcher — per-log-fields + countable branches

**Files:**
- Modify: `src/db/tapDispatcher.ts`
- Modify: `src/db/__tests__/tapDispatcher.test.ts`

- [ ] **Step 1: Add tests for per-log-fields + countable branches**

Append to `tapDispatcher.test.ts`:

```typescript
describe('tapDispatcher — per-log-fields branch', () => {
  test('non-recurring tracker: log goes directly on parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Cucumbers purchased',
      behaviors: ['per-log-fields'],
      behavior_config: { 'per-log-fields': { intent: 'tracker' } },
    });

    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T15:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(tracker.id);
    expect(result.behavior).toBe('per-log-fields');
    expect(result.reject_reason).toBeUndefined();
    expect(result.fields.find((f) => f.property_def_id === 'pd-tap')).toBeDefined();

    clearAll();
    db.close();
  });

  test('recurring per-log-fields IN RANGE: log allowed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    // A water-tracker style item: 06:00–22:00 daily window.
    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Water intake',
      behaviors: ['scheduled', 'per-log-fields'],
      behavior_config: {
        scheduled: {
          range_start: '06:00',
          range_end: '22:00',
          recurrence: 'daily',
        },
        'per-log-fields': { intent: 'tracker' },
      },
    });

    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T12:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(tracker.id);
    expect(result.behavior).toBe('per-log-fields');

    clearAll();
    db.close();
  });

  test('recurring per-log-fields OUTSIDE RANGE: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Water intake',
      behaviors: ['scheduled', 'per-log-fields'],
      behavior_config: {
        scheduled: {
          range_start: '06:00',
          range_end: '22:00',
          recurrence: 'daily',
        },
      },
    });

    // 03:00 — before range starts.
    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T03:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('out_of_range');

    clearAll();
    db.close();
  });
});

describe('tapDispatcher — countable branch', () => {
  test('every tap is a fresh tally event on the parent item', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const counter = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Pushup count',
      behaviors: ['countable'],
    });

    const a = await dispatcher.dispatchTap({
      item_id: counter.id,
      tap_timestamp: '2026-05-17T08:00:00.000Z',
      gesture: 'log_button',
    });
    const b = await dispatcher.dispatchTap({
      item_id: counter.id,
      tap_timestamp: '2026-05-17T08:00:01.000Z',
      gesture: 'log_button',
    });

    expect(a.target_item_id).toBe(counter.id);
    expect(b.target_item_id).toBe(counter.id);
    expect(a.behavior).toBe('countable');
    // No slot-matching, no materialization — each call returns a fresh
    // dispatch result. Caller mints a new occurrence_id via writePath.
    expect(a.lifecycle_payload).toBeUndefined();

    clearAll();
    db.close();
  });
});

describe('tapDispatcher — precedence', () => {
  test('item with completable + countable picks completable', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Read 30 pages',
      behaviors: ['completable', 'countable'],
    });

    const result = await dispatcher.dispatchTap({
      item_id: todo.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.behavior).toBe('completable');

    clearAll();
    db.close();
  });

  test('item with no recognized behavior: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const note = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Just a note',
      behaviors: [],
    });

    const result = await dispatcher.dispatchTap({
      item_id: note.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('no_behavior_handler');

    clearAll();
    db.close();
  });

  test('non-existent item: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const result = await dispatcher.dispatchTap({
      item_id: 'itm-does-not-exist',
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('item_not_found');

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- tapDispatcher
```

Expected: completable tests pass; new per-log-fields / countable / precedence tests FAIL (return `'not_implemented'` from stubs).

- [ ] **Step 3: Replace stubs with real implementations**

In `src/db/tapDispatcher.ts`, replace the two stub functions:

```typescript
// ── per-log-fields branch ──────────────────────────────────────────────────
// Tracker / habit items. Recurring variant has a daily range — taps outside
// the range are rejected so dogfood signal stays clean (you don't capture a
// "water at 3am" log into the wrong day's bucket). Non-recurring = always
// logs on parent.
async function tapMatchPerLogFields(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? null;
  const range_start = (sched?.range_start as string | undefined) ?? null;
  const range_end = (sched?.range_end as string | undefined) ?? null;

  if (item.behaviors.includes('scheduled') && range_start && range_end) {
    const tapTime = new Date(input.tap_timestamp);
    const hours = tapTime.getUTCHours();
    const minutes = tapTime.getUTCMinutes();
    const tapMinutes = hours * 60 + minutes;
    const [sh, sm] = range_start.split(':').map(Number);
    const [eh, em] = range_end.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const inRange =
      startMin <= endMin
        ? tapMinutes >= startMin && tapMinutes <= endMin
        : tapMinutes >= startMin || tapMinutes <= endMin; // wraps midnight
    if (!inRange) {
      return {
        target_item_id: null,
        fields: [],
        reject_reason: 'out_of_range',
      };
    }
  }

  return {
    target_item_id: item.id,
    fields: [
      { property_def_id: 'pd-tap', value_text: gestureToSource(input) },
      { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
    ],
    behavior: 'per-log-fields',
  };
}

// ── countable branch ───────────────────────────────────────────────────────
// Every tap = fresh tally event on parent. No slot-matching, no
// materialization. Caller's writePath.recordAction mints a fresh occurrence_id
// per call so each tap is its own row in action_logs.
async function tapMatchCountable(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  return {
    target_item_id: item.id,
    fields: [
      { property_def_id: 'pd-tap', value_text: gestureToSource(input) },
      { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
    ],
    behavior: 'countable',
  };
}

function gestureToSource(input: DispatchTapInput): string {
  return (
    input.source ??
    (input.gesture === 'nfc'
      ? 'nfc'
      : input.gesture === 'widget'
      ? 'widget'
      : 'manual')
  );
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- tapDispatcher
```

Expected: all tests pass (4 completable + 3 per-log-fields + 1 countable + 3 precedence = 11).

- [ ] **Step 5: Commit**

```bash
git add src/db/tapDispatcher.ts src/db/__tests__/tapDispatcher.test.ts
git commit -m "S6.7: tapDispatcher — per-log-fields range gate + countable +1 tally + precedence (completable > per-log-fields > countable); item_not_found + no_behavior_handler rejects"
```

---

## Task 11: itemsDao.deleteItem({past, stats}) — cascade-on-delete

**Files:**
- Modify: `src/db/itemsDao.ts`
- Create: `src/db/__tests__/cascadeDelete.test.ts`

**Contract (foundation-split spec §Amendments 2026-05-17 line 207):**
- API: `deleteItem(id, {past, stats})` where:
  - `past: 'keep' | 'drop'` — keep past materialized occurrences (default) OR drop them
  - `stats: 'preserve' | 'drop'` — preserve action_logs of past occurrences (default) OR drop
  - Only meaningful pairing: past='drop' implies any stats setting; past='keep' MUST pair with stats='preserve' (don't lose stats of items you kept). Validate.
- Defaults per spec: past=keep, future virtual+materialized stop, soft-delete = parent archived.
- "Soft-delete" semantics: parent → `is_archived = 1` (not physical delete). Future virtual occurrences stop because the recurrence engine reads `is_archived`. Materialized future occurrences (kind='occurrence' AND original_slot > now()) get archived too.

- [ ] **Step 1: Write failing cascade-delete tests**

Create `src/db/__tests__/cascadeDelete.test.ts`:

```typescript
import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as writePath from '../writePath';
import * as handler from '../materializationHandler';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  templatesDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
}

async function seedParentWithChildren(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>) {
  const parent = await itemsDao.createItem({
    user_id: 'u-1',
    name: 'Vitamin daily',
    behaviors: ['scheduled', 'completable'],
  });
  // Past slot
  const pastChildId = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'rule-x',
    original_slot: '2026-05-15T07:00:00.000Z',
  });
  // Future slot
  const futureChildId = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'rule-x',
    original_slot: '2026-05-19T07:00:00.000Z',
  });
  // Action log on the past child (for the stats=drop test)
  await writePath.recordAction({
    item_id: pastChildId,
    user_id: 'u-1',
    source: 'manual',
    behavior: 'completable',
    actioned_at: '2026-05-15T07:05:00.000Z',
    fields: [{ property_def_id: 'pd-actioned_at', value_date: '2026-05-15T07:05:00.000Z' }],
  });
  return { parent, pastChildId, futureChildId };
}

describe('itemsDao.deleteItem — cascade matrix', () => {
  // The frozen "now" for the boundary between past + future occurrences in
  // these tests. The DAO derives "future" by comparing original_slot > now.
  const NOW = '2026-05-17T12:00:00.000Z';

  test('past=keep, stats=preserve (default): past children stay; future children archived', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId, futureChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'keep', stats: 'preserve', now: NOW });

    const reread = await itemsDao.getItemById(parent.id);
    expect(reread!.is_archived).toBe(true);

    const past = await itemsDao.getItemById(pastChildId);
    expect(past).not.toBeNull();
    expect(past!.is_archived).toBe(false);

    const future = await itemsDao.getItemById(futureChildId);
    expect(future!.is_archived).toBe(true);

    // Stats preserved.
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs.length).toBeGreaterThan(0);

    clearAll();
    db.close();
  });

  test('past=drop, stats=preserve: past children archived; logs kept', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'drop', stats: 'preserve', now: NOW });

    const past = await itemsDao.getItemById(pastChildId);
    expect(past!.is_archived).toBe(true);
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs.length).toBeGreaterThan(0);

    clearAll();
    db.close();
  });

  test('past=drop, stats=drop: past children archived AND logs deleted', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'drop', stats: 'drop', now: NOW });

    const past = await itemsDao.getItemById(pastChildId);
    expect(past!.is_archived).toBe(true);
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs).toHaveLength(0);

    clearAll();
    db.close();
  });

  test('invalid combo past=keep + stats=drop: throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent } = await seedParentWithChildren(adapter);

    await expect(
      itemsDao.deleteItem(parent.id, { past: 'keep', stats: 'drop', now: NOW })
    ).rejects.toThrow(/past=keep.*stats=preserve/);

    clearAll();
    db.close();
  });

  test('non-recurring item (no children): just archives parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({ user_id: 'u-1', name: 'Buy milk' });
    await itemsDao.deleteItem(todo.id, { past: 'keep', stats: 'preserve', now: NOW });

    const after = await itemsDao.getItemById(todo.id);
    expect(after!.is_archived).toBe(true);

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- cascadeDelete
```

Expected: 5 tests FAIL (current `deleteItem(id)` ignores the options arg + does a hard DELETE).

- [ ] **Step 3: Replace deleteItem in itemsDao.ts**

Remove the existing `deleteItem` block (the hard-delete one) and append:

```typescript
import type { CascadeDeleteOptions } from '../types';

// Cascade-on-delete (foundation-split spec §Amendments 2026-05-17 line 207).
// Soft-delete = parent archived. Future materialized children archived
// regardless. Past children controlled by `past`; their action_logs
// controlled by `stats`.
//
// `now` is injectable for test determinism. Production callers omit; defaults
// to current ISO timestamp.
export interface CascadeDeleteOptionsInternal extends CascadeDeleteOptions {
  now?: string;
}

export async function deleteItem(
  id: ID,
  options: CascadeDeleteOptionsInternal
): Promise<void> {
  if (options.past === 'keep' && options.stats === 'drop') {
    throw new Error(
      'deleteItem: invalid combo. past=keep requires stats=preserve ' +
        '(do not drop stats of items you kept).'
    );
  }
  const handle = await dbHandle();
  const now = options.now ?? new Date().toISOString();

  await handle.withTransactionAsync(async () => {
    // 1. Archive the parent.
    await handle.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', id);

    // 2. Future materialized occurrences (kind='occurrence' AND original_slot > now)
    //    are archived regardless of options — they should not fire any more.
    await handle.runAsync(
      `UPDATE items
          SET is_archived = 1
        WHERE origin_id = ?
          AND kind = 'occurrence'
          AND original_slot > ?`,
      id,
      now
    );

    // 3. Past materialized occurrences: archived only if past='drop'.
    if (options.past === 'drop') {
      await handle.runAsync(
        `UPDATE items
            SET is_archived = 1
          WHERE origin_id = ?
            AND kind = 'occurrence'
            AND original_slot <= ?`,
        id,
        now
      );
    }

    // 4. Stats handling: only meaningful if past='drop'.
    if (options.past === 'drop' && options.stats === 'drop') {
      // Hard-delete action_logs for past occurrences of this lineage.
      await handle.runAsync(
        `DELETE FROM action_logs
          WHERE item_id IN (
            SELECT id FROM items
             WHERE origin_id = ?
               AND kind = 'occurrence'
               AND original_slot <= ?
          )`,
        id,
        now
      );
    }
  });
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- cascadeDelete
```

Expected: all 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/itemsDao.ts src/db/__tests__/cascadeDelete.test.ts
git commit -m "S6.7: itemsDao.deleteItem(id, {past, stats}) — cascade-on-delete (soft-delete parent, archive future, opt-in archive past, opt-in drop stats)"
```

---

## Task 12: itemsDao.editAncestor({change, cascade}) — cascade-at-write

**Files:**
- Modify: `src/db/itemsDao.ts`
- Create: `src/db/__tests__/cascadeEdit.test.ts`

**Contract:**
- `editAncestor(id, change, {cascade, cutoff})`:
  - `change` = a partial Item update (name, behaviors, behavior_config).
  - `cascade ∈ {'forward', 'all', 'none'}`:
    - `'forward'` (default per delete-forward lock 2026-05-14): apply to ancestor + descendants whose `original_slot > cutoff`
    - `'all'`: apply to ancestor + ALL descendants regardless of slot
    - `'none'`: apply to ancestor only
  - `cutoff` ISO 8601 default = now().
- Descendants identified by `origin_id = ancestor.id AND kind = 'occurrence'`.

- [ ] **Step 1: Write failing cascade-edit tests**

Create `src/db/__tests__/cascadeEdit.test.ts`:

```typescript
import * as itemsDao from '../itemsDao';
import * as writePath from '../writePath';
import * as handler from '../materializationHandler';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
}

async function seed(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>) {
  const parent = await itemsDao.createItem({
    user_id: 'u-1',
    name: 'Vitamin daily',
    behaviors: ['scheduled', 'completable'],
  });
  const past = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'r-1',
    original_slot: '2026-05-15T07:00:00.000Z',
  });
  const future = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'r-1',
    original_slot: '2026-05-19T07:00:00.000Z',
  });
  return { parent, past, future };
}

describe('itemsDao.editAncestor — cascade matrix', () => {
  const NOW = '2026-05-17T12:00:00.000Z';

  test('cascade=forward (default): future children renamed; past children NOT renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'Vitamin C daily' },
      { cascade: 'forward', cutoff: NOW }
    );

    const pAfter = await itemsDao.getItemById(parent.id);
    expect(pAfter!.name).toBe('Vitamin C daily');

    const pastAfter = await itemsDao.getItemById(past);
    expect(pastAfter!.name).toBe('Vitamin daily'); // unchanged

    const futureAfter = await itemsDao.getItemById(future);
    expect(futureAfter!.name).toBe('Vitamin C daily');

    clearAll();
    db.close();
  });

  test('cascade=all: past AND future renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'NewName' },
      { cascade: 'all', cutoff: NOW }
    );

    expect((await itemsDao.getItemById(past))!.name).toBe('NewName');
    expect((await itemsDao.getItemById(future))!.name).toBe('NewName');

    clearAll();
    db.close();
  });

  test('cascade=none: only ancestor renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'Only-ancestor' },
      { cascade: 'none' }
    );

    expect((await itemsDao.getItemById(parent.id))!.name).toBe('Only-ancestor');
    expect((await itemsDao.getItemById(past))!.name).toBe('Vitamin daily');
    expect((await itemsDao.getItemById(future))!.name).toBe('Vitamin daily');

    clearAll();
    db.close();
  });

  test('behavior_config change cascades correctly', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { behavior_config: { scheduled: { interval_ms: 43_200_000 } } },
      { cascade: 'forward', cutoff: NOW }
    );

    const futureAfter = await itemsDao.getItemById(future);
    const cfg = futureAfter!.behavior_config.scheduled as { interval_ms: number };
    expect(cfg.interval_ms).toBe(43_200_000);

    clearAll();
    db.close();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

```bash
npm test -- cascadeEdit
```

Expected: 4 tests FAIL with `itemsDao.editAncestor is not a function`.

- [ ] **Step 3: Implement editAncestor**

Append to `src/db/itemsDao.ts`:

```typescript
import type { CascadeEditOptions, CascadeMode } from '../types';

export interface AncestorChange {
  name?: string;
  notes?: string | null;
  behaviors?: BehaviorName[];
  behavior_config?: JSONObject;
}

// Cascade-at-write (foundation-split §Amendments 2026-05-17 line 213).
// Apply `change` to ancestor + descendants per `cascade`. `cutoff` separates
// past from future; default = now().
export async function editAncestor(
  id: ID,
  change: AncestorChange,
  options: CascadeEditOptions
): Promise<void> {
  const handle = await dbHandle();
  const cutoff = options.cutoff ?? new Date().toISOString();

  const sets: string[] = [];
  const params: SQLiteBindValue[] = [];
  if (change.name !== undefined) {
    sets.push('name = ?');
    params.push(change.name);
  }
  if (change.notes !== undefined) {
    sets.push('notes = ?');
    params.push(change.notes);
  }
  if (change.behaviors !== undefined) {
    sets.push('behaviors = ?');
    params.push(JSON.stringify(change.behaviors));
  }
  if (change.behavior_config !== undefined) {
    sets.push('behavior_config = ?');
    params.push(JSON.stringify(change.behavior_config));
  }
  if (sets.length === 0) return;

  await handle.withTransactionAsync(async () => {
    // 1. Always update the ancestor itself.
    await handle.runAsync(
      `UPDATE items SET ${sets.join(', ')} WHERE id = ?`,
      [...params, id]
    );

    if (options.cascade === 'none') return;

    // 2. Descendants — narrow by cascade mode.
    let descendantWhere: string;
    const descendantParams: SQLiteBindValue[] = [id];
    if (options.cascade === 'forward') {
      descendantWhere =
        `origin_id = ? AND kind = 'occurrence' AND original_slot > ?`;
      descendantParams.push(cutoff);
    } else {
      // 'all'
      descendantWhere = `origin_id = ? AND kind = 'occurrence'`;
    }

    await handle.runAsync(
      `UPDATE items SET ${sets.join(', ')} WHERE ${descendantWhere}`,
      [...params, ...descendantParams]
    );
  });
}
```

- [ ] **Step 4: Run tests GREEN**

```bash
npm test -- cascadeEdit
```

Expected: all 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/itemsDao.ts src/db/__tests__/cascadeEdit.test.ts
git commit -m "S6.7: itemsDao.editAncestor(id, change, {cascade, cutoff}) — cascade-at-write (forward/all/none modes)"
```

---

## Task 13: Rebuild canary phase 2 — lifecycle:cloned + label_assigned + archived

**Files:**
- Modify: `src/db/__tests__/rebuildCanary.test.ts`

**Goal:** Extend S6.6's phase-1 canary (which covered `field_set` rebuild of `item_properties`) to phase 2: prove that the `items` table state (specifically lineage cols + `is_archived`) is rebuildable from `action_logs.lifecycle:*` events alone. This is the rebuild-from-events invariant per dec-0014 + dec-0019 + NS-4 — drop all non-source state, replay the log, assert items match snapshot.

**Scope of phase 2 lifecycle events to cover:**
- `lifecycle:cloned` mode='use-template' → child row reconstructable from payload.source_item_id
- `lifecycle:cloned` mode='duplicate' → same
- `lifecycle:cloned` mode='materialize_occurrence' → child row reconstructable from payload.rule_id + payload.original_slot
- `lifecycle:label_assigned` → label_assignments rebuildable from payload
- `lifecycle:archived` → items.is_archived rebuildable from payload

**Note (in-scope simplification):** The "drop and replay" rig only validates that the canary CAN reconstruct the relevant table state — it does NOT replace the production write path. The handler that performs the replay is exercised here as test code; productionizing the replayer is a separate concern (deferred — dec-0014 R' invariant guarantees the property without requiring a runtime replayer).

- [ ] **Step 1: Add phase-2 canary tests**

Append to the existing `describe('rebuild canary', ...)` block in `src/db/__tests__/rebuildCanary.test.ts`:

```typescript
  describe('phase 2 — lifecycle:cloned modes', () => {
    test('replay materialize_occurrence reconstructs occurrence items', async () => {
      const db = freshMigratedDb();
      const adapter = betterSqliteAsExpoApiAdapter(db);
      itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
      writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
      handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);

      const parent = await itemsDao.createItem({
        user_id: 'u-1',
        name: 'Daily',
        behaviors: ['scheduled'],
      });
      const slots = [
        '2026-05-17T07:00:00.000Z',
        '2026-05-18T07:00:00.000Z',
        '2026-05-19T07:00:00.000Z',
      ];
      const expected: Array<{ origin_id: string; original_slot: string }> = [];
      for (const slot of slots) {
        const child_id = await handler.materializeIfNeeded({
          user_id: 'u-1',
          origin_id: parent.id,
          rule_id: 'r-1',
          original_slot: slot,
        });
        const child = await itemsDao.getItemById(child_id);
        expected.push({ origin_id: child!.origin_id!, original_slot: child!.original_slot! });
      }

      // Snapshot the canonical occurrence rows.
      const before = await adapter.getAllAsync<{ origin_id: string; original_slot: string }>(
        `SELECT origin_id, original_slot FROM items
          WHERE kind = 'occurrence' AND origin_id = ?
          ORDER BY original_slot ASC`,
        parent.id
      );
      expect(before).toEqual(expected);

      // Drop the occurrences (simulate cache loss).
      await adapter.runAsync(
        `DELETE FROM items WHERE kind = 'occurrence' AND origin_id = ?`,
        parent.id
      );

      // Replay: for each lifecycle:cloned materialize_occurrence event, materialize again.
      const events = await adapter.getAllAsync<{
        item_id: string;
        actioned_at: string;
        payload: string;
      }>(
        `SELECT item_id, actioned_at, payload FROM action_logs
          WHERE event_type = 'lifecycle'
            AND json_extract(payload, '$.mode') = 'materialize_occurrence'
          ORDER BY actioned_at ASC`
      );
      for (const ev of events) {
        const p = JSON.parse(ev.payload);
        // Replay must NOT call materializeIfNeeded (that would re-find via the
        // OTHER lifecycle row that still exists). Instead, INSERT the row at
        // its original item_id from the event so identity is preserved.
        await adapter.runAsync(
          `INSERT INTO items
             (id, user_id, name, behaviors, behavior_config, is_archived,
              kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
           VALUES (?, ?, ?, '["scheduled"]', '{}', 0,
                   'occurrence', ?, ?, ?, NULL, ?)`,
          ev.item_id,
          'u-1',
          'Daily',
          parent.id,
          parent.id,
          p.original_slot,
          ev.actioned_at
        );
      }

      const after = await adapter.getAllAsync<{ origin_id: string; original_slot: string }>(
        `SELECT origin_id, original_slot FROM items
          WHERE kind = 'occurrence' AND origin_id = ?
          ORDER BY original_slot ASC`,
        parent.id
      );
      expect(after).toEqual(before);

      itemsDao.__clearTestDb();
      writePath.__clearTestDb();
      handler.__clearTestDb();
      handler.__resetQueue();
      db.close();
    });

    test('replay use-template + duplicate reconstructs clones (lineage cols only)', async () => {
      const db = freshMigratedDb();
      const adapter = betterSqliteAsExpoApiAdapter(db);
      itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
      writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
      templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);

      const source = await itemsDao.createItem({ user_id: 'u-1', name: 'Recipe' });
      await templatesDao.promoteToTemplate(source.id);
      const c1 = await itemsDao.clone(source.id, 'use-template', { user_id: 'u-1' });
      const c2 = await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });

      const snapshot = await adapter.getAllAsync<{ id: string; cloned_from_id: string; origin_id: string }>(
        `SELECT id, cloned_from_id, origin_id FROM items
          WHERE cloned_from_id = ? ORDER BY id ASC`,
        source.id
      );
      expect(snapshot).toHaveLength(2);

      await adapter.runAsync(`DELETE FROM items WHERE id IN (?, ?)`, c1.id, c2.id);

      const events = await adapter.getAllAsync<{
        item_id: string;
        payload: string;
        actioned_at: string;
      }>(
        `SELECT item_id, payload, actioned_at FROM action_logs
          WHERE event_type = 'lifecycle'
            AND json_extract(payload, '$.mode') IN ('use-template','duplicate')
          ORDER BY actioned_at ASC`
      );
      for (const ev of events) {
        const p = JSON.parse(ev.payload);
        await adapter.runAsync(
          `INSERT INTO items
             (id, user_id, name, behaviors, behavior_config, is_archived,
              kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
           VALUES (?, ?, ?, '[]', '{}', 0, 'regular', ?, ?, NULL, NULL, ?)`,
          ev.item_id,
          'u-1',
          'Recipe',
          p.source_item_id,
          p.source_item_id,
          ev.actioned_at
        );
      }

      const after = await adapter.getAllAsync<{ id: string; cloned_from_id: string; origin_id: string }>(
        `SELECT id, cloned_from_id, origin_id FROM items
          WHERE cloned_from_id = ? ORDER BY id ASC`,
        source.id
      );
      expect(after).toEqual(snapshot);

      itemsDao.__clearTestDb();
      writePath.__clearTestDb();
      templatesDao.__clearTestDb();
      db.close();
    });
  });

  describe('phase 2 — lifecycle:archived', () => {
    test('replay archived events reconstructs is_archived', async () => {
      const db = freshMigratedDb();
      const adapter = betterSqliteAsExpoApiAdapter(db);
      itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
      writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);

      const item = await itemsDao.createItem({ user_id: 'u-1', name: 'Doomed' });
      // Emit a lifecycle:archived event.
      await writePath.recordAction({
        item_id: item.id,
        user_id: 'u-1',
        source: 'manual',
        behavior: null,
        lifecycle_payload: { reason: 'user_initiated' },
      });
      // Update is_archived to reflect the event (this is what production does
      // alongside the lifecycle write).
      await adapter.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', item.id);

      // Cache wipe: reset is_archived to 0.
      await adapter.runAsync('UPDATE items SET is_archived = 0 WHERE id = ?', item.id);

      // Replay: any item with a lifecycle:archived event → is_archived = 1.
      const archived = await adapter.getAllAsync<{ item_id: string }>(
        `SELECT DISTINCT item_id FROM action_logs
          WHERE event_type = 'lifecycle'
            AND json_extract(payload, '$.reason') IS NOT NULL
            AND behavior IS NULL`
      );
      // Note: replay rule here is intentionally narrow — the production
      // distinguisher for lifecycle:archived vs other lifecycle types is the
      // payload shape. This test exercises the rebuild possibility, not the
      // exact production replayer.
      for (const row of archived) {
        await adapter.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', row.item_id);
      }

      const after = await itemsDao.getItemById(item.id);
      expect(after!.is_archived).toBe(true);

      itemsDao.__clearTestDb();
      writePath.__clearTestDb();
      db.close();
    });
  });

  describe('phase 2 — lifecycle:label_assigned', () => {
    test('replay label_assigned events reconstructs label_assignments', async () => {
      const db = freshMigratedDb();
      const adapter = betterSqliteAsExpoApiAdapter(db);
      itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
      writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);

      const item = await itemsDao.createItem({ user_id: 'u-1', name: 'Tagged' });
      // Seed a label_type + label so the FK constraint is satisfied.
      await adapter.runAsync(
        `INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at)
         VALUES ('lt-tag','u-1','tag',1,'["item"]','["card"]',1,'2026-05-17T00:00:00.000Z')`
      );
      await adapter.runAsync(
        `INSERT INTO labels (id, user_id, label_type_id, name, color, created_at)
         VALUES ('lbl-health','u-1','lt-tag','health',NULL,'2026-05-17T00:00:00.000Z')`
      );

      const assignment_id = 'la-1';
      await writePath.recordAction({
        item_id: item.id,
        user_id: 'u-1',
        source: 'manual',
        behavior: null,
        lifecycle_payload: {
          label_id: 'lbl-health',
          assignment_id,
          direction: 'attached',
        },
      });
      // Mirror to the cache.
      await adapter.runAsync(
        `INSERT INTO label_assignments (id, label_id, entity_id, entity_type, assigned_at)
         VALUES (?, 'lbl-health', ?, 'item', '2026-05-17T00:00:00.000Z')`,
        assignment_id,
        item.id
      );

      // Wipe + replay.
      await adapter.runAsync(`DELETE FROM label_assignments WHERE id = ?`, assignment_id);
      const events = await adapter.getAllAsync<{ item_id: string; payload: string; actioned_at: string }>(
        `SELECT item_id, payload, actioned_at FROM action_logs
          WHERE event_type = 'lifecycle'
            AND json_extract(payload, '$.label_id') IS NOT NULL`
      );
      for (const ev of events) {
        const p = JSON.parse(ev.payload);
        if (p.direction === 'attached') {
          await adapter.runAsync(
            `INSERT INTO label_assignments (id, label_id, entity_id, entity_type, assigned_at)
             VALUES (?, ?, ?, 'item', ?)`,
            p.assignment_id,
            p.label_id,
            ev.item_id,
            ev.actioned_at
          );
        }
      }

      const reread = await adapter.getFirstAsync<{ id: string }>(
        `SELECT id FROM label_assignments WHERE id = ?`,
        assignment_id
      );
      expect(reread).not.toBeNull();

      itemsDao.__clearTestDb();
      writePath.__clearTestDb();
      db.close();
    });
  });
```

You'll need to add `templatesDao` + `handler` imports at the top of the test file if not present:

```typescript
import * as templatesDao from '../templatesDao';
import * as handler from '../materializationHandler';
```

- [ ] **Step 2: Run tests GREEN**

```bash
npm test -- rebuildCanary
```

Expected: all phase 1 tests (S6.6) still pass; new phase 2 tests pass.

- [ ] **Step 3: Verify no regression on full suite**

```bash
npm test
```

Expected: green across all suites — migrations, writePath, behaviorConfigRegen, rebuildCanary, templatesDao, itemsDaoClone, materializationHandler, tapDispatcher, cascadeDelete, cascadeEdit.

- [ ] **Step 4: Commit**

```bash
git add src/db/__tests__/rebuildCanary.test.ts
git commit -m "S6.7: rebuild canary phase 2 — lifecycle:cloned (use-template/duplicate/materialize_occurrence) + lifecycle:archived + lifecycle:label_assigned replay"
```

---

## Task 14: Mid-sprint ADR amendments via /pm-decision-explore

**Files:**
- Modify: `docs/decisions/0014-item-property-storage-architecture.md`
- Modify: `docs/decisions/0016-item-lineage-architecture.md`
- Modify: `docs/decisions/0018-notification-trigger-architecture.md`
- Modify: `docs/sessions/M1-S6.7-prep.md` (strikethrough resolved Open decisions)

**Per workflow rule:** ADRs are written via `/pm-decision-explore` skill, not direct Edit. This task runs that skill three times — once per amendment.

- [ ] **Step 1: dec-0014 amendment — tap dispatcher file location**

Invoke `/pm-decision-explore` with the framing:

> Amendment to dec-0014: cite tap dispatcher implementation file. The Amendment 2026-05-15 lock ("tap-to-log = pass-through dispatch over composed behaviors") was a principle without a concrete implementation pointer. S6.7 lands the dispatcher at `src/db/tapDispatcher.ts` (DAO layer, NS-8 single write path so NFC/widget/integrations share the same path per CONTEXT.md §2). Add a `## Amendments 2026-05-17` section to dec-0014 with this cite. No new key_locks; no status change (stays Accepted).

The skill walks the amendment, writes it via direct Edit on the ADR file (since this is a small cite-only addition, the skill may treat it as light per its weight detection).

- [ ] **Step 2: dec-0016 amendment — cascade invariants**

Invoke `/pm-decision-explore`:

> Amendment to dec-0016: cite cascade-on-delete + cascade-at-write invariants (locked 2026-05-14 per `M1-S6.5-prep.md` lines 144 + 152; implemented S6.7 Tasks 11 + 12). New key_locks:
> - `deleteItem(id, {past, stats})` — past={'keep'|'drop'} default 'keep'; stats={'preserve'|'drop'} default 'preserve'; soft-delete = parent archived; future virtual+materialized stop; invalid combo (past='keep' + stats='drop') rejected.
> - `editAncestor(id, change, {cascade, cutoff})` — cascade={'forward'|'all'|'none'} default 'forward'; cutoff ISO 8601 default now(); descendants identified by `origin_id = ancestor.id AND kind = 'occurrence'`.

The skill walks + writes.

- [ ] **Step 3: dec-0018 amendment — target_item_id reframe**

Invoke `/pm-decision-explore`:

> Amendment to dec-0018: reframe `target_occurrence_id` notification field. Since dec-0019 occurrence-as-item lock 2026-05-14, occurrences ARE items — there is no separate occurrence row to target. Notifications point at `target_item_id` (FK to items.id) regardless of item.kind. The notification consumer (S6.10+) resolves the correct UI surface based on the item's kind. No code impact this sprint; doc-only.

The skill walks + writes.

- [ ] **Step 4: Update prep doc to strike resolved decisions**

Edit `docs/sessions/M1-S6.7-prep.md` § "Open decisions" — convert each resolved entry to a strikethrough:

```markdown
- ~~**`dec-0016` amendment** (small) — cite cascade-on-delete + cascade-at-write invariants added in §Amendments 2026-05-17.~~ **RESOLVED 2026-05-17 mid-sprint via `/pm-decision-explore`** — see dec-0016 §Amendments 2026-05-17.
- ~~**`dec-0018` amendment** (small) — `target_occurrence_id` reframe under occurrence-as-item materialization. Pending per S6.6 prep + original spec S6.7 row.~~ **RESOLVED 2026-05-17 mid-sprint via `/pm-decision-explore`** — see dec-0018 §Amendments 2026-05-17.
- ~~**Migration 008 split convention** — single file vs `008a_seed_pd_regular.sql` + `008b_seed_pd_occurrence.sql` vs `011_seed_pd_occurrence.sql` (NOTE: 011 is now taken by people primitive per S6.9 amendment — defaults to `008a/008b` split). Confirm at dispatch.~~ **RESOLVED 2026-05-17 at sprint dispatch** — picked `migration_008b_seed_pd_occurrence.sql` (sibling pairing w/ S6.6's `008`). Migration shipped Task 1.
```

Also append a "Plan-spawned amendment" line:

```markdown
- **`dec-0014` small amendment** — cite tap dispatcher file location (`src/db/tapDispatcher.ts`) as implementation of Amendment 2026-05-15 dispatch principle. **RESOLVED 2026-05-17 mid-sprint via `/pm-decision-explore`**.
```

- [ ] **Step 5: Commit**

```bash
git add docs/decisions/0014-item-property-storage-architecture.md \
        docs/decisions/0016-item-lineage-architecture.md \
        docs/decisions/0018-notification-trigger-architecture.md \
        docs/sessions/M1-S6.7-prep.md
git commit -m "S6.7: ADR amendments — dec-0014 (dispatcher file cite), dec-0016 (cascade invariants), dec-0018 (target_item_id reframe); prep doc strikethrough resolved Open decisions"
```

---

## Task 15: data-model.md DBML refresh

**Files:**
- Modify: `docs/data-model.md`

**Goal:** Update the canonical schema doc so the DBML block + entity blurbs reflect the post-S6.7 state. Per cross-sprint conventions (foundation-split spec line 134), this is a per-sprint test gate.

- [ ] **Step 1: Read current data-model.md and locate sections to update**

Sections needing edits:
1. **DBML block** — add `templates` table; expand `property_defs` catalog seed list with the 6 occurrence-only pds; annotate `action_logs` with the new composite index.
2. **§ entity blurbs** — add a `## templates` blurb explaining the side-table rationale (dec-0016 + NS-4 carve-out).
3. **§ DAO patterns or new subsection** — add a `## materializationHandler + tapDispatcher` section explaining the architecture lock per dec-0023 + dec-0014 Amendment 2026-05-15.

- [ ] **Step 2: Apply edits**

Add to the DBML block (after the existing `action_logs` table, before any sectional break):

```dbml
Table templates {
  id              text [pk]
  item_id         text [unique, not null, ref: > items.id, note: 'CASCADE on item delete']
  clone_count     int  [not null, default: 0]
  last_cloned_at  text
  created_at      text [not null]

  Indexes {
    last_cloned_at [name: 'idx_templates_last_cloned']
  }

  Note: 'M1-S6.7. NS-4 carve-out: direct mutation (no action_logs event). Lineage of cloned children still event-sourced via lifecycle:cloned in action_logs.'
}
```

Update `property_defs` seed list section to include 6 new occurrence pds (append to the table or add a sub-section):

```markdown
**Occurrence-only seeded pds (migration 008b, S6.7):**

| id | name | type | allowed_kinds |
|----|------|------|---------------|
| pd-tap | tap | text | ["occurrence"] |
| pd-scheduled_at | scheduled_at | date | ["occurrence"] |
| pd-actioned_at | actioned_at | date | ["occurrence"] |
| pd-aura | aura | text | ["occurrence"] |
| pd-severity | severity | number (0..5) | ["occurrence"] |
| pd-occurrence_color | occurrence_color | text | ["occurrence"] |
```

Annotate `action_logs`:

```markdown
**Index for materialize_occurrence idempotency scan (migration 011):**
`idx_action_logs_materialize_idem` covers `(event_type, json_extract(payload,'$.mode'), json_extract(payload,'$.rule_id'), json_extract(payload,'$.original_slot))` — keeps the handler's scan O(log n). Expression index (SQLite 3.40+ supports json_extract directly in CREATE INDEX).
```

Add a new top-level section after "§ Audit / system events":

```markdown
### materialization handler + tap dispatcher

**materializationHandler** (`src/db/materializationHandler.ts`, S6.7) is the
sole race-safety guard for `(origin_id, rule_id, original_slot)`-keyed
materialization. Architecture per [dec-0023](decisions/0023-materialization-handler-arch.md):
single global Promise-chain serializer + stateless event-log scan. The
`UNIQUE` partial index on `items(origin_id, original_slot)` was dropped in
ADR 0019 Amendment 2026-05-16 (multi-rule stacking — vitamin 7am daily +
Tue/Thu extra dose at same slot = 2 legitimate children, not collision).
Sole API: `materializeIfNeeded({origin_id, rule_id, original_slot, user_id})`
returns the child item_id (existing or newly created).

**tapDispatcher** (`src/db/tapDispatcher.ts`, S6.7) is the canonical
behavior-composition router for tap intents. Implementation of the
principle locked in [dec-0014 Amendment 2026-05-15](decisions/0014-item-property-storage-architecture.md)
+ [dec-0017 lock #5](decisions/0017-user-facing-creation-taxonomy.md):
tap-to-log = pass-through dispatch over composed behaviors. Precedence:
`completable > per-log-fields > countable`. Lives at the DAO layer (NOT the
UI layer) so NFC + widget + future integrations all funnel through the same
path (CONTEXT.md §2 NFC-as-integration-simulator + NS-8 single write path).
Sole API: `dispatchTap({item_id, tap_timestamp, gesture})` returns
`{target_item_id, fields[], lifecycle_payload?, behavior?, reject_reason?}`.
Caller composes a `RecordActionInput` from the result and invokes
`writePath.recordAction`. Dispatcher is pure — never writes.
```

- [ ] **Step 3: Commit**

```bash
git add docs/data-model.md
git commit -m "S6.7: data-model.md refresh — templates side table, 6 occurrence pds, action_logs composite index, materializationHandler + tapDispatcher subsection"
```

---

## Task 16: Sprint wrap

**Files:**
- Modify: `CLAUDE.md` (Current Status block)
- Modify: `docs/milestone-plan.md` (Current Status block)
- Verify: full test suite green; typecheck clean

- [ ] **Step 1: Run full test suite**

```bash
npm test
```

Expected: green. All sprint test gates per foundation-split spec line 140:
- All migrations apply forward on clean DB ✓
- materializationHandler race + idempotency green ✓
- tapDispatcher all-branch green ✓
- templatesDao promote/demote round-trip green ✓
- cascadeDelete + cascadeEdit matrix green ✓
- Rebuild canary phase 2 green ✓
- No regressions in S6.6 phase 1 ✓

- [ ] **Step 2: Typecheck**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Invoke /pm-sprint-wrap**

The skill handles:
- Test-checklist generation from the diff (dogfood gap accepted — on-phone gate skipped per CR8 override)
- CLAUDE.md Current Status + Next blocks flipped
- milestone-plan.md Current Status flipped
- Resolved-decisions audit (Pass C drift sweep)
- Convo handoff if active

Sprint complete. Foundation phase: 3 of ~6 sprints shipped (S6.5 + S6.6 + S6.7). Next: S6.8 (Derivations scaffold + first views).

---

## Self-Review checklist (for plan author — run before handoff)

- [x] Every task has exact file paths + complete code blocks (no "TBD", "implement later", "similar to Task N").
- [x] Migration filenames consistent across plan + migrate.ts + testDbHelper (`008b`, `010`, `011`).
- [x] Type names match across tasks (`TemplateRow`, `CloneMode`, `TapDispatchResult`, `CascadeDeleteOptions`, `CascadeEditOptions`).
- [x] dec-0023 architecture (global queue + event-log scan) faithfully implemented in Task 7.
- [x] Tap dispatcher precedence rule (`completable > per-log-fields > countable`) is consistent — both in code (Task 9) and tests (Task 10).
- [x] Mid-sprint amendments (dec-0014/0016/0018) routed through `/pm-decision-explore` per workflow rule (Task 14).
- [x] Test seam pattern (`__setTestDb` + `betterSqliteAsExpoApiAdapter`) consistent across templatesDao, itemsDao, materializationHandler, tapDispatcher (matches S6.6 precedent).
- [x] Rebuild canary phase 2 covers all foundation-split spec line 81 lifecycle modes (3 cloned modes + label_assigned + archived).
- [x] CR5 respected — no edits to migrations 001–008.
- [x] CR9 dogfood gap honored — no UI rewire in this plan (UI is S6.10+).

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md`. Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration. Best fit for this sprint: 16 tasks, high concurrency risk, multi-file scope, TDD-friendly (each task has clear pass/fail).

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?
