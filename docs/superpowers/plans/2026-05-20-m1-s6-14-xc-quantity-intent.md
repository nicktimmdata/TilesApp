# M1-S6.14 (Xc Quantity/Intent) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the per-log-fields capture gap. User can tap a Tracker/Habit and capture per-event detail (count + custom field values) via a fast bottom-sheet on tap. User can build a "log template" — list of fields captured per log — on Tracker/Habit creation flows. EditItem advanced section gains `pd-intent` flip-radio + `threshold_hours` + `tracker_cadences` for any per-log-fields carrier. Disney 12x case unlocks end-to-end (NFC tap → sheet prompts count → log row lands w/ field values).

**Architecture:** Schema extension (mig 018 — property_defs ownership cols + 2 new pds + behavior_types JSON update). Pure-logic helpers handle field resolution + type storage mapping (testable in isolation per CR9). DAO extension adds scoped property_def CRUD w/ DAO-layer uniqueness check (NS-5 — constraints in code). UI uses existing Xa form-row primitives (TextRow / TextAreaRow / NumRow / RadioRow / CommaListRow) + 4 new bottom-sheet/full-screen components. Tap dispatcher pre-write hook lives in `tapLog.ts`, NOT a new precedence branch in `tapDispatcher.ts`.

**Tech Stack:** React Native + Expo (managed workflow, TypeScript). SQLite via `expo-sqlite`. Jest for pure-logic helper tests + DAO roundtrip tests via `better-sqlite3`. No new dependencies.

---

## Sprint locks (READ BEFORE STARTING)

These are non-negotiable. Don't re-litigate.

1. **`pd-intent` UX:** inferred from Xa entry choice at CreateItem (NO 2-radio surface in CreateItem). EditItem advanced renders a 2-radio for post-create flip. Per dec-0024 Amendment 2026-05-19 + dec-0015 Amendment 2026-05-19.
2. **Custom-field UI scope = Tracker + Habit at create.** Backend stays universal (any per-log-fields item) per dec-0025. Routine opt-in = shape (c) — no surface at CreateItem; opt-in via EditItem post-create only.
3. **5 types only:** scale / number / text / multi-tag / yes-no. Date deferred. Single-tag merged into multi-tag (max=1 in UI when needed). Per dec-0025 key_lock #8.
4. **Flip-to-share UX = Settings, POST-Xc.** Xc creates `locked_to_parent=true` only — no flip UI. Per dec-0025 key_lock #9.
5. **`pd-tracker_cadences`** (new pd this sprint): `json_array` of text strings (free-text). CommaListRow at CreateItem Tracker/Habit + EditItem advanced. Distinct from `pd-cadence` (which binds to `scheduled` behavior). Per M1-S6.14-prep Light decision 2026-05-20.
6. **Tap dispatcher 4th "branch" = pre-write hook in `tapLog.ts`.** Existing 3-branch precedence (completable > per-log-fields > countable) in `tapDispatcher.ts` STAYS UNCHANGED. Per dec-0024 key_lock #7.

**Won't do this sprint (forward-planned):**
- Standalone `⋯ → Add custom field` quick-path (post-Xc, sooner-than-later)
- Settings "Manage log fields" surface (post-Xc with flip-to-share)
- Date type for custom fields (deferred)
- "Similar field exists" suggestion (skip v1)
- Pin tile / Checklist full tile UI (separate design-swap sprints)
- Adapting Build-a-Tracker stale `recurring_habit` chip labels (visual port faithful; label drift = follow-up cleanup)
- Multi-cadence dashboard / view consumers

---

## File structure

**Migration (1 new):**
- `migrations/sqlite/migration_018_property_defs_ownership_xc_seeds.sql` — property_defs ALTER + 2 new pd seeds + behavior_types JSON UPDATE + uniqueness recreate

**Pure-logic helpers (3 new):**
- `src/lib/customFieldTypes.ts` — 5-type catalog + storage column mapping
- `src/lib/logFieldsResolve.ts` — `resolveLogFields(item, propertyDefs) → LogFieldDef[]`
- `src/lib/perLogFieldsConfig.ts` — read/write helpers for `behavior_config['per-log-fields']` shape

**Tests for pure-logic (3 new):**
- `src/lib/__tests__/customFieldTypes.test.ts`
- `src/lib/__tests__/logFieldsResolve.test.ts`
- `src/lib/__tests__/perLogFieldsConfig.test.ts`

**DAO (1 edited):**
- `src/db/propertyDefsDao.ts` — extend row schema + add `createScoped` + `listForItem` + uniqueness check
- `src/db/__tests__/propertyDefsDao.test.ts` — NEW tests for `createScoped` uniqueness (bug class)

**Cache map (1 edited):**
- `src/db/behaviorConfigCache.ts` — add 2 entries to `PD_TO_BEHAVIOR_KEY`

**Types (1 edited):**
- `src/types/index.ts` — extend `PropertyDef` + add `LogFieldDef` + `TypeConfig`

**Tap integration (1 edited):**
- `src/lib/tapLog.ts` — pre-write prompt hook for per-log-fields items with `tracked_properties` non-empty

**UI components (4 new):**
- `src/components/forms/PerLogFieldsSheet.tsx` — post-tap capture bottom-sheet
- `src/components/forms/AddFieldSheet.tsx` — Flow B add-field bottom-sheet (type grid + pre-shipped chips + "Custom field…" link)
- `src/components/forms/FieldDetailSheet.tsx` — field-detail subform (name + type + type-specific config + required + preview)
- `src/screens/LogFieldsBuilder.tsx` — full-screen builder w/ field list + add CTA

**Screen edits (2 edited):**
- `src/screens/CreateItem.tsx` — Tracker/Habit entries: count_target NumRow + checklist TextAreaRow + tracker_cadences CommaListRow + "Build log template" CTA; save-handler writes pd-intent + new pds via writePath
- `src/screens/EditItem.tsx` — advanced section: pd-intent RadioRow (per-log-fields carriers) + threshold_hours NumRow (alertable) + tracker_cadences CommaListRow (per-log-fields)

**Route (1 edited):**
- `App.tsx` — route entry for LogFieldsBuilder push

**Docs (defer to /pm-sprint-wrap Pass A):**
- `docs/data-model.md` — property_defs cols + pd seed additions
- `docs/ui-map.md` — new surfaces
- `CONTEXT.md` §4 — pd seeded list
- `docs/decisions/0014-item-property-storage-architecture.md` — formal Amendment 2026-05-20 for pd-intent + pd-tracker_cadences pd taxonomy

---

## Phase 1 — Schema + types foundation

### Task 1.1: Write migration_018 SQL

**Files:**
- Create: `migrations/sqlite/migration_018_property_defs_ownership_xc_seeds.sql`

- [ ] **Step 1: Write migration SQL**

```sql
-- M1-S6.14 Xc Quantity/Intent: property_defs ownership cols (parent_item_id +
-- locked_to_parent per dec-0025 + dec-0014 Amendment 2026-05-17 custom-fields)
-- + 2 new system pd seeds (pd-intent + pd-tracker_cadences) + behavior_types
-- JSON updates.
--
-- Per dec-0024 Amendment 2026-05-19 (Xc reframe) + dec-0025 Amendment 2026-05-19
-- (type picker + flip-to-share UX).
--
-- SQLite can't ALTER UNIQUE constraint in-place. The UNIQUE(name) → UNIQUE(name,
-- parent_item_id) shift uses the create-new-table + copy + drop + rename
-- pattern. The two new columns are also added in the create-new-table step.

-- ── 1. Recreate property_defs with new schema + 2 new cols + new UNIQUE ─────
ALTER TABLE property_defs RENAME TO property_defs_old;

CREATE TABLE property_defs (
  id                      TEXT PRIMARY KEY,
  name                    TEXT NOT NULL,
  type                    TEXT NOT NULL,
  validation              TEXT,
  allowed_values          TEXT,
  allowed_kinds           TEXT NOT NULL DEFAULT '[]',
  defaulted_active_kinds  TEXT NOT NULL DEFAULT '[]',
  is_system               INTEGER NOT NULL DEFAULT 0,
  parent_item_id          TEXT REFERENCES items(id) ON DELETE SET NULL,
  locked_to_parent        INTEGER NOT NULL DEFAULT 1,
  created_at              TEXT NOT NULL,
  UNIQUE (name, parent_item_id)
);

INSERT INTO property_defs
  (id, name, type, validation, allowed_values, allowed_kinds,
   defaulted_active_kinds, is_system, parent_item_id, locked_to_parent,
   created_at)
SELECT
  id, name, type, validation, allowed_values, allowed_kinds,
  defaulted_active_kinds, is_system,
  NULL,                      -- existing pds = system, no parent
  CASE WHEN is_system = 1 THEN 0 ELSE 1 END,  -- system pds = shared (0); user-created defaults locked (1)
  created_at
FROM property_defs_old;

DROP TABLE property_defs_old;

-- ── 2. Seed pd-intent (text, allowed_values=['tracker','habit']) ────────────
INSERT INTO property_defs
  (id, name, type, validation, allowed_values, allowed_kinds,
   defaulted_active_kinds, is_system, parent_item_id, locked_to_parent,
   created_at)
VALUES
  ('pd-intent', 'intent', 'text', NULL, '["tracker","habit"]',
   '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z'),
  ('pd-tracker_cadences', 'tracker_cadences', 'json_array', NULL, NULL,
   '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z');

-- ── 3. Extend bt-per-log-fields optional_properties ────────────────────────
UPDATE behavior_types
   SET optional_properties = '["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color","pd-intent","pd-tracker_cadences"]'
 WHERE name = 'per-log-fields';
```

- [ ] **Step 2: Add migration to runner**

Modify `src/db/migrate.ts`. Add entry to MIGRATIONS array after line 29:

```typescript
  { name: '018_property_defs_ownership_xc_seeds', asset: require('../../migrations/sqlite/migration_018_property_defs_ownership_xc_seeds.sql') },
```

