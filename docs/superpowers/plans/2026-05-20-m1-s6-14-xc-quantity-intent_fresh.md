# M1-S6.14 Xc Quantity/Intent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the Xc capture-surfaces gap: user can give Trackers/Habits a quantity (count target, custom log-fields), pick their intent (Tracker vs Habit, inferred at create + flippable in EditItem), tune alertable thresholds, and capture per-log values via a post-tap bottom-sheet. Disney 12x dogfood case unlocks end-to-end.

**Architecture:** Migration 018 widens `property_defs` with two ownership columns (`parent_item_id`, `locked_to_parent`) and rebuilds the UNIQUE constraint via SQLite copy-and-swap. Two new system pds seed: `pd-intent` (text, allowed_values=`['tracker','habit']`) + `pd-tracker_cadences` (json_array). The custom-field UI is a full-screen `LogFieldsBuilder` reachable from Tracker/Habit creation forms + EditItem advanced (for any item carrying `per-log-fields`), routing through `AddFieldSheet` (type picker, 5 types: scale/number/text/multi-tag/yes-no) and `FieldDetailSheet`. Tap dispatch grows a **pre-write prompt hook in `tapLog.ts`** (NOT a 4th dispatcher branch per dec-0024 key_lock #7) — when dispatch.behavior=`per-log-fields` and `tracked_properties` non-empty, the caller injects a `promptForFields` callback that opens `PerLogFieldsSheet`; resolved values merge into the single `recordAction` call. CreateItem save handler writes `pd-intent` from `pickerPresets.intent`, plus `pd-count_target` / `pd-checklist` / `pd-tracker_cadences` from form state. EditItem advanced renders a `pd-intent` 2-radio for flip, `threshold_hours` NumRow (alertable), `pd-tracker_cadences` CommaListRow (per-log-fields). All writes funnel through `writePath.recordAction` per dec-0014 R'.

**Tech Stack:** React Native + Expo (managed), TypeScript, expo-sqlite, Jest + better-sqlite3 for tests, existing Xa form-row primitives (`NumRow` / `RadioRow` / `TextAreaRow` / `CommaListRow` / `FormShell` / `FieldLabel` / `MoreOptions` / `BottomSheet` from `src/components/picker/`).

---

## Resolutions 2026-05-20 (OVERRIDES — read FIRST)

Four open questions resolved 2026-05-20 conversation w/ user (`docs/sessions/conversation-xc-sprint-start/`). Decisions BIND. Where a resolution contradicts a later section, this block wins.

### R1 — `logFieldsResolve` stays async/self-fetching ✓ (no change vs fresh)

Async `resolveLogFields(itemId): Promise<LogFieldDef[]>` w/ `itemsDao.__setTestDb` seam confirmed. No future sync→async refactor planned — accept async ergonomic cost up front (caller does not thread `propertyDefs[]`). Task 6 + Task 7 unchanged.

### R2 — Migration 018 hardcodes `locked_to_parent=0` ✓ (no change vs fresh)

Verified: every pre-Xc `property_defs` row is a system pd (`is_system=1` in migrations 008 / 008b / 014). Per dec-0025 key_lock #2 ("System pds: locked_to_parent=false"). Migration 018 SQL: `UPDATE property_defs SET locked_to_parent = 0` for all existing rows. Task 1 Step 4 SQL unchanged.

### R3 — CreateItem builder = sheet + atomic commit (SUPERSEDES Task 12 Steps 2-3)

Fresh Option A (force-save item on CTA tap → route to builder w/ `created.id`) is REJECTED — half-saved Tracker visible on Landing if user backs out of builder is unacceptable.

REPLACEMENT mechanic:
- "Build log template" CTA opens `LogFieldsBuilder` mounted as a **bottom sheet over CreateItem** (NOT route push, NOT pre-save).
- Builder gains `mode: 'pre-create' | 'edit'` discriminator:
  - `'pre-create'`: data source = `pendingCustomFields: CustomFieldConfig[]` prop; mutations call `setPendingCustomFields` callback prop; ZERO DAO calls; uniqueness check runs against pending array only.
  - `'edit'`: existing fresh path — data source = `resolveLogFields(itemId)` async DAO read; mutations = direct DAO writes per Tasks 9-11.
- User taps "Done" on sheet → CreateItem regains focus with chip summary of pending fields.
- CreateItem `Save` handler runs ONE atomic transaction (`db.withTransactionAsync(...)` — already used 4x in `itemsDao.ts`):
  1. `itemsDao.createItem(...)` → `newId`
  2. For each `cf` in `pendingCustomFields`: `propertyDefsDao.createScoped({ ...cf, parent_item_id: newId, locked_to_parent: true })`
  3. `recordAction(...)` w/ `item_id: newId` writing `pd-intent` / `pd-count_target` / `pd-checklist` / `pd-tracker_cadences` per existing fresh Step 2 field-list logic
  4. Label assignments (existing flow)
  Rollback on any throw → ZERO writes persist.
- User backs out before Save → nothing persisted (no item row, no pds, no labels).

EditItem path (Task 13) keeps existing fresh flow — builder mounts in `mode: 'edit'` because the item already exists. No sheet-vs-route change there.

**Task 12 Steps 2-3 in fresh below MUST be ignored.** Steps 1, 4, 5, 6, 7, 8 still apply. Step 1 (Props threading) needs `onOpenLogFields` to additionally accept the pending-state setter — implementer adjusts type as needed. Concrete Step 2-3 spec:

- **Replacement Step 2** — CreateItem form state adds `pendingCustomFields: CustomFieldConfig[]` (default `[]`). Save handler wraps existing creation logic in `handle.withTransactionAsync(async () => { ... })`. Order: createItem → per-field `createScoped` loop → recordAction for Xc pds → applyAssignmentToggle for labels. No `onOpenLogFields` callback fires here; this is the terminal save path.
- **Replacement Step 3** — `LogFieldsTile` CTA opens a state-managed sheet (`logFieldsSheetOpen: boolean`). Sheet renders `<LogFieldsBuilder mode="pre-create" pendingCustomFields={...} setPendingCustomFields={...} onClose={() => setLogFieldsSheetOpen(false)} />`. Sheet uses existing `BottomSheet` primitive from `src/components/picker/`. No `created.id` exists yet, no force-save, no route push.
- **Replacement Step 4 (mode discriminator)** — `LogFieldsBuilder` props gain `mode: 'pre-create' | 'edit'`. In `pre-create`: skip the `useEffect` that fetches via `resolveLogFields`; read/write the pending-array prop. In `edit`: behave as fresh Task 11 specifies. `AddFieldSheet` + `FieldDetailSheet` are unchanged — they emit `CustomFieldConfig` regardless of mode; the parent decides where the result lands.

### R4 — NEW Task 0: regen chokepoint consolidation (insert BEFORE Task 1)

Bake `regenBehaviorConfig` into the three DAO/write chokepoints so no UI writer needs to remember. Justification: NS-5 (constraints in code). Removes explicit calls from Tasks 12/13/builders. Cost = ~3 lines added.

- [ ] **Step 1** — `src/db/itemsDao.ts`: after each `INSERT INTO items` (`createItem` path, line ~202) AND after each `UPDATE items` (mutating paths, lines ~243/370/454), append `await regenBehaviorConfig(item_id)` inside the same transaction. Import `regenBehaviorConfig` from `./behaviorConfigCache`.
- [ ] **Step 2** — `src/db/writePath.ts` `recordAction`: after projection write (line ~135), append `await regenBehaviorConfig(item_id)` inside the same transaction.
- [ ] **Step 3** — Remove ALL explicit `regenBehaviorConfig(...)` calls from Task 12 / Task 13 / builder Steps that fresh's later sections specify. Fresh self-review note at L3224 is obsolete.
- [ ] **Step 4** — Run full test suite. Expect existing itemsDao + recordAction tests to still pass (regen is idempotent + cheap). Fix any test that asserted "no side effects" beyond what's specified.
- [ ] **Step 5** — Commit: `S6.14: regen chokepoint — itemsDao + recordAction enforce behavior_config rebuild`.

Backlog entry to add (Needs-triage): `audit_regen_coverage` — re-verify no writer slipped through after Task 0 lands; sample a week of dogfood data for stale `behavior_config` rows.

---

## Locked context (do NOT re-litigate)

- **dec-0024 Amendment 2026-05-19 (Xc reframe):** `pd-intent` value inferred from Xa entry preset. NO 2-radio in CreateItem. EditItem advanced renders a 2-radio for flip. Custom-field UI scope = Routine + Tracker + Habit (UI gated; Routine only via post-create EditItem opt-in per shape (c) — no CreateItem CTA on Routine).
- **dec-0024 Amendment 2026-05-19 (threshold_hours scope shift):** `threshold_hours` ships in Xc (NumRow → writes `pd-late_threshold_min` / `pd-early_threshold_min`). EditItem alertable advanced section is the carrying surface.
- **dec-0025 Amendment 2026-05-19 (type picker + flip-to-share):** 5 types in Xc — scale, number, text, multi-tag, yes-no. Date deferred. Single-tag merged into multi-tag. Xc creates `locked_to_parent=true` ONLY (no flip UI; Settings "Manage log fields" ships post-Xc).
- **dec-0015 Amendment 2026-05-19:** "user-picked at creation, editable" = entry-pick at create + EditItem 2-radio flip.
- **`pd-tracker_cadences` light decision (M1-S6.14-prep Resolution status 2026-05-20):** new pd `pd-tracker_cadences`, type=`json_array` of text strings, optional on `per-log-fields` behavior. CreateItem Tracker+Habit + EditItem advanced (any per-log-fields item) via CommaListRow. Backend writes one `field_set` event per item with `value_json` array.
- **Routine opt-in shape (c):** NO opt-in surface on Routine CreateItem. User opts in post-create via EditItem (compose `per-log-fields` behavior). Out of Xc scope to build the EditItem "compose behavior" UI — assume per-log-fields composition happens via the existing EditItem path that already exists for behavior toggling, OR defer until Routine dogfood pain materializes (dogfood-week-1 watch). For Xc, EditItem advanced surfaces `pd-intent` / `pd-tracker_cadences` / log-fields builder CTA ONLY when `item.behaviors` already includes `per-log-fields`.
- **Step 4 grep findings (sprint-start handoff):**
  - Last migration = `017_pd_datetime_collapse.sql`; Xc uses `mig_018`.
  - `propertyDefsDao.ts` lives at `src/db/propertyDefsDao.ts` (not `src/db/dao/`); S6.5 stub with create + getById + getByName + listPropertyDefs.
  - `tapDispatcher` has 3-branch precedence (completable > per-log-fields > countable). The Xc "4th branch" per dec-0024 key_lock #7 is a **pre-write prompt hook in `tapLog.ts`**, NOT a new dispatcher branch.
  - `pickerPresets.ts` already carries `intent` on tracker/habit (line 26-27); Xc plumbs it through CreateItem save handler.
  - `behaviorConfigCache.PD_TO_BEHAVIOR_KEY` needs +2 entries (pd-intent → `per-log-fields.intent`; pd-tracker_cadences → `per-log-fields.tracker_cadences`).
  - `writePath.recordAction` takes `fields[]` (`RecordActionFieldInput[]`); one occurrence_id per call. Field-set path already supports per-log values as-is.
  - `pd-count_target` + `pd-late_threshold_min` + `pd-early_threshold_min` + `pd-checklist` + `pd-tracked_properties` all already seeded in `migration_008_seed_pd_regular.sql`.

---

## Files matrix

### Create

```
migrations/sqlite/migration_018_property_defs_ownership.sql
src/lib/customFieldTypes.ts
src/lib/customFieldTypes.test.ts                       (in src/lib/__tests__/)
src/lib/logFieldsResolve.ts
src/lib/logFieldsResolve.test.ts                       (in src/lib/__tests__/)
src/components/forms/AddFieldSheet.tsx
src/components/forms/FieldDetailSheet.tsx
src/components/forms/PerLogFieldsSheet.tsx
src/screens/LogFieldsBuilder.tsx
src/db/__tests__/migration_018.test.ts
src/db/__tests__/propertyDefsDao.test.ts
src/db/__tests__/logFieldsTapHook.test.ts
```

### Modify

```
src/types/index.ts                       +parent_item_id?, +locked_to_parent on PropertyDef; +CustomFieldType + CustomFieldConfig + LogFieldDef
src/db/propertyDefsDao.ts                +createScoped(), +listForItem(), extend row schema for new cols
src/db/migrate.ts                        register migration 018
src/db/__tests__/testDbHelper.ts         add 'migration_018_property_defs_ownership.sql' to MIGRATION_FILES
src/db/behaviorConfigCache.ts            +pd-intent, +pd-tracker_cadences in PD_TO_BEHAVIOR_KEY
src/lib/tapLog.ts                        +promptForFields hook param; pre-write merge logic
src/screens/CreateItem.tsx               T/H entries: "Build log template" CTA + count_target NumRow + checklist row + tracker_cadences CommaListRow; save handler writes pd-intent / pd-count_target / pd-checklist / pd-tracker_cadences via writePath
src/screens/EditItem.tsx                 advanced: pd-intent RadioRow + threshold_hours NumRow + pd-tracker_cadences CommaListRow + "Build log template" CTA
App.tsx                                  +'log-fields-builder' route; wire CreateItem/EditItem CTAs; wire promptForFields callback for NFC + manual taps
docs/data-model.md                       (announce-first edit) property_defs cols added + new pd seeds
docs/ui-map.md                           +LogFieldsBuilder, AddFieldSheet, FieldDetailSheet, PerLogFieldsSheet
docs/sessions/M1-S6.14-prep.md           Resolution status block: DONE
```

### Will NOT touch this sprint

- `src/db/tapDispatcher.ts` — no new branch (hook lives in tapLog, not dispatcher).
- Settings "Manage log fields" surface (post-Xc).
- Flip-to-share UI (post-Xc).
- Standalone `⋯ → Add custom field` quick-path (forward-plan in M1-S6.15-prep).
- Date type for custom fields (deferred).
- Multi-cadence Tracker dashboard / view consumers (forward-plan).

---

## Key data structures

```ts
// src/types/index.ts additions

export type CustomFieldType =
  | 'scale'     // value_num clamped to {min..max}
  | 'number'    // value_num, optional unit
  | 'text'      // value_text single-line (multiline reserved)
  | 'multitag'  // value_json array of option strings
  | 'yesno';    // value_num 0/1

export type CustomFieldConfig =
  | { type: 'scale'; min: number; max: number }
  | { type: 'number'; unit?: string; precision?: number }
  | { type: 'text'; multiline?: boolean }
  | { type: 'multitag'; options: string[] }
  | { type: 'yesno' };

export interface LogFieldDef {
  property_def_id: ID;
  name: string;
  fieldType: CustomFieldType;
  config: CustomFieldConfig;
  required: boolean;
  // 'system' = system pd (parent_item_id=null, locked_to_parent=0)
  // 'scoped' = user-created, locked to this item
  // 'shared' = user-created, flipped to shared pool (post-Xc)
  source: 'system' | 'scoped' | 'shared';
}

// PropertyDef extension (existing interface, +2 fields)
export interface PropertyDef {
  // ...existing
  parent_item_id?: ID | null;
  locked_to_parent: boolean;
}
```

```ts
// src/lib/customFieldTypes.ts shape

export interface FieldValueRow {
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
}

// UI value → typed-value row for writePath.recordAction
export function customFieldValueToRow(
  config: CustomFieldConfig,
  value: unknown
): FieldValueRow;

// PropertyDef (loaded from DB) → derived LogFieldDef
// Reads validation JSON for type-config (min/max for scale, options for multitag, etc.)
export function logFieldDefFrom(
  pd: PropertyDef
): LogFieldDef;

// Stable map of CustomFieldType → PropertyDefType (for createScoped)
export const CUSTOM_FIELD_TYPE_TO_PD_TYPE: Record<CustomFieldType, PropertyDefType>;
```

---

## Task 1: Migration 018 — property_defs ownership cols + pd seeds

**Files:**
- Create: `migrations/sqlite/migration_018_property_defs_ownership.sql`
- Create: `src/db/__tests__/migration_018.test.ts`
- Modify: `src/db/migrate.ts` (add to MIGRATIONS array)
- Modify: `src/db/__tests__/testDbHelper.ts` (add to MIGRATION_FILES)

- [ ] **Step 1: Write failing test for migration 018 schema + seeds**

Create `src/db/__tests__/migration_018.test.ts`:

```ts
import { freshMigratedDb } from './testDbHelper';

describe('migration 018 — property_defs ownership + Xc pd seeds', () => {
  test('property_defs has parent_item_id (nullable TEXT) + locked_to_parent (INTEGER default 0)', () => {
    const db = freshMigratedDb();
    const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{
      name: string; type: string; notnull: number; dflt_value: string | null;
    }>;
    const byName = Object.fromEntries(cols.map(c => [c.name, c]));
    expect(byName.parent_item_id).toBeDefined();
    expect(byName.parent_item_id.type).toBe('TEXT');
    expect(byName.parent_item_id.notnull).toBe(0);
    expect(byName.locked_to_parent).toBeDefined();
    expect(byName.locked_to_parent.type).toBe('INTEGER');
    expect(byName.locked_to_parent.notnull).toBe(1);
    expect(byName.locked_to_parent.dflt_value).toBe('0');
    db.close();
  });

  test('property_defs has UNIQUE(name, parent_item_id) — not UNIQUE(name)', () => {
    const db = freshMigratedDb();
    // Two pds with same name + different parents = OK.
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-a', 'u', 'A', '[]', '{}', 0, '2026-05-20T00:00:00.000Z'),
                    ('it-b', 'u', 'B', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    expect(() =>
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
               VALUES ('pd-a', 'temperature', 'number', '["regular"]', '[]', 'it-a', 1, '2026-05-20T00:00:00.000Z'),
                      ('pd-b', 'temperature', 'number', '["regular"]', '[]', 'it-b', 1, '2026-05-20T00:00:00.000Z')`)
    ).not.toThrow();
    // Two pds with same name + same parent = collision.
    expect(() =>
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
               VALUES ('pd-c', 'temperature', 'number', '["regular"]', '[]', 'it-a', 1, '2026-05-20T00:00:00.000Z')`)
    ).toThrow(/UNIQUE/);
    db.close();
  });

  test('seeds pd-intent (text, allowed_values=[tracker,habit])', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-intent'`).get() as {
      name: string; type: string; allowed_values: string; allowed_kinds: string; is_system: number;
    };
    expect(row).toBeDefined();
    expect(row.name).toBe('intent');
    expect(row.type).toBe('text');
    expect(JSON.parse(row.allowed_values)).toEqual(['tracker', 'habit']);
    expect(JSON.parse(row.allowed_kinds)).toEqual(['regular']);
    expect(row.is_system).toBe(1);
    db.close();
  });

  test('seeds pd-tracker_cadences (json_array, regular only)', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-tracker_cadences'`).get() as {
      name: string; type: string; allowed_kinds: string; is_system: number;
    };
    expect(row).toBeDefined();
    expect(row.name).toBe('tracker_cadences');
    expect(row.type).toBe('json_array');
    expect(JSON.parse(row.allowed_kinds)).toEqual(['regular']);
    expect(row.is_system).toBe(1);
    db.close();
  });

  test('bt-per-log-fields optional_properties includes pd-intent + pd-tracker_cadences', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT optional_properties FROM behavior_types WHERE name = 'per-log-fields'`).get() as {
      optional_properties: string;
    };
    const optional = JSON.parse(row.optional_properties) as string[];
    expect(optional).toContain('pd-intent');
    expect(optional).toContain('pd-tracker_cadences');
    // Existing entries survive.
    expect(optional).toContain('pd-tracked_properties');
    expect(optional).toContain('pd-is_adhoc');
    db.close();
  });

  test('existing system pds survive the table swap (count + ids preserved)', () => {
    const db = freshMigratedDb();
    const rows = db.prepare(`SELECT id FROM property_defs WHERE is_system = 1 ORDER BY id`).all() as Array<{ id: string }>;
    const ids = rows.map(r => r.id);
    // Sample-check a few critical ones — full list is verified in migrationRoundTrip.test.ts after this lands.
    expect(ids).toContain('pd-tap');
    expect(ids).toContain('pd-actioned_at');
    expect(ids).toContain('pd-count_target');
    expect(ids).toContain('pd-checklist');
    expect(ids).toContain('pd-start_datetime');
    expect(ids).toContain('pd-tracked_properties');
    expect(ids).toContain('pd-intent');
    expect(ids).toContain('pd-tracker_cadences');
    db.close();
  });

  test('item_properties FK to property_defs still works after table swap', () => {
    const db = freshMigratedDb();
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-fk', 'u', 'P', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    expect(() =>
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-fk', 'pd-intent', 'tracker', '2026-05-20T00:00:00.000Z')`)
    ).not.toThrow();
    // Cascade-delete still works.
    db.exec(`DELETE FROM items WHERE id = 'it-fk'`);
    const n = (db.prepare(`SELECT COUNT(*) AS n FROM item_properties WHERE item_id = 'it-fk'`).get() as { n: number }).n;
    expect(n).toBe(0);
    db.close();
  });
});
```

- [ ] **Step 2: Add migration 018 to test helper MIGRATION_FILES**

Edit `src/db/__tests__/testDbHelper.ts` — append to MIGRATION_FILES:

```ts
export const MIGRATION_FILES: readonly string[] = [
  // ...existing 18 entries through 'migration_017_pd_datetime_collapse.sql'
  'migration_017_pd_datetime_collapse.sql',
  'migration_018_property_defs_ownership.sql',
];
```

- [ ] **Step 3: Run test to verify it fails (migration file doesn't exist yet)**

Run: `npx jest src/db/__tests__/migration_018.test.ts`

Expected: FAIL — `ENOENT` reading `migration_018_property_defs_ownership.sql` OR the file exists but tables don't have new columns.

- [ ] **Step 4: Write migration 018 SQL**

Create `migrations/sqlite/migration_018_property_defs_ownership.sql`:

```sql
-- M1-S6.14 Xc Quantity/Intent: property_defs gains ownership cols
-- (parent_item_id, locked_to_parent) per dec-0025 + Xc seed pds
-- (pd-intent, pd-tracker_cadences).
--
-- SQLite can't ALTER UNIQUE constraints, so this migration uses the
-- copy-and-swap pattern: create property_defs_new with the desired shape,
-- INSERT SELECT all existing rows (NULL parent + 0 locked), DROP old,
-- RENAME new. The FK from item_properties.property_def_id is preserved
-- because property_defs row ids are preserved (RESTRICT is by id reference,
-- not by table identity, and SQLite resolves FKs against the current schema
-- at PRAGMA foreign_keys=ON time).
--
-- NOTE: migrate.ts wraps this whole file in withTransactionAsync. SQLite
-- inside a transaction honors FK reference checks at COMMIT; the swap
-- pattern below keeps every (item_properties.property_def_id) reference
-- valid throughout because we INSERT SELECT all pds before DROP.

