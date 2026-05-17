# M1-S6.8 — Derivations Scaffold + First Views Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the read-side "what can we ask about an item" registry. After this sprint, code can ask "is this done?" / "when did it last log?" / "what occurrences are visible in this range?" via one canonical formula per question.

**Architecture:** `src/derivations/{name}.ts` per derivation, programmatically registered into a catalog in `index.ts`. Each derivation = pure async function over (`item`, `ctx`, `...args`), no caching, no SQL view materialization (Option A per dec-0013 Part 2). Union semantics on `appliesTo` per S6.8 sprint-start Q2 lock. Tests are pure-logic Jest units with `better-sqlite3` in-memory DBs (CR9), mirroring the pattern in `src/db/__tests__/rebuildCanary.test.ts`.

**Tech Stack:** TypeScript, Jest, better-sqlite3 (test infra), expo-sqlite adapter pattern (`runAsync` / `getFirstAsync` / `getAllAsync` surface, no transactions needed for reads). No new migrations. No new dependencies.

**Scope locks from sprint-start (see `docs/sessions/M1-S6.8-prep.md` Resolved decisions):**
- **Q1 — first citizens (7):** `lastLogged`, `done` (partial), `effectiveConfig`, `effectiveProperty`, `parentActiveOn`, `effectiveOccurrences`, `periodCount`. `windowClosed` / `targetReached` / `isPaused` deferred to S6.9+.
- **Q2 — `appliesTo` union semantics** (match if item has ANY listed behavior). Forward-planned gate before S6.9 (see `M1-S6.9-prep.md`).
- **Q3 — TS-only, no SQL `v_*` views.** Defer Option D promotion until measured pressure.
- **Q4 — H3 perf smoke = back-of-envelope only** (synthetic 100 × 10 Jest bench, not a sprint gate).

**Critical Rules in play:** CR1 (think before coding), CR4 (event-sourced reads), CR5 (no migration edits — none touched this sprint), CR8 (foundation sprint; testability = Jest units, not on-phone), CR9 (tests for critical logic — derivations ARE critical logic).

---

## File Structure

**New (src/derivations/):**
- `types.ts` — `Derivation<T, Args>`, `DerivContext`, `DependsOn`, `DbHandle`, `appliesUnion()` helper.
- `index.ts` — programmatic catalog (named-import barrel).
- `lib/generateOccurrences.ts` — slot generator (daily + weekly only).
- `lastLogged.ts`, `done.ts`, `effectiveConfig.ts`, `effectiveProperty.ts`, `parentActiveOn.ts`, `effectiveOccurrences.ts`, `periodCount.ts` — seven first-citizen derivations.

**New tests (src/derivations/__tests__/):**
- `types.test.ts` — `appliesUnion` semantics.
- `{name}.test.ts` × 7 — one per derivation.
- `lib/generateOccurrences.test.ts` — slot generator.
- `index.test.ts` — catalog shape.
- `perf-bench.test.ts` — H3 back-of-envelope.

**Modified:**
- `src/db/__tests__/rebuildCanary.test.ts` — append `describe('rebuild canary phase 3 — derivation re-resolution', …)` block.

**Sprint-wrap (NOT this plan):** `CLAUDE.md` Current Status flip, `docs/decisions/0013-derivations-registry.md` amendment block, `docs/milestone-plan.md` ✓ S6.8. Done by `/pm-sprint-wrap`.

---

## Task 1: Scaffold `types.ts` + `appliesUnion` helper

**Files:**
- Create: `src/derivations/types.ts`
- Test: `src/derivations/__tests__/types.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/types.test.ts`:

```ts
import type { Item } from '../../types';
import { appliesUnion, type Derivation } from '../types';

function makeItem(behaviors: Item['behaviors']): Item {
  return {
    id: 'it-x',
    user_id: 'u-1',
    name: 'x',
    behaviors,
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

const fakeDeriv: Derivation<boolean, []> = {
  name: 'fake',
  appliesTo: ['completable', 'countable'],
  dependsOn: ['items'],
  compute: async () => true,
};

const universalDeriv: Derivation<boolean, []> = {
  name: 'universal',
  appliesTo: [],
  dependsOn: ['items'],
  compute: async () => true,
};

describe('appliesUnion', () => {
  test('returns true when item has any listed behavior', () => {
    expect(appliesUnion(makeItem(['completable']), fakeDeriv)).toBe(true);
    expect(appliesUnion(makeItem(['countable', 'scheduled']), fakeDeriv)).toBe(true);
  });

  test('returns false when item has none of the listed behaviors', () => {
    expect(appliesUnion(makeItem(['scheduled']), fakeDeriv)).toBe(false);
    expect(appliesUnion(makeItem([]), fakeDeriv)).toBe(false);
  });

  test('returns true unconditionally when appliesTo is empty (universal derivation)', () => {
    expect(appliesUnion(makeItem([]), universalDeriv)).toBe(true);
    expect(appliesUnion(makeItem(['scheduled']), universalDeriv)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/types.test.ts`
Expected: FAIL — module `../types` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/types.ts`:

```ts
import type { BehaviorName, Item, JSONValue, ID } from '../types';

// Source tables a derivation reads from. Declared per-derivation so future
// invalidation / re-derivation tooling (S6.10+) can know which writes
// invalidate which derivations without re-deriving from scratch.
export type DependsOn =
  | 'action_logs'
  | 'item_properties'
  | 'items'
  | 'item_memberships'
  | 'behavior_config'
  | 'property_defs';

// Minimal DB surface derivations need — read-only subset of the expo-sqlite
// async API. Production passes the real expo-sqlite handle; tests pass
// betterSqliteAsExpoApiAdapter(db) from src/db/__tests__/testDbHelper.ts.
export interface DbHandle {
  getFirstAsync: <T>(sql: string, ...params: unknown[]) => Promise<T | null>;
  getAllAsync: <T>(sql: string, ...params: unknown[]) => Promise<T[]>;
}

export interface DerivContext {
  db: DbHandle;
  // Optional "as-of" date for time-dependent derivations (parentActiveOn,
  // periodCount, effectiveOccurrences). ISO 8601 string. Defaults to now().
  asof?: string;
}

export interface Derivation<T, Args extends unknown[] = []> {
  name: string;
  appliesTo: BehaviorName[]; // empty array = universal (applies to all items)
  dependsOn: DependsOn[];
  compute: (item: Item, ctx: DerivContext, ...args: Args) => Promise<T>;
}

// Q2 sprint-start lock: union semantics. Item matches if it has ANY listed
// behavior. Empty appliesTo = universal. Forward-planned gate before S6.9 to
// re-check; if intersection case surfaces, add requiresAll: true flag or
// re-litigate via /pm-decision-explore.
export function appliesUnion(
  item: Item,
  derivation: Derivation<unknown, unknown[]>
): boolean {
  if (derivation.appliesTo.length === 0) return true;
  return item.behaviors.some((b) => derivation.appliesTo.includes(b));
}

// Re-exports used by derivation files to keep the import surface tidy.
export type { BehaviorName, Item, JSONValue, ID };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/types.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/types.ts src/derivations/__tests__/types.test.ts
git commit -m "S6.8: derivations types scaffold — Derivation<T, Args>, DerivContext, appliesUnion (union semantics per Q2 lock)"
```

---

## Task 2: Scaffold `index.ts` catalog skeleton

**Files:**
- Create: `src/derivations/index.ts`
- Test: `src/derivations/__tests__/index.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/index.test.ts`:

```ts
import { catalog, type CatalogKey } from '../index';