- [ ] **Step 3: Run migration roundtrip test to verify migration applies**

Run: `npm test -- src/db/__tests__/migrationRoundTrip.test.ts`
Expected: PASS — confirms schema applies clean on fresh DB.

- [ ] **Step 4: Commit**

```bash
git add migrations/sqlite/migration_018_property_defs_ownership_xc_seeds.sql src/db/migrate.ts
git commit -m "S6.14 T1.1: mig 018 — property_defs ownership cols + Xc pd seeds"
```

### Task 1.2: Extend PropertyDef type + add LogFieldDef / TypeConfig types

**Files:**
- Modify: `src/types/index.ts` (extend PropertyDef interface around line 75; add new types)

- [ ] **Step 1: Extend PropertyDef interface**

Find `export interface PropertyDef { ... }` (around line 75). Add two fields before `created_at`:

```typescript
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

- [ ] **Step 2: Add LogFieldDef + TypeConfig union**

Add after PropertyDef (after line 85 — before ItemProperty interface):

```typescript
// Xc per-log field definition. LogFieldDef is a UI-layer projection of a
// PropertyDef row, carrying the type-specific config the renderer needs.
// Storage: see customFieldTypes.ts — each field type maps to one of the four
// item_properties value_* columns.

export type CustomFieldType = 'scale' | 'number' | 'text' | 'multitag' | 'yesno';

export type TypeConfig =
  | { kind: 'scale'; min: number; max: number }
  | { kind: 'number'; unit?: string; precision?: number }
  | { kind: 'text'; multiline?: boolean }
  | { kind: 'multitag'; options: string[] }
  | { kind: 'yesno' };

export interface LogFieldDef {
  id: ID;             // property_def_id
  name: string;
  type: CustomFieldType;
  config: TypeConfig;
  required?: boolean;
  default?: JSONValue;
}
```

- [ ] **Step 3: Run tsc to verify no type errors**

Run: `npx tsc --noEmit`
Expected: PASS — no new type errors introduced.

- [ ] **Step 4: Commit**

```bash
git add src/types/index.ts
git commit -m "S6.14 T1.2: PropertyDef extension + LogFieldDef/TypeConfig types"
```

### Task 1.3: Update propertyDefsDao for new columns

**Files:**
- Modify: `src/db/propertyDefsDao.ts`

- [ ] **Step 1: Update PropertyDefRow + rowToPropertyDef + createPropertyDef**

Replace the PropertyDefRow interface and rowToPropertyDef function and createPropertyDef body to include the two new columns. Open `src/db/propertyDefsDao.ts`:

Replace the `PropertyDefRow` interface (around line 10):

```typescript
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

Replace `rowToPropertyDef` (around line 22):

```typescript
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

Replace `CreatePropertyDefInput` and `createPropertyDef`:

```typescript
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