-- 1. New table with desired shape.
CREATE TABLE property_defs_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  validation TEXT,
  allowed_values TEXT,
  allowed_kinds TEXT NOT NULL DEFAULT '[]',
  defaulted_active_kinds TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  parent_item_id TEXT REFERENCES items(id) ON DELETE NO ACTION,
  locked_to_parent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(name, parent_item_id)
);

-- 2. Copy existing rows (all system pds — NULL parent + 0 locked).
INSERT INTO property_defs_new
  (id, name, type, validation, allowed_values, allowed_kinds,
   defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at)
SELECT
  id, name, type, validation, allowed_values, allowed_kinds,
  defaulted_active_kinds, is_system, NULL, 0, created_at
FROM property_defs;

-- 3. Drop old, rename new.
DROP TABLE property_defs;
ALTER TABLE property_defs_new RENAME TO property_defs;

-- 4. Seed Xc system pds.
INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
  ('pd-intent',            'intent',            'text',       NULL, '["tracker","habit"]', '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z'),
  ('pd-tracker_cadences',  'tracker_cadences',  'json_array', NULL, NULL,                  '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z');

-- 5. Extend bt-per-log-fields optional_properties to include the 2 new pds.
-- Existing optional_properties (from mig_006): ["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color"]
UPDATE behavior_types
   SET optional_properties = '["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color","pd-intent","pd-tracker_cadences"]'
 WHERE name = 'per-log-fields';
```

- [ ] **Step 5: Register migration in `src/db/migrate.ts`**

Edit `src/db/migrate.ts` MIGRATIONS array — add as last entry:

```ts
{ name: '018_property_defs_ownership', asset: require('../../migrations/sqlite/migration_018_property_defs_ownership.sql') },
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx jest src/db/__tests__/migration_018.test.ts`

Expected: PASS — all 7 test cases green.

- [ ] **Step 7: Also run migrationRoundTrip + writePath tests to catch regressions**

Run: `npx jest src/db/__tests__/migrationRoundTrip.test.ts src/db/__tests__/writePath.test.ts`

Expected: PASS — existing migration_008 count-of-18-pds assertion in `migrationRoundTrip.test.ts` line 372 will need a bump to 20 (adds pd-intent + pd-tracker_cadences). Update the expected list in that test too.

If `migrationRoundTrip.test.ts` line 372 fails with "expected 18, got 20", edit that file: add `'pd-intent'` + `'pd-tracker_cadences'` to the `expectedPds` array (around line 351). Re-run.

- [ ] **Step 8: Commit**

```bash
git add migrations/sqlite/migration_018_property_defs_ownership.sql \
        src/db/migrate.ts \
        src/db/__tests__/testDbHelper.ts \
        src/db/__tests__/migration_018.test.ts \
        src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.14 T1: migration 018 — property_defs ownership cols + pd-intent + pd-tracker_cadences"
```

---

## Task 2: Extend PropertyDef type + DAO read schema

**Files:**
- Modify: `src/types/index.ts:75-85` (PropertyDef interface)
- Modify: `src/db/propertyDefsDao.ts` (rowToPropertyDef + createPropertyDef)

No new test in this task — covered by Task 3 DAO tests once createScoped uses the new fields.

- [ ] **Step 1: Extend PropertyDef interface**

Edit `src/types/index.ts` — replace the existing `PropertyDef` interface (currently around lines 75-85):

```ts
// Global property registry. One row per (name, parent_item_id). Behaviors
// reference these by name via behavior_types.required_properties /
// optional_properties. Per dec-0025: parent_item_id = NULL for system /
// shared pds, populated for user-created scoped pds. locked_to_parent gates
// visibility to the shared pool.
export interface PropertyDef {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds: ItemKind[];
  defaulted_active_kinds: ItemKind[];
  is_system: boolean;
  parent_item_id?: ID | null;
  locked_to_parent: boolean;
  created_at: string;
}
```

- [ ] **Step 2: Extend rowToPropertyDef + createPropertyDef in DAO**

Edit `src/db/propertyDefsDao.ts`:

Replace `PropertyDefRow` interface (currently lines 10-20) with:

```ts
interface PropertyDefRow {
  id: string;
  name: string;
  type: string;
  validation: string | null;
  allowed_values: string | null;
  allowed_kinds: string;
  defaulted_active_kinds: string;
  is_system: number;
  parent_item_id: string | null;
  locked_to_parent: number;
  created_at: string;
}
```

Replace `rowToPropertyDef` (currently lines 22-34) with:

```ts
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
    parent_item_id: row.parent_item_id,
    locked_to_parent: row.locked_to_parent === 1,
    created_at: row.created_at,
  };
}
```

Extend `CreatePropertyDefInput` (currently lines 36-46):

```ts
export interface CreatePropertyDefInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
  defaulted_active_kinds?: ItemKind[];
  is_system?: boolean;
  parent_item_id?: ID | null;
  locked_to_parent?: boolean;
  created_at?: string;
}
```

Update `createPropertyDef` body (currently lines 48-81) to write the new columns:

```ts
export async function createPropertyDef(input: CreatePropertyDefInput): Promise<PropertyDef> {
  const db = await getDatabase();
  const created_at = input.created_at ?? new Date().toISOString();
  const allowed_kinds = input.allowed_kinds ?? [];
  const defaulted_active_kinds = input.defaulted_active_kinds ?? [];
  const is_system = input.is_system ?? false;
  const parent_item_id = input.parent_item_id ?? null;
  const locked_to_parent = input.locked_to_parent ?? false;

  await db.runAsync(
    `INSERT INTO property_defs
       (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.name,
    input.type,
    input.validation ? JSON.stringify(input.validation) : null,
    input.allowed_values ? JSON.stringify(input.allowed_values) : null,
    JSON.stringify(allowed_kinds),
    JSON.stringify(defaulted_active_kinds),
    is_system ? 1 : 0,
    parent_item_id,
    locked_to_parent ? 1 : 0,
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
    parent_item_id,
    locked_to_parent,
    created_at,
  };
}
```

- [ ] **Step 3: Run tsc to verify types compile**

Run: `npx tsc --noEmit`

Expected: PASS — no type errors. If any callsite of `PropertyDef` accesses `is_system` etc. positionally, the extension is purely additive so existing callsites stay green.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts src/db/propertyDefsDao.ts
git commit -m "S6.14 T2: extend PropertyDef + DAO with parent_item_id + locked_to_parent"
```

---

## Task 3: propertyDefsDao.createScoped + listForItem

**Files:**
- Create: `src/db/__tests__/propertyDefsDao.test.ts`
- Modify: `src/db/propertyDefsDao.ts` (add createScoped + listForItem)

- [ ] **Step 1: Write failing test for createScoped + listForItem**

Create `src/db/__tests__/propertyDefsDao.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    }),
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when test seam is active');
  }),
}));