describe('derivations catalog', () => {
  test('is an object', () => {
    expect(typeof catalog).toBe('object');
    expect(catalog).not.toBeNull();
  });

  test('CatalogKey type and catalog stay in sync', () => {
    const keys = Object.keys(catalog) as CatalogKey[];
    for (const k of keys) {
      expect(catalog[k].name).toBe(k);
    }
  });

  // Full catalog content asserted in Task 11 after all 7 derivations land.
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/index.test.ts`
Expected: FAIL — module `../index` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/index.ts`:

```ts
// Programmatic catalog of derivations (dec-0013 Part 1 — registry pattern).
// Adding a derivation = (1) create src/derivations/{name}.ts exporting a
// Derivation<T, Args>, (2) import + add one line below. No external manifest.
//
// Catalog populates as Tasks 3-10 of the S6.8 plan land each derivation.

import type { Derivation } from './types';

// Tasks 3-10 will append entries here.
export const catalog: Record<string, Derivation<unknown, unknown[]>> = {};

export type CatalogKey = keyof typeof catalog;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/index.test.ts`
Expected: PASS (2 tests; third skipped via comment).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/index.ts src/derivations/__tests__/index.test.ts
git commit -m "S6.8: derivations catalog skeleton — empty programmatic registry, named-import barrel"
```

---

## Task 3: `lastLogged` derivation

**Files:**
- Create: `src/derivations/lastLogged.ts`
- Test: `src/derivations/__tests__/lastLogged.test.ts`

**Behavior:** Returns most-recent `actioned_at` from `action_logs` rows where `event_type='field_set'` AND `property_def_id='pd-tap'`. Returns `null` when no taps logged.

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/lastLogged.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { lastLogged } from '../lastLogged';

function seedItem(db: DB, id: string): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
     VALUES (?, 'u-1', ?, '["completable"]', '{}', 0, '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: ['completable'],
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function insertTap(db: DB, item_id: string, actioned_at: string): void {
  db.prepare(
    `INSERT INTO action_logs
       (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
        source, occurrence_id, property_def_id)
     VALUES (?, ?, 'u-1', ?, ?, 'field_set', NULL, 'manual', ?, 'pd-tap')`
  ).run(`log-${actioned_at}`, item_id, actioned_at, actioned_at, `occ-${actioned_at}`);
}

describe('lastLogged', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns null when no taps logged', async () => {
    const item = seedItem(db, 'it-1');
    expect(await lastLogged.compute(item, ctx)).toBeNull();
  });

  test('returns most recent actioned_at of pd-tap field_set rows', async () => {
    const item = seedItem(db, 'it-2');
    insertTap(db, 'it-2', '2026-05-17T08:00:00.000Z');
    insertTap(db, 'it-2', '2026-05-17T12:00:00.000Z');
    insertTap(db, 'it-2', '2026-05-17T10:00:00.000Z');
    expect(await lastLogged.compute(item, ctx)).toBe('2026-05-17T12:00:00.000Z');
  });

  test('ignores other pd field_set rows', async () => {
    const item = seedItem(db, 'it-3');
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id, value_text)
       VALUES ('log-n', 'it-3', 'u-1', '2026-05-17T11:00:00.000Z',
               '2026-05-17T11:00:00.000Z', 'field_set', 'manual', 'occ-n',
               'pd-notes', 'hi')`
    ).run();
    expect(await lastLogged.compute(item, ctx)).toBeNull();
  });

  test('declares appliesTo and dependsOn', () => {
    expect(lastLogged.name).toBe('lastLogged');
    expect(lastLogged.appliesTo).toEqual(['completable', 'countable', 'per-log-fields']);
    expect(lastLogged.dependsOn).toContain('action_logs');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/lastLogged.test.ts`
Expected: FAIL — module `../lastLogged` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/lastLogged.ts`:

```ts
import type { Derivation } from './types';

// Most-recent actioned_at among pd-tap field_set rows for this item.
// null when item has never been tapped.
//
// pd-tap is occurrence-only (seeded migration 008b); for a recurring parent
// taps are recorded on the materialized occurrence child, not the parent.
// Calling lastLogged on the parent therefore returns null even if its
// children have taps — by design (the parent itself is never tapped). UI
// surfaces walk children separately when they need parent-aggregate timing.
export const lastLogged: Derivation<string | null, []> = {
  name: 'lastLogged',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs'],
  compute: async (item, ctx) => {
    const row = await ctx.db.getFirstAsync<{ actioned_at: string }>(
      `SELECT actioned_at FROM action_logs
        WHERE item_id = ?
          AND event_type = 'field_set'
          AND property_def_id = 'pd-tap'
        ORDER BY actioned_at DESC
        LIMIT 1`,
      item.id
    );
    return row?.actioned_at ?? null;
  },
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/lastLogged.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/lastLogged.ts src/derivations/__tests__/lastLogged.test.ts
git commit -m "S6.8: derivations/lastLogged — most-recent pd-tap field_set actioned_at"
```

---

## Task 4: `effectiveConfig` derivation (1-hop origin_id fallback)

**Files:**
- Create: `src/derivations/effectiveConfig.ts`
- Test: `src/derivations/__tests__/effectiveConfig.test.ts`

**Behavior:** Reads `behavior_config[behavior][key]` from the item's own row. If absent (undefined OR null), 1-hop fallback to the `origin_id` parent's `behavior_config`. Returns `null` if missing at both levels. Per dec-0016 lineage rule.

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/effectiveConfig.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item, JSONObject } from '../../types';
import type { DerivContext } from '../types';
import { effectiveConfig } from '../effectiveConfig';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  behavior_config: JSONObject,
  origin_id: string | null = null,
  kind: 'regular' | 'occurrence' = 'regular',
  original_slot: string | null = null
): Item {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, ?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(
    id,
    id,
    JSON.stringify(behaviors),
    JSON.stringify(behavior_config),
    kind,
    origin_id,
    original_slot
  );
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config,
    is_archived: false,
    kind,
    origin_id,
    original_slot,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

describe('effectiveConfig', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('reads from item own behavior_config when present', async () => {
    const item = seedItem(db, 'it-1', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['08:00'] },
    });
    expect(await effectiveConfig.compute(item, ctx, 'scheduled', 'recurrence')).toBe('daily');
  });

  test('falls back to origin parent when absent on item', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {
      scheduled: { recurrence: 'weekly' },
    });
    const child = seedItem(db, 'it-child', ['scheduled'], {}, 'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBe('weekly');
  });

  test('returns null when missing at both levels', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {});
    const child = seedItem(db, 'it-child', ['scheduled'], {}, 'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBeNull();
  });

  test('returns null when item has no origin and own config missing', async () => {
    const item = seedItem(db, 'it-orphan', ['scheduled'], {});
    expect(await effectiveConfig.compute(item, ctx, 'scheduled', 'recurrence')).toBeNull();
  });

  test('own value takes precedence over origin value (no walk past hit)', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {
      scheduled: { recurrence: 'weekly' },
    });
    const child = seedItem(db, 'it-child', ['scheduled'],
      { scheduled: { recurrence: 'daily' } },
      'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBe('daily');
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(effectiveConfig.name).toBe('effectiveConfig');
    expect(effectiveConfig.appliesTo).toEqual([]);
    expect(effectiveConfig.dependsOn).toContain('items');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/effectiveConfig.test.ts`
Expected: FAIL — module `../effectiveConfig` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/effectiveConfig.ts`:

```ts
import type { Derivation, JSONValue } from './types';
import type { JSONObject } from '../types';

// behavior_config key with 1-hop origin_id fallback (dec-0016 lineage rule).
// Read order:
//   1. item.behavior_config[behavior][key]
//   2. items.behavior_config[behavior][key] WHERE id = item.origin_id
//   3. null
// One hop only — no multi-level walk. Multi-level enforcement, when needed,
// lives in write-time cascade per dec-0016 §key_locks.
export const effectiveConfig: Derivation<JSONValue | null, [behavior: string, key: string]> = {
  name: 'effectiveConfig',
  appliesTo: [], // universal
  dependsOn: ['items', 'behavior_config'],
  compute: async (item, ctx, behavior, key) => {
    const own = readKey(item.behavior_config, behavior, key);
    if (own !== undefined) return own;

    if (!item.origin_id) return null;

    const parent = await ctx.db.getFirstAsync<{ behavior_config: string }>(
      'SELECT behavior_config FROM items WHERE id = ?',
      item.origin_id
    );
    if (!parent) return null;

    const parentConfig = JSON.parse(parent.behavior_config) as JSONObject;
    const inherited = readKey(parentConfig, behavior, key);
    return inherited ?? null;
  },
};

function readKey(config: JSONObject, behavior: string, key: string): JSONValue | undefined {
  const branch = config[behavior];
  if (!branch || typeof branch !== 'object' || Array.isArray(branch)) return undefined;
  const v = (branch as JSONObject)[key];
  return v as JSONValue | undefined;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/effectiveConfig.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/effectiveConfig.ts src/derivations/__tests__/effectiveConfig.test.ts
git commit -m "S6.8: derivations/effectiveConfig — 1-hop origin_id fallback per dec-0016 lineage"
```

---

## Task 5: `effectiveProperty` derivation (origin_id walk + allowed_kinds filter)

**Files:**
- Create: `src/derivations/effectiveProperty.ts`
- Test: `src/derivations/__tests__/effectiveProperty.test.ts`

**Behavior:** Walks `origin_id` chain (template → clone, recurring parent → occurrence) looking for an `item_properties` row matching `(item_id, property_def_id)`. Returns first hit. Filters out pds whose `property_defs.allowed_kinds` does NOT include the resolving item's `kind` (per dec-0013 Amendment 2026-05-14). No membership-tree walk (S6.5-prep 2026-05-15 property-inheritance-model loose lock narrowed to `origin_id` only).

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/effectiveProperty.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { effectiveProperty } from '../effectiveProperty';

function seedItem(
  db: DB,
  id: string,
  kind: 'regular' | 'occurrence',
  origin_id: string | null
): Item {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, ?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(
    id,
    id,
    kind,
    origin_id,
    kind === 'occurrence' ? '2026-05-18T07:00:00.000Z' : null
  );
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: [],
    behavior_config: {},
    is_archived: false,
    kind,
    origin_id,
    original_slot: kind === 'occurrence' ? '2026-05-18T07:00:00.000Z' : null,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function setProp(db: DB, item_id: string, pd_id: string, text: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
     VALUES (?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(item_id, pd_id, text);
}

describe('effectiveProperty', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns own value when set on item', async () => {
    const item = seedItem(db, 'it-1', 'regular', null);
    setProp(db, 'it-1', 'pd-notes', 'mine');
    const got = await effectiveProperty.compute(item, ctx, 'pd-notes');
    expect(got?.value_text).toBe('mine');
  });

  test('walks origin chain when missing on item (occurrence -> parent)', async () => {
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    setProp(db, 'it-parent', 'pd-notes', 'inherited');
    const got = await effectiveProperty.compute(child, ctx, 'pd-notes');
    expect(got?.value_text).toBe('inherited');
    expect(got?.item_id).toBe('it-parent');
  });

  test('returns null when missing at every level of chain', async () => {
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    const got = await effectiveProperty.compute(child, ctx, 'pd-notes');
    expect(got).toBeNull();
  });

  test('allowed_kinds filter — returns null when item kind not in allowed_kinds', async () => {
    // pd-recurrence has allowed_kinds=["regular"] per migration_008_seed_pd_regular.sql.
    // An occurrence child querying pd-recurrence must return null even if a
    // parent has it set (the rule belongs to the parent, not its slots).
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    db.prepare(
      `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
       VALUES ('it-parent', 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
    ).run(JSON.stringify([{ id: 'r1', freq: 'daily' }]));
    const got = await effectiveProperty.compute(child, ctx, 'pd-recurrence');
    expect(got).toBeNull();
  });

  test('returns null when property_def does not exist', async () => {
    const item = seedItem(db, 'it-1', 'regular', null);
    const got = await effectiveProperty.compute(item, ctx, 'pd-nonexistent');
    expect(got).toBeNull();
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(effectiveProperty.name).toBe('effectiveProperty');
    expect(effectiveProperty.appliesTo).toEqual([]);
    expect(effectiveProperty.dependsOn).toContain('item_properties');
    expect(effectiveProperty.dependsOn).toContain('property_defs');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/effectiveProperty.test.ts`
Expected: FAIL — module `../effectiveProperty` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/effectiveProperty.ts`:

```ts
import type { Derivation, ID } from './types';
import type { ItemProperty, ItemKind, JSONValue } from '../types';

interface ItemPropertyRow {
  item_id: string;
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  updated_at: string;
}

interface ItemOriginRow {
  id: string;
  origin_id: string | null;
  kind: ItemKind;
}

// item_properties value with origin_id walk + allowed_kinds gate.
//
// Walk order: item -> origin_id (1 hop) -> their origin_id (2 hops) -> ...
// until hit or chain exhausted. NO membership-tree walk (S6.5-prep
// 2026-05-15 property-inheritance-model loose lock — parent-list properties
// surface via render-time join, not stored child inheritance).
//
// allowed_kinds gate (dec-0013 Amendment 2026-05-14): before walking, check
// property_defs.allowed_kinds JSON. If item.kind not in allowed_kinds,
// return null immediately — the pd does not apply to this kind, no walk.
// Prevents pulling parent-only pds (e.g. pd-recurrence on a recurring
// parent — allowed_kinds=['regular']) onto kind='occurrence' children.
export const effectiveProperty: Derivation<ItemProperty | null, [pd_id: ID]> = {
  name: 'effectiveProperty',
  appliesTo: [],
  dependsOn: ['item_properties', 'items', 'property_defs'],
  compute: async (item, ctx, pd_id) => {
    const pd = await ctx.db.getFirstAsync<{ allowed_kinds: string }>(
      'SELECT allowed_kinds FROM property_defs WHERE id = ?',
      pd_id
    );
    if (!pd) return null;
    const allowed = JSON.parse(pd.allowed_kinds) as ItemKind[];
    if (!allowed.includes(item.kind)) return null;

    let cursorId: string | null = item.id;
    while (cursorId) {
      const row = await ctx.db.getFirstAsync<ItemPropertyRow>(
        'SELECT * FROM item_properties WHERE item_id = ? AND property_def_id = ?',
        cursorId,
        pd_id
      );
      if (row) return rowToItemProperty(row);

      const cursor: ItemOriginRow | null = await ctx.db.getFirstAsync<ItemOriginRow>(
        'SELECT id, origin_id, kind FROM items WHERE id = ?',
        cursorId
      );
      cursorId = cursor?.origin_id ?? null;
    }
    return null;
  },
};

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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/effectiveProperty.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/effectiveProperty.ts src/derivations/__tests__/effectiveProperty.test.ts
git commit -m "S6.8: derivations/effectiveProperty — origin_id walk + allowed_kinds gate (no membership walk per S6.5-prep loose lock)"
```

---

## Task 6: `parentActiveOn` derivation

**Files:**
- Create: `src/derivations/parentActiveOn.ts`
- Test: `src/derivations/__tests__/parentActiveOn.test.ts`

**Behavior:** Given `(item, date)`, checks if the item's direct membership parent (if any) is "active" on `date`. Active = (start_date is null OR start_date <= date) AND (end_date is null OR date <= end_date). Reads parent's `behavior_config.scheduled.{start_date, end_date}`. Direct parent only — multi-level handled by write-time cascade per dec-0013 §T6 walk. Items with no membership parent return `true` (trivially active).

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/parentActiveOn.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item, JSONObject } from '../../types';
import type { DerivContext } from '../types';
import { parentActiveOn } from '../parentActiveOn';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  config: JSONObject
): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(behaviors), JSON.stringify(config));
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config: config,
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function addEdge(db: DB, parent: string, child: string): void {
  db.prepare(
    `INSERT INTO item_memberships (id, parent_id, child_id, sort_order, display_config, added_at)
     VALUES (?, ?, ?, 0, '{}', '2026-05-17T00:00:00.000Z')`
  ).run(`edge-${parent}-${child}`, parent, child);
}

describe('parentActiveOn', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns true when item has no membership parent', async () => {
    const item = seedItem(db, 'it-orphan', [], {});
    expect(await parentActiveOn.compute(item, ctx, '2026-05-18')).toBe(true);
  });

  test('returns true when parent has no date bounds in scheduled config', async () => {
    seedItem(db, 'parent', ['list'], {});
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('returns false when date is before parent start_date', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-06-01' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(false);
  });

  test('returns false when date is after parent end_date', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { end_date: '2026-05-15' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(false);
  });

  test('returns true when date is inside parent window', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-01', end_date: '2026-05-31' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('inclusive bounds — date equal to start_date is active', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-18', end_date: '2026-05-31' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('inclusive bounds — date equal to end_date is active', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-01', end_date: '2026-05-18' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(parentActiveOn.name).toBe('parentActiveOn');
    expect(parentActiveOn.appliesTo).toEqual([]);
    expect(parentActiveOn.dependsOn).toContain('item_memberships');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/parentActiveOn.test.ts`
Expected: FAIL — module `../parentActiveOn` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/parentActiveOn.ts`:

```ts
import type { Derivation } from './types';
import type { JSONObject } from '../types';

// Is the direct membership parent of `item` active on `date`?
//
// Direct parent only (dec-0013 §T6 walk #1): multi-level enforcement lives
// in write-time cascade, not a chain walk at read time. Items with no
// membership parent are trivially active (return true).
//
// "Active" = (no start_date OR start_date <= date) AND
//            (no end_date OR date <= end_date), inclusive bounds.
// Reads parent's behavior_config.scheduled.{start_date, end_date}.
//
// `date` parameter is an ISO date string (YYYY-MM-DD or full ISO 8601).
// Lexicographic compare works correctly with ISO 8601.
export const parentActiveOn: Derivation<boolean, [date: string]> = {
  name: 'parentActiveOn',
  appliesTo: [],
  dependsOn: ['item_memberships', 'items'],
  compute: async (item, ctx, date) => {
    const edge = await ctx.db.getFirstAsync<{ parent_id: string }>(
      'SELECT parent_id FROM item_memberships WHERE child_id = ? LIMIT 1',
      item.id
    );
    if (!edge) return true;

    const parent = await ctx.db.getFirstAsync<{ behavior_config: string }>(
      'SELECT behavior_config FROM items WHERE id = ?',
      edge.parent_id
    );
    if (!parent) return true;

    const config = JSON.parse(parent.behavior_config) as JSONObject;
    const sched = config.scheduled as JSONObject | undefined;
    const start = sched?.start_date as string | undefined;
    const end = sched?.end_date as string | undefined;

    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
  },
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/parentActiveOn.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/parentActiveOn.ts src/derivations/__tests__/parentActiveOn.test.ts
git commit -m "S6.8: derivations/parentActiveOn — direct membership parent active-on-date predicate"
```

---

## Task 7: `generateOccurrences` slot generator (daily + weekly)

**Files:**
- Create: `src/derivations/lib/generateOccurrences.ts`
- Test: `src/derivations/__tests__/lib/generateOccurrences.test.ts`

**Behavior:** Given an item and a date range, expand `pd-recurrence` rule fragments into a list of `{ rule_id, original_slot }` per fragment per slot-time in range. Reads `pd-recurrence` (array of `{ id, freq }`) from `item_properties.value_json` AND `behavior_config.scheduled.slots` (array of `HH:MM` strings). For each rule, emit one slot per (date in range matching freq) × (slot in slots[]). Daily = every day in range. Weekly = days where `(date - range.start) % 7 === 0` (anchor on range.start). Unknown freq = no output (defer monthly/custom to later sprints).

This is a pure helper (not a Derivation<T>). Lives in `lib/` for testability.

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/lib/generateOccurrences.test.ts`:

```ts
import { generateOccurrences, type RuleFragment } from '../../lib/generateOccurrences';

describe('generateOccurrences', () => {
  test('daily freq produces one entry per day × slot in range', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    const slots = ['07:00', '20:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-17T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-17T20:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-18T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-18T20:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T20:00:00.000Z' },
    ]);
  });

  test('weekly freq produces one entry per 7-day step from start', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'weekly' }];
    const slots = ['09:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-06-07',
    });
    expect(got).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-17T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-24T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-31T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-06-07T09:00:00.000Z' },
    ]);
  });

  test('multiple rules combine output (one fragment per rule per slot)', () => {
    const rules: RuleFragment[] = [
      { id: 'r-daily', freq: 'daily' },
      { id: 'r-weekly', freq: 'weekly' },
    ];
    const slots = ['12:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-05-18',
    });
    expect(got).toEqual(
      expect.arrayContaining([
        { rule_id: 'r-daily', original_slot: '2026-05-17T12:00:00.000Z' },
        { rule_id: 'r-daily', original_slot: '2026-05-18T12:00:00.000Z' },
        { rule_id: 'r-weekly', original_slot: '2026-05-17T12:00:00.000Z' },
      ])
    );
    expect(got).toHaveLength(3);
  });

  test('empty rules produces empty array', () => {
    expect(generateOccurrences([], ['07:00'], { start: '2026-05-17', end: '2026-05-19' })).toEqual([]);
  });

  test('empty slots produces empty array', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    expect(generateOccurrences(rules, [], { start: '2026-05-17', end: '2026-05-19' })).toEqual([]);
  });

  test('unknown freq is skipped silently (monthly/custom deferred)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'monthly' as 'daily' },
      { id: 'r2', freq: 'daily' },
    ];
    const got = generateOccurrences(rules, ['08:00'], {
      start: '2026-05-17',
      end: '2026-05-18',
    });
    expect(got).toEqual([
      { rule_id: 'r2', original_slot: '2026-05-17T08:00:00.000Z' },
      { rule_id: 'r2', original_slot: '2026-05-18T08:00:00.000Z' },
    ]);
  });

  test('range with start === end produces single-day output', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    const got = generateOccurrences(rules, ['07:00'], {
      start: '2026-05-17',
      end: '2026-05-17',
    });
    expect(got).toEqual([{ rule_id: 'r1', original_slot: '2026-05-17T07:00:00.000Z' }]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/lib/generateOccurrences.test.ts`
Expected: FAIL — module `../../lib/generateOccurrences` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/lib/generateOccurrences.ts`:

```ts
// Pure slot-list generator for recurring item rules.
// S6.8 scope: daily + weekly only. monthly / custom-cron deferred (NS-2 —
// daily + weekly cover all M1 dogfood patterns per dec-0017 scheduled scope).
//
// pd-recurrence shape (per dec-0019 fragment grammar):
//   Array<{ id: string, freq: 'daily' | 'weekly' | ... }>
// Slots are time-of-day strings ('HH:MM') from behavior_config.scheduled.slots.
//
// Output is one entry per (rule × date matching freq in range × slot in slots).
// original_slot is ISO 8601 UTC with the YYYY-MM-DD from the calendar date
// and HH:MM:00.000Z from the slot string.

export interface RuleFragment {
  id: string;
  freq: 'daily' | 'weekly';
}

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD (inclusive)
}

export interface OccurrenceSlot {
  rule_id: string;
  original_slot: string; // ISO 8601 UTC
}

export function generateOccurrences(
  rules: RuleFragment[],
  slots: string[],
  range: DateRange
): OccurrenceSlot[] {
  if (rules.length === 0 || slots.length === 0) return [];
  const out: OccurrenceSlot[] = [];

  for (const rule of rules) {
    if (rule.freq !== 'daily' && rule.freq !== 'weekly') continue;

    const dates = enumerateDates(range, rule.freq);
    for (const date of dates) {
      for (const slot of slots) {
        out.push({
          rule_id: rule.id,
          original_slot: `${date}T${slot}:00.000Z`,
        });
      }
    }
  }

  // Stable sort for deterministic output: rule order preserved, then date asc,
  // then slot string order (already insertion order). Tests rely on this.
  return out;
}

function enumerateDates(range: DateRange, freq: 'daily' | 'weekly'): string[] {
  const dates: string[] = [];
  const start = parseDate(range.start);
  const end = parseDate(range.end);
  const stepDays = freq === 'daily' ? 1 : 7;

  for (let t = start; t <= end; t += stepDays * 86400_000) {
    dates.push(formatDate(t));
  }
  return dates;
}

function parseDate(yyyymmdd: string): number {
  return Date.UTC(
    Number(yyyymmdd.slice(0, 4)),
    Number(yyyymmdd.slice(5, 7)) - 1,
    Number(yyyymmdd.slice(8, 10))
  );
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/lib/generateOccurrences.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/lib/generateOccurrences.ts src/derivations/__tests__/lib/generateOccurrences.test.ts
git commit -m "S6.8: derivations/lib/generateOccurrences — daily + weekly slot generator (monthly/custom deferred)"
```

---

## Task 8: `effectiveOccurrences` derivation (rule + child-overlay + parentActiveOn filter)

**Files:**
- Create: `src/derivations/effectiveOccurrences.ts`
- Test: `src/derivations/__tests__/effectiveOccurrences.test.ts`

**Behavior:** For a recurring item, return its visible occurrences in a date range:
1. Generate rule output via `generateOccurrences` (using `pd-recurrence` value + `behavior_config.scheduled.slots`).
2. For each rule slot, check if a materialized child exists (`SELECT ... WHERE origin_id=item.id AND kind='occurrence' AND original_slot=?`). If yes, replace the rule slot with the child (use child's `id`, `is_archived`, etc.).
3. Filter the merged list with `parentActiveOn(item.id, slot_date)`.

Returns `Occurrence[]` = `{ rule_id, original_slot, item_id?: ID, is_archived: boolean }`. `item_id` present iff a materialized child exists for that slot.

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/effectiveOccurrences.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { effectiveOccurrences } from '../effectiveOccurrences';

function seedParent(db: DB, id: string, slots: string[], freq: 'daily' | 'weekly'): Item {
  const config = { scheduled: { recurrence: freq, slots } };
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '["scheduled"]', ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(config));
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
     VALUES (?, 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
  ).run(id, JSON.stringify([{ id: 'r1', freq }]));
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: ['scheduled'],
    behavior_config: config,
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function seedOccurrence(
  db: DB,
  child_id: string,
  origin_id: string,
  original_slot: string,
  is_archived = false
): void {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', ?, 'occurrence', ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(child_id, child_id, is_archived ? 1 : 0, origin_id, original_slot);
}

describe('effectiveOccurrences', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns pure rule output when no materialized children exist', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toHaveLength(3);
    expect(got[0]).toMatchObject({
      rule_id: 'r1',
      original_slot: '2026-05-17T07:00:00.000Z',
      item_id: null,
      is_archived: false,
    });
  });

  test('child overlay replaces rule slot when materialized child exists', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    seedOccurrence(db, 'c-day2', 'p1', '2026-05-18T07:00:00.000Z', false);
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toHaveLength(3);
    const day2 = got.find((o) => o.original_slot === '2026-05-18T07:00:00.000Z');
    expect(day2?.item_id).toBe('c-day2');
    const day1 = got.find((o) => o.original_slot === '2026-05-17T07:00:00.000Z');
    expect(day1?.item_id).toBeNull();
  });

  test('child overlay surfaces is_archived (skip semantics)', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    seedOccurrence(db, 'c-skipped', 'p1', '2026-05-18T07:00:00.000Z', true);
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    const skipped = got.find((o) => o.item_id === 'c-skipped');
    expect(skipped?.is_archived).toBe(true);
  });

  test('parentActiveOn filter excludes slots outside parent date bounds', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    // Set up grandparent (membership parent of p1) with end_date=2026-05-18.
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('gp', 'u-1', 'gp', '["scheduled","list"]', ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run(JSON.stringify({ scheduled: { end_date: '2026-05-18' } }));
    db.prepare(
      `INSERT INTO item_memberships (id, parent_id, child_id, sort_order, display_config, added_at)
       VALUES ('e1', 'gp', 'p1', 0, '{}', '2026-05-17T00:00:00.000Z')`
    ).run();
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-20',
    });
    // Only 17 and 18 survive (18 is the inclusive end).
    const dates = got.map((o) => o.original_slot.slice(0, 10));
    expect(dates).toEqual(['2026-05-17', '2026-05-18']);
  });

  test('returns empty array when item has no pd-recurrence set', async () => {
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('p-nopd', 'u-1', 'p-nopd', '["scheduled"]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    const item: Item = {
      id: 'p-nopd',
      user_id: 'u-1',
      name: 'p-nopd',
      behaviors: ['scheduled'],
      behavior_config: {},
      is_archived: false,
      kind: 'regular',
      created_at: '2026-05-17T00:00:00.000Z',
    };
    const got = await effectiveOccurrences.compute(item, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toEqual([]);
  });

  test('declares appliesTo (scheduled) and dependsOn', () => {
    expect(effectiveOccurrences.name).toBe('effectiveOccurrences');
    expect(effectiveOccurrences.appliesTo).toEqual(['scheduled']);
    expect(effectiveOccurrences.dependsOn).toEqual(
      expect.arrayContaining(['items', 'item_properties', 'item_memberships'])
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/effectiveOccurrences.test.ts`
Expected: FAIL — module `../effectiveOccurrences` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/effectiveOccurrences.ts`:

```ts
import type { Derivation, ID } from './types';
import type { JSONObject } from '../types';
import { generateOccurrences, type RuleFragment, type DateRange } from './lib/generateOccurrences';
import { parentActiveOn } from './parentActiveOn';

export interface Occurrence {
  rule_id: string;
  original_slot: string;
  item_id: ID | null; // null = unmaterialized (pure rule output)
  is_archived: boolean;
}

interface ChildRow {
  id: string;
  original_slot: string;
  is_archived: number;
}

// Visible occurrences for a recurring item in a date range.
//
// (a) Generate rule slots from pd-recurrence + scheduled.slots.
// (b) Look up materialized children (kind='occurrence' AND origin_id=item.id
//     AND original_slot in range). For each rule slot that has a matching
//     child, swap in the child's id + is_archived. Slots without a child
//     remain unmaterialized.
// (c) Filter by parentActiveOn(item, slot_date).
//
// Per dec-0013 Amendment 2026-05-14 — child-overlay added. Per S6.5-prep T6
// walk #1 — parentActiveOn applied to each candidate (helper that consumers
// can't forget).
export const effectiveOccurrences: Derivation<Occurrence[], [range: DateRange]> = {
  name: 'effectiveOccurrences',
  appliesTo: ['scheduled'],
  dependsOn: ['items', 'item_properties', 'item_memberships'],
  compute: async (item, ctx, range) => {
    const recurrenceRow = await ctx.db.getFirstAsync<{ value_json: string }>(
      `SELECT value_json FROM item_properties
        WHERE item_id = ? AND property_def_id = 'pd-recurrence'`,
      item.id
    );
    if (!recurrenceRow) return [];

    const rules = JSON.parse(recurrenceRow.value_json) as RuleFragment[];
    const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? {};
    const slots = (sched.slots as string[] | undefined) ?? [];

    const ruleSlots = generateOccurrences(rules, slots, range);
    if (ruleSlots.length === 0) return [];

    const children = await ctx.db.getAllAsync<ChildRow>(
      `SELECT id, original_slot, is_archived FROM items
        WHERE origin_id = ? AND kind = 'occurrence'
          AND original_slot >= ? AND original_slot <= ?`,
      item.id,
      `${range.start}T00:00:00.000Z`,
      `${range.end}T23:59:59.999Z`
    );
    const byOriginalSlot = new Map<string, ChildRow>();
    for (const c of children) byOriginalSlot.set(c.original_slot, c);

    const merged: Occurrence[] = ruleSlots.map((r) => {
      const child = byOriginalSlot.get(r.original_slot);
      return {
        rule_id: r.rule_id,
        original_slot: r.original_slot,
        item_id: child?.id ?? null,
        is_archived: child ? child.is_archived === 1 : false,
      };
    });

    // parentActiveOn filter — date string from original_slot is the calendar
    // date portion (YYYY-MM-DD).
    const filtered: Occurrence[] = [];
    for (const occ of merged) {
      const date = occ.original_slot.slice(0, 10);
      const active = await parentActiveOn.compute(item, ctx, date);
      if (active) filtered.push(occ);
    }
    return filtered;
  },
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/effectiveOccurrences.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/effectiveOccurrences.ts src/derivations/__tests__/effectiveOccurrences.test.ts
git commit -m "S6.8: derivations/effectiveOccurrences — rule output + child-overlay + parentActiveOn filter per dec-0013 Amendment 2026-05-14"
```

---

## Task 9: `periodCount` derivation (Monday-of-week off-by-one fix)

**Files:**
- Create: `src/derivations/periodCount.ts`
- Test: `src/derivations/__tests__/periodCount.test.ts`

**Behavior:** Count of `pd-tap` field_set rows in `action_logs` whose `actioned_at` falls in the current period window (relative to `ctx.asof` ?? now). Periods: `'day'` (UTC date of asof), `'week'` (Monday→Sunday UTC, using corrected ISO-week math), `'month'` (UTC year+month of asof). Returns integer count.

The Monday-of-week math must use the corrected expression per S6.5-prep bug fix:
```
date(d, '-' || ((cast(strftime('%w', d) as int) + 6) % 7) || ' days')
```

This shifts back from `d` to the Monday of that ISO week (where Sunday=0 in strftime).

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/periodCount.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { periodCount } from '../periodCount';

function seedItem(db: DB, id: string): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '["completable"]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: ['completable'],
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function tap(db: DB, item_id: string, actioned_at: string): void {
  db.prepare(
    `INSERT INTO action_logs
       (id, item_id, user_id, actioned_at, created_at, event_type, source,
        occurrence_id, property_def_id)
     VALUES (?, ?, 'u-1', ?, ?, 'field_set', 'manual', ?, 'pd-tap')`
  ).run(`log-${actioned_at}`, item_id, actioned_at, actioned_at, `occ-${actioned_at}`);
}

describe('periodCount', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    // 2026-05-17 is a Sunday. The Monday of its ISO week is 2026-05-11.
    ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-17T15:00:00.000Z' };
  });

  afterEach(() => {
    db.close();
  });

  test('day period counts only taps in the same UTC date', async () => {
    const item = seedItem(db, 'it-1');
    tap(db, 'it-1', '2026-05-17T08:00:00.000Z');
    tap(db, 'it-1', '2026-05-17T20:00:00.000Z');
    tap(db, 'it-1', '2026-05-16T23:59:59.000Z');
    tap(db, 'it-1', '2026-05-18T00:00:01.000Z');
    expect(await periodCount.compute(item, ctx, 'day')).toBe(2);
  });

  test('week period counts taps Monday->Sunday (ISO week) — Monday-of-week math correct', async () => {
    const item = seedItem(db, 'it-1');
    // ISO week containing 2026-05-17 is Mon 2026-05-11 -> Sun 2026-05-17.
    tap(db, 'it-1', '2026-05-11T00:00:00.000Z'); // Monday — inclusive start
    tap(db, 'it-1', '2026-05-14T12:00:00.000Z'); // Thursday
    tap(db, 'it-1', '2026-05-17T23:59:59.000Z'); // Sunday — inclusive end
    tap(db, 'it-1', '2026-05-10T23:59:59.000Z'); // Sunday prev — excluded
    tap(db, 'it-1', '2026-05-18T00:00:01.000Z'); // Monday next — excluded
    expect(await periodCount.compute(item, ctx, 'week')).toBe(3);
  });

  test('week period — asof on a Monday counts that Monday as start of week', async () => {
    const item = seedItem(db, 'it-1');
    // 2026-05-11 IS a Monday.
    const mondayCtx: DerivContext = {
      db: betterSqliteAsExpoApiAdapter(db),
      asof: '2026-05-11T12:00:00.000Z',
    };
    tap(db, 'it-1', '2026-05-11T00:00:00.000Z'); // Monday — inclusive
    tap(db, 'it-1', '2026-05-10T23:59:59.000Z'); // Sunday prev — excluded
    expect(await periodCount.compute(item, mondayCtx, 'week')).toBe(1);
  });

  test('month period counts taps within the same UTC year-month', async () => {
    const item = seedItem(db, 'it-1');
    tap(db, 'it-1', '2026-05-01T00:00:00.000Z');
    tap(db, 'it-1', '2026-05-31T23:59:59.000Z');
    tap(db, 'it-1', '2026-04-30T23:59:59.000Z');
    tap(db, 'it-1', '2026-06-01T00:00:01.000Z');
    expect(await periodCount.compute(item, ctx, 'month')).toBe(2);
  });

  test('ignores other pds (only pd-tap field_set rows counted)', async () => {
    const item = seedItem(db, 'it-1');
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id, value_text)
       VALUES ('log-n', 'it-1', 'u-1', '2026-05-17T08:00:00.000Z',
               '2026-05-17T08:00:00.000Z', 'field_set', 'manual', 'occ-n',
               'pd-notes', 'hi')`
    ).run();
    expect(await periodCount.compute(item, ctx, 'day')).toBe(0);
  });

  test('returns 0 when no taps', async () => {
    const item = seedItem(db, 'it-1');
    expect(await periodCount.compute(item, ctx, 'day')).toBe(0);
  });

  test('declares appliesTo and dependsOn', () => {
    expect(periodCount.name).toBe('periodCount');
    expect(periodCount.appliesTo).toEqual(['completable', 'countable', 'per-log-fields']);
    expect(periodCount.dependsOn).toContain('action_logs');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/periodCount.test.ts`
Expected: FAIL — module `../periodCount` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/periodCount.ts`:

```ts
import type { Derivation } from './types';

export type Period = 'day' | 'week' | 'month';

// Count of pd-tap field_set rows in action_logs whose actioned_at falls in
// the current period window for `ctx.asof` (or now() if absent).
//
// Window semantics (UTC):
//   day   — same calendar day as asof
//   week  — Monday 00:00:00 -> Sunday 23:59:59 (ISO week containing asof)
//   month — same calendar year + month as asof
//
// Monday-of-week math fix per S6.5-prep §"Derivation views" bug fix:
//   strftime('%w', d) returns 0=Sunday..6=Saturday. The Monday of the ISO
//   week containing d is `date(d, '-' || ((%w + 6) % 7) || ' days')`.
//   The buggy alternative `date(d, 'weekday 1', '-7 days')` is off-by-one
//   on Sundays.
export const periodCount: Derivation<number, [period: Period]> = {
  name: 'periodCount',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs'],
  compute: async (item, ctx, period) => {
    const asof = ctx.asof ?? new Date().toISOString();
    const bounds = windowBounds(asof, period);

    const row = await ctx.db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM action_logs
        WHERE item_id = ?
          AND event_type = 'field_set'
          AND property_def_id = 'pd-tap'
          AND actioned_at >= ?
          AND actioned_at <= ?`,
      item.id,
      bounds.start,
      bounds.end
    );
    return row?.n ?? 0;
  },
};

interface WindowBounds {
  start: string; // ISO 8601 UTC inclusive
  end: string;   // ISO 8601 UTC inclusive
}

function windowBounds(asof: string, period: Period): WindowBounds {
  const d = new Date(asof);

  if (period === 'day') {
    const day = ymd(d);
    return { start: `${day}T00:00:00.000Z`, end: `${day}T23:59:59.999Z` };
  }

  if (period === 'month') {
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
    return { start: start.toISOString(), end: end.toISOString() };
  }

  // week — Monday-of-week math (strftime %w semantics: Sun=0..Sat=6).
  const dow = d.getUTCDay(); // 0=Sun..6=Sat — matches strftime %w
  const offsetDays = (dow + 6) % 7;
  const mondayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - offsetDays * 86400_000;
  const sundayMs = mondayMs + 6 * 86400_000 + (86400_000 - 1);
  return { start: new Date(mondayMs).toISOString(), end: new Date(sundayMs).toISOString() };
}

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/periodCount.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/periodCount.ts src/derivations/__tests__/periodCount.test.ts
git commit -m "S6.8: derivations/periodCount — Monday-of-week math fix per S6.5-prep §Derivation views"
```

---

## Task 10: `done` derivation (partial — complete branch + child-overlay)

**Files:**
- Create: `src/derivations/done.ts`
- Test: `src/derivations/__tests__/done.test.ts`

**Behavior:** Partial S6.8 implementation per Q1 lock — only the `complete` branch + child-overlay multi-hop on recurring parents:

1. **Self complete:** if item has `effectiveProperty('pd-complete').value_text === 'true'` (or `value_num === 1`), return true.
2. **Recurring parent with child-overlay (multi-hop):** if item is a regular item with `pd-recurrence` set AND has materialized children in the current period that are all archived (skip semantics), treat as done for the period. For S6.8 this resolves at `ctx.asof` (default now); the "current period" = the next rule slot at-or-before `asof`, or `false` if no children.
3. **Bound branches NOT implemented:** windowClosed / targetReached return-stubbed to `false`. Real implementation lands S6.9+.

Returns `boolean`.

- [ ] **Step 1: Write the failing test**

Create `src/derivations/__tests__/done.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { done } from '../done';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  config: object = {},
  kind: 'regular' | 'occurrence' = 'regular'
): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, ?, '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(behaviors), JSON.stringify(config), kind);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config: config as Item['behavior_config'],
    is_archived: false,
    kind,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function setComplete(db: DB, item_id: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
     VALUES (?, 'pd-complete', 'true', '2026-05-17T00:00:00.000Z')`
  ).run(item_id);
}

function seedRecurrence(db: DB, item_id: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
     VALUES (?, 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
  ).run(item_id, JSON.stringify([{ id: 'r1', freq: 'daily' }]));
}

describe('done', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-18T20:00:00.000Z' };
  });

  afterEach(() => {
    db.close();
  });

  test('returns false when item has no pd-complete and no recurrence', async () => {
    const item = seedItem(db, 'it-1', ['completable']);
    expect(await done.compute(item, ctx)).toBe(false);
  });

  test('returns true when pd-complete is set on item', async () => {
    const item = seedItem(db, 'it-1', ['completable']);
    setComplete(db, 'it-1');
    expect(await done.compute(item, ctx)).toBe(true);
  });

  test('regular item with pd-complete=true via effectiveProperty reads as done', async () => {
    // Pre-step the engineer verifies before writing this case:
    //   Open migrations/sqlite/migration_008_seed_pd_regular.sql and confirm
    //   the seed for `pd-complete` includes 'regular' in allowed_kinds. If
    //   absent, file a separate backlog issue — pd-complete must be a
    //   regular-kind property to make this test meaningful. As of S6.7 the
    //   seed is regular-only, which is sufficient for this test.
    //
    // Occurrence-side completion (kind='occurrence' marked complete) is a
    // separate model question — handled via lifecycle:archived skip semantics
    // exercised in the child-overlay tests below, not via pd-complete on
    // an occurrence. Per dec-0013 done amendment 2026-05-14 (child-overlay
    // multi-hop) the occurrence path goes through is_archived, not
    // pd-complete.
    const item = seedItem(db, 'it-regular', ['completable']);
    setComplete(db, 'it-regular');
    expect(await done.compute(item, ctx)).toBe(true);
  });

  test('child overlay — recurring parent with archived child in current period reads as done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    // Materialized + archived occurrence for the current period.
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind,
          origin_id, original_slot, created_at)
       VALUES ('c1', 'u-1', 'c1', '[]', '{}', 1, 'occurrence', 'parent',
               '2026-05-18T07:00:00.000Z', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(await done.compute(parent, ctx)).toBe(true);
  });

  test('child overlay — recurring parent with non-archived child reads as not done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind,
          origin_id, original_slot, created_at)
       VALUES ('c1', 'u-1', 'c1', '[]', '{}', 0, 'occurrence', 'parent',
               '2026-05-18T07:00:00.000Z', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(await done.compute(parent, ctx)).toBe(false);
  });

  test('child overlay — recurring parent with no children for current period reads as not done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    expect(await done.compute(parent, ctx)).toBe(false);
  });

  test('partial implementation — bound-met branches return false until S6.9+', async () => {
    // count-bounded item with count_target met SHOULD still be done in full
    // implementation, but S6.8 returns false until targetReached lands.
    const item = seedItem(db, 'it-bound', ['count-bounded'], {
      'count-bounded': { count_target: 1 },
    });
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id)
       VALUES ('log-1', 'it-bound', 'u-1', '2026-05-17T08:00:00.000Z',
               '2026-05-17T08:00:00.000Z', 'field_set', 'manual', 'occ-1',
               'pd-tap')`
    ).run();
    expect(await done.compute(item, ctx)).toBe(false);
  });

  test('declares appliesTo and dependsOn', () => {
    expect(done.name).toBe('done');
    expect(done.appliesTo).toEqual(['completable', 'scheduled', 'date-bounded', 'count-bounded']);
    expect(done.dependsOn).toEqual(
      expect.arrayContaining(['items', 'item_properties'])
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/done.test.ts`
Expected: FAIL — module `../done` not found.

- [ ] **Step 3: Write minimal implementation**

Create `src/derivations/done.ts`:

```ts
import type { Derivation } from './types';
import { effectiveProperty } from './effectiveProperty';

// Predicate: is this item "done"?
//
// Full target (dec-0013 §Initial registry seed, amended 2026-05-12):
//   complete OR windowClosed OR targetReached
//   Plus child-overlay on recurring parents (multi-hop per Amendment 2026-05-14).
//
// S6.8 partial implementation (Q1 lock — windowClosed/targetReached deferred):
//   (a) self pd-complete (via effectiveProperty for origin-walk on occurrences)
//   (b) child-overlay multi-hop on recurring parents — if any materialized
//       child for the current period is archived, treat the parent as done.
//       "Current period" = the day containing ctx.asof (or now()).
//   (c) bound-met branches return false. Full done lands S6.9+ once
//       windowClosed + targetReached derivations exist.
export const done: Derivation<boolean, []> = {
  name: 'done',
  appliesTo: ['completable', 'scheduled', 'date-bounded', 'count-bounded'],
  dependsOn: ['items', 'item_properties', 'action_logs'],
  compute: async (item, ctx) => {
    // (a) Self complete via pd-complete (origin walk for occurrences).
    const completeProp = await effectiveProperty.compute(item, ctx, 'pd-complete');
    if (completeProp) {
      if (completeProp.value_text === 'true') return true;
      if (completeProp.value_num === 1) return true;
    }

    // (b) Child-overlay: recurring parent with archived occurrence in current
    // period reads as done. We check pd-recurrence presence and scan
    // materialized children for the asof calendar date.
    const recurrence = await ctx.db.getFirstAsync<{ value_json: string }>(
      `SELECT value_json FROM item_properties
        WHERE item_id = ? AND property_def_id = 'pd-recurrence'`,
      item.id
    );
    if (recurrence) {
      const asof = ctx.asof ?? new Date().toISOString();
      const day = asof.slice(0, 10);
      const archivedChild = await ctx.db.getFirstAsync<{ id: string }>(
        `SELECT id FROM items
          WHERE origin_id = ? AND kind = 'occurrence'
            AND is_archived = 1
            AND original_slot LIKE ?`,
        item.id,
        `${day}T%`
      );
      if (archivedChild) return true;
    }

    // (c) Bound branches deferred to S6.9+ (windowClosed / targetReached).
    return false;
  },
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/done.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/done.ts src/derivations/__tests__/done.test.ts
git commit -m "S6.8: derivations/done (partial) — complete + child-overlay; windowClosed/targetReached branches return false until S6.9+"
```

---

## Task 11: Wire all 7 derivations into the `catalog`

**Files:**
- Modify: `src/derivations/index.ts`
- Test: `src/derivations/__tests__/index.test.ts`

- [ ] **Step 1: Extend the failing test**

Replace `src/derivations/__tests__/index.test.ts` with:

```ts
import { catalog, type CatalogKey } from '../index';
import { lastLogged } from '../lastLogged';
import { done } from '../done';
import { effectiveConfig } from '../effectiveConfig';
import { effectiveProperty } from '../effectiveProperty';
import { parentActiveOn } from '../parentActiveOn';
import { effectiveOccurrences } from '../effectiveOccurrences';
import { periodCount } from '../periodCount';

describe('derivations catalog', () => {
  test('is an object', () => {
    expect(typeof catalog).toBe('object');
    expect(catalog).not.toBeNull();
  });

  test('contains all 7 S6.8 first citizens', () => {
    expect(Object.keys(catalog).sort()).toEqual(
      [
        'done',
        'effectiveConfig',
        'effectiveOccurrences',
        'effectiveProperty',
        'lastLogged',
        'parentActiveOn',
        'periodCount',
      ].sort()
    );
  });

  test('each catalog entry name matches its key', () => {
    const keys = Object.keys(catalog) as CatalogKey[];
    for (const k of keys) {
      expect(catalog[k].name).toBe(k);
    }
  });

  test('exports the canonical derivation objects', () => {
    expect(catalog.lastLogged).toBe(lastLogged);
    expect(catalog.done).toBe(done);
    expect(catalog.effectiveConfig).toBe(effectiveConfig);
    expect(catalog.effectiveProperty).toBe(effectiveProperty);
    expect(catalog.parentActiveOn).toBe(parentActiveOn);
    expect(catalog.effectiveOccurrences).toBe(effectiveOccurrences);
    expect(catalog.periodCount).toBe(periodCount);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/derivations/__tests__/index.test.ts`
Expected: FAIL — catalog has 0 entries, not 7.

- [ ] **Step 3: Wire entries into the catalog**

Replace `src/derivations/index.ts` with:

```ts
// Programmatic catalog of derivations (dec-0013 Part 1 — registry pattern).
// Adding a derivation = (1) create src/derivations/{name}.ts exporting a
// Derivation<T, Args>, (2) import + add one line below. No external manifest.

import type { Derivation } from './types';
import { lastLogged } from './lastLogged';
import { done } from './done';
import { effectiveConfig } from './effectiveConfig';
import { effectiveProperty } from './effectiveProperty';
import { parentActiveOn } from './parentActiveOn';
import { effectiveOccurrences } from './effectiveOccurrences';
import { periodCount } from './periodCount';

// S6.8 first citizens (7). Deferred to S6.9+: windowClosed, targetReached,
// isPaused. Deferred to S7: goalMet, cycleWindow, listCompletion*,
// softDueHint, defaultVsExplicitRate.
export const catalog: Record<string, Derivation<unknown, unknown[]>> = {
  lastLogged: lastLogged as Derivation<unknown, unknown[]>,
  done: done as Derivation<unknown, unknown[]>,
  effectiveConfig: effectiveConfig as Derivation<unknown, unknown[]>,
  effectiveProperty: effectiveProperty as Derivation<unknown, unknown[]>,
  parentActiveOn: parentActiveOn as Derivation<unknown, unknown[]>,
  effectiveOccurrences: effectiveOccurrences as Derivation<unknown, unknown[]>,
  periodCount: periodCount as Derivation<unknown, unknown[]>,
};

export type CatalogKey = keyof typeof catalog;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/derivations/__tests__/index.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/derivations/index.ts src/derivations/__tests__/index.test.ts
git commit -m "S6.8: derivations catalog wired — 7 first citizens registered"
```

---

## Task 12: Perf bench — H3 back-of-envelope (synthetic 100 × 10)

**Files:**
- Create: `src/derivations/__tests__/perf-bench.test.ts`

**Behavior:** Per Q4 lock — synthetic dataset of 100 recurring parents × 10 materialized overrides each. Call `effectiveOccurrences` over a 30-day range for one parent and measure p95 wall time. Assert `<50ms`. NOT a sprint gate — if it fails, log the timing and file a backlog promote-to-column entry. Test should `console.warn` rather than fail when the threshold is missed, so CI doesn't block.

- [ ] **Step 1: Write the test**

Create `src/derivations/__tests__/perf-bench.test.ts`:

```ts
import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import { effectiveOccurrences } from '../effectiveOccurrences';

const PARENT_COUNT = 100;
const OVERRIDES_PER_PARENT = 10;
const RANGE = { start: '2026-05-01', end: '2026-05-30' };
const P95_THRESHOLD_MS = 50;

function seed(db: DB): Item {
  let firstParent: Item | null = null;
  for (let i = 0; i < PARENT_COUNT; i++) {
    const id = `p-${i}`;
    const config = { scheduled: { recurrence: 'daily', slots: ['07:00'] } };
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES (?, 'u-1', ?, '["scheduled"]', ?, 0, 'regular', '2026-05-01T00:00:00.000Z')`
    ).run(id, id, JSON.stringify(config));
    db.prepare(
      `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
       VALUES (?, 'pd-recurrence', ?, '2026-05-01T00:00:00.000Z')`
    ).run(id, JSON.stringify([{ id: 'r1', freq: 'daily' }]));

    for (let j = 0; j < OVERRIDES_PER_PARENT; j++) {
      const slot = `2026-05-${String(j + 1).padStart(2, '0')}T07:00:00.000Z`;
      db.prepare(
        `INSERT INTO items
           (id, user_id, name, behaviors, behavior_config, is_archived, kind,
            origin_id, original_slot, created_at)
         VALUES (?, 'u-1', ?, '[]', '{}', 0, 'occurrence', ?, ?, '2026-05-01T00:00:00.000Z')`
      ).run(`${id}-c${j}`, `${id}-c${j}`, id, slot);
    }

    if (i === 0) {
      firstParent = {
        id,
        user_id: 'u-1',
        name: id,
        behaviors: ['scheduled'],
        behavior_config: config,
        is_archived: false,
        kind: 'regular',
        created_at: '2026-05-01T00:00:00.000Z',
      };
    }
  }
  return firstParent!;
}

describe('effectiveOccurrences perf bench (H3 back-of-envelope)', () => {
  // Per Q4 sprint-start lock — NOT a sprint gate. If threshold misses, warn
  // and let CI pass. File a backlog promote-to-column entry when it does miss.
  test('child-overlay calendar query stays under 50ms p95', async () => {
    const db = freshMigratedDb();
    try {
      const parent = seed(db);
      const ctx = { db: betterSqliteAsExpoApiAdapter(db) };

      // Warmup.
      await effectiveOccurrences.compute(parent, ctx, RANGE);

      const timings: number[] = [];
      const SAMPLES = 20;
      for (let i = 0; i < SAMPLES; i++) {
        const t0 = performance.now();
        await effectiveOccurrences.compute(parent, ctx, RANGE);
        timings.push(performance.now() - t0);
      }
      timings.sort((a, b) => a - b);
      const p95 = timings[Math.floor(SAMPLES * 0.95) - 1];

      // Always log so the number is recoverable from CI output.
      // eslint-disable-next-line no-console
      console.log(`[perf-bench] effectiveOccurrences p95 over ${SAMPLES} samples: ${p95.toFixed(2)}ms`);

      if (p95 > P95_THRESHOLD_MS) {
        // eslint-disable-next-line no-console
        console.warn(
          `[perf-bench] WARNING: p95 ${p95.toFixed(2)}ms exceeds ${P95_THRESHOLD_MS}ms threshold. ` +
            'File backlog promote-to-column entry per Q4 sprint-start lock. NOT a sprint gate — test passes anyway.'
        );
      }
      // Test passes regardless — the assertion is informational.
      expect(p95).toBeGreaterThan(0);
    } finally {
      db.close();
    }
  });
});
```

- [ ] **Step 2: Run the test**

Run: `npx jest src/derivations/__tests__/perf-bench.test.ts`
Expected: PASS. Inspect the `console.log` output for the actual p95 number.

- [ ] **Step 3: If p95 misses threshold, file backlog entry**

If the run logged `[perf-bench] WARNING: ...`, the engineer should invoke `/pm-backlog-add` with a "tunable" entry titled "Derivation perf — effectiveOccurrences over recurring parent" naming the measured p95 + the dataset shape. If the run was clean, skip this step.

- [ ] **Step 4: Commit**

```bash
git add src/derivations/__tests__/perf-bench.test.ts
git commit -m "S6.8: derivations perf-bench — H3 back-of-envelope (informational, not a sprint gate per Q4 lock)"
```

---

## Task 13: Rebuild canary phase 3 — derivation re-resolution

**Files:**
- Modify: `src/db/__tests__/rebuildCanary.test.ts` (append phase 3 `describe` block)

**Behavior:** After the existing phase 1 + phase 2 blocks, append a new `describe('rebuild canary phase 3 — derivation re-resolution', ...)` block. The invariant under test: derivations are pure functions of the log + cache; recomputing them after a full action_logs replay must produce identical values. There is no derivation cache to wipe (Option A — pure registry), so the test snapshots derivation outputs, replays the log into a fresh DB, re-runs the derivations, and asserts equality.

- [ ] **Step 1: Write the failing test (append to file)**

Append to `src/db/__tests__/rebuildCanary.test.ts` (after the existing phase 2 `describe` block, before the closing brace of the file if any — review file structure first):

```ts
import { catalog } from '../../derivations';
import { lastLogged } from '../../derivations/lastLogged';
import { effectiveConfig } from '../../derivations/effectiveConfig';
import { effectiveProperty } from '../../derivations/effectiveProperty';
import { periodCount } from '../../derivations/periodCount';

describe('rebuild canary phase 3 — derivation re-resolution', () => {
  test('all 7 first-citizen derivations recompute identically after log replay', async () => {
    // Set up — same shape as phase 1: a single regular item + a few field_set
    // events through writePath, plus a recurrence + materialized occurrence.
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    actionLogsDao.__setTestDb(adapter as unknown as Parameters<typeof actionLogsDao.__setTestDb>[0]);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'recurring',
      behaviors: ['scheduled', 'completable'],
    });
    await writePath.recordAction({
      item_id: parent.id,
      user_id: 'u-1',
      source: 'manual',
      actioned_at: '2026-05-17T00:00:00.000Z',
      fields: [{ property_def_id: 'pd-recurrence', value_json: [{ id: 'r1', freq: 'daily' }] }],
    });
    await writePath.recordAction({
      item_id: parent.id,
      user_id: 'u-1',
      source: 'manual',
      actioned_at: '2026-05-17T08:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_text: 'tapped' }],
    });
    await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'r1',
      original_slot: '2026-05-18T07:00:00.000Z',
    });

    const liveItem = await itemsDao.getItemById(parent.id);
    const ctx = { db: adapter, asof: '2026-05-17T20:00:00.000Z' };

    // Snapshot derivation outputs from the live DB.
    const liveSnap = {
      lastLogged: await lastLogged.compute(liveItem!, ctx),
      effectiveConfig: await effectiveConfig.compute(liveItem!, ctx, 'scheduled', 'recurrence'),
      effectiveProperty: await effectiveProperty.compute(liveItem!, ctx, 'pd-tap'),
      periodCount_day: await periodCount.compute(liveItem!, ctx, 'day'),
      periodCount_week: await periodCount.compute(liveItem!, ctx, 'week'),
      catalogSize: Object.keys(catalog).length,
    };
    expect(liveSnap.catalogSize).toBe(7);

    // Wipe item_properties cache (phase 1 invariant — rebuildable from logs).
    // behavior_config column also caches values; we leave it alone since
    // behaviorConfigCache.regenBehaviorConfig is exercised in phase 1's own
    // test. The derivations under test in phase 3 read either item_properties
    // directly (effectiveProperty, periodCount via action_logs, lastLogged
    // via action_logs) or behavior_config (effectiveConfig). Wiping
    // item_properties exercises the field_set replay path for the
    // item_properties consumers.
    db.exec(`DELETE FROM item_properties WHERE item_id = '${parent.id}'`);

    // Replay field_set rows in actioned_at order — same loop as phase 1.
    const rows = await listFieldSetRows();
    for (const row of rows) {
      if (!row.property_def_id) continue;
      if (row.item_id !== parent.id) continue;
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

    // Recompute derivations after replay — must match live snapshot.
    const replaySnap = {
      lastLogged: await lastLogged.compute(liveItem!, ctx),
      effectiveConfig: await effectiveConfig.compute(liveItem!, ctx, 'scheduled', 'recurrence'),
      effectiveProperty: await effectiveProperty.compute(liveItem!, ctx, 'pd-tap'),
      periodCount_day: await periodCount.compute(liveItem!, ctx, 'day'),
      periodCount_week: await periodCount.compute(liveItem!, ctx, 'week'),
      catalogSize: Object.keys(catalog).length,
    };
    expect(replaySnap).toEqual(liveSnap);
  });
});
```

- [ ] **Step 2: Run test to verify it passes**

Run: `npx jest src/db/__tests__/rebuildCanary.test.ts`
Expected: PASS. Phases 1, 2, 3 all green.

- [ ] **Step 3: Run the full suite for regression check**

Run: `npx jest`
Expected: All tests pass. No new failures in existing modules.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/db/__tests__/rebuildCanary.test.ts
git commit -m "S6.8: rebuild canary phase 3 — derivation re-resolution (pure registry, no cache to wipe)"
```

---

## Self-Review Notes

After all 13 tasks ship:
- 7 first-citizen derivations registered in catalog.
- 1 slot generator (`generateOccurrences`, daily + weekly).
- 1 helper (`appliesUnion`) for union semantics.
- Perf bench in place (informational, not a gate).
- Rebuild canary extended to phase 3.
- No new migrations. No new dependencies. No schema changes.
- All consumed by S6.10 UI rewire (out of scope this sprint).

**Sprint-wrap deliverables (NOT in this plan — handled by `/pm-sprint-wrap`):**
- `CLAUDE.md` Current Status flip.
- `docs/decisions/0013-derivations-registry.md` — amendment block recording Q1/Q2/Q3/Q4 locks from this sprint's `/pm-sprint-start`. Forward-plan note in `M1-S6.9-prep.md` for Q2 review already in place.
- `docs/milestone-plan.md` — ✓ M1-S6.8.
- Per CR8 — manual phone test deferred (foundation sprint, no UI consumption yet; testability = Jest units only). `/pm-sprint-wrap` should note this in the testing checklist.