export async function createPropertyDef(input: CreatePropertyDefInput): Promise<PropertyDef> {
  const db = await getDatabase();
  const created_at = input.created_at ?? new Date().toISOString();
  const allowed_kinds = input.allowed_kinds ?? [];
  const defaulted_active_kinds = input.defaulted_active_kinds ?? [];
  const is_system = input.is_system ?? false;
  const parent_item_id = input.parent_item_id ?? null;
  const locked_to_parent = input.locked_to_parent ?? !is_system;

  await db.runAsync(
    `INSERT INTO property_defs
       (id, name, type, validation, allowed_values, allowed_kinds,
        defaulted_active_kinds, is_system, parent_item_id, locked_to_parent,
        created_at)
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

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/db/propertyDefsDao.ts
git commit -m "S6.14 T1.3: propertyDefsDao row schema + create extended for ownership cols"
```

---

## Phase 2 — Pure-logic helpers (TDD)

### Task 2.1: customFieldTypes — write failing tests

**Files:**
- Create: `src/lib/__tests__/customFieldTypes.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import {
  storageColumnFor,
  defaultConfigFor,
  serializeValue,
  parseValue,
} from '../customFieldTypes';
import type { CustomFieldType, TypeConfig } from '../../types';

describe('customFieldTypes', () => {
  describe('storageColumnFor', () => {
    it('maps scale → value_num', () => {
      expect(storageColumnFor('scale')).toBe('value_num');
    });
    it('maps number → value_num', () => {
      expect(storageColumnFor('number')).toBe('value_num');
    });
    it('maps text → value_text', () => {
      expect(storageColumnFor('text')).toBe('value_text');
    });
    it('maps multitag → value_json', () => {
      expect(storageColumnFor('multitag')).toBe('value_json');
    });
    it('maps yesno → value_num (0/1)', () => {
      expect(storageColumnFor('yesno')).toBe('value_num');
    });
  });

  describe('defaultConfigFor', () => {
    it('scale default = {kind:scale, min:1, max:10}', () => {
      expect(defaultConfigFor('scale')).toEqual({ kind: 'scale', min: 1, max: 10 });
    });
    it('number default = {kind:number}', () => {
      expect(defaultConfigFor('number')).toEqual({ kind: 'number' });
    });
    it('text default = {kind:text}', () => {
      expect(defaultConfigFor('text')).toEqual({ kind: 'text' });
    });
    it('multitag default = {kind:multitag, options:[]}', () => {
      expect(defaultConfigFor('multitag')).toEqual({ kind: 'multitag', options: [] });
    });
    it('yesno default = {kind:yesno}', () => {
      expect(defaultConfigFor('yesno')).toEqual({ kind: 'yesno' });
    });
  });

  describe('serializeValue', () => {
    it('serializes yesno true → 1', () => {
      expect(serializeValue('yesno', true)).toEqual({ value_num: 1 });
    });
    it('serializes yesno false → 0', () => {
      expect(serializeValue('yesno', false)).toEqual({ value_num: 0 });
    });
    it('serializes multitag → value_json', () => {
      expect(serializeValue('multitag', ['a', 'b'])).toEqual({ value_json: ['a', 'b'] });
    });
    it('serializes scale → value_num', () => {
      expect(serializeValue('scale', 7)).toEqual({ value_num: 7 });
    });
    it('serializes text → value_text', () => {
      expect(serializeValue('text', 'hello')).toEqual({ value_text: 'hello' });
    });
  });

  describe('parseValue', () => {
    it('parses yesno 1 → true', () => {
      expect(parseValue('yesno', { value_num: 1 })).toBe(true);
    });
    it('parses yesno 0 → false', () => {
      expect(parseValue('yesno', { value_num: 0 })).toBe(false);
    });
    it('parses multitag value_json → array', () => {
      expect(parseValue('multitag', { value_json: ['a', 'b'] })).toEqual(['a', 'b']);
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/lib/__tests__/customFieldTypes.test.ts`
Expected: FAIL — module `../customFieldTypes` does not exist.

### Task 2.2: customFieldTypes — implementation

**Files:**
- Create: `src/lib/customFieldTypes.ts`

- [ ] **Step 1: Implement**

```typescript
// Xc custom-field type catalog. Five types ship in Xc per dec-0025 key_lock #8:
// scale / number / text / multi-tag / yes-no. Date deferred. Single-tag merged
// into multi-tag (UI may cap max=1 in field config when needed).
//
// Storage mapping (per dec-0014 typed value cols on item_properties +
// action_logs):
//   scale, number, yesno  → value_num
//   text                  → value_text
//   multitag              → value_json (json_array of strings)
//
// yesno is stored as 0/1 in value_num for query simplicity (count("aura=yes")
// is a SUM, not a string match).

import type { CustomFieldType, JSONValue, TypeConfig } from '../types';

export type StorageColumn = 'value_text' | 'value_num' | 'value_date' | 'value_json';

const STORAGE: Record<CustomFieldType, StorageColumn> = {
  scale: 'value_num',
  number: 'value_num',
  text: 'value_text',
  multitag: 'value_json',
  yesno: 'value_num',
};

export function storageColumnFor(type: CustomFieldType): StorageColumn {
  return STORAGE[type];
}

const DEFAULTS: Record<CustomFieldType, TypeConfig> = {
  scale: { kind: 'scale', min: 1, max: 10 },
  number: { kind: 'number' },
  text: { kind: 'text' },
  multitag: { kind: 'multitag', options: [] },
  yesno: { kind: 'yesno' },
};

export function defaultConfigFor(type: CustomFieldType): TypeConfig {
  return DEFAULTS[type];
}

export interface SerializedValue {
  value_text?: string;
  value_num?: number;
  value_json?: JSONValue;
}

export function serializeValue(type: CustomFieldType, value: JSONValue): SerializedValue {
  switch (type) {
    case 'yesno':
      return { value_num: value ? 1 : 0 };
    case 'scale':
    case 'number':
      return { value_num: value as number };
    case 'text':
      return { value_text: value as string };
    case 'multitag':
      return { value_json: value };
  }
}

export function parseValue(
  type: CustomFieldType,
  stored: { value_text?: string | null; value_num?: number | null; value_json?: JSONValue | null }
): JSONValue {
  switch (type) {
    case 'yesno':
      return stored.value_num === 1;
    case 'scale':
    case 'number':
      return stored.value_num ?? 0;
    case 'text':
      return stored.value_text ?? '';
    case 'multitag':
      return stored.value_json ?? [];
  }
}
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npm test -- src/lib/__tests__/customFieldTypes.test.ts`
Expected: PASS — all 15+ test cases green.

- [ ] **Step 3: Commit**

```bash
git add src/lib/customFieldTypes.ts src/lib/__tests__/customFieldTypes.test.ts
git commit -m "S6.14 T2.1-2.2: customFieldTypes catalog + storage map w/ tests"
```

### Task 2.3: perLogFieldsConfig — TDD

**Files:**
- Create: `src/lib/perLogFieldsConfig.ts`, `src/lib/__tests__/perLogFieldsConfig.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import {
  getTrackedPropertyIds,
  hasPerLogFields,
  needsPromptFor,
} from '../perLogFieldsConfig';
import type { Item } from '../../types';

function mkItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'it-1',
    user_id: 'u1',
    title: 'Test',
    notes: null,
    behaviors: [],
    behavior_config: {},
    is_archived: false,
    is_template: false,
    archived_at: null,
    kind: 'regular',
    cloned_from_id: null,
    origin_id: null,
    original_slot: null,
    tracking_depth: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('perLogFieldsConfig', () => {
  describe('hasPerLogFields', () => {
    it('true when item has per-log-fields behavior', () => {
      expect(hasPerLogFields(mkItem({ behaviors: ['per-log-fields'] }))).toBe(true);
    });
    it('false when behaviors array empty', () => {
      expect(hasPerLogFields(mkItem({ behaviors: [] }))).toBe(false);
    });
    it('false when other behaviors but not per-log-fields', () => {
      expect(hasPerLogFields(mkItem({ behaviors: ['scheduled', 'completable'] }))).toBe(false);
    });
  });

  describe('getTrackedPropertyIds', () => {
    it('returns [] when no per-log-fields config', () => {
      expect(getTrackedPropertyIds(mkItem({ behaviors: ['per-log-fields'] }))).toEqual([]);
    });
    it('returns tracked_properties from behavior_config', () => {
      expect(
        getTrackedPropertyIds(
          mkItem({
            behaviors: ['per-log-fields'],
            behavior_config: {
              'per-log-fields': { tracked_properties: ['pd-severity', 'pd-aura'] },
            },
          })
        )
      ).toEqual(['pd-severity', 'pd-aura']);
    });
    it('returns [] when tracked_properties is not an array', () => {
      expect(
        getTrackedPropertyIds(
          mkItem({
            behaviors: ['per-log-fields'],
            behavior_config: { 'per-log-fields': { tracked_properties: 'oops' as never } },
          })
        )
      ).toEqual([]);
    });
  });

  describe('needsPromptFor', () => {
    it('true when item has per-log-fields and tracked_properties non-empty', () => {
      expect(
        needsPromptFor(
          mkItem({
            behaviors: ['per-log-fields'],
            behavior_config: {
              'per-log-fields': { tracked_properties: ['pd-severity'] },
            },
          })
        )
      ).toBe(true);
    });
    it('false when per-log-fields but tracked_properties empty', () => {
      expect(
        needsPromptFor(
          mkItem({
            behaviors: ['per-log-fields'],
            behavior_config: {
              'per-log-fields': { tracked_properties: [] },
            },
          })
        )
      ).toBe(false);
    });
    it('false when no per-log-fields behavior', () => {
      expect(
        needsPromptFor(
          mkItem({
            behaviors: ['completable'],
            behavior_config: {
              'per-log-fields': { tracked_properties: ['pd-x'] }, // stale config, no behavior
            },
          })
        )
      ).toBe(false);
    });
  });
});
```

- [ ] **Step 2: Run to verify failing**

Run: `npm test -- src/lib/__tests__/perLogFieldsConfig.test.ts`
Expected: FAIL — module does not exist.

- [ ] **Step 3: Implement**

Create `src/lib/perLogFieldsConfig.ts`:

```typescript
// Pure helpers for reading the per-log-fields behavior_config shape on an item.
// Source of truth: items.behavior_config['per-log-fields'].tracked_properties
// is the json_array of property_def_ids that the tap dispatcher prompts for
// before write. Rebuilt from pd-tracked_properties value_json (see
// behaviorConfigCache.ts) — these helpers read the cached column.

import type { Item } from '../types';

const KEY = 'per-log-fields';

export function hasPerLogFields(item: Item): boolean {
  return item.behaviors.includes('per-log-fields');
}

export function getTrackedPropertyIds(item: Item): string[] {
  const config = item.behavior_config?.[KEY];
  if (!config || typeof config !== 'object') return [];
  const tracked = (config as { tracked_properties?: unknown }).tracked_properties;
  if (!Array.isArray(tracked)) return [];
  return tracked.filter((v): v is string => typeof v === 'string');
}

export function needsPromptFor(item: Item): boolean {
  return hasPerLogFields(item) && getTrackedPropertyIds(item).length > 0;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/lib/__tests__/perLogFieldsConfig.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/perLogFieldsConfig.ts src/lib/__tests__/perLogFieldsConfig.test.ts
git commit -m "S6.14 T2.3: perLogFieldsConfig pure helpers w/ tests"
```

### Task 2.4: logFieldsResolve — TDD

**Files:**
- Create: `src/lib/logFieldsResolve.ts`, `src/lib/__tests__/logFieldsResolve.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
import { resolveLogFields } from '../logFieldsResolve';
import type { Item, PropertyDef } from '../../types';

function mkPd(overrides: Partial<PropertyDef> = {}): PropertyDef {
  return {
    id: 'pd-severity',
    name: 'severity',
    type: 'number',
    validation: { min: 1, max: 10 },
    allowed_values: null,
    allowed_kinds: ['regular'],
    defaulted_active_kinds: ['regular'],
    is_system: true,
    parent_item_id: null,
    locked_to_parent: false,
    created_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function mkItem(trackedIds: string[]): Item {
  return {
    id: 'it-1',
    user_id: 'u1',
    title: 'Migraine',
    notes: null,
    behaviors: ['per-log-fields'],
    behavior_config: { 'per-log-fields': { tracked_properties: trackedIds } },
    is_archived: false,
    is_template: false,
    archived_at: null,
    kind: 'regular',
    cloned_from_id: null,
    origin_id: null,
    original_slot: null,
    tracking_depth: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

describe('resolveLogFields', () => {
  it('returns LogFieldDef[] for each tracked pd id in order', () => {
    const item = mkItem(['pd-severity', 'pd-aura']);
    const pds = [
      mkPd({ id: 'pd-severity', name: 'severity', type: 'number', validation: { min: 1, max: 10 } }),
      mkPd({ id: 'pd-aura', name: 'aura', type: 'number', validation: { min: 0, max: 1 } }),
    ];
    const result = resolveLogFields(item, pds);
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('pd-severity');
    expect(result[1].id).toBe('pd-aura');
  });

  it('infers CustomFieldType from PropertyDef.type + validation shape', () => {
    const item = mkItem(['pd-severity']);
    const pds = [
      mkPd({ id: 'pd-severity', type: 'number', validation: { min: 1, max: 10 } }),
    ];
    const result = resolveLogFields(item, pds);
    expect(result[0].type).toBe('scale');
    expect(result[0].config).toEqual({ kind: 'scale', min: 1, max: 10 });
  });

  it('returns empty for items with no per-log-fields behavior', () => {
    const item = mkItem([]);
    expect(resolveLogFields(item, [])).toEqual([]);
  });

  it('skips tracked ids missing from propertyDefs list', () => {
    const item = mkItem(['pd-missing', 'pd-severity']);
    const pds = [mkPd({ id: 'pd-severity' })];
    const result = resolveLogFields(item, pds);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('pd-severity');
  });

  it('maps json_array → multitag', () => {
    const item = mkItem(['pd-tags']);
    const pds = [
      mkPd({ id: 'pd-tags', name: 'tags', type: 'json_array', validation: null }),
    ];
    const result = resolveLogFields(item, pds);
    expect(result[0].type).toBe('multitag');
  });
});
```

- [ ] **Step 2: Run to verify failing**

Run: `npm test -- src/lib/__tests__/logFieldsResolve.test.ts`
Expected: FAIL — module does not exist.

- [ ] **Step 3: Implement**

Create `src/lib/logFieldsResolve.ts`:

```typescript
// Resolves an item's per-log field list. Reads item.behavior_config
// ['per-log-fields'].tracked_properties (a string[] of property_def ids),
// matches against a passed-in propertyDefs list, and projects each to a
// LogFieldDef the UI can render.
//
// Pure helper — caller responsible for fetching propertyDefs (via
// propertyDefsDao.listForItem at tap time, or via cache at render time).

import type { CustomFieldType, Item, LogFieldDef, PropertyDef, TypeConfig } from '../types';
import { getTrackedPropertyIds, hasPerLogFields } from './perLogFieldsConfig';

export function resolveLogFields(item: Item, propertyDefs: PropertyDef[]): LogFieldDef[] {
  if (!hasPerLogFields(item)) return [];
  const trackedIds = getTrackedPropertyIds(item);
  const byId = new Map(propertyDefs.map((pd) => [pd.id, pd]));
  const out: LogFieldDef[] = [];
  for (const id of trackedIds) {
    const pd = byId.get(id);
    if (!pd) continue; // tracked id missing from propertyDefs = silent skip
    const type = inferCustomFieldType(pd);
    out.push({
      id: pd.id,
      name: pd.name,
      type,
      config: buildConfig(type, pd),
    });
  }
  return out;
}

function inferCustomFieldType(pd: PropertyDef): CustomFieldType {
  // Heuristic order: validation shape wins, then PropertyDef.type, then default.
  const v = pd.validation ?? {};
  // yesno: validation min=0 max=1 AND name suggests boolean (no strong signal —
  // fall through to number; UI may explicitly switch to yesno when authored).
  if (pd.type === 'number') {
    if (typeof v.min === 'number' && typeof v.max === 'number' && v.max > v.min) {
      // Scale heuristic: bounded number range with min!=0 OR max>1.
      if (v.min !== 0 || v.max !== 1) return 'scale';
    }
    return 'number';
  }
  if (pd.type === 'text') return 'text';
  if (pd.type === 'json_array') return 'multitag';
  // 'date' falls through to text for v1 (date type deferred); shouldn't occur
  // on tracked_properties in practice since date pds aren't per-log capture.
  return 'text';
}

function buildConfig(type: CustomFieldType, pd: PropertyDef): TypeConfig {
  const v = pd.validation ?? {};
  switch (type) {
    case 'scale':
      return { kind: 'scale', min: (v.min as number) ?? 1, max: (v.max as number) ?? 10 };
    case 'number':
      return { kind: 'number' };
    case 'text':
      return { kind: 'text' };
    case 'multitag': {
      const options = Array.isArray(pd.allowed_values)
        ? (pd.allowed_values.filter((x): x is string => typeof x === 'string'))
        : [];
      return { kind: 'multitag', options };
    }
    case 'yesno':
      return { kind: 'yesno' };
  }
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/lib/__tests__/logFieldsResolve.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/logFieldsResolve.ts src/lib/__tests__/logFieldsResolve.test.ts
git commit -m "S6.14 T2.4: logFieldsResolve pure helper w/ tests"
```

---

## Phase 3 — DAO + cache wire-up

### Task 3.1: behaviorConfigCache PD_TO_BEHAVIOR_KEY entries

**Files:**
- Modify: `src/db/behaviorConfigCache.ts`

- [ ] **Step 1: Add 2 entries to PD_TO_BEHAVIOR_KEY**

Find the `PD_TO_BEHAVIOR_KEY` map (around line 13). Add inside the `// per-log-fields` block:

```typescript
  // per-log-fields
  'pd-tracked_properties':  { behavior: 'per-log-fields', key: 'tracked_properties' },
  'pd-is_adhoc':            { behavior: 'per-log-fields', key: 'is_adhoc' },
  'pd-auto_extension_rule': { behavior: 'per-log-fields', key: 'auto_extension_rule' },
  'pd-tracker_color':       { behavior: 'per-log-fields', key: 'tracker_color' },
  'pd-intent':              { behavior: 'per-log-fields', key: 'intent' },
  'pd-tracker_cadences':    { behavior: 'per-log-fields', key: 'tracker_cadences' },
```

(The first 4 lines already exist — only the last 2 are new. Add them in the same block to preserve grouping.)

- [ ] **Step 2: Run any existing behaviorConfigCache tests**

Run: `npm test -- src/db/__tests__/behaviorConfigCache.test.ts` (skip if no such file exists — search via Glob first to confirm)
Expected: existing tests still pass.

- [ ] **Step 3: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/db/behaviorConfigCache.ts
git commit -m "S6.14 T3.1: behaviorConfigCache + pd-intent + pd-tracker_cadences mappings"
```

### Task 3.2: propertyDefsDao — createScoped + listForItem + uniqueness check (TDD)

**Files:**
- Create: `src/db/__tests__/propertyDefsDao.test.ts`
- Modify: `src/db/propertyDefsDao.ts` (add `createScoped` + `listForItem`)

- [ ] **Step 1: Write failing tests**

Use the existing `better-sqlite3` test seam pattern. Create `src/db/__tests__/propertyDefsDao.test.ts`:

```typescript
import { describe, expect, it, beforeAll, beforeEach } from '@jest/globals';
import {
  createScoped,
  listForItem,
  createPropertyDef,
} from '../propertyDefsDao';
import { setupTestDb, resetTestDb } from './testDbHelper';

describe('propertyDefsDao — Xc extensions', () => {
  beforeAll(setupTestDb);
  beforeEach(resetTestDb);

  describe('createScoped', () => {
    it('creates a scoped pd with parent_item_id + locked_to_parent=true', async () => {
      const pd = await createScoped({
        id: 'pd-custom-aura',
        name: 'aura',
        type: 'number',
        parent_item_id: 'it-migraine',
        validation: { min: 0, max: 1 },
      });
      expect(pd.parent_item_id).toBe('it-migraine');
      expect(pd.locked_to_parent).toBe(true);
      expect(pd.is_system).toBe(false);
    });

    it('rejects creating a scoped pd with same name on same parent (uniqueness)', async () => {
      await createScoped({
        id: 'pd-custom-aura-1',
        name: 'aura',
        type: 'number',
        parent_item_id: 'it-migraine',
      });
      await expect(
        createScoped({
          id: 'pd-custom-aura-2',
          name: 'aura',
          type: 'number',
          parent_item_id: 'it-migraine',
        })
      ).rejects.toThrow(/already exists/i);
    });

    it('allows same name on different parents', async () => {
      await createScoped({
        id: 'pd-custom-aura-1',
        name: 'aura',
        type: 'number',
        parent_item_id: 'it-migraine',
      });
      await expect(
        createScoped({
          id: 'pd-custom-aura-2',
          name: 'aura',
          type: 'number',
          parent_item_id: 'it-headache',
        })
      ).resolves.toBeDefined();
    });

    it('rejects scoped name colliding with shared-pool name', async () => {
      await createPropertyDef({
        id: 'pd-shared-severity',
        name: 'severity',
        type: 'number',
        is_system: false,
        locked_to_parent: false,
      });
      await expect(
        createScoped({
          id: 'pd-custom-severity',
          name: 'severity',
          type: 'number',
          parent_item_id: 'it-anything',
        })
      ).rejects.toThrow(/conflicts with shared/i);
    });
  });

  describe('listForItem', () => {
    it('returns shared pool + scoped to this item', async () => {
      await createScoped({
        id: 'pd-custom-mine',
        name: 'mine',
        type: 'text',
        parent_item_id: 'it-x',
      });
      await createScoped({
        id: 'pd-custom-other',
        name: 'other',
        type: 'text',
        parent_item_id: 'it-y',
      });
      // System pds (parent_item_id NULL) are part of shared pool.
      const result = await listForItem('it-x');
      const ids = result.map((pd) => pd.id);
      expect(ids).toContain('pd-custom-mine');
      expect(ids).not.toContain('pd-custom-other');
      // System pds are also returned (assert at least one is_system pd present).
      expect(result.some((pd) => pd.is_system)).toBe(true);
    });
  });
});
```

- [ ] **Step 2: Run to verify failing**

Run: `npm test -- src/db/__tests__/propertyDefsDao.test.ts`
Expected: FAIL — createScoped/listForItem do not exist.

- [ ] **Step 3: Implement createScoped + listForItem + uniqueness check**

Append to `src/db/propertyDefsDao.ts`:

```typescript
export interface CreateScopedInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  parent_item_id: ID;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
  defaulted_active_kinds?: ItemKind[];
  created_at?: string;
}

export async function createScoped(input: CreateScopedInput): Promise<PropertyDef> {
  // Two-step uniqueness: (1) collision with shared pool (parent_item_id IS NULL
  // OR locked_to_parent = 0); (2) collision per-parent. DB-level UNIQUE(name,
  // parent_item_id) catches step 2 but NOT step 1 — those would be different
  // rows (different parent_item_id) yet the shared row is visible to all items.
  const db = await getDatabase();
  const sharedHit = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM property_defs
      WHERE name = ?
        AND (parent_item_id IS NULL OR locked_to_parent = 0)`,
    input.name
  );
  if (sharedHit) {
    throw new Error(`Custom field name "${input.name}" conflicts with shared property def ${sharedHit.id}`);
  }
  const parentHit = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM property_defs
      WHERE name = ? AND parent_item_id = ?`,
    input.name,
    input.parent_item_id
  );
  if (parentHit) {
    throw new Error(`Custom field "${input.name}" already exists on this item`);
  }
  return createPropertyDef({
    id: input.id,
    name: input.name,
    type: input.type,
    validation: input.validation ?? null,
    allowed_values: input.allowed_values ?? null,
    allowed_kinds: input.allowed_kinds ?? ['regular'],
    defaulted_active_kinds: input.defaulted_active_kinds ?? ['regular'],
    is_system: false,
    parent_item_id: input.parent_item_id,
    locked_to_parent: true,
    created_at: input.created_at,
  });
}