import * as propertyDefsDao from '../propertyDefsDao';

// Test seam — propertyDefsDao currently uses getDatabase() inline.
// We expose a __setTestDb hook in the DAO to mirror writePath's pattern.

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  propertyDefsDao.__setTestDb(betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-tracker-1', 'u', 'PSI Tracker', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z'),
                  ('it-tracker-2', 'u', 'Other Tracker', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
});

afterAll(() => {
  propertyDefsDao.__clearTestDb();
  db.close();
});

describe('createScoped', () => {
  test('writes parent_item_id + locked_to_parent=true', async () => {
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-psi-start',
      name: 'psi_start',
      type: 'number',
      parent_item_id: 'it-tracker-1',
    });
    expect(pd.parent_item_id).toBe('it-tracker-1');
    expect(pd.locked_to_parent).toBe(true);
    expect(pd.is_system).toBe(false);
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-psi-start'`).get() as {
      parent_item_id: string; locked_to_parent: number; is_system: number;
    };
    expect(row.parent_item_id).toBe('it-tracker-1');
    expect(row.locked_to_parent).toBe(1);
    expect(row.is_system).toBe(0);
  });

  test('allows same name on different parents', async () => {
    await expect(propertyDefsDao.createScoped({
      id: 'pd-psi-other',
      name: 'psi_start',  // same name as above
      type: 'number',
      parent_item_id: 'it-tracker-2',  // different parent
    })).resolves.toBeDefined();
  });

  test('rejects duplicate name within same parent (UNIQUE collision)', async () => {
    await expect(propertyDefsDao.createScoped({
      id: 'pd-psi-dupe',
      name: 'psi_start',  // collides with first row
      type: 'number',
      parent_item_id: 'it-tracker-1',
    })).rejects.toThrow(/UNIQUE/);
  });

  test('persists validation + allowed_values JSON', async () => {
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-mood-1to5',
      name: 'mood',
      type: 'number',
      parent_item_id: 'it-tracker-1',
      validation: { min: 1, max: 5 },
    });
    expect(pd.validation).toEqual({ min: 1, max: 5 });
  });
});

describe('listForItem', () => {
  test('returns scoped pds for given itemId + shared-pool pds (system)', async () => {
    const list = await propertyDefsDao.listForItem('it-tracker-1');
    const ids = list.map(p => p.id);
    // Scoped to it-tracker-1
    expect(ids).toContain('pd-psi-start');
    expect(ids).toContain('pd-mood-1to5');
    // Shared pool (system pds — parent NULL, locked=0)
    expect(ids).toContain('pd-notes');
    expect(ids).toContain('pd-count_target');
    // Scoped to OTHER item (it-tracker-2) — must NOT appear in it-tracker-1's list
    expect(ids).not.toContain('pd-psi-other');
  });

  test('shared-pool only when itemId omitted', async () => {
    const list = await propertyDefsDao.listForItem(null);
    const ids = list.map(p => p.id);
    expect(ids).toContain('pd-notes');
    expect(ids).not.toContain('pd-psi-start');
    expect(ids).not.toContain('pd-psi-other');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/propertyDefsDao.test.ts`

Expected: FAIL — `__setTestDb` does not exist on propertyDefsDao + `createScoped` / `listForItem` do not exist.

- [ ] **Step 3: Add test seam + createScoped + listForItem to DAO**

Edit `src/db/propertyDefsDao.ts` — add after the existing imports/header:

```ts
// ── Test seam ───────────────────────────────────────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void { testDb = db; }
export function __clearTestDb(): void { testDb = null; }
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}
```

Then replace every existing `await getDatabase()` call in this file with `await dbHandle()`. Specifically:
- `createPropertyDef` line ~49
- `getPropertyDefById` line ~84
- `getPropertyDefByName` line ~93
- `listPropertyDefs` line ~108 + ~115

Add at end of file:

```ts
// User-created scoped property def. Defaults to locked_to_parent=true per
// dec-0025 — UI promotes to shared via Settings flip surface (post-Xc).
// Throws UNIQUE constraint violation if (name, parent_item_id) collides;
// caller surfaces a user-facing rename prompt.
export interface CreateScopedPropertyDefInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  parent_item_id: ID;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
}

export async function createScoped(input: CreateScopedPropertyDefInput): Promise<PropertyDef> {
  return createPropertyDef({
    id: input.id,
    name: input.name,
    type: input.type,
    validation: input.validation,
    allowed_values: input.allowed_values,
    allowed_kinds: input.allowed_kinds ?? ['regular'],
    defaulted_active_kinds: [],
    is_system: false,
    parent_item_id: input.parent_item_id,
    locked_to_parent: true,
  });
}

// Returns all pds visible to the given itemId:
//   - shared-pool pds (parent_item_id IS NULL OR locked_to_parent = 0)
//   - pds scoped to this specific item
// Pass null for shared-pool-only (system pds + any flipped-to-share user pds).
export async function listForItem(itemId: ID | null): Promise<PropertyDef[]> {
  const db = await dbHandle();
  if (itemId === null) {
    const rows = await db.getAllAsync<PropertyDefRow>(
      `SELECT * FROM property_defs
        WHERE parent_item_id IS NULL OR locked_to_parent = 0
        ORDER BY name ASC`
    );
    return rows.map(rowToPropertyDef);
  }
  const rows = await db.getAllAsync<PropertyDefRow>(
    `SELECT * FROM property_defs
      WHERE parent_item_id IS NULL
         OR locked_to_parent = 0
         OR parent_item_id = ?
      ORDER BY name ASC`,
    itemId
  );
  return rows.map(rowToPropertyDef);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/propertyDefsDao.test.ts`

Expected: PASS — 6 test cases green.

- [ ] **Step 5: Commit**

```bash
git add src/db/propertyDefsDao.ts src/db/__tests__/propertyDefsDao.test.ts
git commit -m "S6.14 T3: propertyDefsDao — createScoped + listForItem + test seam"
```

---

## Task 4: behaviorConfigCache PD_TO_BEHAVIOR_KEY entries

**Files:**
- Modify: `src/db/behaviorConfigCache.ts:13-34` (PD_TO_BEHAVIOR_KEY)
- Modify: `src/db/__tests__/behaviorConfigRegen.test.ts` (extend existing suite)

- [ ] **Step 1: Add failing test cases for pd-intent + pd-tracker_cadences regen**

Open `src/db/__tests__/behaviorConfigRegen.test.ts`. Add inside the existing describe block (look for "describe" around top of file):

```ts
test('pd-intent populates behavior_config["per-log-fields"].intent', async () => {
  // Setup: an item with per-log-fields behavior and pd-intent='habit'
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-intent', 'u', 'Disney rides', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
  db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
           VALUES ('it-intent', 'pd-intent', 'habit', '2026-05-20T00:00:00.000Z')`);

  await regenBehaviorConfig('it-intent');

  const row = db.prepare(`SELECT behavior_config FROM items WHERE id = 'it-intent'`).get() as { behavior_config: string };
  const config = JSON.parse(row.behavior_config);
  expect(config['per-log-fields']).toBeDefined();
  expect(config['per-log-fields'].intent).toBe('habit');
});

test('pd-tracker_cadences populates behavior_config["per-log-fields"].tracker_cadences as array', async () => {
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-cad', 'u', 'Multi-cad', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
  db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
           VALUES ('it-cad', 'pd-tracker_cadences', '["daily","weekly"]', '2026-05-20T00:00:00.000Z')`);

  await regenBehaviorConfig('it-cad');

  const row = db.prepare(`SELECT behavior_config FROM items WHERE id = 'it-cad'`).get() as { behavior_config: string };
  const config = JSON.parse(row.behavior_config);
  expect(config['per-log-fields'].tracker_cadences).toEqual(['daily', 'weekly']);
});
```

(The existing test file already imports `regenBehaviorConfig` and sets up `db`; mirror its conventions for the `import` + helper pattern. Inspect the top of `src/db/__tests__/behaviorConfigRegen.test.ts` first to follow the same import idioms.)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/behaviorConfigRegen.test.ts`

Expected: FAIL — config['per-log-fields'].intent is undefined (no mapping entry).

- [ ] **Step 3: Add 2 entries to PD_TO_BEHAVIOR_KEY**

Edit `src/db/behaviorConfigCache.ts` line 26-30 (per-log-fields section). Replace the section:

```ts
  // per-log-fields
  'pd-tracked_properties':  { behavior: 'per-log-fields', key: 'tracked_properties' },
  'pd-is_adhoc':            { behavior: 'per-log-fields', key: 'is_adhoc' },
  'pd-auto_extension_rule': { behavior: 'per-log-fields', key: 'auto_extension_rule' },
  'pd-tracker_color':       { behavior: 'per-log-fields', key: 'tracker_color' },
  'pd-intent':              { behavior: 'per-log-fields', key: 'intent' },
  'pd-tracker_cadences':    { behavior: 'per-log-fields', key: 'tracker_cadences' },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/behaviorConfigRegen.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/db/behaviorConfigCache.ts src/db/__tests__/behaviorConfigRegen.test.ts
git commit -m "S6.14 T4: behaviorConfigCache — map pd-intent + pd-tracker_cadences to per-log-fields"
```

---

## Task 5: customFieldTypes catalog + storage mapper

**Files:**
- Create: `src/lib/customFieldTypes.ts`
- Create: `src/lib/__tests__/customFieldTypes.test.ts`
- Modify: `src/types/index.ts` (add `CustomFieldType`, `CustomFieldConfig`, `LogFieldDef`)

- [ ] **Step 1: Add types to src/types/index.ts**

Append to `src/types/index.ts` (after the existing `DatetimeValue` interface around line 425):

```ts
// ── M1-S6.14 Xc Quantity/Intent types ───────────────────────────────────────

// 5 custom-field types per dec-0025 Amendment 2026-05-19 (Build-a-Tracker.html
// v2 FIELD_TYPES). Storage maps to typed value_* cols per dec-0014.
export type CustomFieldType =
  | 'scale'      // value_num clamped to {min..max}
  | 'number'     // value_num; optional unit/precision
  | 'text'       // value_text single-line (multiline reserved)
  | 'multitag'   // value_json (json_array of option strings)
  | 'yesno';     // value_num 0|1

export type CustomFieldConfig =
  | { type: 'scale'; min: number; max: number }
  | { type: 'number'; unit?: string; precision?: number }
  | { type: 'text'; multiline?: boolean }
  | { type: 'multitag'; options: string[] }
  | { type: 'yesno' };

// Resolved log-field surface for a per-log-fields item. Built from
// behavior_config['per-log-fields'].tracked_properties + per-pd config.
// Source: 'system' for global pds (pd-notes etc.); 'scoped' for user-created
// locked_to_parent=true pds; 'shared' for flipped pds (post-Xc).
export interface LogFieldDef {
  property_def_id: ID;
  name: string;
  fieldType: CustomFieldType;
  config: CustomFieldConfig;
  required: boolean;
  source: 'system' | 'scoped' | 'shared';
}
```

- [ ] **Step 2: Write failing test for customFieldTypes**

Create `src/lib/__tests__/customFieldTypes.test.ts`:

```ts
import {
  customFieldValueToRow,
  logFieldDefFrom,
  CUSTOM_FIELD_TYPE_TO_PD_TYPE,
} from '../customFieldTypes';
import type { PropertyDef } from '../../types';

describe('customFieldValueToRow', () => {
  test('scale clamps to min/max + writes value_num', () => {
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 3))
      .toEqual({ value_num: 3 });
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 0))
      .toEqual({ value_num: 1 });  // clamped
    expect(customFieldValueToRow({ type: 'scale', min: 1, max: 5 }, 10))
      .toEqual({ value_num: 5 });  // clamped
  });

  test('number writes value_num as-is (no clamping)', () => {
    expect(customFieldValueToRow({ type: 'number' }, 42))
      .toEqual({ value_num: 42 });
    expect(customFieldValueToRow({ type: 'number', unit: 'psi' }, 32.5))
      .toEqual({ value_num: 32.5 });
  });

  test('text writes value_text', () => {
    expect(customFieldValueToRow({ type: 'text' }, 'felt good'))
      .toEqual({ value_text: 'felt good' });
  });

  test('multitag writes value_json (json_array)', () => {
    expect(customFieldValueToRow({ type: 'multitag', options: ['a','b','c'] }, ['a','c']))
      .toEqual({ value_json: ['a', 'c'] });
  });

  test('yesno writes value_num 0 or 1', () => {
    expect(customFieldValueToRow({ type: 'yesno' }, true)).toEqual({ value_num: 1 });
    expect(customFieldValueToRow({ type: 'yesno' }, false)).toEqual({ value_num: 0 });
  });
});

describe('logFieldDefFrom', () => {
  test('system text pd → text field, source=system', () => {
    const pd: PropertyDef = {
      id: 'pd-notes', name: 'notes', type: 'text',
      validation: null, allowed_values: null,
      allowed_kinds: ['regular','occurrence'],
      defaulted_active_kinds: ['regular','occurrence'],
      is_system: true, parent_item_id: null, locked_to_parent: false,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.property_def_id).toBe('pd-notes');
    expect(field.name).toBe('notes');
    expect(field.fieldType).toBe('text');
    expect(field.config).toEqual({ type: 'text' });
    expect(field.source).toBe('system');
  });

  test('scoped scale pd (validation {min,max,fieldType:scale}) → scale field, source=scoped', () => {
    const pd: PropertyDef = {
      id: 'pd-mood', name: 'mood', type: 'number',
      validation: { min: 1, max: 5, fieldType: 'scale' },
      allowed_values: null,
      allowed_kinds: ['regular'],
      defaulted_active_kinds: [],
      is_system: false, parent_item_id: 'it-1', locked_to_parent: true,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.fieldType).toBe('scale');
    expect(field.config).toEqual({ type: 'scale', min: 1, max: 5 });
    expect(field.source).toBe('scoped');
  });

  test('scoped multitag pd (validation {fieldType:multitag, options}) → multitag field', () => {
    const pd: PropertyDef = {
      id: 'pd-symptoms', name: 'symptoms', type: 'json_array',
      validation: { fieldType: 'multitag', options: ['headache','nausea','fatigue'] },
      allowed_values: null, allowed_kinds: ['regular'], defaulted_active_kinds: [],
      is_system: false, parent_item_id: 'it-1', locked_to_parent: true,
      created_at: '2026-05-20T00:00:00Z',
    };
    const field = logFieldDefFrom(pd);
    expect(field.fieldType).toBe('multitag');
    expect(field.config).toEqual({ type: 'multitag', options: ['headache','nausea','fatigue'] });
  });
});

describe('CUSTOM_FIELD_TYPE_TO_PD_TYPE', () => {
  test('maps each custom type to a PropertyDefType', () => {
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.scale).toBe('number');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.number).toBe('number');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.text).toBe('text');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.multitag).toBe('json_array');
    expect(CUSTOM_FIELD_TYPE_TO_PD_TYPE.yesno).toBe('number');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/customFieldTypes.test.ts`

Expected: FAIL — module not found.

- [ ] **Step 4: Implement customFieldTypes.ts**

Create `src/lib/customFieldTypes.ts`:

```ts
// Custom field type catalog (Xc per dec-0025 Amendment 2026-05-19).
// 5 types ship in Xc: scale / number / text / multi-tag / yes-no.
// Date deferred. Single-tag merged into multi-tag.
//
// Each custom field is stored as a `property_defs` row. The user-facing type
// (CustomFieldType) maps to a PropertyDefType for storage column selection,
// with the full CustomFieldConfig persisted on `validation`.

import type {
  CustomFieldConfig,
  CustomFieldType,
  JSONObject,
  JSONValue,
  LogFieldDef,
  PropertyDef,
  PropertyDefType,
} from '../types';

export const CUSTOM_FIELD_TYPE_TO_PD_TYPE: Record<CustomFieldType, PropertyDefType> = {
  scale:    'number',
  number:   'number',
  text:     'text',
  multitag: 'json_array',
  yesno:    'number',
};

export interface FieldValueRow {
  value_text?: string;
  value_num?: number;
  value_date?: string;
  value_json?: JSONValue;
}

// UI value → typed value_* row. Caller passes the resolved CustomFieldConfig
// from a LogFieldDef plus the user's submitted value; we return the row shape
// writePath.recordAction will mint into action_logs / item_properties.
export function customFieldValueToRow(
  config: CustomFieldConfig,
  value: unknown
): FieldValueRow {
  switch (config.type) {
    case 'scale': {
      const n = clampNum(Number(value), config.min, config.max);
      return { value_num: n };
    }
    case 'number': {
      return { value_num: Number(value) };
    }
    case 'text': {
      return { value_text: String(value ?? '') };
    }
    case 'multitag': {
      const arr = Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
      return { value_json: arr };
    }
    case 'yesno': {
      return { value_num: value ? 1 : 0 };
    }
  }
}

function clampNum(n: number, min: number, max: number): number {
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

// PropertyDef (loaded from DB) → derived LogFieldDef.
// validation JSON shape per custom-field type:
//   scale    → { fieldType: 'scale', min, max }
//   number   → { fieldType: 'number', unit?, precision? }
//   text     → { fieldType: 'text', multiline? }   (optional; pd-notes etc. infer)
//   multitag → { fieldType: 'multitag', options: string[] }
//   yesno    → { fieldType: 'yesno' }
//
// System pds without a fieldType marker default per pd.type:
//   text → CustomFieldType 'text'
//   number → 'number' (unless allowed_values present — then ignored for log-field UI)
//   json_array → 'multitag' (with empty options)
export function logFieldDefFrom(pd: PropertyDef): LogFieldDef {
  const validation = (pd.validation ?? {}) as JSONObject;
  const declaredType = validation.fieldType as CustomFieldType | undefined;
  const fieldType = declaredType ?? inferFromPdType(pd.type);
  const config = buildConfig(fieldType, validation);
  const required = (validation.required as boolean | undefined) ?? false;
  const source: LogFieldDef['source'] = pd.is_system
    ? 'system'
    : pd.locked_to_parent
      ? 'scoped'
      : 'shared';
  return {
    property_def_id: pd.id,
    name: pd.name,
    fieldType,
    config,
    required,
    source,
  };
}

function inferFromPdType(t: PropertyDefType): CustomFieldType {
  switch (t) {
    case 'text': return 'text';
    case 'number': return 'number';
    case 'json_array': return 'multitag';
    case 'date': return 'text';  // dates not surfaced as custom-field UI in Xc
  }
}

function buildConfig(t: CustomFieldType, v: JSONObject): CustomFieldConfig {
  switch (t) {
    case 'scale':
      return {
        type: 'scale',
        min: typeof v.min === 'number' ? v.min : 1,
        max: typeof v.max === 'number' ? v.max : 5,
      };
    case 'number':
      return {
        type: 'number',
        unit: typeof v.unit === 'string' ? v.unit : undefined,
        precision: typeof v.precision === 'number' ? v.precision : undefined,
      };
    case 'text':
      return {
        type: 'text',
        multiline: v.multiline === true ? true : undefined,
      };
    case 'multitag':
      return {
        type: 'multitag',
        options: Array.isArray(v.options) ? (v.options as string[]) : [],
      };
    case 'yesno':
      return { type: 'yesno' };
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/customFieldTypes.test.ts`

Expected: PASS — all test cases green.

- [ ] **Step 6: Commit**

```bash
git add src/lib/customFieldTypes.ts \
        src/lib/__tests__/customFieldTypes.test.ts \
        src/types/index.ts
git commit -m "S6.14 T5: customFieldTypes — 5-type catalog + storage mapper + LogFieldDef"
```

---

## Task 6: logFieldsResolve async helper

**Files:**
- Create: `src/lib/logFieldsResolve.ts`
- Create: `src/lib/__tests__/logFieldsResolve.test.ts`

- [ ] **Step 1: Write failing test for resolveLogFields**

Create `src/lib/__tests__/logFieldsResolve.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }),
}));
jest.mock('../../db/db', () => ({
  getDatabase: jest.fn(() => { throw new Error('use test seam'); }),
}));

import * as propertyDefsDao from '../../db/propertyDefsDao';
import * as itemsDao from '../../db/itemsDao';
import { resolveLogFields } from '../logFieldsResolve';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  propertyDefsDao.__setTestDb(adapter as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
  itemsDao.__setTestDb?.(adapter as Parameters<NonNullable<typeof itemsDao.__setTestDb>>[0]);
});

afterAll(() => {
  propertyDefsDao.__clearTestDb();
  itemsDao.__clearTestDb?.();
  db.close();
});

describe('resolveLogFields', () => {
  test('returns empty when item has no tracked_properties', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-no-fields', 'u', 'Plain', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const fields = await resolveLogFields('it-no-fields');
    expect(fields).toEqual([]);
  });

  test('returns LogFieldDef[] in tracked_properties order', async () => {
    // Seed two scoped pds + a system pd reference.
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-disney', 'u', 'Disney rides', '["per-log-fields"]',
                     '{"per-log-fields":{"tracked_properties":["pd-ride_count","pd-mood","pd-notes"]}}',
                     0, '2026-05-20T00:00:00.000Z')`);
    db.exec(`INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
      ('pd-ride_count', 'ride_count', 'number', '{"fieldType":"number","unit":"rides"}', NULL, '["regular"]', '[]', 0, 'it-disney', 1, '2026-05-20T00:00:00.000Z'),
      ('pd-mood',       'mood',       'number', '{"fieldType":"scale","min":1,"max":5}', NULL, '["regular"]', '[]', 0, 'it-disney', 1, '2026-05-20T00:00:00.000Z')`);

    const fields = await resolveLogFields('it-disney');

    expect(fields).toHaveLength(3);
    expect(fields[0].property_def_id).toBe('pd-ride_count');
    expect(fields[0].fieldType).toBe('number');
    expect(fields[0].config).toEqual({ type: 'number', unit: 'rides' });
    expect(fields[0].source).toBe('scoped');
    expect(fields[1].property_def_id).toBe('pd-mood');
    expect(fields[1].fieldType).toBe('scale');
    expect(fields[1].config).toEqual({ type: 'scale', min: 1, max: 5 });
    expect(fields[2].property_def_id).toBe('pd-notes');
    expect(fields[2].fieldType).toBe('text');
    expect(fields[2].source).toBe('system');
  });

  test('skips tracked_properties entries with no matching pd row (silently drops)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-bad', 'u', 'Bad', '["per-log-fields"]',
                     '{"per-log-fields":{"tracked_properties":["pd-does-not-exist","pd-notes"]}}',
                     0, '2026-05-20T00:00:00.000Z')`);
    const fields = await resolveLogFields('it-bad');
    expect(fields).toHaveLength(1);
    expect(fields[0].property_def_id).toBe('pd-notes');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/logFieldsResolve.test.ts`

Expected: FAIL — `logFieldsResolve` module not found. Also `itemsDao.__setTestDb` may not exist (check src/db/itemsDao.ts — if it doesn't have one, the test file's optional-chain `?.` already guards it; the test will skip the seam call for itemsDao and the DAO's own getDatabase() inline behavior will read from the test DB indirectly via the propertyDefsDao seam IF the helper queries items via propertyDefsDao only).

If `itemsDao.__setTestDb` is missing AND `resolveLogFields` needs to read items.behavior_config, add a test seam to itemsDao too OR query items directly via propertyDefsDao's seam. Implementation below picks the latter (queries items via a passed-in DAO handle to avoid coupling).

- [ ] **Step 3: Implement logFieldsResolve.ts**

Create `src/lib/logFieldsResolve.ts`:

```ts
// Resolve the LogFieldDef[] for a given itemId.
//
// Reads item.behavior_config['per-log-fields'].tracked_properties (an array
// of property_def ids) and joins each against propertyDefsDao.listForItem.
// Order preserved from tracked_properties (NS-3 — user-defined column order).
//
// Missing pd ids are silently dropped (defensive — a deleted custom-field pd
// could leave a dangling reference in tracked_properties until a UI cleanup
// surface lands).

import { getItemById } from '../db/itemsDao';
import { listForItem } from '../db/propertyDefsDao';
import { logFieldDefFrom } from './customFieldTypes';
import type { ID, JSONObject, LogFieldDef } from '../types';

export async function resolveLogFields(itemId: ID): Promise<LogFieldDef[]> {
  const item = await getItemById(itemId);
  if (!item) return [];
  const config = (item.behavior_config?.['per-log-fields'] as JSONObject | undefined) ?? null;
  const tracked = (config?.tracked_properties as string[] | undefined) ?? [];
  if (tracked.length === 0) return [];

  const pds = await listForItem(itemId);
  const byId = new Map(pds.map(p => [p.id, p]));

  const fields: LogFieldDef[] = [];
  for (const pdId of tracked) {
    const pd = byId.get(pdId);
    if (pd) fields.push(logFieldDefFrom(pd));
  }
  return fields;
}
```

- [ ] **Step 4: Verify itemsDao has __setTestDb (or add one)**

Inspect `src/db/itemsDao.ts`. If it lacks a test seam, add one matching the pattern in `src/db/writePath.ts` lines 8-22:

```ts
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void { testDb = db; }
export function __clearTestDb(): void { testDb = null; }
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}
```

Then replace `getDatabase()` calls inside itemsDao with `dbHandle()`.

If itemsDao already has it, skip this sub-step.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/logFieldsResolve.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/logFieldsResolve.ts src/lib/__tests__/logFieldsResolve.test.ts src/db/itemsDao.ts
git commit -m "S6.14 T6: resolveLogFields — itemId → LogFieldDef[] ordered helper"
```

---

## Task 7: tapLog pre-write prompt hook

**Files:**
- Modify: `src/lib/tapLog.ts`
- Create: `src/db/__tests__/logFieldsTapHook.test.ts`

- [ ] **Step 1: Write failing test for promptForFields hook**

Create `src/db/__tests__/logFieldsTapHook.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }),
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => { throw new Error('use test seam'); }),
}));

import * as writePath from '../writePath';
import * as tapDispatcher from '../tapDispatcher';
import * as itemsDao from '../itemsDao';
import { logTap } from '../../lib/tapLog';
import type { Item, RecordActionFieldInput } from '../../types';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  writePath.__setTestDb(adapter as Parameters<typeof writePath.__setTestDb>[0]);
  tapDispatcher.__setTestDb(adapter as Parameters<typeof tapDispatcher.__setTestDb>[0]);
  itemsDao.__setTestDb(adapter as Parameters<typeof itemsDao.__setTestDb>[0]);
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-tap', 'u', 'Disney rides', '["per-log-fields"]',
                   '{"per-log-fields":{"tracked_properties":["pd-ride_count"]}}',
                   0, '2026-05-20T00:00:00.000Z')`);
  db.exec(`INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
    ('pd-ride_count', 'ride_count', 'number', '{"fieldType":"number"}', NULL, '["regular"]', '[]', 0, 'it-tap', 1, '2026-05-20T00:00:00.000Z')`);
});

afterAll(() => {
  writePath.__clearTestDb();
  tapDispatcher.__clearTestDb();
  itemsDao.__clearTestDb();
  db.close();
});

describe('tapLog with promptForFields', () => {
  const item: Item = {
    id: 'it-tap', user_id: 'u', name: 'Disney rides',
    behaviors: ['per-log-fields'],
    behavior_config: { 'per-log-fields': { tracked_properties: ['pd-ride_count'] } },
    is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
  };

  test('calls promptForFields with item + tracked_property_ids', async () => {
    let receivedTracked: string[] | null = null;
    await logTap({
      item,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T12:00:00.000Z',
      promptForFields: async (_it, tracked) => {
        receivedTracked = tracked;
        return [{ property_def_id: 'pd-ride_count', value_num: 12 }];
      },
    });
    expect(receivedTracked).toEqual(['pd-ride_count']);
  });

  test('returned values merge into recordAction (single occurrence_id, fields appended)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await logTap({
      item,
      gesture: 'nfc',
      tap_timestamp: '2026-05-20T13:00:00.000Z',
      promptForFields: async () => [
        { property_def_id: 'pd-ride_count', value_num: 12 },
      ],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('logTap failed');
    const rows = db.prepare('SELECT property_def_id, value_num, value_text, occurrence_id FROM action_logs WHERE occurrence_id = ? ORDER BY id').all(result.occurrence_id) as Array<{ property_def_id: string; value_num: number | null; value_text: string | null; occurrence_id: string }>;
    // Expected: pd-tap + pd-actioned_at + pd-ride_count, all one occurrence.
    expect(rows.length).toBe(3);
    expect(rows.map(r => r.property_def_id).sort()).toEqual(['pd-actioned_at', 'pd-ride_count', 'pd-tap']);
    const countRow = rows.find(r => r.property_def_id === 'pd-ride_count')!;
    expect(countRow.value_num).toBe(12);
    expect(new Set(rows.map(r => r.occurrence_id)).size).toBe(1);  // single occurrence_id
    void before;
  });

  test('null return from promptForFields cancels the tap (no rows written)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await logTap({
      item,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T14:00:00.000Z',
      promptForFields: async () => null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected cancellation');
    expect(result.reason).toBe('cancelled');
    const after = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    expect(after).toBe(before);
  });

  test('hook NOT called when tracked_properties is empty (per-log-fields with no fields)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-empty', 'u', 'No fields', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const itemEmpty: Item = {
      id: 'it-empty', user_id: 'u', name: 'No fields',
      behaviors: ['per-log-fields'], behavior_config: {},
      is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
    };
    let called = false;
    const result = await logTap({
      item: itemEmpty,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T15:00:00.000Z',
      promptForFields: async () => { called = true; return []; },
    });
    expect(called).toBe(false);
    expect(result.ok).toBe(true);
  });

  test('hook NOT called when behavior is completable (not per-log-fields)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-todo', 'u', 'Buy milk', '["completable"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const itemTodo: Item = {
      id: 'it-todo', user_id: 'u', name: 'Buy milk',
      behaviors: ['completable'], behavior_config: {},
      is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
    };
    let called = false;
    await logTap({
      item: itemTodo,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T16:00:00.000Z',
      promptForFields: async () => { called = true; return []; },
    });
    expect(called).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/db/__tests__/logFieldsTapHook.test.ts`