export async function listForItem(item_id: ID): Promise<PropertyDef[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PropertyDefRow>(
    `SELECT * FROM property_defs
      WHERE parent_item_id IS NULL
         OR locked_to_parent = 0
         OR parent_item_id = ?
      ORDER BY name ASC`,
    item_id
  );
  return rows.map(rowToPropertyDef);
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npm test -- src/db/__tests__/propertyDefsDao.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/db/__tests__/propertyDefsDao.test.ts src/db/propertyDefsDao.ts
git commit -m "S6.14 T3.2: propertyDefsDao createScoped + listForItem w/ uniqueness check"
```

---

## Phase 4 — Tap dispatcher pre-write hook

### Task 4.1: tapLog — add per-log-fields prompt hook

**Files:**
- Modify: `src/lib/tapLog.ts`

- [ ] **Step 1: Extend LogTapInput + LogTapResult for prompted flow**

Open `src/lib/tapLog.ts`. The current shape executes recordAction unconditionally. Xc adds a prompt-then-write flow when `needsPromptFor(item)` is true. The cleanest extension keeps the existing `logTap` synchronous-dispatch flow but adds a new entry point that returns *either* the immediate result *or* a "needs prompt" intent the caller can resolve.

Replace the contents of `src/lib/tapLog.ts`:

```typescript
// Shared tap-to-log path. All trigger sources (manual row tap, NFC scan,
// widget, future webhooks) funnel here so the dispatch logic + write contract
// stay in one place. CONTEXT.md §2 "every future trigger source funnels into
// one function." Replaces the S6.6 foundation-phase stubs in Dashboard.tsx,
// ListDetail.tsx, and lib/nfc.ts.
//
// S6.14 Xc: per-log-fields items with non-empty tracked_properties trigger a
// pre-write prompt. logTap() returns either an immediate result (legacy
// behaviors) OR a 'needs_prompt' intent the UI resolves via submitTapWithFields.

import type {
  ActionLog,
  ID,
  Item,
  RecordActionFieldInput,
  SourceName,
  TapDispatchResult,
  TapGesture,
} from '../types';
import { dispatchTap } from '../db/tapDispatcher';
import { recordAction } from '../db/writePath';
import { getLatestActionByItemIds } from '../db/actionLogsDao';
import { needsPromptFor, getTrackedPropertyIds } from './perLogFieldsConfig';

export interface LogTapInput {
  item: Item;
  gesture: TapGesture;
  source?: SourceName;
  tap_timestamp?: string;
}

export type LogTapResult =
  | { ok: true; phase: 'done'; target_item_id: ID; occurrence_id: ID; log_ids: ID[]; latest_log: ActionLog | null; dispatch: TapDispatchResult }
  | {
      ok: true;
      phase: 'needs_prompt';
      // The caller (UI) opens PerLogFieldsSheet, lets user fill values, then
      // calls submitTapWithFields with the same dispatch + collected fields.
      target_item_id: ID;
      tracked_property_ids: ID[];
      base_fields: RecordActionFieldInput[];
      dispatch: TapDispatchResult;
      // Inputs needed for the deferred recordAction call.
      item_user_id: ID;
      source: SourceName;
      actioned_at: string;
    }
  | { ok: false; reason: NonNullable<TapDispatchResult['reject_reason']>; dispatch: TapDispatchResult };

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
    return { ok: false, reason: dispatch.reject_reason ?? 'no_behavior_handler', dispatch };
  }

  const source: SourceName =
    input.source ??
    (input.gesture === 'nfc' ? 'nfc' : input.gesture === 'widget' ? 'widget' : 'manual');

  // Pre-write prompt hook (dec-0024 key_lock #7). When the target carries
  // per-log-fields with non-empty tracked_properties, return a 'needs_prompt'
  // result so the UI can collect field values before write.
  if (dispatch.behavior === 'per-log-fields' && needsPromptFor(input.item)) {
    return {
      ok: true,
      phase: 'needs_prompt',
      target_item_id: dispatch.target_item_id,
      tracked_property_ids: getTrackedPropertyIds(input.item),
      base_fields: dispatch.fields,
      dispatch,
      item_user_id: input.item.user_id,
      source,
      actioned_at: tap_timestamp,
    };
  }

  return finishTap({
    item_user_id: input.item.user_id,
    target_item_id: dispatch.target_item_id,
    source,
    behavior: dispatch.behavior ?? null,
    actioned_at: tap_timestamp,
    fields: dispatch.fields,
    lifecycle_payload: dispatch.lifecycle_payload,
    dispatch,
  });
}