Expected: FAIL — `LogTapInput.promptForFields` is not a recognized property (or hook isn't wired).

- [ ] **Step 3: Extend tapLog.ts with promptForFields hook**

Edit `src/lib/tapLog.ts` — replace entire `LogTapInput` interface + `logTap` function:

```ts
import type {
  ActionLog,
  ID,
  Item,
  JSONObject,
  RecordActionFieldInput,
  SourceName,
  TapDispatchResult,
  TapGesture,
} from '../types';
import { dispatchTap } from '../db/tapDispatcher';
import { recordAction } from '../db/writePath';
import { getLatestActionByItemIds } from '../db/actionLogsDao';

export interface LogTapInput {
  item: Item;
  gesture: TapGesture;
  source?: SourceName;
  // ISO 8601 timestamp; defaults to now(). Tests inject for determinism.
  tap_timestamp?: string;
  // Pre-write prompt hook per dec-0024 key_lock #7. When the dispatched
  // behavior is per-log-fields AND the target item's tracked_properties is
  // non-empty, this callback is awaited BEFORE recordAction. Returning an
  // array appends those fields to the single recordAction call (same
  // occurrence_id). Returning null cancels the tap (no rows written).
  // When omitted on a per-log-fields tap, falls through with no prompt —
  // log lands with just pd-tap + pd-actioned_at, matching pre-Xc behavior.
  promptForFields?: (
    item: Item,
    trackedPropertyIds: string[]
  ) => Promise<RecordActionFieldInput[] | null>;
}

export type LogTapResult =
  | {
      ok: true;
      target_item_id: ID;
      occurrence_id: ID;
      log_ids: ID[];
      latest_log: ActionLog | null;
      dispatch: TapDispatchResult;
    }
  | {
      ok: false;
      reason: NonNullable<TapDispatchResult['reject_reason']> | 'cancelled';
      dispatch: TapDispatchResult;
    };

export async function logTap(input: LogTapInput): Promise<LogTapResult> {
  const tap_timestamp = input.tap_timestamp ?? new Date().toISOString();
  const dispatch = await dispatchTap({
    item_id: input.item.id,
    tap_timestamp,
    gesture: input.gesture,
    source: input.source,
    user_id: input.item.user_id,
  });

  if (dispatch.reject_reason || !dispatch.target_item_id) {
    return {
      ok: false,
      reason: dispatch.reject_reason ?? 'no_behavior_handler',
      dispatch,
    };
  }

  // Pre-write prompt hook (dec-0024 key_lock #7).
  let mergedFields: RecordActionFieldInput[] = dispatch.fields;
  if (dispatch.behavior === 'per-log-fields' && input.promptForFields) {
    const trackedRaw =
      (input.item.behavior_config?.['per-log-fields'] as JSONObject | undefined)
        ?.tracked_properties;
    const tracked = Array.isArray(trackedRaw)
      ? (trackedRaw as unknown[]).filter((s): s is string => typeof s === 'string')
      : [];
    if (tracked.length > 0) {
      const promptResult = await input.promptForFields(input.item, tracked);
      if (promptResult === null) {
        return { ok: false, reason: 'cancelled', dispatch };
      }
      mergedFields = [...dispatch.fields, ...promptResult];
    }
  }

  const source: SourceName =
    input.source ??
    (input.gesture === 'nfc' ? 'nfc' : input.gesture === 'widget' ? 'widget' : 'manual');

  const write = await recordAction({
    item_id: dispatch.target_item_id,
    user_id: input.item.user_id,
    source,
    behavior: dispatch.behavior ?? null,
    actioned_at: tap_timestamp,
    fields: mergedFields,
    lifecycle_payload: dispatch.lifecycle_payload,
  });

  const latestMap = await getLatestActionByItemIds([dispatch.target_item_id]);
  return {
    ok: true,
    target_item_id: dispatch.target_item_id,
    occurrence_id: write.occurrence_id,
    log_ids: write.log_ids,
    latest_log: latestMap.get(dispatch.target_item_id) ?? null,
    dispatch,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/db/__tests__/logFieldsTapHook.test.ts`

Expected: PASS — 5 test cases green.

- [ ] **Step 5: Run existing tapLog/dispatcher tests for regressions**

Run: `npx jest src/db/__tests__/tapDispatcher.test.ts`

Expected: PASS — no regressions; old tests don't pass promptForFields so the hook stays dormant.

- [ ] **Step 6: Commit**

```bash
git add src/lib/tapLog.ts src/db/__tests__/logFieldsTapHook.test.ts
git commit -m "S6.14 T7: tapLog — promptForFields pre-write hook for per-log-fields capture"
```

---

## Task 8: PerLogFieldsSheet component

**Files:**
- Create: `src/components/forms/PerLogFieldsSheet.tsx`

No unit test — UI smoke is covered by Task 16's end-to-end. Component is a pure render of LogFieldDef[] inside a BottomSheet.

- [ ] **Step 1: Implement PerLogFieldsSheet**

Create `src/components/forms/PerLogFieldsSheet.tsx`:

```tsx
// PerLogFieldsSheet — post-tap capture sheet rendered when a tap lands on a
// per-log-fields item with non-empty tracked_properties. Per dec-0024
// key_lock #7. Mounted by App.tsx's tap handler via the promptForFields hook
// in tapLog.ts.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { NumRow } from './NumRow';
import { TextAreaRow } from './TextAreaRow';
import { TextRow } from './TextRow';
import { RadioRow } from './RadioRow';
import { ChipRow } from './ChipRow';
import { Chip } from './Chip';
import { FieldLabel } from './FieldLabel';
import { customFieldValueToRow } from '../../lib/customFieldTypes';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../../types';

interface Props {
  visible: boolean;
  itemName: string;
  fields: LogFieldDef[];
  onCancel: () => void;
  onSubmit: (values: RecordActionFieldInput[]) => void;
}

export function PerLogFieldsSheet({ visible, itemName, fields, onCancel, onSubmit }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [values, setValues] = useState<Record<string, unknown>>({});

  // Reset on open.
  useEffect(() => {
    if (visible) setValues({});
  }, [visible]);

  const canSubmit = useMemo(() => {
    return fields.every(f => !f.required || values[f.property_def_id] != null);
  }, [fields, values]);

  function setValue(pdId: string, v: unknown) {
    setValues(prev => ({ ...prev, [pdId]: v }));
  }

  function handleSubmit() {
    const rows: RecordActionFieldInput[] = [];
    for (const f of fields) {
      const v = values[f.property_def_id];
      if (v == null && !f.required) continue;
      const row = customFieldValueToRow(f.config, v);
      rows.push({ property_def_id: f.property_def_id, ...row });
    }
    onSubmit(rows);
  }

  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>
          Log {itemName}
        </Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
          {fields.length} field{fields.length === 1 ? '' : 's'} to capture
        </Text>

        <ScrollView style={styles.scroll}>
          {fields.map(f => (
            <View key={f.property_def_id} style={styles.fieldBlock}>
              <FieldLabel optional={!f.required}>{f.name}</FieldLabel>
              {renderInput(f, values[f.property_def_id], v => setValue(f.property_def_id, v))}
            </View>
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={canSubmit ? handleSubmit : undefined}
            disabled={!canSubmit}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[typeStyles.body, { color: canSubmit ? T.teal : T.fgFaint, fontWeight: '600' }]}>
              Log
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

function renderInput(
  f: LogFieldDef,
  value: unknown,
  onChange: (v: unknown) => void
): React.ReactNode {
  switch (f.config.type) {
    case 'scale': {
      const { min, max } = f.config;
      return (
        <NumRow
          value={typeof value === 'number' ? value : null}
          onChange={onChange}
          min={min}
          max={max}
        />
      );
    }
    case 'number': {
      const unit = f.config.unit;
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <NumRow value={typeof value === 'number' ? value : null} onChange={onChange} />
          {unit && <Text style={typeStyles.caption}>{unit}</Text>}
        </View>
      );
    }
    case 'text':
      return f.config.multiline
        ? <TextAreaRow value={typeof value === 'string' ? value : ''} onChangeText={onChange} placeholder="…" />
        : <TextRow value={typeof value === 'string' ? value : ''} onChangeText={onChange} placeholder="…" />;
    case 'multitag': {
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <ChipRow>
          {f.config.options.map(opt => (
            <Chip
              key={opt}
              on={selected.includes(opt)}
              onPress={() => {
                const next = selected.includes(opt)
                  ? selected.filter(x => x !== opt)
                  : [...selected, opt];
                onChange(next);
              }}
            >
              {opt}
            </Chip>
          ))}
        </ChipRow>
      );
    }
    case 'yesno':
      return (
        <RadioRow
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          selected={value === true ? 'yes' : value === false ? 'no' : null}
          onSelect={s => onChange(s === 'yes')}
        />
      );
  }
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5], maxHeight: '80%' },
  scroll: { maxHeight: 400 },
  fieldBlock: { marginBottom: spacing[4] },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing[4] },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS. If `BottomSheet` props don't match (the `BottomSheet` lives at `src/components/picker/BottomSheet.tsx` — inspect that file's props interface first and adjust imports/props as needed).

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/PerLogFieldsSheet.tsx
git commit -m "S6.14 T8: PerLogFieldsSheet — post-tap capture sheet rendering LogFieldDef[]"
```

---

## Task 9: AddFieldSheet component

**Files:**
- Create: `src/components/forms/AddFieldSheet.tsx`

- [ ] **Step 1: Implement AddFieldSheet**

Create `src/components/forms/AddFieldSheet.tsx`:

```tsx
// AddFieldSheet — Flow B sheet for "Build log template" CTA per
// docs/design/project/Build-a-Tracker.html v2. Shows a type grid (5 types)
// and a "Custom field…" CTA. Picking a type or custom routes to
// FieldDetailSheet for naming + config.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { CustomFieldType } from '../../types';

interface Props {
  visible: boolean;
  onCancel: () => void;
  onPickType: (t: CustomFieldType) => void;
}

const TYPE_TILES: Array<{ type: CustomFieldType; label: string; hint: string }> = [
  { type: 'scale',    label: 'Scale',     hint: '1–5 or 1–10 rating' },
  { type: 'number',   label: 'Number',    hint: 'Count, measurement' },
  { type: 'text',     label: 'Text',      hint: 'Short note' },
  { type: 'multitag', label: 'Multi-tag', hint: 'Pick from a list' },
  { type: 'yesno',    label: 'Yes / No',  hint: 'Toggle' },
];

export function AddFieldSheet({ visible, onCancel, onPickType }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>Add field</Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
          Pick a type
        </Text>
        <View style={styles.grid}>
          {TYPE_TILES.map(tile => (
            <Pressable
              key={tile.type}
              onPress={() => onPickType(tile.type)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: T.surface, borderColor: T.border },
                pressed && { backgroundColor: T.surface2 },
              ]}
            >
              <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>
                {tile.label}
              </Text>
              <Text style={[typeStyles.caption, { color: T.fgSubtle, marginTop: 4 }]}>
                {tile.hint}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: spacing[4] }}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  tile: {
    width: '47%',
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: 8,
  },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/AddFieldSheet.tsx
git commit -m "S6.14 T9: AddFieldSheet — type-picker sheet (5 types) for log-fields builder"
```

---

## Task 10: FieldDetailSheet component

**Files:**
- Create: `src/components/forms/FieldDetailSheet.tsx`

- [ ] **Step 1: Implement FieldDetailSheet**

Create `src/components/forms/FieldDetailSheet.tsx`:

```tsx
// FieldDetailSheet — second step after AddFieldSheet's type pick. Captures
// the field name + type-specific config (min/max for scale, unit for number,
// options for multitag) + required toggle. Save returns a CustomFieldConfig
// + name; caller (LogFieldsBuilder) writes a property_defs row via
// propertyDefsDao.createScoped.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { TextRow } from './TextRow';
import { NumRow } from './NumRow';
import { CommaListRow } from './CommaListRow';
import { RadioRow } from './RadioRow';
import { FieldLabel } from './FieldLabel';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { CustomFieldConfig, CustomFieldType } from '../../types';

interface Props {
  visible: boolean;
  fieldType: CustomFieldType;
  onCancel: () => void;
  onSave: (input: { name: string; config: CustomFieldConfig; required: boolean }) => void;
}

export function FieldDetailSheet({ visible, fieldType, onCancel, onSave }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [name, setName] = useState('');
  const [required, setRequired] = useState(false);
  const [scaleMin, setScaleMin] = useState<number | null>(1);
  const [scaleMax, setScaleMax] = useState<number | null>(5);
  const [unit, setUnit] = useState<string>('');
  const [tagOptions, setTagOptions] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setName('');
      setRequired(false);
      setScaleMin(1);
      setScaleMax(5);
      setUnit('');
      setTagOptions([]);
    }
  }, [visible]);

  const config: CustomFieldConfig | null = useMemo(() => {
    switch (fieldType) {
      case 'scale':
        if (scaleMin == null || scaleMax == null || scaleMax <= scaleMin) return null;
        return { type: 'scale', min: scaleMin, max: scaleMax };
      case 'number':
        return { type: 'number', unit: unit.trim() || undefined };
      case 'text':
        return { type: 'text' };
      case 'multitag':
        if (tagOptions.length === 0) return null;
        return { type: 'multitag', options: tagOptions };
      case 'yesno':
        return { type: 'yesno' };
    }
  }, [fieldType, scaleMin, scaleMax, unit, tagOptions]);

  const canSave = name.trim().length > 0 && config != null;

  function handleSave() {
    if (!canSave || !config) return;
    onSave({ name: name.trim(), config, required });
  }

  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>
          {TITLE[fieldType]}
        </Text>

        <FieldLabel>Name</FieldLabel>
        <TextRow value={name} onChangeText={setName} placeholder="Field name" autoFocus />

        {fieldType === 'scale' && (
          <>
            <FieldLabel>Min</FieldLabel>
            <NumRow value={scaleMin} onChange={setScaleMin} min={0} max={99} />
            <FieldLabel>Max</FieldLabel>
            <NumRow value={scaleMax} onChange={setScaleMax} min={1} max={100} />
          </>
        )}
        {fieldType === 'number' && (
          <>
            <FieldLabel optional>Unit</FieldLabel>
            <TextRow value={unit} onChangeText={setUnit} placeholder="e.g. psi, kg" />
          </>
        )}
        {fieldType === 'multitag' && (
          <>
            <FieldLabel>Options</FieldLabel>
            <CommaListRow value={tagOptions} onChange={setTagOptions} placeholder="One per line" />
          </>
        )}

        <FieldLabel optional>Required</FieldLabel>
        <RadioRow
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          selected={required ? 'yes' : 'no'}
          onSelect={v => setRequired(v === 'yes')}
        />

        <View style={styles.actions}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[typeStyles.body, { color: canSave ? T.teal : T.fgFaint, fontWeight: '600' }]}>
              Save field
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

const TITLE: Record<CustomFieldType, string> = {
  scale: 'New scale field',
  number: 'New number field',
  text: 'New text field',
  multitag: 'New multi-tag field',
  yesno: 'New yes/no field',
};

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5] },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing[5] },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/FieldDetailSheet.tsx
git commit -m "S6.14 T10: FieldDetailSheet — type-config + name capture for new log fields"
```

---

## Task 11: LogFieldsBuilder screen

**Files:**
- Create: `src/screens/LogFieldsBuilder.tsx`

- [ ] **Step 1: Implement LogFieldsBuilder screen**

Create `src/screens/LogFieldsBuilder.tsx`:

```tsx
// LogFieldsBuilder — full-screen list of an item's log fields with add CTA.
// Reachable from CreateItem Tracker/Habit "Build log template" CTA AND
// EditItem advanced "Build log template" CTA. NS-3 mental model: each item
// owns its log template; the user defines what gets captured per log.
//
// Save writes (1) the new property_defs row(s) via createScoped, and (2)
// updates the item's behavior_config['per-log-fields'].tracked_properties
// via writePath.recordAction on pd-tracked_properties (value_json array).

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { FormShell } from '../components/forms/FormShell';
import { FieldLabel } from '../components/forms/FieldLabel';
import { AddFieldSheet } from '../components/forms/AddFieldSheet';
import { FieldDetailSheet } from '../components/forms/FieldDetailSheet';
import { createScoped } from '../db/propertyDefsDao';
import { resolveLogFields } from '../lib/logFieldsResolve';
import { recordAction } from '../db/writePath';
import { newId } from '../lib/id';
import { DEFAULT_USER_ID } from '../lib/user';
import { CUSTOM_FIELD_TYPE_TO_PD_TYPE } from '../lib/customFieldTypes';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type {
  CustomFieldConfig,
  CustomFieldType,
  ID,
  JSONValue,
  LogFieldDef,
} from '../types';

interface Props {
  itemId: ID;
  itemName: string;
  onBack: () => void;
  onSaved: () => void;
}

export function LogFieldsBuilder({ itemId, itemName, onBack, onSaved }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [fields, setFields] = useState<LogFieldDef[] | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [detailType, setDetailType] = useState<CustomFieldType | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await resolveLogFields(itemId);
      if (!cancelled) setFields(list);
    })();
    return () => { cancelled = true; };
  }, [itemId]);

  const handleAddField = useCallback(async (input: { name: string; config: CustomFieldConfig; required: boolean }) => {
    if (fields === null) return;
    setSaving(true);
    try {
      const pdId = `pd-${newId()}`;
      const validation: Record<string, JSONValue> = {
        fieldType: input.config.type,
        required: input.required,
      };
      if (input.config.type === 'scale') {
        validation.min = input.config.min;
        validation.max = input.config.max;
      }
      if (input.config.type === 'number' && input.config.unit) {
        validation.unit = input.config.unit;
      }
      if (input.config.type === 'multitag') {
        validation.options = input.config.options;
      }
      await createScoped({
        id: pdId,
        name: input.name,
        type: CUSTOM_FIELD_TYPE_TO_PD_TYPE[input.config.type],
        parent_item_id: itemId,
        validation,
      });
      // Append to tracked_properties via writePath. Reads current list
      // (from already-resolved fields), appends, writes value_json array.
      const nextTracked = [...fields.map(f => f.property_def_id), pdId];
      await recordAction({
        item_id: itemId,
        user_id: DEFAULT_USER_ID,
        source: 'manual',
        behavior: 'per-log-fields',
        fields: [
          { property_def_id: 'pd-tracked_properties', value_json: nextTracked as unknown as JSONValue },
        ],
      });
      const refreshed = await resolveLogFields(itemId);
      setFields(refreshed);
      setDetailType(null);
    } finally {
      setSaving(false);
    }
  }, [fields, itemId]);

  return (
    <>
      <FormShell
        entryId="tracker"
        canSave={true}
        saveLabel="Done"
        onCancel={onBack}
        onSave={onSaved}
      >
        <Text style={[typeStyles.h2, { color: T.fg }]}>Log template</Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
          What to capture each time you log <Text style={{ fontWeight: '600' }}>{itemName}</Text>
        </Text>

        {fields === null ? (
          <ActivityIndicator />
        ) : (
          <ScrollView>
            <FieldLabel>Fields ({fields.length})</FieldLabel>
            {fields.length === 0 && (
              <Text style={[typeStyles.caption, { color: T.fgFaint, padding: spacing[4] }]}>
                No fields yet. Tap “+ Add field” to define what to capture.
              </Text>
            )}
            {fields.map(f => (
              <View
                key={f.property_def_id}
                style={[styles.row, { borderColor: T.border, backgroundColor: T.surface }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>{f.name}</Text>
                  <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                    {f.fieldType}{f.required ? ' · required' : ''}{f.source === 'scoped' ? ' · scoped' : f.source === 'system' ? ' · system' : ''}
                  </Text>
                </View>
              </View>
            ))}
            <Pressable
              onPress={() => setAddOpen(true)}
              disabled={saving}
              style={[styles.addBtn, { borderColor: T.borderStrong }]}
            >
              <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
                + Add field
              </Text>
            </Pressable>
          </ScrollView>
        )}
      </FormShell>

      <AddFieldSheet
        visible={addOpen}
        onCancel={() => setAddOpen(false)}
        onPickType={t => { setAddOpen(false); setDetailType(t); }}
      />
      <FieldDetailSheet
        visible={detailType !== null}
        fieldType={detailType ?? 'text'}
        onCancel={() => setDetailType(null)}
        onSave={handleAddField}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: spacing[2],
  },
  addBtn: {
    padding: spacing[3],
    borderWidth: 1,
    borderRadius: 8,
    borderStyle: 'dashed',
    alignItems: 'center',
    marginTop: spacing[3],
  },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS. If `FormShell` props don't accept `entryId="tracker"` without an explicit type-narrow, replace with `entryId="tracker" as const` or refactor to a more generic shell.

- [ ] **Step 3: Commit**

```bash
git add src/screens/LogFieldsBuilder.tsx
git commit -m "S6.14 T11: LogFieldsBuilder screen — field list + add CTA + scoped-pd write"
```

---

## Task 12: CreateItem wire-up — Tracker/Habit save handler + log-fields CTA

**Files:**
- Modify: `src/screens/CreateItem.tsx`

- [ ] **Step 1: Add Props.onOpenLogFields callback + threading**

Edit `src/screens/CreateItem.tsx` line 50-56 — extend `Props`:

```ts
interface Props {
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
  onCustomRecurrence?: (slots: Slot[], initial: RuleObj | undefined, onSave: (rules: RuleObj[]) => void) => void;
  // Xc T12: opens LogFieldsBuilder for the just-created (or about-to-be-created) item.
  // Caller pushes the log-fields-builder route; on return, CreateItem refreshes its
  // local view of tracked_properties via resolveLogFields.
  onOpenLogFields?: (itemId: ID, itemName: string) => void;
}
```

- [ ] **Step 2: Add Xc form state + save-handler writes**

> **⚠ SUPERSEDED by R3 (top of plan).** Original spec below assumes fresh Option A (force-save on CTA tap). USE the Replacement Step 2 from R3: pendingCustomFields state + atomic `withTransactionAsync` Save handler. Keep the field-list assembly logic (intent / count_target / checklist / tracker_cadences) — only the surrounding flow changes.

Edit `src/screens/CreateItem.tsx` line 105-135 — extend state hooks:

```ts
// Xc form state.
const [trackerCadences, setTrackerCadences] = useState<string[]>([]);
const [countTarget, setCountTarget] = useState<number | null>(null);
```

(`target` already exists at line 115 for Habit — replace its uses with `countTarget` for consistency, OR keep both and migrate `target` callsites to `countTarget` — pick the latter to minimize diff.)

Replace `handleSave` (currently lines 179-236) — add Xc fields:

```ts
async function handleSave() {
  if (!canSave) return;
  setSaving(true);
  setError(null);
  try {
    const created = await createItem({
      user_id: DEFAULT_USER_ID,
      name: trimmed,
      notes: entryId === 'note' && notes.trim() ? notes : null,
      behaviors: preset.behaviors,
    });

    const fields: RecordActionFieldInput[] = [];

    if (entryId === 'routine') {
      const rules: RuleObj[] = customRules ?? buildRoutineRules(recurrenceKind, byday, bymonthday, slots);
      if (rules.length > 0) {
        fields.push({ property_def_id: 'pd-recurrence', value_json: rules as unknown as JSONValue });
      }
    }

    if (entryId === 'event') {
      if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt as unknown as JSONValue });
      if (endDt)   fields.push({ property_def_id: 'pd-end_datetime',   value_json: endDt as unknown as JSONValue });
    }

    if (entryId === 'reminder') {
      if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt as unknown as JSONValue });
    }

    if (entryId === 'todo') {
      if (dueDt) fields.push({ property_def_id: 'pd-due_datetime', value_json: dueDt as unknown as JSONValue });
      if (checklist.length > 0) {
        fields.push({ property_def_id: 'pd-checklist', value_json: checklist as unknown as JSONValue });
      }
    }

    // Xc — pd-intent inferred from preset (NOT a 2-radio at create).
    if (preset.intent) {
      fields.push({ property_def_id: 'pd-intent', value_text: preset.intent });
    }

    // Xc — Habit + Tracker count_target.
    if ((entryId === 'habit' || entryId === 'tracker') && countTarget != null) {
      fields.push({ property_def_id: 'pd-count_target', value_num: countTarget });
    }

    // Xc — Habit + Tracker tracker_cadences (multi-cadence support).
    if ((entryId === 'habit' || entryId === 'tracker') && trackerCadences.length > 0) {
      fields.push({ property_def_id: 'pd-tracker_cadences', value_json: trackerCadences as unknown as JSONValue });
    }

    if (fields.length > 0) {
      await recordAction({
        item_id: created.id,
        user_id: DEFAULT_USER_ID,
        source: 'manual',
        behavior: preset.behaviors[0] ?? null,
        fields,
      });
    }

    for (const [, set] of selected) {
      if (set.size === 0) continue;
      await applyAssignmentToggle({
        entity_id: created.id,
        entity_type: 'item',
        toAdd: [...set],
        toRemove: [],
      });
    }
    onCreated();
  } catch (err: unknown) {
    setError(err instanceof Error ? err.message : String(err));
    setSaving(false);
  }
}
```

- [ ] **Step 3: Wire "Build log template" CTA on Tracker + Habit forms**

> **⚠ SUPERSEDED by R3 (top of plan).** Original spec below routes to a screen and force-saves. USE Replacement Step 3 from R3: CTA opens `LogFieldsBuilder` mounted as `BottomSheet` with `mode="pre-create"`. No `created.id`, no force-save, no route push. The `LogFieldsTile` Pressable wiring shown below is still valid; only the `onPress` target changes.

Locate `LogFieldsTile` component (currently around line 690-735). Replace its declaration to accept an `onPress` prop:

```tsx
function LogFieldsTile({ entryId, onPress }: { entryId: 'tracker' | 'habit'; onPress?: () => void }) {
  // ...existing render code; wrap the outer View in a Pressable when onPress is provided:
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={/* existing */}>
      {/* existing inner content */}
    </Pressable>
  );
}
```

Then in `renderEntryPrimary` (line 461+), update the Tracker + Habit cases to pass an `onPress` that opens the builder. **The challenge:** the builder needs an `itemId`, which doesn't exist yet at CreateItem time. Two options:

**Option A (chosen, simpler):** On CTA tap, force-save the item with current state, then call `onOpenLogFields(created.id, name)`. This means tapping "Set up" persists the half-formed Tracker, then routes to the builder. Caller (App.tsx) pops the builder back to a refreshed Landing.

**Option B:** Defer field creation until after save — show a stub on CreateItem and prompt the user to "Set up later from the item's Edit screen". Mismatches the design (`Set up` chip on CreateItem implies immediate flow).

Go with Option A. Add to CreateItem:

```ts
async function handleSaveAndOpenLogFields() {
  if (!canSave) return;
  setSaving(true);
  setError(null);
  try {
    const created = await createItem({
      user_id: DEFAULT_USER_ID,
      name: trimmed,
      notes: null,
      behaviors: preset.behaviors,
    });

    // Write whatever Xc fields we have so far so the builder reads accurate state.
    const fields: RecordActionFieldInput[] = [];
    if (preset.intent) fields.push({ property_def_id: 'pd-intent', value_text: preset.intent });
    if (countTarget != null) fields.push({ property_def_id: 'pd-count_target', value_num: countTarget });
    if (trackerCadences.length > 0) {
      fields.push({ property_def_id: 'pd-tracker_cadences', value_json: trackerCadences as unknown as JSONValue });
    }
    if (fields.length > 0) {
      await recordAction({
        item_id: created.id, user_id: DEFAULT_USER_ID, source: 'manual',
        behavior: preset.behaviors[0] ?? null, fields,
      });
    }

    // Label assignments.
    for (const [, set] of selected) {
      if (set.size === 0) continue;
      await applyAssignmentToggle({
        entity_id: created.id, entity_type: 'item', toAdd: [...set], toRemove: [],
      });
    }
    // Hand off to builder; caller closes the create screen when builder exits.
    props.onOpenLogFields?.(created.id, trimmed);
    onCreated();  // closes CreateItem; user returns to Landing → builder push handled by App.tsx route.
  } catch (err: unknown) {
    setError(err instanceof Error ? err.message : String(err));
    setSaving(false);
  }
}
```

Then in the render code for Tracker / Habit primary (`renderEntryPrimary` switch), pass `onPress={handleSaveAndOpenLogFields}` to `LogFieldsTile`.

Note: `renderEntryPrimary` is a top-level function not a method on the component — refactor it to a closure inside CreateItem so it captures `handleSaveAndOpenLogFields`, OR pass that callback through `PrimaryProps`. Pick the latter — extend `PrimaryProps` line 422-459 with `onOpenLogFields?: () => void` and pass it through the call site at line 281.

- [ ] **Step 4: Add Tracker `pd-tracker_cadences` CommaListRow + replace existing "Reset cadence"**

Currently Tracker advanced shows a "Reset cadence" RadioRow (line 672-682). Per Xc light decision 2026-05-20 in M1-S6.14-prep, the chip should be **renamed** to "cadence · labels" (line 755 update) and the input shape is a CommaListRow for multi-cadence.

Edit Tracker primary (line 625):

```ts
case 'tracker':
  return (
    <>
      <FieldLabel optional>Cadence</FieldLabel>
      <CommaListRow
        value={p.trackerCadences}
        onChange={p.setTrackerCadences}
        placeholder="e.g. daily, weekly"
      />
      <FieldLabel optional>Target per log</FieldLabel>
      <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={9999} />
      <LogFieldsTile entryId="tracker" onPress={p.onOpenLogFields} />
    </>
  );