// Caller (PerLogFieldsSheet on submit) passes the prompt result + collected
// fields. Writes one recordAction call with base + user-collected fields
// merged.
export async function submitTapWithFields(args: {
  prompt: Extract<LogTapResult, { phase: 'needs_prompt' }>;
  user_fields: RecordActionFieldInput[];
}): Promise<Extract<LogTapResult, { phase: 'done' } | { ok: false }>> {
  return finishTap({
    item_user_id: args.prompt.item_user_id,
    target_item_id: args.prompt.target_item_id,
    source: args.prompt.source,
    behavior: args.prompt.dispatch.behavior ?? null,
    actioned_at: args.prompt.actioned_at,
    fields: [...args.prompt.base_fields, ...args.user_fields],
    lifecycle_payload: args.prompt.dispatch.lifecycle_payload,
    dispatch: args.prompt.dispatch,
  });
}

async function finishTap(args: {
  item_user_id: ID;
  target_item_id: ID;
  source: SourceName;
  behavior: TapDispatchResult['behavior'];
  actioned_at: string;
  fields: RecordActionFieldInput[];
  lifecycle_payload?: TapDispatchResult['lifecycle_payload'];
  dispatch: TapDispatchResult;
}): Promise<Extract<LogTapResult, { phase: 'done' } | { ok: false }>> {
  const write = await recordAction({
    item_id: args.target_item_id,
    user_id: args.item_user_id,
    source: args.source,
    behavior: args.behavior ?? null,
    actioned_at: args.actioned_at,
    fields: args.fields,
    lifecycle_payload: args.lifecycle_payload,
  });
  const latestMap = await getLatestActionByItemIds([args.target_item_id]);
  return {
    ok: true,
    phase: 'done',
    target_item_id: args.target_item_id,
    occurrence_id: write.occurrence_id,
    log_ids: write.log_ids,
    latest_log: latestMap.get(args.target_item_id) ?? null,
    dispatch: args.dispatch,
  };
}
```

- [ ] **Step 2: Update existing tapLog callers (Dashboard / ListDetail / NFC paths)**

Grep for `logTap(` callers and update them to handle the new `phase` discriminant:

```bash
# Identify callers
grep -rn "logTap(" src --include="*.ts" --include="*.tsx"
```

Each caller currently does `if (result.ok) ...`. Update to handle the `needs_prompt` phase by passing the prompt to the `PerLogFieldsSheet` (lands in Task 4.2 / Task 6). For Task 4.1, just make callers compile-pass:

For any caller that currently does:

```typescript
const result = await logTap({ item, gesture: 'nfc' });
if (result.ok) {
  // proceed
}
```

Update to:

```typescript
const result = await logTap({ item, gesture: 'nfc' });
if (result.ok && result.phase === 'done') {
  // proceed (legacy path)
} else if (result.ok && result.phase === 'needs_prompt') {
  // TODO Task 6: open PerLogFieldsSheet with result, call submitTapWithFields
  console.warn('per-log-fields prompt not yet wired to UI', result);
}
```

(The TODO becomes real wiring in Phase 6.)

- [ ] **Step 3: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS — discriminated union narrows correctly.

- [ ] **Step 4: Run existing test suite**

Run: `npm test`
Expected: PASS (existing tap tests should still work; new prompt path lacks tests yet — that's wired in Phase 6).

- [ ] **Step 5: Commit**

```bash
git add src/lib/tapLog.ts $(grep -rl "logTap(" src --include="*.ts" --include="*.tsx")
git commit -m "S6.14 T4.1: tapLog pre-write prompt hook for per-log-fields items"
```

---

## Phase 5 — UI components

### Task 5.1: PerLogFieldsSheet — post-tap capture sheet

**Files:**
- Create: `src/components/forms/PerLogFieldsSheet.tsx`

- [ ] **Step 1: Implement**

```typescript
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { tokens } from '../../theme/tokens';
import { NumRow } from './NumRow';
import { TextRow } from './TextRow';
import { TextAreaRow } from './TextAreaRow';
import { RadioRow } from './RadioRow';
import { CommaListRow } from './CommaListRow';
import type { LogFieldDef, RecordActionFieldInput, JSONValue } from '../../types';
import { serializeValue } from '../../lib/customFieldTypes';

interface Props {
  visible: boolean;
  itemTitle: string;
  fields: LogFieldDef[];
  onCancel: () => void;
  onSubmit: (collected: RecordActionFieldInput[]) => void;
}

export function PerLogFieldsSheet({ visible, itemTitle, fields, onCancel, onSubmit }: Props) {
  const [values, setValues] = React.useState<Record<string, JSONValue>>({});

  const setField = (id: string, val: JSONValue) => {
    setValues((prev) => ({ ...prev, [id]: val }));
  };

  const handleSubmit = () => {
    const collected: RecordActionFieldInput[] = fields.map((f) => {
      const raw = values[f.id];
      const serialized = serializeValue(f.type, raw ?? defaultValueFor(f.type));
      return { property_def_id: f.id, ...serialized };
    });
    onSubmit(collected);
    setValues({});
  };

  return (
    <BottomSheet visible={visible} onDismiss={onCancel}>
      <View style={styles.header}>
        <Text style={styles.title}>{itemTitle}</Text>
        <Text style={styles.subtitle}>Log details</Text>
      </View>
      <View style={styles.body}>
        {fields.map((f) => (
          <FieldEditor
            key={f.id}
            field={f}
            value={values[f.id]}
            onChange={(v) => setField(f.id, v)}
          />
        ))}
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.cancel} onPress={onCancel}>
          <Text style={styles.cancelText}>Skip</Text>
        </Pressable>
        <Pressable style={styles.submit} onPress={handleSubmit}>
          <Text style={styles.submitText}>Log</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

function FieldEditor({
  field,
  value,
  onChange,
}: {
  field: LogFieldDef;
  value: JSONValue | undefined;
  onChange: (v: JSONValue) => void;
}) {
  switch (field.type) {
    case 'scale':
    case 'number': {
      const config = field.config as { kind: 'scale' | 'number'; min?: number; max?: number };
      return (
        <NumRow
          label={field.name}
          value={(value as number) ?? config.min ?? 0}
          onChange={(v) => onChange(v)}
          min={config.min}
          max={config.max}
        />
      );
    }
    case 'text':
      return (
        <TextRow
          label={field.name}
          value={(value as string) ?? ''}
          onChange={(v) => onChange(v)}
        />
      );
    case 'multitag': {
      const config = field.config as { kind: 'multitag'; options: string[] };
      return (
        <CommaListRow
          label={field.name}
          value={(value as string[]) ?? []}
          onChange={(v) => onChange(v)}
          suggestions={config.options}
        />
      );
    }
    case 'yesno':
      return (
        <RadioRow
          label={field.name}
          value={value === true ? 'yes' : value === false ? 'no' : null}
          onChange={(v) => onChange(v === 'yes')}
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ]}
        />
      );
  }
}

function defaultValueFor(type: LogFieldDef['type']): JSONValue {
  switch (type) {
    case 'scale':
    case 'number':
      return 0;
    case 'text':
      return '';
    case 'multitag':
      return [];
    case 'yesno':
      return false;
  }
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 8 },
  title: { ...tokens.type.title, color: tokens.color.fg },
  subtitle: { ...tokens.type.caption, color: tokens.color.fgSubtle, marginTop: 2 },
  body: { paddingTop: 12 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, gap: 12 },
  cancel: { flex: 1, alignItems: 'center', padding: 12, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface2 },
  cancelText: { color: tokens.color.fgSubtle },
  submit: { flex: 1, alignItems: 'center', padding: 12, borderRadius: tokens.radius.md, backgroundColor: tokens.color.teal },
  submitText: { color: '#fff', fontWeight: '600' },
});
```

> NOTE: Verify the actual prop signatures of `NumRow`, `TextRow`, `TextAreaRow`, `RadioRow`, `CommaListRow`, and `BottomSheet` against the existing files. Adjust prop names as needed — these primitives may differ slightly from the shape shown. Don't invent props that don't exist; if an existing primitive lacks `min`/`max`/`suggestions`, drop the prop and add a TODO note for follow-up.

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS — fix any prop mismatches surfaced.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/PerLogFieldsSheet.tsx
git commit -m "S6.14 T5.1: PerLogFieldsSheet — post-tap field capture bottom-sheet"
```