```

Edit Habit primary (line 628-641) — same shape, replace `target` with `countTarget`:

```ts
case 'habit':
  return (
    <>
      <FieldLabel>Cadence</FieldLabel>
      <CommaListRow
        value={p.trackerCadences}
        onChange={p.setTrackerCadences}
        placeholder="e.g. daily, weekly"
      />
      <FieldLabel optional>Target per day</FieldLabel>
      <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={99} />
      <LogFieldsTile entryId="habit" onPress={p.onOpenLogFields} />
    </>
  );
```

Drop the old `RESET_CADENCE_OPTIONS` + `HABIT_CADENCE_OPTIONS` constants (lines 69-78) — no longer used.

Update Tracker advanced (line 672-682) — remove "Reset cadence" RadioRow (cadence now lives in primary). Drop the RadioRow + return null:

```ts
case 'tracker':
  return null;
```

Update `MORE_COUNT` for tracker line 755 (chip text) from `'reset cadence · labels'` to just `'labels'`.

- [ ] **Step 5: Extend `PrimaryProps` interface**

Edit `PrimaryProps` (line 422-459):

```ts
interface PrimaryProps {
  // ...existing fields
  cadence: string | null;       // legacy — remove if unused after refactor
  setCadence: (v: string) => void;  // legacy
  // Xc additions:
  trackerCadences: string[];
  setTrackerCadences: (v: string[]) => void;
  countTarget: number | null;
  setCountTarget: (v: number) => void;
  onOpenLogFields?: () => void;
  // ...rest
}
```

Pass `trackerCadences`, `setTrackerCadences`, `countTarget`, `setCountTarget`, `onOpenLogFields: handleSaveAndOpenLogFields` to `renderEntryPrimary` at the call site (line 281).

If `cadence`/`setCadence` become unused after refactor, delete the state hook (line 112) and the prop entries — keep the diff surgical.

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS. Fix any signature mismatches that surface.

- [ ] **Step 7: Run existing CreateItem-related tests**

Run: `npx jest src/db/__tests__/createItem.presets.test.ts src/lib/__tests__/pickerPresets.test.ts`

Expected: PASS — these test the preset structure, which we didn't change.

- [ ] **Step 8: Commit**

```bash
git add src/screens/CreateItem.tsx
git commit -m "S6.14 T12: CreateItem — Xc save handler writes pd-intent/count_target/checklist/tracker_cadences + LogFieldsBuilder CTA"
```

---

## Task 13: EditItem advanced section — pd-intent flip + threshold + tracker_cadences + log-fields CTA

**Files:**
- Modify: `src/screens/EditItem.tsx`

EditItem currently has no behavior-specific advanced section — it's labels + lists only. Xc adds an advanced section that surfaces when the item carries `per-log-fields` and/or `alertable`.

- [ ] **Step 1: Extend Props with onOpenLogFields callback**

Edit `src/screens/EditItem.tsx` line 41-45:

```ts
interface Props {
  itemId: ID;
  onBack: () => void;
  onSaved: () => void;
  onOpenLogFields?: (itemId: ID, itemName: string) => void;
}
```

- [ ] **Step 2: Load existing item_properties to seed Xc form state**

In the existing load `useEffect` (line 87-138), after the `getItemById` resolves, also load item properties. Add right before `setItem(it)`:

```ts
import { listItemProperties } from '../db/itemPropertiesDao';
// ...