### Task 5.2: AddFieldSheet — Flow B add-field bottom-sheet

**Files:**
- Create: `src/components/forms/AddFieldSheet.tsx`

- [ ] **Step 1: Implement**

```typescript
import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { tokens } from '../../theme/tokens';
import type { CustomFieldType, PropertyDef } from '../../types';

const TYPE_GRID: { type: CustomFieldType; label: string; short: string }[] = [
  { type: 'scale', label: 'Scale', short: '1-10' },
  { type: 'number', label: 'Number', short: '0-9' },
  { type: 'text', label: 'Text', short: 'Aa' },
  { type: 'multitag', label: 'Tags', short: '◆◆' },
  { type: 'yesno', label: 'Yes/No', short: '◐' },
];

interface Props {
  visible: boolean;
  preShipped: PropertyDef[]; // shared-pool candidates available to this item
  onDismiss: () => void;
  onPickPreShipped: (pd: PropertyDef) => void;
  onCreateCustom: (type: CustomFieldType) => void;
}

export function AddFieldSheet({
  visible,
  preShipped,
  onDismiss,
  onPickPreShipped,
  onCreateCustom,
}: Props) {
  return (
    <BottomSheet visible={visible} onDismiss={onDismiss}>
      <View style={styles.header}>
        <Text style={styles.title}>Add field</Text>
        <Text style={styles.subtitle}>Pick a type, or grab a ready-made one below.</Text>
      </View>

      <Text style={styles.sectionLabel}>NEW · BY TYPE</Text>
      <View style={styles.typeGrid}>
        {TYPE_GRID.map((t) => (
          <Pressable
            key={t.type}
            style={styles.typeCell}
            onPress={() => onCreateCustom(t.type)}
          >
            <Text style={styles.typeShort}>{t.short}</Text>
            <Text style={styles.typeLabel}>{t.label.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      {preShipped.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>PRE-SHIPPED · TAP TO ADD</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {preShipped.map((pd) => (
              <Pressable key={pd.id} style={styles.chip} onPress={() => onPickPreShipped(pd)}>
                <Text style={styles.chipText}>{pd.name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 8 },
  title: { ...tokens.type.h2, color: tokens.color.fg },
  subtitle: { ...tokens.type.caption, color: tokens.color.fgSubtle, marginTop: 2 },
  sectionLabel: { ...tokens.type.micro, color: tokens.color.fgSubtle, letterSpacing: 0.6, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 6 },
  typeCell: { width: '18%', backgroundColor: tokens.color.surface2, borderRadius: tokens.radius.md, padding: 10, alignItems: 'center' },
  typeShort: { ...tokens.type.mono, fontSize: 14, color: tokens.color.fgMuted },
  typeLabel: { ...tokens.type.micro, color: tokens.color.fgSubtle, marginTop: 4 },
  chipRow: { paddingHorizontal: 12, gap: 6, paddingBottom: 16 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.surface, borderWidth: 1, borderColor: tokens.color.borderStrong },
  chipText: { ...tokens.type.caption, color: tokens.color.fg },
});
```

> NOTE: Token names (`tokens.color.surface2`, `tokens.type.h2`, etc.) must match `src/theme/tokens.ts` exactly. Adjust to actual token paths — fall back to the most-similar existing token if a referenced one doesn't exist.

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/AddFieldSheet.tsx
git commit -m "S6.14 T5.2: AddFieldSheet — Flow B add-field bottom-sheet"
```

### Task 5.3: FieldDetailSheet — field-detail subform

**Files:**
- Create: `src/components/forms/FieldDetailSheet.tsx`

- [ ] **Step 1: Implement**

```typescript
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { BottomSheet } from '../picker/BottomSheet';
import { tokens } from '../../theme/tokens';
import { TextRow } from './TextRow';
import { NumRow } from './NumRow';
import { CommaListRow } from './CommaListRow';
import type { CustomFieldType, TypeConfig } from '../../types';
import { defaultConfigFor } from '../../lib/customFieldTypes';

interface Props {
  visible: boolean;
  initialType: CustomFieldType;
  initialName?: string;
  onCancel: () => void;
  onSave: (spec: { name: string; type: CustomFieldType; config: TypeConfig; required?: boolean }) => void;
}

export function FieldDetailSheet({ visible, initialType, initialName = '', onCancel, onSave }: Props) {
  const [name, setName] = React.useState(initialName);
  const [type, setType] = React.useState<CustomFieldType>(initialType);
  const [config, setConfig] = React.useState<TypeConfig>(defaultConfigFor(initialType));
  const [required, setRequired] = React.useState(false);

  // Reset config when type changes (avoid stale union members)
  React.useEffect(() => {
    setConfig(defaultConfigFor(type));
  }, [type]);

  const canSave = name.trim().length > 0;

  return (
    <BottomSheet visible={visible} onDismiss={onCancel}>
      <View style={styles.header}>
        <Pressable onPress={onCancel}><Text style={styles.cancel}>Cancel</Text></Pressable>
        <Text style={styles.title}>New field</Text>
        <Pressable
          disabled={!canSave}
          onPress={() => canSave && onSave({ name: name.trim(), type, config, required })}
        >
          <Text style={[styles.save, !canSave && styles.saveDisabled]}>Save</Text>
        </Pressable>
      </View>

      <TextRow label="Name" value={name} onChange={setName} placeholder="e.g. Severity" />

      <Text style={styles.sectionLabel}>TYPE</Text>
      <View style={styles.typeGrid}>
        {(['scale', 'number', 'text', 'multitag', 'yesno'] as CustomFieldType[]).map((t) => (
          <Pressable
            key={t}
            style={[styles.typeCell, t === type && styles.typeCellOn]}
            onPress={() => setType(t)}
          >
            <Text style={[styles.typeLabel, t === type && styles.typeLabelOn]}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionLabel}>CONFIGURATION</Text>
      <TypeConfigEditor type={type} config={config} onChange={setConfig} />

      <Text style={styles.sectionLabel}>AT LOG TIME</Text>
      <Pressable style={styles.toggleRow} onPress={() => setRequired((r) => !r)}>
        <Text style={styles.toggleLabel}>Required</Text>
        <Text style={styles.toggleValue}>{required ? 'Yes' : 'No'}</Text>
      </Pressable>
    </BottomSheet>
  );
}

function TypeConfigEditor({
  type,
  config,
  onChange,
}: {
  type: CustomFieldType;
  config: TypeConfig;
  onChange: (c: TypeConfig) => void;
}) {
  switch (type) {
    case 'scale': {
      const c = config as Extract<TypeConfig, { kind: 'scale' }>;
      return (
        <View>
          <NumRow label="Min" value={c.min} onChange={(v) => onChange({ ...c, min: v })} />
          <NumRow label="Max" value={c.max} onChange={(v) => onChange({ ...c, max: v })} />
        </View>
      );
    }
    case 'number': {
      const c = config as Extract<TypeConfig, { kind: 'number' }>;
      return (
        <TextRow
          label="Unit (optional)"
          value={c.unit ?? ''}
          onChange={(v) => onChange({ kind: 'number', unit: v || undefined })}
          placeholder="e.g. mg"
        />
      );
    }
    case 'multitag': {
      const c = config as Extract<TypeConfig, { kind: 'multitag' }>;
      return (
        <CommaListRow
          label="Options"
          value={c.options}
          onChange={(v) => onChange({ kind: 'multitag', options: v })}
        />
      );
    }
    case 'text':
    case 'yesno':
      return null;
  }
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomColor: tokens.color.border, borderBottomWidth: 1 },
  title: { ...tokens.type.h2, color: tokens.color.fg },
  cancel: { color: tokens.color.fgSubtle },
  save: { color: tokens.color.teal, fontWeight: '600' },
  saveDisabled: { color: tokens.color.fgFaint },
  sectionLabel: { ...tokens.type.micro, color: tokens.color.fgSubtle, letterSpacing: 0.6, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 6 },
  typeCell: { width: '18%', padding: 10, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.border, alignItems: 'center' },
  typeCellOn: { backgroundColor: tokens.color.surface, borderColor: tokens.color.borderStrong },
  typeLabel: { ...tokens.type.micro, color: tokens.color.fgSubtle },
  typeLabelOn: { color: tokens.color.fg },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 12 },
  toggleLabel: { color: tokens.color.fg },
  toggleValue: { color: tokens.color.fgSubtle },
});
```

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/FieldDetailSheet.tsx
git commit -m "S6.14 T5.3: FieldDetailSheet — field-detail subform (name + type + config)"
```

### Task 5.4: LogFieldsBuilder — main builder screen

**Files:**
- Create: `src/screens/LogFieldsBuilder.tsx`

- [ ] **Step 1: Implement**

```typescript
import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { tokens } from '../theme/tokens';
import { AddFieldSheet } from '../components/forms/AddFieldSheet';
import { FieldDetailSheet } from '../components/forms/FieldDetailSheet';
import * as propertyDefsDao from '../db/propertyDefsDao';
import { newId } from '../lib/id';
import { recordAction } from '../db/writePath';
import type { CustomFieldType, ID, PropertyDef, TypeConfig } from '../types';

interface Props {
  itemId: ID;
  userId: ID;
  currentTrackedIds: ID[];                  // existing pd ids from per-log-fields.tracked_properties
  onClose: () => void;
  onUpdate: (newTrackedIds: ID[]) => void;  // parent re-reads behavior_config + setItem
}

export function LogFieldsBuilder({ itemId, userId, currentTrackedIds, onClose, onUpdate }: Props) {
  const [trackedIds, setTrackedIds] = React.useState<ID[]>(currentTrackedIds);
  const [available, setAvailable] = React.useState<PropertyDef[]>([]);
  const [addSheetOpen, setAddSheetOpen] = React.useState(false);
  const [detailSheet, setDetailSheet] = React.useState<{ type: CustomFieldType } | null>(null);

  React.useEffect(() => {
    propertyDefsDao.listForItem(itemId).then(setAvailable);
  }, [itemId]);

  const trackedDefs = trackedIds
    .map((id) => available.find((pd) => pd.id === id))
    .filter((pd): pd is PropertyDef => pd != null);

  const preShipped = available.filter((pd) => !trackedIds.includes(pd.id));

  const persistTracked = async (next: ID[]) => {
    // Write the updated tracked_properties as a field_set event on pd-tracked_properties.
    // behaviorConfigCache regenerates behavior_config['per-log-fields'].tracked_properties.
    await recordAction({
      item_id: itemId,
      user_id: userId,
      source: 'manual',
      behavior: 'per-log-fields',
      fields: [{ property_def_id: 'pd-tracked_properties', value_json: next }],
    });
    setTrackedIds(next);
    onUpdate(next);
  };

  const addExistingPd = (pd: PropertyDef) => {
    setAddSheetOpen(false);
    if (trackedIds.includes(pd.id)) return;
    void persistTracked([...trackedIds, pd.id]);
  };

  const createCustomField = async (spec: { name: string; type: CustomFieldType; config: TypeConfig; required?: boolean }) => {
    setDetailSheet(null);
    const newPdId = `pd-custom-${newId()}`;
    const validation = configToValidation(spec.config);
    const pd = await propertyDefsDao.createScoped({
      id: newPdId,
      name: spec.name,
      type: typeForStorage(spec.type),
      parent_item_id: itemId,
      validation,
      allowed_values: spec.type === 'multitag' ? (spec.config as { kind: 'multitag'; options: string[] }).options : null,
    });
    setAvailable((prev) => [...prev, pd]);
    void persistTracked([...trackedIds, pd.id]);
  };

  const removeField = (pdId: ID) => {
    void persistTracked(trackedIds.filter((id) => id !== pdId));
  };

  return (
    <View style={styles.shell}>
      <View style={styles.header}>
        <Pressable onPress={onClose}><Text style={styles.headerLink}>‹ Back</Text></Pressable>
        <Text style={styles.title}>Log fields</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.body}>
        {trackedDefs.length === 0 ? (
          <Text style={styles.empty}>Decide what to capture each time you log this. Add a field to get started.</Text>
        ) : (
          trackedDefs.map((pd) => (
            <View key={pd.id} style={styles.fieldRow}>
              <Text style={styles.fieldName}>{pd.name}</Text>
              <Pressable onPress={() => removeField(pd.id)}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          ))
        )}

        <Pressable style={styles.addCta} onPress={() => setAddSheetOpen(true)}>
          <Text style={styles.addCtaText}>+ Add field</Text>
        </Pressable>
      </ScrollView>

      <AddFieldSheet
        visible={addSheetOpen}
        preShipped={preShipped}
        onDismiss={() => setAddSheetOpen(false)}
        onPickPreShipped={addExistingPd}
        onCreateCustom={(type) => {
          setAddSheetOpen(false);
          setDetailSheet({ type });
        }}
      />

      {detailSheet != null && (
        <FieldDetailSheet
          visible
          initialType={detailSheet.type}
          onCancel={() => setDetailSheet(null)}
          onSave={createCustomField}
        />
      )}
    </View>
  );
}

function configToValidation(config: TypeConfig): Record<string, unknown> | null {
  if (config.kind === 'scale') return { min: config.min, max: config.max };
  if (config.kind === 'yesno') return { min: 0, max: 1 };
  return null;
}

function typeForStorage(type: CustomFieldType): 'text' | 'number' | 'json_array' {
  if (type === 'text') return 'text';
  if (type === 'multitag') return 'json_array';
  return 'number'; // scale, number, yesno
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: tokens.color.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomColor: tokens.color.border, borderBottomWidth: 1 },
  headerLink: { color: tokens.color.fgSubtle, width: 60 },
  title: { ...tokens.type.h2, color: tokens.color.fg },
  body: { flex: 1, paddingTop: 8 },
  empty: { padding: 16, color: tokens.color.fgSubtle },
  fieldRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomColor: tokens.color.border, borderBottomWidth: 1 },
  fieldName: { color: tokens.color.fg, fontSize: 16 },
  remove: { color: tokens.color.amber },
  addCta: { padding: 16, alignItems: 'center' },
  addCtaText: { color: tokens.color.teal, fontWeight: '600' },
});
```

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/screens/LogFieldsBuilder.tsx
git commit -m "S6.14 T5.4: LogFieldsBuilder screen — field list + add CTA + scoped pd creation"
```

### Task 5.5: Add LogFieldsBuilder route in App.tsx

**Files:**
- Modify: `App.tsx`

- [ ] **Step 1: Add route entry**

Read `App.tsx` to find the route stack pattern (per CONTEXT.md §7 the entire stack renders w/ `display:'none'` for non-top routes). Add a new route entry for `log-fields-builder` that takes `{ itemId, userId, currentTrackedIds }` props + an `onClose` callback that pops the stack. Pattern match against existing routes like `custom-recurrence` from S6.13.

Concrete pattern (sketch — adapt to actual route discriminant):

```typescript
case 'log-fields-builder':
  return (
    <LogFieldsBuilder
      key={r.key}
      itemId={r.itemId}
      userId={r.userId}
      currentTrackedIds={r.currentTrackedIds}
      onClose={() => pop()}
      onUpdate={(ids) => {
        // After updating, reload the item from DB so behavior_config refreshes.
        r.onUpdated?.(ids);
      }}
    />
  );
```

Add to route type union and route push helper at top of App.tsx as appropriate.

- [ ] **Step 2: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add App.tsx
git commit -m "S6.14 T5.5: route entry for LogFieldsBuilder"
```

---

## Phase 6 — Screen integrations

### Task 6.1: CreateItem — Tracker/Habit entries

**Files:**
- Modify: `src/screens/CreateItem.tsx`

- [ ] **Step 1: Update Tracker + Habit entry form layouts**

Open `src/screens/CreateItem.tsx`. Find the per-entry rendering for `tracker` and `habit` entries (around line 755 has the chip text `tracker: 'reset cadence · labels'`). Update the chip text first:

```typescript
tracker: 'cadence · labels',  // was: 'reset cadence · labels' — per dec-0024 + light decision 2026-05-20
```

Then in the per-entry form section (find where `entryId === 'tracker'` or `'habit'` renders form rows), add four rows (in this order):

```typescript
{(entryId === 'tracker' || entryId === 'habit') && (
  <>
    <CommaListRow
      label="Cadence"
      value={formState.tracker_cadences ?? []}
      onChange={(v) => updateField('tracker_cadences', v)}
      placeholder="daily, weekly"
    />
    <NumRow
      label="Count target"
      value={formState.count_target ?? 0}
      onChange={(v) => updateField('count_target', v)}
    />
    <TextAreaRow
      label="Checklist"
      value={formState.checklist ?? ''}
      onChange={(v) => updateField('checklist', v)}
      placeholder="One item per line"
    />
    <Pressable
      style={styles.buildCta}
      onPress={() => navigateToLogFieldsBuilder()}
    >
      <Text style={styles.buildCtaText}>Build log template</Text>
      <Text style={styles.buildCtaSub}>Optional — decide what to capture per log</Text>
    </Pressable>
  </>
)}
```

> NOTE: Form state structure (`formState.tracker_cadences`, etc.) must match the existing CreateItem state shape. If the screen uses a different shape (e.g. `state.fields.tracker_cadences`), adapt accordingly.

- [ ] **Step 2: Update save handler to write new pds**

Find the save handler in CreateItem (typically `handleSave` or `onSubmit`). After the item is created (via `itemsDao.create` or similar), write the additional pds via `writePath.recordAction`:

```typescript
const presetIntent = PICKER_PRESETS[entryId].intent; // already declared in Xa pickerPresets
const extraFields: RecordActionFieldInput[] = [];

if (presetIntent) {
  extraFields.push({ property_def_id: 'pd-intent', value_text: presetIntent });
}
if (formState.tracker_cadences && formState.tracker_cadences.length > 0) {
  extraFields.push({ property_def_id: 'pd-tracker_cadences', value_json: formState.tracker_cadences });
}
if (typeof formState.count_target === 'number' && formState.count_target > 0) {
  extraFields.push({ property_def_id: 'pd-count_target', value_num: formState.count_target });
}
if (formState.checklist && formState.checklist.trim().length > 0) {
  const lines = formState.checklist.split('\n').map((s) => s.trim()).filter(Boolean);
  extraFields.push({ property_def_id: 'pd-checklist', value_json: lines });
}

if (extraFields.length > 0) {
  await recordAction({
    item_id: newItemId,
    user_id: userId,
    source: 'manual',
    behavior: presetIntent ? 'per-log-fields' : null,
    fields: extraFields,
  });
}

// After all field_set events lands, regen behavior_config:
await regenBehaviorConfig(newItemId);
```

- [ ] **Step 2.5: Re-read existing CreateItem save handler before applying**

Before editing, grep for the existing handleSave shape:

```bash
grep -n "handleSave\|onSubmit\|writePath\|recordAction" src/screens/CreateItem.tsx
```

Adapt the insertion above to match the actual handler's transaction boundaries + error handling.