const props = await listItemProperties(itemId);
const propsById = new Map(props.map(p => [p.property_def_id, p]));

const initialIntent = (propsById.get('pd-intent')?.value_text as 'tracker' | 'habit' | undefined) ?? null;
const initialThreshold = propsById.get('pd-late_threshold_min')?.value_num ?? null;
const initialCadences = (propsById.get('pd-tracker_cadences')?.value_json as string[] | undefined) ?? [];
```

(Move `setIntent(initialIntent)` / `setThreshold(initialThreshold)` / `setTrackerCadences(initialCadences)` into the same `setItem` block.)

- [ ] **Step 3: Add advanced-section state + render**

Right under existing state hooks (line 68-86), add:

```ts
const [intent, setIntent] = useState<'tracker' | 'habit' | null>(null);
const [origIntent, setOrigIntent] = useState<'tracker' | 'habit' | null>(null);
const [thresholdHours, setThresholdHours] = useState<number | null>(null);
const [origThresholdHours, setOrigThresholdHours] = useState<number | null>(null);
const [trackerCadences, setTrackerCadences] = useState<string[]>([]);
const [origTrackerCadences, setOrigTrackerCadences] = useState<string[]>([]);
```

In the load `useEffect`, seed these from the loaded props:

```ts
const initialThresholdMin = propsById.get('pd-late_threshold_min')?.value_num ?? null;
const initialThresholdHours = initialThresholdMin != null ? initialThresholdMin / 60 : null;
setIntent(initialIntent);
setOrigIntent(initialIntent);
setThresholdHours(initialThresholdHours);
setOrigThresholdHours(initialThresholdHours);
setTrackerCadences(initialCadences);
setOrigTrackerCadences(initialCadences);
```

Add render block right before the `LISTS` section (line 357):

```tsx
{item && item.behaviors.includes('per-log-fields') && (
  <>
    <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle, marginTop: spacing[5] }]}>
      INTENT
    </Text>
    <RadioRow
      options={[{ value: 'tracker', label: 'Tracker' }, { value: 'habit', label: 'Habit' }]}
      selected={intent}
      onSelect={(v) => setIntent(v as 'tracker' | 'habit')}
    />

    <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle, marginTop: spacing[5] }]}>
      CADENCE
    </Text>
    <CommaListRow
      value={trackerCadences}
      onChange={setTrackerCadences}
      placeholder="e.g. daily, weekly"
    />

    <Pressable
      onPress={() => props.onOpenLogFields?.(itemId, item.name)}
      style={[styles.addToListBtn]}
    >
      <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
        Build log template
      </Text>
    </Pressable>
  </>
)}

{item && item.behaviors.includes('alertable') && (
  <>
    <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle, marginTop: spacing[5] }]}>
      THRESHOLD (HOURS)
    </Text>
    <NumRow value={thresholdHours} onChange={setThresholdHours} min={0} max={168} />
  </>
)}
```

(Import `RadioRow`, `NumRow`, `CommaListRow` at the top of the file.)

- [ ] **Step 4: Extend dirty check + save handler**

Update `dirty` useMemo (line 150-160) — append checks:

```ts
if (intent !== origIntent) return true;
if (thresholdHours !== origThresholdHours) return true;
if (trackerCadences.length !== origTrackerCadences.length) return true;
for (let i = 0; i < trackerCadences.length; i++) {
  if (trackerCadences[i] !== origTrackerCadences[i]) return true;
}
```

Update `handleSave` (line 201-267) — append writes after the existing label/list operations:

```ts
// Xc property writes — diff against original to skip no-ops.
const xcFields: RecordActionFieldInput[] = [];
if (intent !== origIntent && intent != null) {
  xcFields.push({ property_def_id: 'pd-intent', value_text: intent });
}
if (thresholdHours !== origThresholdHours) {
  const minutes = thresholdHours != null ? thresholdHours * 60 : null;
  if (minutes != null) {
    xcFields.push({ property_def_id: 'pd-late_threshold_min', value_num: minutes });
  }
}
const cadencesChanged =
  trackerCadences.length !== origTrackerCadences.length ||
  trackerCadences.some((c, i) => c !== origTrackerCadences[i]);
if (cadencesChanged) {
  xcFields.push({ property_def_id: 'pd-tracker_cadences', value_json: trackerCadences as unknown as JSONValue });
}
if (xcFields.length > 0) {
  await recordAction({
    item_id: item.id,
    user_id: DEFAULT_USER_ID,
    source: 'manual',
    behavior: item.behaviors.includes('per-log-fields') ? 'per-log-fields' : 'alertable',
    fields: xcFields,
  });
}
```

(Add `recordAction` + `RecordActionFieldInput` + `JSONValue` imports.)

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/screens/EditItem.tsx
git commit -m "S6.14 T13: EditItem advanced — pd-intent flip + threshold_hours + tracker_cadences + log-fields CTA"
```

---

## Task 14: App.tsx route + tap hook wiring

**Files:**
- Modify: `App.tsx`

- [ ] **Step 1: Add 'log-fields-builder' route**

Edit `App.tsx` line 41-53 — add to Route union:

```ts
type Route =
  // ...existing
  | { kind: 'custom-recurrence'; initial?: ... }
  | { kind: 'log-fields-builder'; itemId: string; itemName: string };
```

Add a case in `renderRoute` (line 337-450):

```ts
case 'log-fields-builder':
  return (
    <LogFieldsBuilder
      itemId={route.itemId}
      itemName={route.itemName}
      onBack={back}
      onSaved={() => {
        setRefreshKey((k) => k + 1);
        back();
      }}
    />
  );
```

Import at top:

```ts
import { LogFieldsBuilder } from './src/screens/LogFieldsBuilder';
```

Pass `onOpenLogFields` to CreateItem (line 361-374):

```ts
<CreateItem
  // ...existing props
  onOpenLogFields={(itemId, itemName) =>
    push({ kind: 'log-fields-builder', itemId, itemName })
  }
/>
```

Pass `onOpenLogFields` to EditItem (line 376-385):

```ts
<EditItem
  // ...existing props
  onOpenLogFields={(itemId, itemName) =>
    push({ kind: 'log-fields-builder', itemId, itemName })
  }
/>
```

- [ ] **Step 2: Wire promptForFields callback for taps**

Add state for the prompt sheet near the existing UI state (line 65-80):

```ts
const [logFieldsPrompt, setLogFieldsPrompt] = useState<{
  itemName: string;
  fields: LogFieldDef[];
  resolve: (rows: RecordActionFieldInput[] | null) => void;
} | null>(null);
```

Import `LogFieldDef`, `RecordActionFieldInput` from `./src/types` + `PerLogFieldsSheet` from `./src/components/forms/PerLogFieldsSheet`.

Add helper:

```ts
const promptForFields = useCallback(
  (item: Item, _trackedPds: string[]): Promise<RecordActionFieldInput[] | null> => {
    return new Promise(async (resolve) => {
      const fields = await resolveLogFields(item.id);
      if (fields.length === 0) {
        // Defensive — caller already gates on tracked_properties non-empty, but
        // a race could resolve to zero (deleted pds). Treat as no-prompt.
        resolve([]);
        return;
      }
      setLogFieldsPrompt({ itemName: item.name, fields, resolve });
    });
  },
  []
);
```

(Import `resolveLogFields` from `./src/lib/logFieldsResolve` and `Item` from `./src/types`.)

- [ ] **Step 3: Mount PerLogFieldsSheet + wire onSubmit / onCancel**

In the JSX return (line 453+), inside the outer fragment, add:

```tsx
<PerLogFieldsSheet
  visible={logFieldsPrompt !== null}
  itemName={logFieldsPrompt?.itemName ?? ''}
  fields={logFieldsPrompt?.fields ?? []}
  onCancel={() => {
    logFieldsPrompt?.resolve(null);
    setLogFieldsPrompt(null);
  }}
  onSubmit={(rows) => {
    logFieldsPrompt?.resolve(rows);
    setLogFieldsPrompt(null);
  }}
/>
```

- [ ] **Step 4: Thread promptForFields through to logTap callsites**

Inspect `src/lib/nfc.ts` (called by `runScan` at line 192) to see how it invokes `logTap`. The simplest pattern: have `runScan` accept the `promptForFields` callback and pass it to whatever internal logTap call exists. OR refactor `handleScan` to accept a `promptForFields` param.

Inspect: `grep "logTap" src/`

If `nfc.ts` calls `logTap` directly:

```ts
// src/lib/nfc.ts
export async function handleScan(uid: string, opts?: { promptForFields?: LogTapInput['promptForFields'] }): Promise<HandleScanResult> {
  // ...inside the logTap call:
  await logTap({ item, gesture: 'nfc', source: 'nfc', promptForFields: opts?.promptForFields });
}
```

Then in App.tsx `runScan`:

```ts
const result = await handleScan(uid, { promptForFields });
```

For manual taps (right-half-tap from ItemRow), inspect where they originate (Landing.tsx, ListDetail.tsx) — same pattern: surface a `promptForFields` prop and pass `promptForFields` from App.tsx via the existing `onOpenItem` / `onLog` callbacks. If the manual tap path doesn't currently funnel through `logTap`, this task scope expands; defer manual-tap wiring to Task 16 (smoke) and document the gap.

- [ ] **Step 5: Type-check + run tests**

Run: `npx tsc --noEmit && npx jest`

Expected: PASS — all existing tests + new T1-T7 tests green.

- [ ] **Step 6: Commit**

```bash
git add App.tsx src/lib/nfc.ts
git commit -m "S6.14 T14: App.tsx — log-fields-builder route + PerLogFieldsSheet hook for NFC taps"
```

---

## Task 15: End-to-end Disney 12x integration test

**Files:**
- Create: `src/db/__tests__/disney12x.test.ts`

This is the NS-7/NS-8 sprint test from M1-S6.14-prep line 23: "enter 'Disney rides — 12 today' as Habit-with-count, tap NFC → bottom-sheet prompts count → log lands with count value".

- [ ] **Step 1: Write the end-to-end test**