- [ ] **Step 3: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/screens/CreateItem.tsx
git commit -m "S6.14 T6.1: CreateItem Tracker/Habit — cadence + count_target + checklist + build-log-template CTA"
```

### Task 6.2: EditItem — advanced section additions

**Files:**
- Modify: `src/screens/EditItem.tsx`

- [ ] **Step 1: Find the existing advanced disclosure pattern**

Run grep:

```bash
grep -n "advanced\|MoreOptions\|threshold\|alertable" src/screens/EditItem.tsx
```

Identify where the advanced disclosure renders for alertable items. The pattern likely uses `<MoreOptions>` from Xa primitives.

- [ ] **Step 2: Add pd-intent RadioRow inside per-log-fields advanced section**

Inside the advanced disclosure block, gated by `item.behaviors.includes('per-log-fields')`, add:

```typescript
{item.behaviors.includes('per-log-fields') && (
  <>
    <RadioRow
      label="Intent"
      value={(item.behavior_config?.['per-log-fields'] as { intent?: string } | undefined)?.intent ?? 'tracker'}
      onChange={(v) => writeField('pd-intent', { value_text: v })}
      options={[
        { value: 'tracker', label: 'Tracker' },
        { value: 'habit', label: 'Habit' },
      ]}
    />
    <CommaListRow
      label="Cadence"
      value={(item.behavior_config?.['per-log-fields'] as { tracker_cadences?: string[] } | undefined)?.tracker_cadences ?? []}
      onChange={(v) => writeField('pd-tracker_cadences', { value_json: v })}
      placeholder="daily, weekly"
    />
  </>
)}
```

- [ ] **Step 3: Add threshold_hours NumRow inside alertable advanced section**

Inside the alertable advanced block:

```typescript
{item.behaviors.includes('alertable') && (
  <>
    <NumRow
      label="Late threshold (min)"
      value={(item.behavior_config?.alertable as { late_threshold_min?: number } | undefined)?.late_threshold_min ?? 0}
      onChange={(v) => writeField('pd-late_threshold_min', { value_num: v })}
    />
    <NumRow
      label="Early threshold (min)"
      value={(item.behavior_config?.alertable as { early_threshold_min?: number } | undefined)?.early_threshold_min ?? 0}
      onChange={(v) => writeField('pd-early_threshold_min', { value_num: v })}
    />
  </>
)}
```

> NOTE: `writeField` is the EditItem-local helper that calls `recordAction({ ..., fields: [{ property_def_id: pd_id, ...payload }] })` and then `regenBehaviorConfig(item.id)` and `setItem(reloaded)`. If the existing EditItem doesn't have such a helper, extract one before adding the new rows.

- [ ] **Step 4: Run tsc**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/EditItem.tsx
git commit -m "S6.14 T6.2: EditItem advanced — pd-intent + thresholds + tracker_cadences"
```

---

## Phase 7 — Wire PerLogFieldsSheet into tap flow

### Task 7.1: Wire tapLog 'needs_prompt' into UI

**Files:**
- Modify: caller(s) of `logTap` — typically the host screen (Dashboard, ListDetail, Landing widget tile, NFC handler in `src/lib/nfc.ts`)

- [ ] **Step 1: Locate callers**

Run:

```bash
grep -rn "logTap(" src --include="*.ts" --include="*.tsx"
```

- [ ] **Step 2: Update each caller to open PerLogFieldsSheet on needs_prompt**

Pattern for each caller (concrete shape varies by host screen):

```typescript
import { logTap, submitTapWithFields } from '../lib/logTap'; // or '../lib/tapLog'
import { PerLogFieldsSheet } from '../components/forms/PerLogFieldsSheet';
import { resolveLogFields } from '../lib/logFieldsResolve';
import * as propertyDefsDao from '../db/propertyDefsDao';

const [pendingPrompt, setPendingPrompt] = React.useState<
  null | { result: Extract<LogTapResult, { phase: 'needs_prompt' }>; fields: LogFieldDef[] }
>(null);

async function onItemTap(item: Item) {
  const result = await logTap({ item, gesture: 'manual' });
  if (!result.ok) {
    showError(result.reason);
    return;
  }
  if (result.phase === 'done') {
    showSuccess(item);
    return;
  }
  // phase === 'needs_prompt'
  const pds = await propertyDefsDao.listForItem(item.id);
  const fields = resolveLogFields(item, pds);
  setPendingPrompt({ result, fields });
}

async function onPromptSubmit(collected: RecordActionFieldInput[]) {
  if (pendingPrompt == null) return;
  const result = await submitTapWithFields({ prompt: pendingPrompt.result, user_fields: collected });
  if (result.ok && result.phase === 'done') {
    showSuccess(/* item, latest_log */);
  } else if (!result.ok) {
    showError(result.reason);
  }
  setPendingPrompt(null);
}

// In render:
{pendingPrompt && (
  <PerLogFieldsSheet
    visible
    itemTitle={item.title}
    fields={pendingPrompt.fields}
    onCancel={() => setPendingPrompt(null)}
    onSubmit={onPromptSubmit}
  />
)}
```

Apply this pattern to each caller. Don't open the sheet from inside `tapLog` — the dispatch flow returns the intent, the UI host opens the sheet. Keeps the lib pure of React imports.

- [ ] **Step 3: Run tsc + tests**

```bash
npx tsc --noEmit
npm test
```

Expected: PASS for both.

- [ ] **Step 4: Commit**

```bash
git add $(grep -rl "logTap(" src --include="*.ts" --include="*.tsx")
git commit -m "S6.14 T7.1: wire PerLogFieldsSheet into tap-handler hosts"
```

---

## Phase 8 — Sprint close prep

### Task 8.1: Run full test suite

- [ ] **Step 1: Run tests**

```bash
npm test
```

Expected: all tests pass (allow for the known `itemsDaoClone:208` flaky test per CLAUDE.md Current Status — that's a backlog item not blocking).

### Task 8.2: tsc clean

- [ ] **Step 1: Run tsc**

```bash
npx tsc --noEmit
```

Expected: clean (no errors).

### Task 8.3: Phone smoke — Disney 12x case end-to-end

- [ ] **Step 1: Start Metro + dev-client**

```bash
npx expo start --dev-client
```

- [ ] **Step 2: Walk the Disney scenario manually on device**

1. Open app → tap "+" FAB → pick "Habit" from 8-picker → fill name "Disney rides" → cadence "daily" → count target 12 → no checklist → tap "Build log template" → AddFieldSheet opens → tap "Number" tile → FieldDetailSheet opens → name "Count" → save → field appears in builder → back to CreateItem → Save.
2. Open the new "Disney rides" item → tap right-half (tap-to-log gesture) → PerLogFieldsSheet opens prompting "Count" → enter 1 → tap "Log" → log lands.
3. Verify the log row landed by inspecting Item Detail's history (or any DB-querying surface in the app).
4. Tap "Edit" on the item → advanced section → verify pd-intent RadioRow shows "Habit" selected → verify cadence shows "daily" → flip intent to "Tracker" → save → re-edit and confirm flip persisted.

- [ ] **Step 2: Document any deviations**

If anything diverges from the design or behaves unexpectedly, append a note to `docs/sessions/M1-S6.14-prep.md` under a new `## Phone smoke notes` heading. Don't try to fix on-the-fly — note + park.

### Task 8.4: Final commit + handoff to /pm-sprint-wrap

- [ ] **Step 1: Final check**

```bash
git status
git log --oneline 5f4205a..HEAD  # adjust base SHA to the actual Xc start point
```

- [ ] **Step 2: Hand off to /pm-sprint-wrap**

Invoke `/pm-sprint-wrap` to close M1-S6.14. The wrap skill drives:
- Pass A: canonical-doc updates (data-model.md + ui-map.md + CONTEXT.md §4 + dec-0014 amendment for pd-intent + pd-tracker_cadences in pd taxonomy)
- Pass B: drift sweep
- Pass C: status-flip for stale-status ADRs (dec-0010 + dec-0013 if applicable)
- M1-S6.15-prep.md forward-plan note resolution (deferred to next sprint open)

---

## Self-review notes

**Spec coverage check (verify before dispatch):**
- ✅ pd-intent UX (entry-inferred + EditItem flip) — Tasks 6.1 + 6.2
- ✅ Custom-field UI scope R/T/H — Tasks 6.1 (T/H create CTA) + 6.2 (any per-log-fields item via ⋯ menu reachable from EditItem advanced; ⋯ menu wiring may need confirmation post-impl)
- ✅ 5 types — customFieldTypes catalog Task 2.1-2.2
- ✅ Flip-to-share UX = Settings, post-Xc — Task 5.4 LogFieldsBuilder creates `locked_to_parent=true` only; no flip UI shipped
- ✅ pd-tracker_cadences — Tasks 1.1 (seed) + 6.1 (create) + 6.2 (edit)
- ✅ Tap "4th branch" pre-write hook in tapLog — Task 4.1
- ✅ 3 deferred specifics — left unimplemented (default leans per dec-0025 Amendment)
- ✅ Won't-do items — explicitly not in any task

**Placeholder scan:**
- TODOs in code: Task 4.1 leaves a `console.warn` placeholder for the prompt branch; this is resolved when Phase 7 lands. Acceptable mid-plan state.
- The notes inserting "verify against actual file" appear in Tasks 5.1, 5.2, 5.3, 6.1, 6.2 — these are necessary because the plan can't perfectly predict existing prop signatures + form-state shape. Each task includes a grep step to confirm before edit. NOT a placeholder failure.
- No "TBD" / "implement later" / "fill in details" copy.

**Type consistency:**
- `LogFieldDef` defined in Task 1.2; used in Tasks 2.4 (resolveLogFields), 5.1 (PerLogFieldsSheet), 5.4 (LogFieldsBuilder), 7.1 (wire).
- `CustomFieldType` (`'scale' | 'number' | 'text' | 'multitag' | 'yesno'`) used consistently across customFieldTypes, FieldDetailSheet, AddFieldSheet, LogFieldsBuilder.
- `LogTapResult` discriminant `phase: 'done' | 'needs_prompt'` defined in Task 4.1; consumed in Task 7.1.
- `RecordActionFieldInput` (pre-existing in `src/types/index.ts`) used in PerLogFieldsSheet onSubmit + submitTapWithFields + CreateItem save handler.

No mismatches detected.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md`. Two execution options:

**1. Subagent-Driven (recommended)** — Fresh subagent per task. Two-stage review. Fast iteration. Use `superpowers:subagent-driven-development`.

**2. Inline Execution** — Execute tasks in this session via `superpowers:executing-plans`. Batch with checkpoints.

Which approach?