Create `src/db/__tests__/disney12x.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }),
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => { throw new Error('use test seam'); }),
}));

import * as writePath from '../writePath';
import * as tapDispatcher from '../tapDispatcher';
import * as itemsDao from '../itemsDao';
import * as propertyDefsDao from '../propertyDefsDao';
import { createItem } from '../itemsDao';
import { regenBehaviorConfig } from '../behaviorConfigCache';
import { logTap } from '../../lib/tapLog';
import { resolveLogFields } from '../../lib/logFieldsResolve';
import { customFieldValueToRow } from '../../lib/customFieldTypes';
import type { Item, RecordActionFieldInput } from '../../types';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  writePath.__setTestDb(adapter as Parameters<typeof writePath.__setTestDb>[0]);
  tapDispatcher.__setTestDb(adapter as Parameters<typeof tapDispatcher.__setTestDb>[0]);
  itemsDao.__setTestDb(adapter as Parameters<typeof itemsDao.__setTestDb>[0]);
  propertyDefsDao.__setTestDb(adapter as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
});

afterAll(() => {
  writePath.__clearTestDb();
  tapDispatcher.__clearTestDb();
  itemsDao.__clearTestDb();
  propertyDefsDao.__clearTestDb();
  db.close();
});

describe('Disney 12x end-to-end (NS-7/NS-8 sprint test)', () => {
  test('Habit with count_target + custom ride_count field → tap → bottom-sheet → 12 captured', async () => {
    // 1. Create Habit "Disney rides" with per-log-fields behavior + count_target=20.
    const habit = await createItem({
      user_id: 'u',
      name: 'Disney rides',
      behaviors: ['per-log-fields'],
    });

    // 2. Write pd-intent=habit + pd-count_target=20 via writePath.
    await writePath.recordAction({
      item_id: habit.id,
      user_id: 'u',
      source: 'manual',
      behavior: 'per-log-fields',
      fields: [
        { property_def_id: 'pd-intent', value_text: 'habit' },
        { property_def_id: 'pd-count_target', value_num: 20 },
      ],
    });

    // 3. Create a scoped custom field "ride_count" (number) on this habit.
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-ride_count',
      name: 'ride_count',
      type: 'number',
      parent_item_id: habit.id,
      validation: { fieldType: 'number', unit: 'rides' },
    });
    expect(pd.parent_item_id).toBe(habit.id);
    expect(pd.locked_to_parent).toBe(true);

    // 4. Add ride_count to the habit's tracked_properties.
    await writePath.recordAction({
      item_id: habit.id,
      user_id: 'u',
      source: 'manual',
      behavior: 'per-log-fields',
      fields: [
        { property_def_id: 'pd-tracked_properties', value_json: ['pd-ride_count'] },
      ],
    });

    // 5. Regen behavior_config so dispatchTap sees up-to-date config.
    await regenBehaviorConfig(habit.id);

    // 6. Re-read the item — its behavior_config now reflects per-log-fields.tracked_properties=[pd-ride_count].
    const itemRow = db.prepare(`SELECT * FROM items WHERE id = ?`).get(habit.id) as {
      id: string; user_id: string; name: string; behaviors: string; behavior_config: string; is_archived: number; kind: string; created_at: string;
    };
    const item: Item = {
      id: itemRow.id, user_id: itemRow.user_id, name: itemRow.name,
      behaviors: JSON.parse(itemRow.behaviors),
      behavior_config: JSON.parse(itemRow.behavior_config),
      is_archived: itemRow.is_archived === 1,
      kind: itemRow.kind as 'regular',
      created_at: itemRow.created_at,
    };
    expect((item.behavior_config['per-log-fields'] as { tracked_properties: string[] })?.tracked_properties)
      .toEqual(['pd-ride_count']);

    // 7. Verify resolveLogFields surfaces the ride_count field.
    const fields = await resolveLogFields(item.id);
    expect(fields).toHaveLength(1);
    expect(fields[0].fieldType).toBe('number');
    expect(fields[0].name).toBe('ride_count');

    // 8. Tap via NFC; promptForFields returns 12 (simulating the user typing 12 in the sheet).
    const result = await logTap({
      item,
      gesture: 'nfc',
      source: 'nfc',
      tap_timestamp: '2026-05-20T15:00:00.000Z',
      promptForFields: async (_it, _tracked) => {
        const promptedFields = await resolveLogFields(_it.id);
        return promptedFields.map(f => ({
          property_def_id: f.property_def_id,
          ...customFieldValueToRow(f.config, 12),
        }));
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);

    // 9. Assert: single occurrence_id, 3 field_set rows (pd-tap, pd-actioned_at, pd-ride_count).
    const rows = db.prepare(`SELECT property_def_id, value_num, value_text FROM action_logs WHERE occurrence_id = ? ORDER BY id`).all(result.occurrence_id) as Array<{ property_def_id: string; value_num: number | null; value_text: string | null }>;
    const pdIds = rows.map(r => r.property_def_id).sort();
    expect(pdIds).toEqual(['pd-actioned_at', 'pd-ride_count', 'pd-tap']);

    const countRow = rows.find(r => r.property_def_id === 'pd-ride_count')!;
    expect(countRow.value_num).toBe(12);

    // 10. item_properties has pd-ride_count=12.
    const cacheRow = db.prepare(`SELECT value_num FROM item_properties WHERE item_id = ? AND property_def_id = ?`).get(habit.id, 'pd-ride_count') as { value_num: number };
    expect(cacheRow.value_num).toBe(12);
  });

  test('user cancels the sheet → no log row written', async () => {
    const before = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs`).get() as { n: number }).n;
    const itemRow = db.prepare(`SELECT * FROM items WHERE name = 'Disney rides' LIMIT 1`).get() as {
      id: string; user_id: string; name: string; behaviors: string; behavior_config: string; is_archived: number; kind: string; created_at: string;
    };
    const item: Item = {
      id: itemRow.id, user_id: itemRow.user_id, name: itemRow.name,
      behaviors: JSON.parse(itemRow.behaviors),
      behavior_config: JSON.parse(itemRow.behavior_config),
      is_archived: itemRow.is_archived === 1,
      kind: itemRow.kind as 'regular',
      created_at: itemRow.created_at,
    };
    const result = await logTap({
      item,
      gesture: 'nfc',
      source: 'nfc',
      tap_timestamp: '2026-05-20T16:00:00.000Z',
      promptForFields: async () => null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected cancellation');
    expect(result.reason).toBe('cancelled');
    const after = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs`).get() as { n: number }).n;
    expect(after).toBe(before);
  });
});
```

- [ ] **Step 2: Run test to verify it passes**

Run: `npx jest src/db/__tests__/disney12x.test.ts`

Expected: PASS — both cases green. If `itemsDao.createItem` doesn't exist or has a different signature, inspect `src/db/itemsDao.ts` and adjust the call.

- [ ] **Step 3: Commit**

```bash
git add src/db/__tests__/disney12x.test.ts
git commit -m "S6.14 T15: Disney 12x end-to-end test — NS-7/NS-8 sprint test green"
```

---

## Task 16: Docs — data-model.md + ui-map.md + prep doc Resolution

**Files:**
- Modify: `docs/data-model.md` (announce-first)
- Modify: `docs/ui-map.md`
- Modify: `docs/sessions/M1-S6.14-prep.md`

- [ ] **Step 1: Announce data-model.md edit + propose diff**

Per CLAUDE.md announce-first rule for canonical docs (CLAUDE.md / NORTHSTAR.md / decisions/ / data-model.md), the agentic worker MUST surface the proposed data-model.md edit + confirm before writing.

Open `docs/data-model.md`. Find the `property_defs` section (likely §"property_defs" or §"Schema overview"). Propose this edit to the human reviewer in chat:

> **Announce:** docs/data-model.md — extend property_defs schema documentation: add `parent_item_id (TEXT, FK items, NULL = system/shared)` + `locked_to_parent (INTEGER, default 0)` columns per dec-0025. Add `pd-intent` (text, allowed_values=`['tracker','habit']`) and `pd-tracker_cadences` (json_array) to the system pd seed list. UNIQUE constraint shifts from `name` to `(name, parent_item_id)`. Reference dec-0025 Amendment 2026-05-19 + dec-0024 Amendment 2026-05-19 (Xc reframe).

Wait for confirmation before writing.

- [ ] **Step 2: Write data-model.md changes after confirmation**

Apply the announced edit verbatim. Concrete diff fragments (adapt to actual section names in the file):

In `property_defs` schema block:
```
parent_item_id   TEXT REFERENCES items(id)  -- NULL = system / shared; populated for user-created scoped pds (dec-0025)
locked_to_parent INTEGER DEFAULT 0         -- 1 = scoped owner-only; 0 = shared pool (dec-0025)
UNIQUE(name, parent_item_id)              -- per-parent namespace; flip-to-share blocks collisions in shared pool
```

In the pd taxonomy (seeded list):
```
pd-intent             text       per-log-fields  Inferred from Xa entry choice; 2-radio flip on EditItem (dec-0015 + dec-0024 Amendments 2026-05-19)
pd-tracker_cadences   json_array per-log-fields  Multi-cadence Tracker support (Xc light decision 2026-05-20)
```

- [ ] **Step 3: Update ui-map.md (no announce — non-canonical operational doc)**

Open `docs/ui-map.md`. Add entries under appropriate sections:

```
### Log fields builder (Xc — M1-S6.14)
- `src/screens/LogFieldsBuilder.tsx` — full-screen field list + Add CTA. Reached from CreateItem T/H + EditItem advanced (per-log-fields items).
- `src/components/forms/AddFieldSheet.tsx` — type-picker sheet (5 types: scale/number/text/multitag/yesno).
- `src/components/forms/FieldDetailSheet.tsx` — type-config + name + required.
- `src/components/forms/PerLogFieldsSheet.tsx` — post-tap capture sheet for per-log-fields items.
```

- [ ] **Step 4: Mark Resolution status DONE in M1-S6.14-prep.md**

Edit `docs/sessions/M1-S6.14-prep.md` "Resolution status" section. Add a final line:

```
- **2026-05-20: Xc Quantity/Intent SHIPPED.** mig_018 (property_defs ownership + pd-intent + pd-tracker_cadences seeds) + log-fields builder UI + tapLog promptForFields hook + Disney 12x end-to-end test green. See `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md` for plan.
```

- [ ] **Step 5: Commit**

```bash
git add docs/data-model.md docs/ui-map.md docs/sessions/M1-S6.14-prep.md
git commit -m "S6.14 T16: docs — data-model.md (property_defs cols + Xc pd seeds) + ui-map.md + prep DONE"
```

---

## Task 17: Sprint-close verification — full test suite + tsc + phone smoke

**Files:** none (verification only)

- [ ] **Step 1: Run full Jest suite**

Run: `npx jest`

Expected: ≥306/306 tests green (the existing baseline per CLAUDE.md Current Status) + the new tests from this sprint (mig_018 + propertyDefsDao + behaviorConfigRegen Xc cases + customFieldTypes + logFieldsResolve + logFieldsTapHook + disney12x). Anticipate ~340 total green.

If any fail, fix the specific failure (don't mass-disable). The most likely regression points:
- `migrationRoundTrip.test.ts` expectedPds count (already bumped in T1).
- Existing CreateItem-presets tests asserting `target` state shape — re-shape if renamed to `countTarget`.

- [ ] **Step 2: Run TypeScript type-check**

Run: `npx tsc --noEmit`

Expected: clean — no errors.

- [ ] **Step 3: Run lint (if configured)**

Run: `npm run lint` (if `package.json` has a lint script) OR skip.

Expected: PASS or skip-with-note.

- [ ] **Step 4: Build dev-client APK (if previous APK is stale)**

If the phone's dev-client APK was built before migrations 017/018 landed, rebuild. Per CLAUDE.md Critical Rule #13 and `feedback_dev_client_build_escalation.md`:

- Attempt `npx expo run:android` ONCE.
- If it fails, escalate to `eas build --profile development --platform android --non-interactive`.

Expected: APK installs on phone via the EAS link.

- [ ] **Step 5: Phone smoke — Disney 12x**

On phone, with Metro running (`npx expo start --dev-client`):

1. Open the app → tap FAB → pick "Habit" from picker.
2. Title: "Disney rides", cadence "daily", target per day: 20.
3. Tap "Set up" on the Log fields tile → routes to LogFieldsBuilder.
4. Tap "+ Add field" → pick "Number" → name "ride_count", unit "rides", required ON.
5. Save field → returns to LogFieldsBuilder showing 1 field.
6. Tap "Done" → returns to Landing.
7. Register an NFC tag to "Disney rides" (Settings → Manage NFC tags → Add → tap "Disney rides").
8. Scan the tag → PerLogFieldsSheet opens prompting "ride_count" → enter 12 → Log.
9. Verify: Landing's "Disney rides" row updates; ItemDetail shows `ride_count=12` in latest log.

If any UI bug surfaces (slot tap-target, sheet not dismissing, save spinner stuck), note as a smoke-found follow-up. Hard regression = block the sprint-close; cosmetic = file a Needs-triage entry in `docs/backlog.md`.

- [ ] **Step 6: Sprint wrap**

Hand off to `/pm-sprint-wrap` per the standard sprint-close flow. Pass A: canonical-doc updates (formal dec-0014 amendment for pd-intent + pd-tracker_cadences pd taxonomy; data-model.md / CONTEXT.md §4 / ui-map.md re-reads). Pass B: tests-as-spec audit. Pass C: drift sweep (dec-0010 + dec-0013 stale-status flagged from xc-sprint-start handoff).

- [ ] **Step 7: Final commit + sprint label**

If `/pm-sprint-wrap` writes anything, it commits itself. The plan ends here; no further code commits.

---

## Self-review notes (for the agentic worker before they start)

- **Routine opt-in shape (c)** — CreateItem Routine does NOT show "Build log template" CTA per resolution. Only Tracker + Habit. If during T12 you see the temptation to add it, push back: that's the standalone `⋯ → Add custom field` quick-path's job (forward-planned, post-Xc).
- **dispatcher untouched** — `src/db/tapDispatcher.ts` does NOT grow a 4th branch. The "4th branch" per dec-0024 key_lock #7 is the pre-write hook in tapLog (T7). Verify on every task touching tap flow.
- **migration 018 copy-and-swap pattern** — SQLite can't ALTER UNIQUE, so T1 rebuilds the entire `property_defs` table. The FK from `item_properties.property_def_id` is preserved because we INSERT SELECT all rows before DROP. Test T1's "item_properties FK still works" case is the canary.
- **Settings "Manage log fields" surface is NOT in scope.** No flip-to-share UI in Xc. All user-created pds default `locked_to_parent=1`. T11's LogFieldsBuilder must NOT render a "share" toggle.
- **`pd-checklist` already seeded** in mig_008 — T12 just wires the existing CommaListRow (todo entry) to writePath; no new pd needed.
- **`threshold_hours`** writes to **`pd-late_threshold_min`** (multiplied by 60). T13's EditItem advanced does the conversion. Existing pd-early_threshold_min isn't surfaced in Xc per Step 4 grep findings — defer until a use case earns it.
- **Auto-resolve `behavior_config`** — ~~writes update `item_properties` but NOT `items.behavior_config` until explicit regen; call regen from each UI writer~~ **OBSOLETE per R4 (top of plan).** Task 0 bakes `regenBehaviorConfig` into `itemsDao.createItem` / `itemsDao.updateItem` / `recordAction` chokepoints. UI writers (T11/T12/T13) DO NOT call regen explicitly. The Disney 12x test (T15) gets regen for free via the chokepoint, but may still call it explicitly to keep the test self-documenting.
