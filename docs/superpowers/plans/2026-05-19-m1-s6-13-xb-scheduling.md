# M1-S6.13 Xb Scheduling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire scheduling-form rich-row state to the DB. Time/date pd taxonomy collapses to `*_datetime` JSON shape; Routine multi-slot list lands with bucket-seeded HH:MM editor; Calendar Event / Reminder / To-Do get native datetime picker. Recurrence sub-pickers (Weekly preset + per-day, Monthly DoM/DoW segmented, Custom… full-screen escape) inline-reveal under top-level Daily/Weekly/Monthly/Custom radio.

**Architecture:** Pre-launch migration 017 reshapes 2 existing date pds → json_object datetime pds + seeds a third (`pd-due_datetime`). RuleObj fragment grammar amends to carry `Slot[]` discriminated union (replaces `string[]` slots). Five new RN components port from `docs/design/project/{Time Picker,Multi-slot Routine,Recurrence Sub-pickers}.{html,jsx}`. Three pure-logic helpers (`timeBuckets`, `recurrenceBuild`, `quickPickResolve`) get Jest tests per CR9. CreateItem.tsx rewires 4 entries (routine/event/reminder/todo) from Xa stub `stubPick(...)` Alerts to real sheets writing `pd-*` via `writePath.recordAction` after `createItem`. Four ADR amendments land paper-trail alongside code commits.

**Tech Stack:** React Native + Expo (managed), TypeScript, SQLite via `expo-sqlite`, `@react-native-community/datetimepicker` (NEW dep — Android-native wheel), Jest (`better-sqlite3` for DAO tests).

---

## Read at start of every task

These re-reads ground decisions and prevent doc drift:

- `CLAUDE.md` — invariants (CR2 items universal · CR4 event-sourced · CR5 mig append-only · CR6 JSON-in-TEXT · CR8 phone-smoke gate · CR9 pure-logic Jest)
- `CONTEXT.md` §4 (schema) + §7 (conventions)
- `docs/NORTHSTAR.md` — NS-1 reusable · NS-3 user mental model · NS-4 state-from-events
- `docs/sessions/M1-S6.13-prep.md` — locks (Resolution status + Step 3+3.5 block; sealed, no re-litigation)
- `docs/sessions/conversation-xb-scheduling-impl/handoff.md` — paper-trail of locked decisions

---

## File structure

**Create (10):**

| Path | Responsibility |
|---|---|
| `migrations/sqlite/migration_017_pd_datetime_collapse.sql` | Schema reshape: drop `pd-start_date`/`pd-end_date`; insert `pd-start_datetime`/`pd-end_datetime`/`pd-due_datetime` (type=`json_object`); rewrite `value_date` → `value_json` in `action_logs` + `item_properties`; string-replace pd names in `behavior_types.optional_properties` |
| `src/lib/timeBuckets.ts` | Pure `hhmmToBucket(hhmm: string): Bucket` — render-time mapper, no storage |
| `src/lib/recurrenceBuild.ts` | Pure form-state-to-`RuleObj[]` builder (daily/weekly/monthly/custom) |
| `src/lib/quickPickResolve.ts` | Pure token (`'tonight'`/`'today'`/`'in15'`/`'tomorrow'`/etc) → ISO at save |
| `src/lib/__tests__/timeBuckets.test.ts` | Jest cases for bucket boundaries |
| `src/lib/__tests__/recurrenceBuild.test.ts` | Jest cases per kind |
| `src/lib/__tests__/quickPickResolve.test.ts` | Jest cases per token w/ injected `now` |
| `src/components/forms/SlotEditorSheet.tsx` | Bottom-sheet: bucket chips seed HH:MM + ±5min nudge + reminder-offset chip-row (M1-S8-stub) + Save-as-Anytime radio |
| `src/components/forms/DateTimePickerSheet.tsx` | Wrapper around `@react-native-community/datetimepicker` (Android-native modal) returning ISO |
| `src/components/forms/WeeklySubPicker.tsx` | Weekly B: preset row (Every/Weekdays/Weekends; preset writes through to per-day) + 7-day round chips |
| `src/components/forms/MonthlySubPicker.tsx` | Monthly B: segmented DoM/DoW · DoM grid (1-31 + last-day) · DoW ord+weekday |
| `src/screens/CustomRecurrenceScreen.tsx` | Full-screen editor: interval stepper + period segmented + sub-picker + Ends Never/On date/After N |
| `MIGRATION_NOTES.md` | Audit ledger: every `pd-start_date`/`pd-end_date`/`pd-alert_at` ref that was touched, for sprint-wrap diff verification |

**Modify (10):**

| Path | What changes |
|---|---|
| `src/types.ts` | Add `Slot` discriminated union + `RuleObj` shape change |
| `src/db/behaviorConfigCache.ts` | `PD_TO_BEHAVIOR_KEY`: drop `pd-start_date`/`pd-end_date`; add `pd-start_datetime`/`pd-end_datetime`/`pd-due_datetime` (`completable`/`scheduled` keys) |
| `src/db/__tests__/writePath.test.ts` | `pd-start_date` → `pd-start_datetime`; `value_date: '2026-06-01'` → `value_json: { at: '2026-06-01T00:00:00.000Z' }` |
| `src/db/__tests__/migrationRoundTrip.test.ts` | `expectedPds`: swap names; bump count from 17 → 18 (add `pd-due_datetime`) |
| `src/derivations/lib/generateOccurrences.ts` | Accept `Slot[]` (inside `RuleFragment.slots`), filter to `kind='specific'` before emit; new signature `generateOccurrences(rules: RuleFragment[], range)` (slots moved into rule) |
| `src/derivations/__tests__/lib/generateOccurrences.test.ts` | Update calls to new shape; add `kind='anytime'` no-emit case |
| `src/derivations/effectiveOccurrences.ts` | Read slots from inside RuleFragment, not from `behavior_config.scheduled.slots` |
| `src/screens/CreateItem.tsx` | Rewire `routine`/`event`/`reminder`/`todo` `renderEntryPrimary` cases from `stubPick` Alerts to real sheets; `handleSave` calls `createItem` then `writePath.recordAction` for `pd-*` writes |
| `App.tsx` | Add `'custom-recurrence'` route + push from CreateItem when user taps `Custom…` chip |
| `docs/decisions/0019-occurrence-as-item.md` | Amendment 2026-05-19: RuleObj.slots `string[]` → `Slot[]` discriminated union |
| `docs/decisions/0018-notification-trigger-architecture.md` | Amendment 2026-05-19: drop `pd-alert_at` from Option A; Reminder writes `pd-start_datetime` |
| `docs/decisions/0014-item-property-storage-architecture.md` | Amendment 2026-05-19: pd taxonomy collapse + json_object shape `{at, token?}` |
| `docs/decisions/0024-capture-surfaces-sequencing.md` | Amendment 2026-05-19: `threshold_hours` scope shift Xb→S6.14+ (paper-trail; queued earlier 2026-05-18) |
| `docs/data-model.md` | §Properties pd table: swap date rows for datetime rows; §Behaviors `scheduled` row optional_properties; §`date-bounded` row required_properties |
| `CLAUDE.md` | Current Status block — sprint wrap (at Phase 7, after smoke) |
| `docs/ui-map.md` | Add Xb surfaces: SlotEditorSheet · DateTimePickerSheet · WeeklySubPicker · MonthlySubPicker · CustomRecurrenceScreen |

---

## Phase 0 — Setup

### Task 0.1: Spawn TaskCreate ledger + install datetime picker

**Files:**
- Run: `npx expo install @react-native-community/datetimepicker`
- Verify: `package.json` gets new dep

- [ ] **Step 1: Create TaskCreate ledger**

Spawn one TaskCreate per Phase task in sequence so progress is tracked. Mark each `in_progress` when you start it, `completed` when commit lands.

- [ ] **Step 2: Install native picker dep**

Run: `npx expo install @react-native-community/datetimepicker`
Expected: `package.json` gains `"@react-native-community/datetimepicker": "<version>"`; `npm install` runs.

- [ ] **Step 3: Verify Metro builds**

Run: `npx tsc --noEmit`
Expected: zero new errors (the dep ships types).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "S6.13: install @react-native-community/datetimepicker for Xb DateTimePickerSheet"
```

### Task 0.2: Seed MIGRATION_NOTES.md w/ audit findings

**Files:**
- Create: `MIGRATION_NOTES.md` (repo root)

- [ ] **Step 1: Write the ledger**

Create `MIGRATION_NOTES.md` with current pd-* string refs (from Task `/pm-sprint-start` Step 2 audit). This is the cross-reference verification list for sprint-wrap.

```markdown
# M1-S6.13 Xb Scheduling — migration audit ledger

Pre-sprint grep of `pd-start_date` / `pd-end_date` / `pd-alert_at` across migrations/, src/, docs/.
Sprint-wrap pass re-greps to confirm every code ref migrated or intentionally retained.

## pd-start_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties JSON)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties JSON)
- migrations/sqlite/migration_008_seed_pd_regular.sql:29 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:17 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:356 (expectedPds)
- src/db/__tests__/writePath.test.ts:84 (writePath test fixture)
- src/db/__tests__/writePath.test.ts:97 (writePath test assertion)

## pd-end_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties)
- migrations/sqlite/migration_008_seed_pd_regular.sql:30 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:18 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:357 (expectedPds)

## pd-alert_at (NO code refs — ADR-only drop)

- docs/decisions/0018-notification-trigger-architecture.md (lines 10, 17, 53, 99 — body text; reframed by 2026-05-19 amendment)

## docs/data-model.md (drift target — Phase 6)

- :121 (scheduled behavior optional_properties)
- :125 (date-bounded behavior required_properties)
- :202 (pd-start_date row)
- :203 (pd-end_date row)
```

**Constraint:** Do NOT edit mig 006 or 008. Per CR5 ("migrations are append-only") all reshapes land in NEW mig 017. The old migrations get re-run identically on fresh DBs; mig 017 corrects state forward.

- [ ] **Step 2: Commit**

```bash
git add MIGRATION_NOTES.md
git commit -m "S6.13: seed migration audit ledger for pd-*_date / pd-alert_at"
```

---

## Phase 1 — Schema reshape (mig 017 + tests)

### Task 1.1: Update writePath.test.ts to use new pd names (RED first)

**Files:**
- Modify: `src/db/__tests__/writePath.test.ts:84-105`

Note: Tests change BEFORE migration so the failing tests prove mig 017 is needed; once mig 017 lands, tests pass.

- [ ] **Step 1: Edit the test**

Find at `src/db/__tests__/writePath.test.ts` lines 80-105. Replace the `pd-start_date` row + assertion:

```ts
  test('number / date / json types round-trip', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-count_target', value_num: 8 },
        { property_def_id: 'pd-start_datetime', value_json: { at: '2026-06-01T00:00:00.000Z' } },
        { property_def_id: 'pd-recurrence', value_json: [{ id: 'rule-1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] }] },
      ],
    });
    expect(result.log_ids).toHaveLength(3);
    expect(new Set(result.log_ids).size).toBe(3);

    const numLog = db
      .prepare("SELECT value_num FROM action_logs WHERE id = ?")
      .get(result.log_ids[0]) as { value_num: number };
    expect(numLog.value_num).toBe(8);

    const dtProp = db
      .prepare("SELECT value_json FROM item_properties WHERE property_def_id = 'pd-start_datetime' AND item_id = 'it-w1'")
      .get() as { value_json: string };
    expect(JSON.parse(dtProp.value_json)).toEqual({ at: '2026-06-01T00:00:00.000Z' });

    const jsonProp = db
      .prepare("SELECT value_json FROM item_properties WHERE property_def_id = 'pd-recurrence' AND item_id = 'it-w1'")
      .get() as { value_json: string };
    expect(JSON.parse(jsonProp.value_json)).toEqual([{ id: 'rule-1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] }]);
  });
```

- [ ] **Step 2: Run — expect RED**

Run: `npx jest src/db/__tests__/writePath.test.ts -t "round-trip"`
Expected: FAIL with FK violation or missing `pd-start_datetime` (the pd doesn't exist yet — that's the point).

### Task 1.2: Update migrationRoundTrip.test.ts expectedPds (RED first)

**Files:**
- Modify: `src/db/__tests__/migrationRoundTrip.test.ts:349-396`

- [ ] **Step 1: Edit expectedPds**

Find at `src/db/__tests__/migrationRoundTrip.test.ts` line 349. Replace `expectedPds` array + the count assertion:

```ts
    const expectedPds = [
      'pd-notes',
      'pd-checklist',
      'pd-recurs_with_parent',
      'pd-recurrence',
      'pd-cadence',
      'pd-start_datetime',
      'pd-end_datetime',
      'pd-due_datetime',
      'pd-late_threshold_min',
      'pd-early_threshold_min',
      'pd-count_target',
      'pd-tracked_properties',
      'pd-is_adhoc',
      'pd-auto_extension_rule',
      'pd-tracker_color',
      'pd-complete',
      // migration_015 widened pd-tap + pd-actioned_at to include 'regular'.
      'pd-tap',
      'pd-actioned_at',
    ];

    test('seeds 18 regular-kind system pds (incl. mig_015 widening, mig_017 datetime collapse)', () => {
```

Note: count goes 17 → 18 because mig 017 adds `pd-due_datetime` (NEW) while swapping start_date→start_datetime + end_date→end_datetime (net +1).

- [ ] **Step 2: Run — expect RED**

Run: `npx jest src/db/__tests__/migrationRoundTrip.test.ts -t "seeds 18"`
Expected: FAIL — DB still has 17 pds w/ old names.

### Task 1.3: Update behaviorConfigCache.ts PD_TO_BEHAVIOR_KEY (RED first)

**Files:**
- Modify: `src/db/behaviorConfigCache.ts:13-32`

- [ ] **Step 1: Edit the mapping**

Find at `src/db/behaviorConfigCache.ts` lines 13-32. Replace `PD_TO_BEHAVIOR_KEY`:

```ts
const PD_TO_BEHAVIOR_KEY: Record<string, { behavior: string; key: string }> = {
  // scheduled
  'pd-recurrence':     { behavior: 'scheduled', key: 'recurrence' },
  'pd-cadence':        { behavior: 'scheduled', key: 'cadence' },
  'pd-start_datetime': { behavior: 'scheduled', key: 'start_datetime' },
  'pd-end_datetime':   { behavior: 'scheduled', key: 'end_datetime' },
  // completable (deadline lives on completable per dec-0024 Xb — To-Do entry)
  'pd-due_datetime':   { behavior: 'completable', key: 'due_datetime' },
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
  // date-bounded — start_datetime / end_datetime may also surface as date-bounded
  // keys; resolved by which behavior is present on items.behaviors[]. See
  // resolution rule above.
};
```

(Conceptually unchanged besides pd name swaps + new `pd-due_datetime` → `completable.due_datetime` mapping.)

- [ ] **Step 2: Run tsc — expect RED**

Run: `npx tsc --noEmit`
Expected: zero new errors from cache file (it's just strings); writePath.test.ts already RED from Task 1.1; migrationRoundTrip RED from Task 1.2.

### Task 1.4: Write mig 017 — pd taxonomy collapse (GREEN)

**Files:**
- Create: `migrations/sqlite/migration_017_pd_datetime_collapse.sql`

- [ ] **Step 1: Write the migration**

Per ADR 0019 Amendment + dec-0014 amendment locked 2026-05-19 in `M1-S6.13-prep.md` Step 3+3.5 locks. Pre-launch — no user data exists, but `behavior_types` JSON cells from migs 002/006 reference old pd names. Migration:

```sql
-- M1-S6.13 Xb Scheduling: pd-*_date taxonomy collapse to pd-*_datetime (json_object shape).
--
-- Per ADR 0019 (RuleObj.slots Slot[] amendment 2026-05-19) + dec-0014 amendment
-- 2026-05-19. value shape across all 3 datetime pds: {at: ISO 8601, token?: string}.
--
-- Pre-launch sprint: no production data yet, but mig 002/006/008 seeded
-- pd-start_date + pd-end_date + behavior_types JSON references. This mig
-- reshapes forward (CR5 append-only) — old migrations re-run identically on
-- fresh DBs, this one corrects state.
--
-- Backfill rules for any existing data (no-op in current schema but spec-correct):
--   action_logs rows w/ property_def_id IN ('pd-start_date','pd-end_date'):
--     - rewrite property_def_id to _datetime sibling
--     - move value_date → value_json as JSON({at: value_date || 'T00:00:00.000Z'})
--     - clear value_date
--   item_properties rows: same transform.

-- 1. Insert the three new json_object pds.
INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-start_datetime', 'start_datetime', 'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z'),
  ('pd-end_datetime',   'end_datetime',   'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z'),
  ('pd-due_datetime',   'due_datetime',   'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z');

-- 2. Backfill action_logs rows (no-op pre-launch but spec-correct).
UPDATE action_logs
   SET property_def_id = 'pd-start_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-start_date';

UPDATE action_logs
   SET property_def_id = 'pd-end_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-end_date';

-- 3. Backfill item_properties rows.
UPDATE item_properties
   SET property_def_id = 'pd-start_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-start_date';

UPDATE item_properties
   SET property_def_id = 'pd-end_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-end_date';

-- 4. Rewrite behavior_types.optional_properties + required_properties JSON cells.
--    These are JSON-arrays-stored-as-TEXT. SQLite REPLACE() on the TEXT cell
--    works because pd names are unique substrings within the array literals.
UPDATE behavior_types
   SET optional_properties = REPLACE(optional_properties, 'pd-start_date', 'pd-start_datetime');
UPDATE behavior_types
   SET optional_properties = REPLACE(optional_properties, 'pd-end_date',   'pd-end_datetime');
UPDATE behavior_types
   SET required_properties = REPLACE(required_properties, 'pd-start_date', 'pd-start_datetime');
UPDATE behavior_types
   SET required_properties = REPLACE(required_properties, 'pd-end_date',   'pd-end_datetime');

-- 5. Drop the old date pds. Order matters: FK from action_logs/item_properties
--    to property_defs cascades to NULL by default per init schema; but we've
--    rewritten those FKs above. Safe to delete.
DELETE FROM property_defs WHERE id IN ('pd-start_date', 'pd-end_date');
```

- [ ] **Step 2: Add to migrate.ts runner (if registry-based)**

Inspect `src/db/migrate.ts` — most projects use filename glob or explicit array. If explicit array, append `migration_017_pd_datetime_collapse.sql`. If glob, no edit needed.

Run: `npx tsc --noEmit` after edit.
Expected: clean.

- [ ] **Step 3: Run migrationRoundTrip — expect GREEN**

Run: `npx jest src/db/__tests__/migrationRoundTrip.test.ts -t "seeds 18"`
Expected: PASS — 18 regular-kind pds including new datetimes.

- [ ] **Step 4: Run writePath round-trip — expect GREEN**

Run: `npx jest src/db/__tests__/writePath.test.ts -t "round-trip"`
Expected: PASS — `pd-start_datetime` row inserts as json_object, reads back as `{at: '2026-06-01T00:00:00.000Z'}`.

- [ ] **Step 5: Run full DB test suite**

Run: `npx jest src/db`
Expected: all green. If any test mentions `pd-start_date` or `pd-end_date` and fails, swap names and re-run.

- [ ] **Step 6: Commit**

```bash
git add migrations/sqlite/migration_017_pd_datetime_collapse.sql src/db/migrate.ts src/db/behaviorConfigCache.ts src/db/__tests__/writePath.test.ts src/db/__tests__/migrationRoundTrip.test.ts
git commit -m "S6.13: migration 017 collapses pd-*_date → pd-*_datetime (json_object {at, token?})

Per ADR 0019 amendment + dec-0014 amendment locked 2026-05-19. Drops
pd-start_date + pd-end_date (date type); inserts pd-start_datetime +
pd-end_datetime + pd-due_datetime (json_object). Backfills action_logs +
item_properties FKs + value cells. Rewrites behavior_types JSON arrays via
SQLite REPLACE(). Updates behaviorConfigCache mapping + 2 failing tests."
```

### Task 1.5: Update MIGRATION_NOTES.md w/ Phase 1 receipts

**Files:**
- Modify: `MIGRATION_NOTES.md`

- [ ] **Step 1: Mark Phase 1 refs migrated**

Append at bottom:

```markdown
---

## Phase 1 receipts (2026-05-19)

- ✅ migrations/sqlite/migration_006_behaviors_reshape.sql:29,46 — REPLACE() in mig 017 step 4 rewrites optional_properties + required_properties JSON in-place
- ✅ migrations/sqlite/migration_008_seed_pd_regular.sql:29,30 — DELETE in mig 017 step 5; new rows inserted step 1
- ✅ src/db/behaviorConfigCache.ts:17,18 — mapping swapped
- ✅ src/db/__tests__/migrationRoundTrip.test.ts:356,357 — expectedPds swapped, count 17→18
- ✅ src/db/__tests__/writePath.test.ts:84,97 — pd-start_date → pd-start_datetime, value_date → value_json shape
```

- [ ] **Step 2: Commit**

```bash
git add MIGRATION_NOTES.md
git commit -m "S6.13: migration audit ledger — Phase 1 receipts"
```

---

## Phase 2 — Types + pure helpers

### Task 2.1: Add Slot discriminated union to types.ts

**Files:**
- Modify: `src/types.ts`

- [ ] **Step 1: Locate insertion point**

Open `src/types.ts`. Find the type block adjacent to `RecordActionInput` / `RecordActionResult` (or whatever section holds derivation-related shapes).

- [ ] **Step 2: Add Slot + RuleObj types**

Add the following types. If `RuleObj` already exists in types.ts (it may from prior sprints), AMEND it rather than duplicating.

```ts
// Slot grammar per ADR 0019 amendment 2026-05-19.
// `specific` = HH:MM time of day; `anytime` = no specific slot, no reminders.
// `reminder_offset_min` is M1-S8 territory (pd-alert_offset); Xb renders the
// chip but does not persist offset.
export type Slot =
  | { kind: 'specific'; hhmm: string; reminder_offset_min?: number }
  | { kind: 'anytime' };

// RuleObj fragment grammar per dec-0019 amendment 2026-05-16 + 2026-05-19.
// Each fragment has a stable uuid id; slots[] amends string[] to Slot[].
export interface RuleObj {
  id: string;                          // uuid; persisted inside value_json
  freq: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval?: number;                   // default 1
  byday?: string[];                    // weekly + monthly DoW (e.g. ['MO', '2FR', '-1FR'])
  bymonthday?: number[];               // monthly DoM (1..31; -1 = last day)
  until?: string | null;               // ISO date (Ends on date)
  count?: number | null;               // Ends after N
  slots: Slot[];                       // Time-of-day list; empty array = no specific time
}

// Datetime value shape across pd-start_datetime / pd-end_datetime / pd-due_datetime.
// `at` = ISO 8601 UTC. `token` = optional quick-pick provenance ('tonight',
// 'today', 'in15', etc.); display layer may re-resolve when relative.
export interface DatetimeValue {
  at: string;
  token?: string;
}
```

- [ ] **Step 3: tsc**

Run: `npx tsc --noEmit`
Expected: clean (unused imports OK; consumers land in later tasks).

- [ ] **Step 4: Commit**

```bash
git add src/types.ts
git commit -m "S6.13: add Slot discriminated union + RuleObj.slots Slot[] + DatetimeValue

Per ADR 0019 amendment 2026-05-19 (Slot grammar) + dec-0014 amendment
2026-05-19 (json_object datetime shape)."
```

### Task 2.2: timeBuckets.ts pure helper + test (TDD)

**Files:**
- Create: `src/lib/timeBuckets.ts`
- Create: `src/lib/__tests__/timeBuckets.test.ts`

- [ ] **Step 1: Write the failing test**

Per `docs/design/project/routine-slots.jsx:320-327` bucket function — 5 night/morning/afternoon/evening/night bands.

```ts
// src/lib/__tests__/timeBuckets.test.ts
import { hhmmToBucket } from '../timeBuckets';

describe('hhmmToBucket', () => {
  test('night band: < 05:00', () => {
    expect(hhmmToBucket('00:00')).toBe('night');
    expect(hhmmToBucket('04:59')).toBe('night');
  });
  test('morning: 05:00..11:59', () => {
    expect(hhmmToBucket('05:00')).toBe('morning');
    expect(hhmmToBucket('11:59')).toBe('morning');
  });
  test('afternoon: 12:00..16:59', () => {
    expect(hhmmToBucket('12:00')).toBe('afternoon');
    expect(hhmmToBucket('16:59')).toBe('afternoon');
  });
  test('evening: 17:00..20:59', () => {
    expect(hhmmToBucket('17:00')).toBe('evening');
    expect(hhmmToBucket('20:59')).toBe('evening');
  });
  test('night band: >= 21:00', () => {
    expect(hhmmToBucket('21:00')).toBe('night');
    expect(hhmmToBucket('23:59')).toBe('night');
  });
});
```

- [ ] **Step 2: Run — expect RED**

Run: `npx jest src/lib/__tests__/timeBuckets.test.ts`
Expected: FAIL `Cannot find module '../timeBuckets'`.

- [ ] **Step 3: Write the implementation**

```ts
// src/lib/timeBuckets.ts
// Pure render-time helper: HH:MM string → bucket label.
// Bucket is DERIVED, not stored — scheduler reads HH:MM clean per
// docs/design/project/time-picker.jsx ModelCard handoff.

export type Bucket = 'night' | 'morning' | 'afternoon' | 'evening';

export function hhmmToBucket(hhmm: string): Bucket {
  const h = parseInt(hhmm.slice(0, 2), 10);
  if (h < 5) return 'night';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  if (h < 21) return 'evening';
  return 'night';
}
```

- [ ] **Step 4: Run — expect GREEN**

Run: `npx jest src/lib/__tests__/timeBuckets.test.ts`
Expected: 5/5 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/timeBuckets.ts src/lib/__tests__/timeBuckets.test.ts
git commit -m "S6.13: hhmmToBucket pure helper + tests (CR9)"
```

### Task 2.3: quickPickResolve.ts pure helper + test (TDD)

**Files:**
- Create: `src/lib/quickPickResolve.ts`
- Create: `src/lib/__tests__/quickPickResolve.test.ts`

- [ ] **Step 1: Write the failing test**

Tokens come from `CreateItem.tsx` `REMINDER_QUICK` + `DEADLINE_QUICK` arrays (already present). Resolver runs at save-time so `now` is injected for determinism.

```ts
// src/lib/__tests__/quickPickResolve.test.ts
import { quickPickResolve, type QuickPickToken } from '../quickPickResolve';

describe('quickPickResolve', () => {
  const now = new Date('2026-05-19T14:00:00.000Z'); // Tue 2026-05-19 14:00 UTC

  test('in15 = now + 15 min', () => {
    expect(quickPickResolve('in15', now)).toBe('2026-05-19T14:15:00.000Z');
  });
  test('in1h = now + 1 hour', () => {
    expect(quickPickResolve('in1h', now)).toBe('2026-05-19T15:00:00.000Z');
  });
  test('tonight = today 20:00 local UTC', () => {
    expect(quickPickResolve('tonight', now)).toBe('2026-05-19T20:00:00.000Z');
  });
  test('tomorrow = +1 day 09:00 UTC', () => {
    expect(quickPickResolve('tomorrow', now)).toBe('2026-05-20T09:00:00.000Z');
  });
  test('today = today 23:59 UTC (end-of-day deadline)', () => {
    expect(quickPickResolve('today', now)).toBe('2026-05-19T23:59:00.000Z');
  });
  test('this-week = Sunday 23:59 (Tue → next Sun)', () => {
    // 2026-05-19 is Tue; next Sun = 2026-05-24
    expect(quickPickResolve('this-week', now)).toBe('2026-05-24T23:59:00.000Z');
  });
});
```

- [ ] **Step 2: Run — expect RED**

Run: `npx jest src/lib/__tests__/quickPickResolve.test.ts`
Expected: FAIL — module missing.

- [ ] **Step 3: Write the implementation**

```ts
// src/lib/quickPickResolve.ts
// Pure save-time resolver: token → ISO 8601 UTC.
// `now` is injectable for test determinism. Production callers pass `new Date()`.
// Tokens come from CreateItem REMINDER_QUICK + DEADLINE_QUICK arrays.

export type QuickPickToken =
  | 'in15'
  | 'in1h'
  | 'tonight'
  | 'tomorrow'
  | 'today'
  | 'this-week';

export function quickPickResolve(token: QuickPickToken, now: Date): string {
  const t = now.getTime();
  switch (token) {
    case 'in15':
      return new Date(t + 15 * 60_000).toISOString();
    case 'in1h':
      return new Date(t + 60 * 60_000).toISOString();
    case 'tonight':
      return atTimeUTC(now, 20, 0, 0);
    case 'tomorrow':
      return atTimeUTC(addDays(now, 1), 9, 0, 0);
    case 'today':
      return atTimeUTC(now, 23, 59, 0);
    case 'this-week': {
      // 0 = Sunday, 6 = Saturday. Find next Sunday.
      const dow = now.getUTCDay();
      const daysUntilSun = (7 - dow) % 7 || 7;
      return atTimeUTC(addDays(now, daysUntilSun), 23, 59, 0);
    }
  }
}

function atTimeUTC(d: Date, h: number, m: number, s: number): string {
  return new Date(Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    h, m, s, 0
  )).toISOString();
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}
```

- [ ] **Step 4: Run — expect GREEN**

Run: `npx jest src/lib/__tests__/quickPickResolve.test.ts`
Expected: 6/6 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/quickPickResolve.ts src/lib/__tests__/quickPickResolve.test.ts
git commit -m "S6.13: quickPickResolve pure helper + tests (CR9)

Tokens: in15 · in1h · tonight · tomorrow · today · this-week. Save-time
resolution with injectable `now` for deterministic tests."
```

### Task 2.4: recurrenceBuild.ts pure helper + test (TDD)

**Files:**
- Create: `src/lib/recurrenceBuild.ts`
- Create: `src/lib/__tests__/recurrenceBuild.test.ts`

- [ ] **Step 1: Write the failing test**

Builder takes form-state shape (kind + sub-picker selections + slots[]) and returns `RuleObj[]` to write to `pd-recurrence`. Trivial daily writes single-element array.

```ts
// src/lib/__tests__/recurrenceBuild.test.ts
import { recurrenceBuild, type RecurrenceForm } from '../recurrenceBuild';

describe('recurrenceBuild', () => {
  // Stub uuid generator for deterministic test output.
  const stubId = (): string => 'rule-stub';

  test('daily w/ one specific slot', () => {
    const form: RecurrenceForm = {
      kind: 'daily',
      slots: [{ kind: 'specific', hhmm: '07:00' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [{ kind: 'specific', hhmm: '07:00' }] },
    ]);
  });

  test('daily 3x w/ multi-slot', () => {
    const form: RecurrenceForm = {
      kind: 'daily',
      slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ]},
    ]);
  });

  test('weekly w/ byday', () => {
    const form: RecurrenceForm = {
      kind: 'weekly',
      byday: ['MO', 'WE', 'FR'],
      slots: [{ kind: 'specific', hhmm: '06:30' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'weekly', interval: 1, byday: ['MO', 'WE', 'FR'], slots: [{ kind: 'specific', hhmm: '06:30' }] },
    ]);
  });

  test('monthly DoM', () => {
    const form: RecurrenceForm = {
      kind: 'monthly',
      bymonthday: [15],
      slots: [{ kind: 'anytime' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'monthly', interval: 1, bymonthday: [15], slots: [{ kind: 'anytime' }] },
    ]);
  });

  test('monthly DoW (2nd Friday)', () => {
    const form: RecurrenceForm = {
      kind: 'monthly',
      byday: ['2FR'],
      slots: [{ kind: 'specific', hhmm: '10:00' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'monthly', interval: 1, byday: ['2FR'], slots: [{ kind: 'specific', hhmm: '10:00' }] },
    ]);
  });

  test('custom every-3-weeks w/ ends-after', () => {
    const form: RecurrenceForm = {
      kind: 'custom',
      interval: 3,
      period: 'weeks',
      byday: ['MO', 'TH'],
      slots: [{ kind: 'specific', hhmm: '09:00' }],
      ends: { kind: 'after', count: 10 },
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'custom', interval: 3, byday: ['MO', 'TH'], slots: [{ kind: 'specific', hhmm: '09:00' }], count: 10 },
    ]);
  });

  test('empty slots allowed (no specific time)', () => {
    const form: RecurrenceForm = { kind: 'daily', slots: [] };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [] },
    ]);
  });
});
```

- [ ] **Step 2: Run — expect RED**

Run: `npx jest src/lib/__tests__/recurrenceBuild.test.ts`
Expected: FAIL — module missing.

- [ ] **Step 3: Write the implementation**

```ts
// src/lib/recurrenceBuild.ts
// Pure form-state → RuleObj[] builder. One fragment per build call (M1 scope;
// stacked-rules UI not in Xb — Multi-rule design lives in S7+ if dogfood demands).
//
// Per ADR 0019 amendment 2026-05-16 (Rule[]) + 2026-05-19 (Slot[]).

import type { RuleObj, Slot } from '../types';

export interface RecurrenceForm {
  kind: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval?: number;        // custom only; default 1
  period?: 'days' | 'weeks' | 'months' | 'years'; // custom only
  byday?: string[];         // weekly + monthly DoW + custom
  bymonthday?: number[];    // monthly DoM only
  slots: Slot[];
  ends?: { kind: 'never' } | { kind: 'on'; date: string } | { kind: 'after'; count: number };
}

export function recurrenceBuild(form: RecurrenceForm, makeId: () => string): RuleObj[] {
  const id = makeId();
  const freq: RuleObj['freq'] = form.kind;
  const interval = form.interval ?? 1;
  const rule: RuleObj = { id, freq, interval, slots: form.slots };
  if (form.byday !== undefined) rule.byday = form.byday;
  if (form.bymonthday !== undefined) rule.bymonthday = form.bymonthday;
  if (form.ends?.kind === 'on') rule.until = form.ends.date;
  if (form.ends?.kind === 'after') rule.count = form.ends.count;
  return [rule];
}
```

- [ ] **Step 4: Run — expect GREEN**

Run: `npx jest src/lib/__tests__/recurrenceBuild.test.ts`
Expected: 7/7 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/recurrenceBuild.ts src/lib/__tests__/recurrenceBuild.test.ts
git commit -m "S6.13: recurrenceBuild pure helper + tests (CR9)

Form-state → RuleObj[] for pd-recurrence value_json. Single-rule per call;
stacked-rule UI deferred. Daily/weekly/monthly/custom cases + ends Never/On/After."
```

---

## Phase 3 — Derivation consumer (generateOccurrences)

### Task 3.1: Update generateOccurrences for Slot[] (TDD)

**Files:**
- Modify: `src/derivations/lib/generateOccurrences.ts`
- Modify: `src/derivations/__tests__/lib/generateOccurrences.test.ts`

- [ ] **Step 1: Read existing tests**

Open `src/derivations/__tests__/lib/generateOccurrences.test.ts`. Note current signature: `generateOccurrences(rules: RuleFragment[], slots: string[], range)`.

- [ ] **Step 2: Rewrite tests for new signature (RED)**

Slots move INSIDE RuleFragment per ADR 0019 amendment 2026-05-19. Replace existing test file content:

```ts
// src/derivations/__tests__/lib/generateOccurrences.test.ts
import { generateOccurrences, type RuleFragment } from '../../lib/generateOccurrences';

describe('generateOccurrences', () => {
  test('empty rules → empty output', () => {
    expect(generateOccurrences([], { start: '2026-05-19', end: '2026-05-21' })).toEqual([]);
  });

  test('daily rule w/ one specific slot, 3-day range → 3 occurrences', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '08:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-21' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-20T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-21T08:00:00.000Z' },
    ]);
  });

  test('daily rule w/ 3 specific slots → 3 per date', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ]},
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T14:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T20:00:00.000Z' },
    ]);
  });

  test('anytime slot → NOT emitted (no timed occurrence)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'anytime' }] },
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-21' })).toEqual([]);
  });

  test('mixed specific + anytime → only specific emitted', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [
        { kind: 'specific', hhmm: '07:00' },
        { kind: 'anytime' },
      ]},
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' })).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
    ]);
  });

  test('weekly rule emits every 7 days', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'weekly', slots: [{ kind: 'specific', hhmm: '09:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-06-02' });
    expect(result.map(r => r.original_slot)).toEqual([
      '2026-05-19T09:00:00.000Z',
      '2026-05-26T09:00:00.000Z',
      '2026-06-02T09:00:00.000Z',
    ]);
  });

  test('monthly + custom freq skipped (S6.8 Q1 lock — monthly deferred)', () => {
    const rules: RuleFragment[] = [
      { id: 'r-m', freq: 'monthly', slots: [{ kind: 'specific', hhmm: '10:00' }] },
      { id: 'r-c', freq: 'custom',  slots: [{ kind: 'specific', hhmm: '10:00' }] },
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-07-19' })).toEqual([]);
  });

  test('multi-rule overlap allowed (vitamin dual-dose case)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] },
      { id: 'r2', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
      { rule_id: 'r2', original_slot: '2026-05-19T07:00:00.000Z' },
    ]);
  });
});
```

- [ ] **Step 3: Run — expect RED**

Run: `npx jest src/derivations/__tests__/lib/generateOccurrences.test.ts`
Expected: FAIL — current sig takes 3rd `slots` arg; tests pass 2 args.

- [ ] **Step 4: Rewrite generateOccurrences.ts**

```ts
// src/derivations/lib/generateOccurrences.ts
// Pure slot-list generator for recurring item rules.
// S6.8 scope: daily + weekly only. monthly + custom deferred (NS-2 — daily +
// weekly cover all M1 dogfood patterns per dec-0017 scheduled scope).
//
// Per ADR 0019 amendments:
//   - 2026-05-16: pd-recurrence = Rule[] (array of fragments); each fragment
//     carries stable uuid id inside value_json.
//   - 2026-05-19: RuleObj.slots = Slot[] discriminated union. `anytime` slots
//     are NOT emitted (no scheduled time). `specific` slots emit one row each.

import type { Slot } from '../../types';

export interface RuleFragment {
  id: string;
  freq: 'daily' | 'weekly' | 'monthly' | 'custom';
  slots: Slot[];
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
  range: DateRange
): OccurrenceSlot[] {
  if (rules.length === 0) return [];
  const out: OccurrenceSlot[] = [];

  for (const rule of rules) {
    if (rule.freq !== 'daily' && rule.freq !== 'weekly') continue;
    const specificSlots = rule.slots.filter(
      (s): s is Extract<Slot, { kind: 'specific' }> => s.kind === 'specific'
    );
    if (specificSlots.length === 0) continue;

    const dates = enumerateDates(range, rule.freq);
    for (const date of dates) {
      for (const slot of specificSlots) {
        out.push({
          rule_id: rule.id,
          original_slot: `${date}T${slot.hhmm}:00.000Z`,
        });
      }
    }
  }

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

- [ ] **Step 5: Run — expect GREEN**

Run: `npx jest src/derivations/__tests__/lib/generateOccurrences.test.ts`
Expected: 8/8 PASS.

### Task 3.2: Update effectiveOccurrences.ts call site

**Files:**
- Modify: `src/derivations/effectiveOccurrences.ts:36-48`

- [ ] **Step 1: Edit call site**

Slots no longer come from `behavior_config.scheduled.slots` — they live inside `RuleFragment.slots`. Replace the rules-load block:

```ts
    const recurrenceRow = await ctx.db.getFirstAsync<{ value_json: string }>(
      `SELECT value_json FROM item_properties
        WHERE item_id = ? AND property_def_id = 'pd-recurrence'`,
      item.id
    );
    if (!recurrenceRow) return [];

    const rules = JSON.parse(recurrenceRow.value_json) as RuleFragment[];
    const ruleSlots = generateOccurrences(rules, range);
    if (ruleSlots.length === 0) return [];
```

Drop the `const sched = …` + `const slots = …` block (no longer needed; slots live in rules).

- [ ] **Step 2: tsc + run derivation suite**

Run: `npx tsc --noEmit && npx jest src/derivations`
Expected: clean tsc; all derivation tests green. If `effectiveOccurrences.test.ts` fails, the fixtures need updating — adjust the test rules to include `slots: [{kind:'specific', hhmm:'08:00'}]` per fragment instead of supplying `behavior_config.scheduled.slots`.

- [ ] **Step 3: Commit**

```bash
git add src/derivations/lib/generateOccurrences.ts src/derivations/__tests__/lib/generateOccurrences.test.ts src/derivations/effectiveOccurrences.ts src/derivations/__tests__/effectiveOccurrences.test.ts
git commit -m "S6.13: generateOccurrences accepts Slot[] inside RuleFragment

Slots move from behavior_config.scheduled.slots into RuleFragment.slots per
ADR 0019 amendment 2026-05-19. Filter to kind='specific' before emit; anytime
slots not scheduled. effectiveOccurrences reads from rules array directly."
```

---

## Phase 4 — UI components (5 new)

### Task 4.1: SlotEditorSheet — port routine-slots.jsx SlotEditorSheet

**Files:**
- Create: `src/components/forms/SlotEditorSheet.tsx`

Port target: `docs/design/project/routine-slots.jsx:493-589` `SlotEditorSheet` function. Reuses existing primitives (`Chip`, `ChipRow`) + tokens from `src/theme/tokens.ts`. Uses RN `Modal` for sheet overlay (parity w/ `PickerSheet`).

- [ ] **Step 1: Skim existing sheet patterns**

Read `src/components/picker/PickerSheet.tsx` to match `Modal` + sheet-overlay convention used elsewhere in the app.

- [ ] **Step 2: Write the component**

```tsx
// src/components/forms/SlotEditorSheet.tsx
// Bottom-sheet for picking a Routine slot. Port of HybridSheet successor
// from docs/design/project/routine-slots.jsx:493 — bucket chips seed HH:MM,
// ±5min nudge buttons refine, 'Save as Anytime' radio at bottom is the
// explicit escape per Anytime C lock.
//
// reminder_offset_min chip-row renders but does NOT persist (M1-S8 territory).

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Chip } from './Chip';
import { ChipRow } from './ChipRow';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../../theme/tokens';
import { hhmmToBucket, type Bucket } from '../../lib/timeBuckets';
import type { Slot } from '../../types';

interface Props {
  visible: boolean;
  initial?: Slot;
  hue?: 'teal' | 'plum' | 'amber';
  onSave: (slot: Slot) => void;
  onCancel: () => void;
}

const BUCKET_SEEDS: Record<Bucket, string> = {
  morning:   '07:00',
  afternoon: '14:00',
  evening:   '19:30',
  night:     '22:00',
};

const BUCKETS: Bucket[] = ['morning', 'afternoon', 'evening', 'night'];
const REMINDER_OFFSETS = [
  { value: 'at',    label: 'At time' },
  { value: '-5',    label: '−5 min' },
  { value: '-15',   label: '−15 min' },
  { value: 'off',   label: 'Off' },
] as const;

export function SlotEditorSheet({ visible, initial, hue = 'teal', onSave, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const initialKind = initial?.kind ?? 'specific';
  const initialHhmm = initial?.kind === 'specific' ? initial.hhmm : '07:00';
  const [kind, setKind] = useState<'specific' | 'anytime'>(initialKind);
  const [hhmm, setHhmm] = useState(initialHhmm);
  const [reminderOffset, setReminderOffset] = useState<string>('at');

  const bucket = hhmmToBucket(hhmm);

  function selectBucket(b: Bucket) {
    setKind('specific');
    setHhmm(BUCKET_SEEDS[b]);
  }

  function nudge(delta: number) {
    const [h, m] = hhmm.split(':').map(Number);
    const totalMin = (h * 60 + m + delta + 24 * 60) % (24 * 60);
    const nh = String(Math.floor(totalMin / 60)).padStart(2, '0');
    const nm = String(totalMin % 60).padStart(2, '0');
    setHhmm(`${nh}:${nm}`);
  }

  function handleSave() {
    if (kind === 'anytime') {
      onSave({ kind: 'anytime' });
    } else {
      onSave({ kind: 'specific', hhmm });
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: T.surface, borderTopColor: T[hue] }]}>
          <View style={styles.grabber}>
            <View style={[styles.grabberBar, { backgroundColor: T.borderStrong }]} />
          </View>
          <View style={styles.headerRow}>
            <Text style={[typeStyles.h2, { color: T.fg, fontSize: 17 }]}>Add slot</Text>
            <Text style={[typeStyles.caption, { color: T.fgSubtle, marginLeft: spacing[2] }]}>bucket → time</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onCancel} accessibilityRole="button">
              <Text style={{ color: T.fgSubtle, fontSize: 20 }}>×</Text>
            </Pressable>
          </View>

          {/* Bucket chips */}
          <Text style={[typeStyles.micro, styles.label, { color: T.fgSubtle }]}>PICK A BUCKET</Text>
          <ChipRow>
            {BUCKETS.map(b => (
              <Chip key={b} on={kind === 'specific' && bucket === b} hue={hue} onPress={() => selectBucket(b)}>
                {b[0].toUpperCase() + b.slice(1)}
              </Chip>
            ))}
          </ChipRow>

          {/* Time preview + nudges */}
          {kind === 'specific' && (
            <View style={[styles.timeCard, { backgroundColor: T[`${hue}Soft`] ?? T.surface, borderColor: (T[hue] ?? T.border) + '33' }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fontFamily.mono, fontSize: 36, color: T[hue] ?? T.fg, fontWeight: '600' }}>{hhmm}</Text>
                <Text style={[typeStyles.caption, { color: T.fgSubtle, fontSize: 11, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.4 }]}>{bucket}</Text>
              </View>
              <View style={styles.nudgeCol}>
                <Pressable onPress={() => nudge(-5)} style={[styles.nudgeBtn, { backgroundColor: T.surface, borderColor: T.border }]}>
                  <Text style={{ color: T.fgSubtle, fontWeight: '600' }}>−5</Text>
                </Pressable>
                <Pressable onPress={() => nudge(+5)} style={[styles.nudgeBtn, { backgroundColor: T.surface, borderColor: T.border }]}>
                  <Text style={{ color: T.fgSubtle, fontWeight: '600' }}>+5</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Reminder offset (M1-S8 stub — not persisted) */}
          {kind === 'specific' && (
            <>
              <Text style={[typeStyles.micro, styles.label, { color: T.fgSubtle }]}>REMIND ME</Text>
              <ChipRow>
                {REMINDER_OFFSETS.map(r => (
                  <Chip key={r.value} on={reminderOffset === r.value} hue={hue} onPress={() => setReminderOffset(r.value)}>
                    {r.label}
                  </Chip>
                ))}
              </ChipRow>
            </>
          )}

          {/* Anytime escape */}
          <Pressable onPress={() => setKind('anytime')} style={[styles.anytimeRow, { borderTopColor: T.divider }]}>
            <View style={[styles.radio, { borderColor: kind === 'anytime' ? T[hue] : T.fgFaint, backgroundColor: kind === 'anytime' ? T[hue] : 'transparent' }]} />
            <Text style={[typeStyles.body, { fontSize: 13, color: T.fgMuted }]}>
              <Text style={{ color: T.fg, fontWeight: '600' }}>Save as Anytime</Text>
              <Text style={{ color: T.fgSubtle }}> · no specific time, no reminders</Text>
            </Text>
          </Pressable>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: T.divider }]}>
            <Pressable onPress={onCancel} style={[styles.footerBtn, { backgroundColor: T.surface2, borderColor: T.border }]}>
              <Text style={[typeStyles.body, { color: T.fgMuted, fontWeight: '600' }]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={[styles.footerBtn, styles.footerSave, { backgroundColor: T[hue] }]}>
              <Text style={[typeStyles.body, { color: '#fff', fontWeight: '600' }]}>{kind === 'anytime' ? 'Save Anytime' : 'Add slot'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingBottom: spacing[4], borderTopWidth: 2 },
  grabber: { alignItems: 'center', paddingTop: spacing[2] },
  grabberBar: { width: 36, height: 4, borderRadius: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: spacing[4], paddingTop: spacing[3] },
  label: { marginTop: spacing[3], marginHorizontal: spacing[4], marginBottom: spacing[2], letterSpacing: 0.6 },
  timeCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[3], marginHorizontal: spacing[4], marginTop: spacing[2], borderRadius: radius.md, borderWidth: 1 },
  nudgeCol: { flexDirection: 'column', gap: spacing[1] },
  nudgeBtn: { width: 36, height: 28, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  anytimeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], padding: spacing[3], marginTop: spacing[3], borderTopWidth: 1 },
  radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  footer: { flexDirection: 'row', gap: spacing[2], padding: spacing[3], borderTopWidth: 1 },
  footerBtn: { flex: 1, paddingVertical: spacing[3], borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  footerSave: { flex: 2 },
});
```

- [ ] **Step 3: tsc**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 4: Commit**

```bash
git add src/components/forms/SlotEditorSheet.tsx
git commit -m "S6.13: SlotEditorSheet — bucket chips seed HH:MM + nudges + anytime escape

Port of routine-slots.jsx SlotEditorSheet (HybridSheet successor). Bucket
chips set the seed HH:MM; ±5 nudges refine; Save-as-Anytime radio is the
Anytime C escape per CQ-B lock. Reminder-offset chip-row is M1-S8 stub
(rendered, not persisted)."
```

### Task 4.2: DateTimePickerSheet — native-picker wrapper

**Files:**
- Create: `src/components/forms/DateTimePickerSheet.tsx`

- [ ] **Step 1: Write the wrapper**

`@react-native-community/datetimepicker` opens a native Android modal directly — no sheet chrome needed. Wrapper exposes a `mode='datetime'` modal that returns ISO.

```tsx
// src/components/forms/DateTimePickerSheet.tsx
// Wrapper around @react-native-community/datetimepicker. Android shows the
// native modal in a 2-step flow (date then time) when mode='date' / 'time'.
// For mode='datetime' we open them sequentially to keep the native chrome.

import { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';

interface Props {
  visible: boolean;
  initial?: Date;
  mode?: 'datetime' | 'date' | 'time';
  onConfirm: (iso: string) => void;
  onCancel: () => void;
}

export function DateTimePickerSheet({ visible, initial, mode = 'datetime', onConfirm, onCancel }: Props) {
  const [stage, setStage] = useState<'date' | 'time'>(mode === 'time' ? 'time' : 'date');
  const [pickedDate, setPickedDate] = useState<Date>(initial ?? new Date());

  if (!visible) return null;

  if (mode === 'date') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="date"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          onConfirm(selected.toISOString());
        }}
      />
    );
  }

  if (mode === 'time') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="time"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          onConfirm(selected.toISOString());
        }}
      />
    );
  }

  // datetime: date stage → time stage
  if (stage === 'date') {
    return (
      <DateTimePicker
        value={pickedDate}
        mode="date"
        onChange={(event, selected) => {
          if (event.type === 'dismissed' || !selected) {
            onCancel();
            return;
          }
          setPickedDate(selected);
          setStage('time');
        }}
      />
    );
  }

  return (
    <DateTimePicker
      value={pickedDate}
      mode="time"
      onChange={(event, selected) => {
        if (event.type === 'dismissed' || !selected) {
          onCancel();
          return;
        }
        // Combine pickedDate (date portion) + selected (time portion).
        const combined = new Date(pickedDate);
        combined.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
        onConfirm(combined.toISOString());
        setStage('date'); // reset for next open
      }}
    />
  );
}
```

- [ ] **Step 2: tsc**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/DateTimePickerSheet.tsx
git commit -m "S6.13: DateTimePickerSheet — native-picker wrapper

Wraps @react-native-community/datetimepicker. Android datetime mode runs
date stage then time stage sequentially (native modal each time). Date-only
and time-only modes pass through directly. onConfirm returns ISO 8601 string."
```

### Task 4.3: WeeklySubPicker — preset + per-day chips

**Files:**
- Create: `src/components/forms/WeeklySubPicker.tsx`

Port target: `docs/design/project/recurrence-screens.jsx:102-144` `WeeklyB`. Preset row writes through to per-day state (preset is derived, not parallel).

- [ ] **Step 1: Write the component**

```tsx
// src/components/forms/WeeklySubPicker.tsx
// Weekly B lock: preset row (Every / Weekdays / Weekends) writes through to
// per-day state. 7-day round chips below allow override. Tinted sub-card
// frames both per docs/design/project/recurrence-helpers.jsx RHSubCard.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Chip } from './Chip';
import { ChipRow } from './ChipRow';
import { colors, radius, spacing, type as typeStyles } from '../../theme/tokens';

interface Props {
  selected: number[]; // 0=Sun..6=Sat
  onChange: (next: number[]) => void;
  hue?: 'teal' | 'plum' | 'amber';
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  for (const x of b) if (!sa.has(x)) return false;
  return true;
}

export function WeeklySubPicker({ selected, onChange, hue = 'teal' }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const isEvery    = sameSet(selected, ALL);
  const isWeekdays = sameSet(selected, WEEKDAYS);
  const isWeekends = sameSet(selected, WEEKENDS);

  function toggleDay(i: number) {
    const next = selected.includes(i) ? selected.filter(d => d !== i) : [...selected, i].sort();
    onChange(next);
  }

  return (
    <View style={[styles.card, { backgroundColor: (T[`${hue}Soft`] ?? T.surface) + '99', borderColor: (T[hue] ?? T.border) + '33' }]}>
      <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginBottom: spacing[2] }]}>QUICK PRESET</Text>
      <ChipRow>
        <Chip on={isEvery}    hue={hue} onPress={() => onChange(ALL)}>     Every day</Chip>
        <Chip on={isWeekdays} hue={hue} onPress={() => onChange(WEEKDAYS)}>Weekdays</Chip>
        <Chip on={isWeekends} hue={hue} onPress={() => onChange(WEEKENDS)}>Weekends</Chip>
      </ChipRow>

      <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginTop: spacing[3], marginBottom: spacing[2] }]}>OR PICK DAYS</Text>
      <View style={styles.dayRow}>
        {DAY_LABELS.map((l, i) => {
          const on = selected.includes(i);
          return (
            <Pressable
              key={i}
              onPress={() => toggleDay(i)}
              style={[styles.dayChip, {
                backgroundColor: on ? T[hue] : T.surface,
                borderColor:     on ? T[hue] : T.border,
              }]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[typeStyles.body, { color: on ? '#fff' : T.fgMuted, fontWeight: '600', fontSize: 13 }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing[2], padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing[1] },
  dayChip: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
```

- [ ] **Step 2: tsc + commit**

```bash
npx tsc --noEmit
git add src/components/forms/WeeklySubPicker.tsx
git commit -m "S6.13: WeeklySubPicker — Weekly B (preset row writes through + 7-day chips)"
```

### Task 4.4: MonthlySubPicker — segmented DoM/DoW

**Files:**
- Create: `src/components/forms/MonthlySubPicker.tsx`

Port target: `docs/design/project/recurrence-screens.jsx:249-322` `MonthlyB`. Segmented control toggles DoM grid vs DoW ord+weekday selectors.

- [ ] **Step 1: Write the component**

```tsx
// src/components/forms/MonthlySubPicker.tsx
// Monthly B lock: segmented DoM/DoW. DoM = grid 1-31 + last-day toggle.
// DoW = ordinal (1st..Last) × weekday (Sun..Sat) — emits byday like '2FR'.
// Per docs/design/project/recurrence-screens.jsx MonthlyB.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../../theme/tokens';

type Mode = 'dom' | 'dow';
const ORDS = ['1st', '2nd', '3rd', '4th', 'Last'] as const;
const DOWS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;
const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Props {
  // DoM: array of (1..31) or [-1] for last-day. DoW: empty.
  bymonthday?: number[];
  // DoW: array of byday strings like '2FR'. DoM: empty.
  byday?: string[];
  onChange: (next: { bymonthday?: number[]; byday?: string[] }) => void;
  hue?: 'teal' | 'plum' | 'amber';
}

export function MonthlySubPicker({ bymonthday, byday, onChange, hue = 'teal' }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const initialMode: Mode = byday && byday.length > 0 ? 'dow' : 'dom';
  const [mode, setMode] = useState<Mode>(initialMode);

  // Parse current DoW selection (single fragment "<ord><DOW>", e.g. '2FR' or '-1FR').
  const parsed = parseDow(byday?.[0]);
  const ord = parsed?.ord ?? 2;
  const dow = parsed?.dow ?? 4;

  const isLastDay = (bymonthday ?? []).includes(-1);

  function toggleDay(d: number) {
    const current = bymonthday ?? [];
    const next = current.includes(d) ? current.filter(x => x !== d) : [...current.filter(x => x !== -1), d];
    onChange({ bymonthday: next });
  }
  function toggleLastDay() {
    onChange({ bymonthday: isLastDay ? [] : [-1] });
  }
  function setDow(o: number, w: number) {
    const ordToken = o === 5 ? '-1' : String(o);
    onChange({ byday: [`${ordToken}${DOWS[w]}`] });
  }

  return (
    <View style={[styles.card, { backgroundColor: (T[`${hue}Soft`] ?? T.surface) + '99', borderColor: (T[hue] ?? T.border) + '33' }]}>
      <View style={[styles.segmented, { backgroundColor: T.surface, borderColor: T.border }]}>
        {(['dom', 'dow'] as const).map(m => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segBtn, mode === m && { backgroundColor: T[hue] }]}
          >
            <Text style={[typeStyles.caption, { color: mode === m ? '#fff' : T.fgMuted, fontWeight: '600', fontSize: 12.5 }]}>
              {m === 'dom' ? 'Day of month' : 'Day of week'}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === 'dom' ? (
        <View style={styles.gridWrap}>
          <View style={styles.grid}>
            {Array.from({ length: 35 }).map((_, i) => {
              const d = i + 1;
              if (d > 31) return <View key={i} style={styles.cellEmpty} />;
              const on = (bymonthday ?? []).includes(d);
              return (
                <Pressable
                  key={i}
                  onPress={() => toggleDay(d)}
                  style={[styles.cell, { backgroundColor: on ? T[hue] : T.surface, borderColor: on ? T[hue] : T.border }]}
                >
                  <Text style={{ fontFamily: fontFamily.mono, fontSize: 13, fontWeight: '600', color: on ? '#fff' : T.fgMuted }}>{d}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={toggleLastDay}
            style={[styles.lastDayRow, { backgroundColor: isLastDay ? (T[`${hue}Soft`] ?? T.surface) : T.surface, borderColor: isLastDay ? T[hue] : T.border }]}
          >
            <View style={[styles.checkbox, { borderColor: isLastDay ? T[hue] : T.borderStrong, backgroundColor: isLastDay ? T[hue] : 'transparent' }]} />
            <Text style={[typeStyles.body, { color: isLastDay ? T[hue] : T.fgMuted, fontSize: 13 }]}>Last day of month</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: spacing[2], marginTop: spacing[2] }}>
          <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6 }]}>ORDINAL</Text>
          <View style={styles.row}>
            {ORDS.map((label, i) => {
              const o = i + 1;
              const on = o === ord;
              return (
                <Pressable key={label} onPress={() => setDow(o, dow)} style={[styles.pillBtn, { backgroundColor: on ? T[hue] : T.surface, borderColor: on ? T[hue] : T.border }]}>
                  <Text style={[typeStyles.caption, { color: on ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginTop: spacing[2] }]}>WEEKDAY</Text>
          <View style={styles.row}>
            {DOW_LABELS.map((label, i) => {
              const on = i === dow;
              return (
                <Pressable key={label} onPress={() => setDow(ord, i)} style={[styles.pillBtn, { backgroundColor: on ? T[hue] : T.surface, borderColor: on ? T[hue] : T.border }]}>
                  <Text style={[typeStyles.caption, { color: on ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

function parseDow(token: string | undefined): { ord: number; dow: number } | null {
  if (!token) return null;
  // Match '<ord><DOW>' where ord is 1-5 or -1, DOW is two letters.
  const m = token.match(/^(-?\d+)([A-Z]{2})$/);
  if (!m) return null;
  const ordNum = Number(m[1]);
  const ord = ordNum === -1 ? 5 : ordNum;
  const dow = DOWS.indexOf(m[2] as typeof DOWS[number]);
  return dow >= 0 ? { ord, dow } : null;
}

const styles = StyleSheet.create({
  card: { marginTop: spacing[2], padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  segmented: { flexDirection: 'row', padding: 2, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing[3] },
  segBtn: { flex: 1, paddingVertical: spacing[2], borderRadius: radius.sm, alignItems: 'center' },
  gridWrap: {},
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  cell: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cellEmpty: { width: 36, height: 36 },
  lastDayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], padding: spacing[2], borderRadius: radius.md, borderWidth: 1, marginTop: spacing[2] },
  checkbox: { width: 14, height: 14, borderRadius: 3, borderWidth: 1.5 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  pillBtn: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.pill, borderWidth: 1 },
});
```

- [ ] **Step 2: tsc + commit**

```bash
npx tsc --noEmit
git add src/components/forms/MonthlySubPicker.tsx
git commit -m "S6.13: MonthlySubPicker — segmented DoM grid / DoW ord+weekday"
```

### Task 4.5: CustomRecurrenceScreen — full-screen escape

**Files:**
- Create: `src/screens/CustomRecurrenceScreen.tsx`

Port target: `docs/design/project/recurrence-screens.jsx:452-522` `CustomEditorScreen`. Header w/ Cancel/Done; preview band; interval+period segmented; sub-picker; Ends radio.

- [ ] **Step 1: Write the screen**

```tsx
// src/screens/CustomRecurrenceScreen.tsx
// Custom recurrence editor — full-screen escape per CQ-A design lock 2026-05-19.
// Sheet overlay rejected (Custom… chip already shouts loudest; sheet would
// double-stack). Owns: interval stepper + period segmented + sub-picker + Ends.
//
// Returns RuleObj[] via onSave; caller writes pd-recurrence.

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { WeeklySubPicker } from '../components/forms/WeeklySubPicker';
import { MonthlySubPicker } from '../components/forms/MonthlySubPicker';
import { Chip } from '../components/forms/Chip';
import { ChipRow } from '../components/forms/ChipRow';
import { FieldLabel } from '../components/forms/FieldLabel';
import { NumRow } from '../components/forms/NumRow';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../theme/tokens';
import { recurrenceBuild, type RecurrenceForm } from '../lib/recurrenceBuild';
import { newId } from '../lib/id';
import type { RuleObj, Slot } from '../types';

type Period = 'days' | 'weeks' | 'months' | 'years';
type EndsKind = 'never' | 'on' | 'after';

interface Props {
  initial?: RuleObj;
  slots: Slot[]; // slots come from the parent form; Custom doesn't own them
  onCancel: () => void;
  onSave: (rules: RuleObj[]) => void;
}

const PERIODS: Period[] = ['days', 'weeks', 'months', 'years'];

export function CustomRecurrenceScreen({ initial, slots, onCancel, onSave }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [interval, setInterval] = useState<number>(initial?.interval ?? 3);
  const [period, setPeriod] = useState<Period>('weeks');
  const [byday, setByday] = useState<string[]>(initial?.byday ?? []);
  const [bymonthday, setBymonthday] = useState<number[]>(initial?.bymonthday ?? []);
  const [endsKind, setEndsKind] = useState<EndsKind>(initial?.until ? 'on' : initial?.count ? 'after' : 'never');
  const [endsCount, setEndsCount] = useState<number>(initial?.count ?? 5);

  function handleDone() {
    const form: RecurrenceForm = {
      kind: 'custom',
      interval,
      period,
      slots,
    };
    if (period === 'weeks' && byday.length > 0) form.byday = byday;
    if (period === 'months') {
      if (bymonthday.length > 0) form.bymonthday = bymonthday;
      if (byday.length > 0) form.byday = byday;
    }
    if (endsKind === 'after') form.ends = { kind: 'after', count: endsCount };
    onSave(recurrenceBuild(form, newId));
  }

  // Translate weekday indexes ↔ byday tokens for WeeklySubPicker reuse.
  const DOW_TOKENS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const weekdayIdxs = byday.map(t => DOW_TOKENS.indexOf(t)).filter(i => i >= 0);

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <View style={[styles.header, { backgroundColor: T.surface, borderBottomColor: T.border }]}>
        <Pressable onPress={onCancel}><Text style={{ color: T.fgSubtle }}>← Cancel</Text></Pressable>
        <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>Custom recurrence</Text>
        <Pressable onPress={handleDone} style={[styles.doneBtn, { backgroundColor: T.teal }]}>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing[4], gap: spacing[3] }}>
        <View style={[styles.previewCard, { backgroundColor: T.tealSoft, borderColor: T.teal + '33' }]}>
          <Text style={{ fontFamily: fontFamily.mono, fontSize: 13, color: T.teal, fontWeight: '600' }}>
            Every {interval} {period}{period === 'weeks' && byday.length > 0 ? ` on ${byday.join(', ')}` : ''}
            {endsKind === 'after' ? ` · after ${endsCount} times` : ''}
          </Text>
        </View>

        <FieldLabel>Repeats</FieldLabel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Every</Text>
          <NumRow value={interval} onChange={setInterval} min={1} max={365} />
          <View style={[styles.periodSeg, { backgroundColor: T.surface, borderColor: T.border }]}>
            {PERIODS.map(p => (
              <Pressable key={p} onPress={() => setPeriod(p)} style={[styles.periodBtn, period === p && { backgroundColor: T.teal }]}>
                <Text style={[typeStyles.caption, { color: period === p ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {period === 'weeks' && (
          <>
            <FieldLabel>On</FieldLabel>
            <WeeklySubPicker
              selected={weekdayIdxs}
              onChange={(next) => setByday(next.map(i => DOW_TOKENS[i]))}
            />
          </>
        )}

        {period === 'months' && (
          <>
            <FieldLabel>On</FieldLabel>
            <MonthlySubPicker
              bymonthday={bymonthday}
              byday={byday}
              onChange={(next) => {
                if (next.bymonthday !== undefined) { setBymonthday(next.bymonthday); setByday([]); }
                if (next.byday !== undefined)      { setByday(next.byday);           setBymonthday([]); }
              }}
            />
          </>
        )}

        <FieldLabel>Ends</FieldLabel>
        <ChipRow>
          <Chip on={endsKind === 'never'} hue="teal" onPress={() => setEndsKind('never')}>Never</Chip>
          <Chip on={endsKind === 'on'}    hue="teal" onPress={() => setEndsKind('on')}>On date…</Chip>
          <Chip on={endsKind === 'after'} hue="teal" onPress={() => setEndsKind('after')}>After…</Chip>
        </ChipRow>
        {endsKind === 'after' && (
          <NumRow value={endsCount} onChange={setEndsCount} min={1} max={999} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing[3], borderBottomWidth: 1, paddingTop: spacing[5] },
  doneBtn: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.pill },
  previewCard: { padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  periodSeg: { flex: 1, flexDirection: 'row', padding: 2, borderRadius: radius.md, borderWidth: 1 },
  periodBtn: { flex: 1, paddingVertical: spacing[1], borderRadius: radius.sm, alignItems: 'center' },
});
```

- [ ] **Step 2: tsc + commit**

```bash
npx tsc --noEmit
git add src/screens/CustomRecurrenceScreen.tsx
git commit -m "S6.13: CustomRecurrenceScreen — full-screen Custom… escape

Per CQ-A design lock 2026-05-19 (sheet overlay rejected). Header + preview
band + interval stepper + period segmented + WeeklySubPicker / MonthlySubPicker
reuse + Ends Never/On date/After N. Returns RuleObj[] via onSave."
```

---

## Phase 5 — CreateItem wire + App route

### Task 5.1: Add 'custom-recurrence' route to App.tsx

**Files:**
- Modify: `App.tsx`

- [ ] **Step 1: Edit Route type + screen switch**

Find the `Route` discriminated union near line 40. Add:

```ts
  | { kind: 'custom-recurrence'; initial?: import('./src/types').RuleObj; slots: import('./src/types').Slot[]; onSave: (rules: import('./src/types').RuleObj[]) => void };
```

Find the `switch (current.kind)` near line 336. Add case:

```tsx
    case 'custom-recurrence':
      screen = (
        <CustomRecurrenceScreen
          initial={current.initial}
          slots={current.slots}
          onCancel={back}
          onSave={(rules) => { current.onSave(rules); back(); }}
        />
      );
      break;
```

And add the import at top:

```ts
import { CustomRecurrenceScreen } from './src/screens/CustomRecurrenceScreen';
```

NOTE: Passing a callback through Route is unusual (callbacks aren't serializable for deep linking). Acceptable for M1 since route stack is in-memory only. If a future sprint adds deep linking, this needs refactoring to a result-bus pattern.

- [ ] **Step 2: tsc**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 3: Commit**

```bash
git add App.tsx
git commit -m "S6.13: App route for CustomRecurrenceScreen full-screen"
```

### Task 5.2: Rewire CreateItem — Routine entry (multi-slot list)

**Files:**
- Modify: `src/screens/CreateItem.tsx`

This is the biggest wire-up. We rebuild `routine` case of `renderEntryPrimary` to use Display A (stacked slot rows) + SlotEditorSheet + WeeklySubPicker / MonthlySubPicker inline-reveal + Custom… push.

- [ ] **Step 1: Add new state + imports**

At top of file, add imports:

```ts
import { SlotEditorSheet } from '../components/forms/SlotEditorSheet';
import { DateTimePickerSheet } from '../components/forms/DateTimePickerSheet';
import { WeeklySubPicker } from '../components/forms/WeeklySubPicker';
import { MonthlySubPicker } from '../components/forms/MonthlySubPicker';
import { writePath } from '../db/writePath';
import { recurrenceBuild } from '../lib/recurrenceBuild';
import { quickPickResolve, type QuickPickToken } from '../lib/quickPickResolve';
import { hhmmToBucket } from '../lib/timeBuckets';
import { newId } from '../lib/id';
import type { RuleObj, Slot, DatetimeValue } from '../types';
```

Note `writePath` named-import: in `src/db/writePath.ts` we export functions individually — confirm the existing import idiom in CreateItem's neighbors (likely `import * as writePath from '../db/writePath';` or `import { recordAction } from '../db/writePath';`). Match it.

- [ ] **Step 2: Add new state inside `CreateItem`**

After existing `useState` lines (~line 122-132):

```tsx
  // Xb: real persistence state (replaces the in-memory radios from Xa stubs).
  const [recurrenceKind, setRecurrenceKind] = useState<'daily' | 'weekly' | 'monthly' | 'custom' | null>(null);
  const [byday, setByday] = useState<number[]>([]);
  const [bymonthday, setBymonthday] = useState<number[]>([]);
  const [customRules, setCustomRules] = useState<RuleObj[] | null>(null); // Custom… result from full-screen
  const [slots, setSlots] = useState<Slot[]>([]);
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);
  const [slotSheetVisible, setSlotSheetVisible] = useState(false);

  // Event/Reminder/To-Do datetime state
  const [startDt, setStartDt] = useState<DatetimeValue | null>(null);
  const [endDt, setEndDt] = useState<DatetimeValue | null>(null);
  const [dueDt, setDueDt] = useState<DatetimeValue | null>(null);
  const [pickerOpen, setPickerOpen] = useState<null | 'start' | 'end' | 'due'>(null);
```

Remove the old stub state lines that are now unused: `recurrence`, `timeOfDay`, `deadline`, `reminderQuick` (those served Xa stubs). Update the prop-drilling signature accordingly.

- [ ] **Step 3: Rewrite `handleSave` to persist pd-* via writePath**

Replace existing `handleSave`:

```tsx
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

      // Build pd-* field writes per entry kind.
      const fields: Array<{ property_def_id: string; value_text?: string | null; value_num?: number | null; value_date?: string | null; value_json?: unknown }> = [];

      if (entryId === 'routine') {
        const rules: RuleObj[] = customRules ?? buildRoutineRules(recurrenceKind, byday, bymonthday, slots);
        if (rules.length > 0) {
          fields.push({ property_def_id: 'pd-recurrence', value_json: rules });
        }
      }

      if (entryId === 'event') {
        if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt });
        if (endDt)   fields.push({ property_def_id: 'pd-end_datetime',   value_json: endDt });
      }

      if (entryId === 'reminder') {
        if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt });
      }

      if (entryId === 'todo') {
        if (dueDt) fields.push({ property_def_id: 'pd-due_datetime', value_json: dueDt });
      }

      if (fields.length > 0) {
        await writePath.recordAction({
          item_id: created.id,
          user_id: DEFAULT_USER_ID,
          source: 'manual',
          fields,
        });
      }

      // Labels (preserved from Xa)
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

function buildRoutineRules(
  kind: 'daily' | 'weekly' | 'monthly' | 'custom' | null,
  bydayIdxs: number[],
  bymonthday: number[],
  slots: Slot[]
): RuleObj[] {
  if (kind === null || kind === 'custom') return [];
  const DOW_TOKENS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const form = { kind, slots } as Parameters<typeof recurrenceBuild>[0];
  if (kind === 'weekly' && bydayIdxs.length > 0)   form.byday = bydayIdxs.map(i => DOW_TOKENS[i]);
  if (kind === 'monthly' && bymonthday.length > 0) form.bymonthday = bymonthday;
  return recurrenceBuild(form, newId);
}
```

(`buildRoutineRules` is hoisted to module scope or left inside `CreateItem` — either works; module-scope is cleaner since pure.)

- [ ] **Step 4: Rewrite Routine entry rendering**

Replace existing `case 'routine':` block in `renderEntryPrimary`:

```tsx
    case 'routine': {
      // Recurrence (top-level) + sub-picker reveal + multi-slot list.
      const handleRecurrencePick = (k: 'daily' | 'weekly' | 'monthly' | 'custom') => {
        if (k === 'custom') {
          // Push CustomRecurrenceScreen; result sets customRules.
          // Caller in CreateItem wires `onCustomRecurrence` prop — see Step 5.
          p.onCustomRecurrence();
          return;
        }
        p.setRecurrenceKind(k);
        p.setCustomRules(null);
      };
      return (
        <>
          <FieldLabel>Recurrence</FieldLabel>
          <ChipRow>
            {(['daily', 'weekly', 'monthly'] as const).map(k => (
              <Chip key={k} on={p.recurrenceKind === k && p.customRules === null} hue="teal" onPress={() => handleRecurrencePick(k)}>
                {k[0].toUpperCase() + k.slice(1)}
              </Chip>
            ))}
            <Chip on={p.customRules !== null} hue="teal" onPress={() => handleRecurrencePick('custom')}>Custom…</Chip>
          </ChipRow>
          {p.recurrenceKind === 'weekly' && p.customRules === null && (
            <WeeklySubPicker selected={p.byday} onChange={p.setByday} hue="teal" />
          )}
          {p.recurrenceKind === 'monthly' && p.customRules === null && (
            <MonthlySubPicker
              bymonthday={p.bymonthday}
              byday={p.byday.map(i => ['SU','MO','TU','WE','TH','FR','SA'][i])}
              onChange={(next) => {
                if (next.bymonthday !== undefined) { p.setBymonthday(next.bymonthday); p.setByday([]); }
                if (next.byday !== undefined) {
                  const idxs = next.byday.map(t => ['SU','MO','TU','WE','TH','FR','SA'].indexOf(t.replace(/^-?\d+/, '')));
                  p.setByday(idxs.filter(i => i >= 0)); p.setBymonthday([]);
                }
              }}
              hue="teal"
            />
          )}

          <FieldLabel optional>Times</FieldLabel>
          {p.slots.length === 0 && (
            <View style={[styles.emptySlotCard, { borderColor: scheme === 'dark' ? colors.dark.borderStrong : colors.light.borderStrong }]}>
              <Text style={[typeStyles.caption, { color: scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle, textAlign: 'center' }]}>
                No specific times — fires daily, no reminders
              </Text>
            </View>
          )}
          {p.slots.map((s, i) => (
            <Pressable key={i} onPress={() => { p.setEditingSlotIdx(i); p.setSlotSheetVisible(true); }} style={[styles.slotRow, { backgroundColor: scheme === 'dark' ? colors.dark.surface : colors.light.surface, borderColor: scheme === 'dark' ? colors.dark.border : colors.light.border }]}>
              <View style={[styles.slotGlyph, { backgroundColor: s.kind === 'anytime' ? (scheme === 'dark' ? colors.dark.surface2 : colors.light.surface2) : (scheme === 'dark' ? colors.dark.tealSoft : colors.light.tealSoft) }]}>
                <Text style={{ color: s.kind === 'anytime' ? (scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle) : (scheme === 'dark' ? colors.dark.teal : colors.light.teal) }}>{s.kind === 'anytime' ? '∞' : '◷'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fontFamily.mono, fontSize: 16, fontWeight: '600', color: scheme === 'dark' ? colors.dark.fg : colors.light.fg }}>
                  {s.kind === 'anytime' ? 'Anytime' : s.hhmm}
                </Text>
                {s.kind === 'specific' && (
                  <Text style={[typeStyles.caption, { color: scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle }]}>{hhmmToBucket(s.hhmm)}</Text>
                )}
              </View>
              <Pressable onPress={() => p.setSlots(p.slots.filter((_, idx) => idx !== i))}>
                <Text style={{ color: scheme === 'dark' ? colors.dark.fgFaint : colors.light.fgFaint, fontSize: 16, padding: 4 }}>✕</Text>
              </Pressable>
            </Pressable>
          ))}
          <Pressable onPress={() => { p.setEditingSlotIdx(null); p.setSlotSheetVisible(true); }} style={[styles.addSlotRow, { borderColor: scheme === 'dark' ? colors.dark.borderStrong : colors.light.borderStrong }]}>
            <Text style={{ color: scheme === 'dark' ? colors.dark.teal : colors.light.teal, fontWeight: '600' }}>+ Add time</Text>
          </Pressable>
        </>
      );
    }
```

Add styles to the existing `StyleSheet.create`:

```ts
  emptySlotCard: { padding: 14, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', marginTop: spacing[2] },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderRadius: 8, marginTop: spacing[2] },
  slotGlyph: { width: 28, height: 28, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  addSlotRow: { padding: 10, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', alignItems: 'center', marginTop: spacing[2] },
```

And add `fontFamily` to imports from theme/tokens:

```ts
import { colors, fontFamily, spacing, type as typeStyles } from '../theme/tokens';
```

- [ ] **Step 5: Mount sheets + custom-recurrence push at body root**

Inside `CreateItem`, before the `return <FormShell …>` line, add the sheet mount + the push handler:

```tsx
  const handleCustomRecurrence = () => {
    push({
      kind: 'custom-recurrence',
      slots,
      initial: customRules?.[0],
      onSave: (rules: RuleObj[]) => {
        setCustomRules(rules);
        setRecurrenceKind('custom');
      },
    });
  };
```

But `CreateItem` doesn't own `push` — `App.tsx` does. Add a `onCustomRecurrence` prop to the CreateItem `Props` interface and pass `handleCustomRecurrence` from App.tsx (which DOES have `push`).

Update `Props`:

```ts
interface Props {
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
  onCustomRecurrence?: (slots: Slot[], initial: RuleObj | undefined, onSave: (rules: RuleObj[]) => void) => void;
}
```

Then in App.tsx `case 'create-item':`:

```tsx
        <CreateItem
          entryId={current.entryId}
          initialName={current.initialName}
          onCancel={back}
          onCreated={() => { setRefreshKey(k => k + 1); back(); }}
          onCustomRecurrence={(slots, initial, onSave) => push({ kind: 'custom-recurrence', slots, initial, onSave })}
        />
```

Inside CreateItem, call this via `props.onCustomRecurrence?.(slots, customRules?.[0], (rules) => { setCustomRules(rules); setRecurrenceKind('custom'); });`

Append the SlotEditorSheet mount at the bottom of body JSX (just before `</> )`):

```tsx
      <SlotEditorSheet
        visible={slotSheetVisible}
        initial={editingSlotIdx !== null ? slots[editingSlotIdx] : undefined}
        hue="teal"
        onCancel={() => { setSlotSheetVisible(false); setEditingSlotIdx(null); }}
        onSave={(slot) => {
          if (editingSlotIdx !== null) {
            setSlots(slots.map((s, i) => i === editingSlotIdx ? slot : s));
          } else {
            setSlots([...slots, slot]);
          }
          setSlotSheetVisible(false);
          setEditingSlotIdx(null);
        }}
      />
```

- [ ] **Step 6: tsc + commit**

```bash
npx tsc --noEmit
git add src/screens/CreateItem.tsx App.tsx
git commit -m "S6.13: Routine entry — multi-slot list + sub-pickers + Custom… push

Replaces Xa stub radios with: top-level Daily/Weekly/Monthly/Custom chip row;
inline-reveal WeeklySubPicker (Weekly B) / MonthlySubPicker (Monthly B);
SlotEditorSheet bottom-sheet for slot add/edit (Display A); Custom… pushes
CustomRecurrenceScreen and stores the returned RuleObj[] in customRules.
handleSave writes pd-recurrence via writePath."
```

### Task 5.3: Rewire CreateItem — Event entry (start + end datetime)

**Files:**
- Modify: `src/screens/CreateItem.tsx`

- [ ] **Step 1: Replace `case 'event':`**

```tsx
    case 'event': {
      return (
        <>
          <FieldLabel>Starts</FieldLabel>
          <DateTimeRow
            label="Date · time"
            valueLabel={p.startDt ? formatDtForDisplay(p.startDt.at) : null}
            placeholder="Pick a time"
            onPress={() => p.setPickerOpen('start')}
          />
          <FieldLabel optional>Ends</FieldLabel>
          <DateTimeRow
            label="Date · time"
            valueLabel={p.endDt ? formatDtForDisplay(p.endDt.at) : null}
            placeholder="Pick a time"
            onPress={() => p.setPickerOpen('end')}
          />
        </>
      );
    }
```

And mount `DateTimePickerSheet` near the SlotEditorSheet mount:

```tsx
      <DateTimePickerSheet
        visible={pickerOpen !== null}
        initial={pickerOpen === 'start' && startDt ? new Date(startDt.at) :
                 pickerOpen === 'end' && endDt ? new Date(endDt.at) :
                 pickerOpen === 'due' && dueDt ? new Date(dueDt.at) :
                 undefined}
        mode="datetime"
        onConfirm={(iso) => {
          if (pickerOpen === 'start') setStartDt({ at: iso });
          if (pickerOpen === 'end')   setEndDt({ at: iso });
          if (pickerOpen === 'due')   setDueDt({ at: iso });
          setPickerOpen(null);
        }}
        onCancel={() => setPickerOpen(null)}
      />
```

Add helper above `CreateItem`:

```ts
function formatDtForDisplay(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${time}`;
}
```

### Task 5.4: Rewire CreateItem — Reminder entry (start datetime + quick-pick)

**Files:**
- Modify: `src/screens/CreateItem.tsx`

- [ ] **Step 1: Replace `case 'reminder':`**

Per dec-0018 amendment 2026-05-19 — Reminder writes `pd-start_datetime`, NOT `pd-alert_at` (dropped).

```tsx
    case 'reminder': {
      return (
        <>
          <FieldLabel>When</FieldLabel>
          <DateTimeRow
            label="Date · time"
            valueLabel={p.startDt ? formatDtForDisplay(p.startDt.at) : null}
            placeholder="Pick a time"
            onPress={() => p.setPickerOpen('start')}
          />
          <View style={styles.gap8}>
            <ChipRow>
              {REMINDER_QUICK.map((q) => (
                <Chip key={q.value} hue="amber" onPress={() => {
                  const iso = quickPickResolve(q.value as QuickPickToken, new Date());
                  p.setStartDt({ at: iso, token: q.value });
                }}>
                  {q.label}
                </Chip>
              ))}
            </ChipRow>
          </View>
        </>
      );
    }
```

Note: `Chip.on` toggle removed — tapping a quick-pick resolves immediately and sets the datetime, which the DateTimeRow above reflects. Re-tap = re-resolve (relative tokens like `in15` need re-evaluation if user lingers).

### Task 5.5: Rewire CreateItem — To-Do entry (deadline)

**Files:**
- Modify: `src/screens/CreateItem.tsx`

- [ ] **Step 1: Replace `case 'todo':`**

```tsx
    case 'todo': {
      return (
        <>
          <FieldLabel optional>Deadline</FieldLabel>
          <DateTimeRow
            label="Date · time"
            valueLabel={p.dueDt ? formatDtForDisplay(p.dueDt.at) : null}
            placeholder="Pick a date"
            onPress={() => p.setPickerOpen('due')}
          />
          <ChipRow>
            {DEADLINE_QUICK.map((q) => (
              <Chip key={q.value} hue="plum" onPress={() => {
                const iso = quickPickResolve(q.value as QuickPickToken, new Date());
                p.setDueDt({ at: iso, token: q.value });
              }}>
                {q.label}
              </Chip>
            ))}
          </ChipRow>
          <FieldLabel optional>Checklist</FieldLabel>
          <CommaListRow
            value={p.checklist}
            onChange={p.setChecklist}
            placeholder="One per line"
          />
        </>
      );
    }
```

- [ ] **Step 2: Drop unused stub code from CreateItem**

After Steps 1-5, the following Xa stub code paths are dead. Remove:
- `RECURRENCE_OPTIONS` const (replaced by chip row above)
- `TIME_OF_DAY_OPTIONS` const (Routine no longer has bucket-only field; bucket = derived from slot)
- `ALERT_OPTIONS` const (no Alert radio anywhere)
- `DEADLINE_QUICK` + `REMINDER_QUICK` retained — quick-pick still surfaces, resolves to ISO now
- `recurrence`, `timeOfDay`, `deadline`, `reminderQuick`, `alertWhen` useState lines (replaced by new state)
- `stubPick` function (no more stub Alerts)
- `renderEntryAdvanced` `'event'` Alert branch (Repeat + Alert) — Repeat moves into the Routine flow + Alert dropped per dec-0018; advanced section for event becomes labels-only
- Per-prop drilling in `PrimaryProps` for the removed state

- [ ] **Step 3: tsc + jest + commit**

```bash
npx tsc --noEmit
npx jest
git add src/screens/CreateItem.tsx
git commit -m "S6.13: Event/Reminder/To-Do entries — DateTimeRow + native picker

Event: Starts + optional Ends both write pd-start_datetime / pd-end_datetime.
Reminder: When writes pd-start_datetime (dec-0018 amendment drops pd-alert_at);
quick-pick chips resolve via quickPickResolve at tap time. To-Do: Deadline
writes pd-due_datetime; same quick-pick path. All three open
DateTimePickerSheet (native Android wheel) via pickerOpen state. Dead Xa
stub code removed (RECURRENCE_OPTIONS / TIME_OF_DAY_OPTIONS / ALERT_OPTIONS
/ stubPick / unused useState lines)."
```

---

## Phase 6 — ADR amendments + drift docs

### Task 6.1: ADR 0019 Amendment — RuleObj.slots Slot[]

**Files:**
- Modify: `docs/decisions/0019-occurrence-as-item.md`

Per skill: "Canonical docs (`docs/decisions/*`) name their writer skill at the top in a `**Writers:**` block. If a skill is named, route through it." — dec-0019 names `/pm-decision-explore`. But amendments to closed ADRs are append-only Markdown sections; the skill is for status transitions / frontmatter. Direct edit IS the convention for amendment append, evidenced by the existing 5+ amendments in the same file added without skill invocation.

- [ ] **Step 1: Append amendment section**

At end of `## Consequences` section (before any subsequent Notes block — read the file first to confirm location), append:

```markdown

### Amendment 2026-05-19 — RuleObj.slots `string[]` → `Slot[]` discriminated union

Surfaced in side-quest conversation `xb-scheduling-impl` (2026-05-19). Multi-slot Routine design pass (`docs/design/project/Multi-slot Routine.html`) drove the need to represent mixed routines — e.g. "7am specific dose + sometime second dose." Bare `string[]` of HH:MM can express the first but not the second; encoding sentinel like `null` in the array conflates "no time" with "anytime" (which is a first-class user intent per CQ-B Anytime C lock).

**Locked change.**

- `RuleObj.slots` reshapes from `string[]` to **`Slot[]`** where `Slot = {kind:'specific', hhmm: string, reminder_offset_min?: number} | {kind:'anytime'}`.
- `generateOccurrences` filters `slots.filter(s => s.kind === 'specific')` before emitting timed occurrences — `anytime` slots are NOT emitted (no scheduled time = no scheduler dispatch).
- `reminder_offset_min` is M1-S8 territory (pd-alert_offset surface); Xb renders the affordance but does NOT persist offset.

**Read-path implication.** `effectiveOccurrences` reads slots from inside each `RuleObj` rather than from `behavior_config.scheduled.slots` (which is removed from the behavior_config denormalization for Xb). Single source of truth: `pd-recurrence.value_json[].slots`.

**Out of scope of this amendment** (separately tracked):
- `pd-alert_offset` persistence — M1-S8.
- Per-slot edit affordance UX evolution (slot reordering, slot duplication) — backlog, dogfood-driven.
- Multi-rule stacked UX (e.g. "weekly base + monthly extra") — Xb supports single-rule per call; multi-rule UI deferred to S7+ if dogfood demands.
```

- [ ] **Step 2: Update frontmatter `affected_files`**

(If frontmatter has an `affected_files:` list, append entries — most ADRs in this corpus don't; in that case skip this step.)

- [ ] **Step 3: Commit**

```bash
git add docs/decisions/0019-occurrence-as-item.md
git commit -m "ADR 0019 Amendment 2026-05-19 — RuleObj.slots Slot[] discriminated union

Per Xb scheduling-impl conversation. Replaces string[] with Slot[] to support
mixed routines (specific + anytime in same fragment). generateOccurrences
filters to kind='specific' before scheduling."
```

### Task 6.2: dec-0018 Amendment — drop pd-alert_at

**Files:**
- Modify: `docs/decisions/0018-notification-trigger-architecture.md`

- [ ] **Step 1: Append amendment section**

Append to the file (after existing Amendment 2026-05-17 section):

```markdown

## Amendment 2026-05-19 — drop pd-alert_at from Option A

Surfaced in side-quest conversation `xb-scheduling-impl` Step 3 lock walk 2026-05-19. While wiring the Reminder entry's "When" field to `writePath.recordAction`, the question surfaced: do Reminders write `pd-alert_at` (time-based trigger pd from this ADR's key_lock #10) OR `pd-start_datetime` (the unified datetime pd landed in Xb mig 017)?

**Decision: `pd-alert_at` is DROPPED entirely.** A standalone alertable Reminder's fire-time IS its start datetime — adding a separate `pd-alert_at` row duplicates `pd-start_datetime` for zero gain. The Reminder entry writes `pd-start_datetime` directly.

`pd-alert_offset` (recurrence-based, minutes-from-occurrence) and `pd-follow_up_offset` (event-relative) SURVIVE — they encode RELATIVE offsets that aren't expressible as absolute datetimes. M1-S8 persists those when it ships.

**Locked changes.**

- Option A's "Three new property_defs" list (line 17) drops to TWO: `pd-alert_offset` + `pd-follow_up_offset`.
- "Time-based" trigger (line 53) reframes: Reminder writes `pd-start_datetime` (now allowed_kinds=[regular]) — no separate pd needed.
- key_lock line 10 "three trigger types" sentence: "time-based" still exists conceptually but maps to `pd-start_datetime`, not a dedicated pd.

**Implication.** Status STAYS `open` (M1-S8 hasn't dispatched). Zero code touched this sprint by this amendment specifically — `pd-alert_at` was never implemented (no code refs per Xb sprint audit). Doc-only paper-trail.

**Out of scope of this amendment** (separately tracked):
- Final accept-flip of this ADR — pre-M1-S8 dispatch per Critical Rule 8.
- M1-S8 notification scheduling consumer wiring — reads `pd-start_datetime` on Reminder kind items via `item.behaviors[].includes('alertable')` predicate.
- pd-alert_offset / pd-follow_up_offset persistence — M1-S8.
```

- [ ] **Step 2: Commit**

```bash
git add docs/decisions/0018-notification-trigger-architecture.md
git commit -m "dec-0018 Amendment 2026-05-19 — drop pd-alert_at; Reminder writes pd-start_datetime

Per Xb sprint Step 3 lock. Standalone alertable's fire-time IS its
start_datetime — no separate pd needed. pd-alert_offset + pd-follow_up_offset
survive (relative offsets, not expressible as absolute datetime). Doc-only;
no code refs to pd-alert_at existed."
```

### Task 6.3: dec-0014 Amendment + data-model.md drift

**Files:**
- Modify: `docs/decisions/0014-item-property-storage-architecture.md`
- Modify: `docs/data-model.md`

- [ ] **Step 1: Append dec-0014 amendment**

Append to dec-0014 (after existing Amendment 2026-05-17 sections):

```markdown

### Amendment 2026-05-19 — pd taxonomy collapse + json_object datetime shape

Surfaced in side-quest conversation `xb-scheduling-impl` Step 3 lock walk 2026-05-19. Xb wires Routine recurrence + Event start/end + Reminder fire-time + To-Do deadline. Pre-Xb pd taxonomy carried `pd-start_date` + `pd-end_date` (type=`date`) with no due-date pd — Xb design needs a To-Do deadline pd, and the `date` type can't express HH:MM precision needed for Calendar Event start time and Reminder fire-time.

**Locked changes.**

- `pd-start_date` → **`pd-start_datetime`**. Type changes `date` → `json_object`. Value shape `{at: ISO 8601 UTC, token?: string}`. Drives: Calendar Event start, Reminder fire-time, date-bounded item start, Goals start.
- `pd-end_date` → **`pd-end_datetime`**. Same type + shape change. Drives: Calendar Event end, date-bounded item end, Goals end.
- **NEW `pd-due_datetime`** (`json_object`, `allowed_kinds=[regular]`). Drives To-Do deadline. Resolves the `pd-end_date` vs `pd-due_date` semantic conflation flagged in `conversation-brainstorm-status-drift-audit/handoff.md:64`.
- `token?` field on the value shape captures quick-pick provenance (`'tonight'`, `'today'`, `'in15'`, etc.). Save-time resolution uses `src/lib/quickPickResolve.ts`; display may re-resolve relative tokens when surfacing (not implemented Xb; future).
- Date-only cases (date-bounded item windows, Goals) write `T00:00:00.000Z` time portion — schema-consistent without UI changing meaning.

**Migration.** `migrations/sqlite/migration_017_pd_datetime_collapse.sql` (Xb sprint): inserts the three new pds; backfills `action_logs` + `item_properties` rows from `value_date` → `value_json {at}`; REPLACE()s `pd-start_date`/`pd-end_date` literals inside `behavior_types.optional_properties`/`required_properties` JSON cells; deletes the old date pds. Pre-launch — backfill is no-op in current state but SQL is spec-correct.

**Read-path implication.** `behaviorConfigCache.ts` PD_TO_BEHAVIOR_KEY swaps `pd-start_date`/`pd-end_date` → `pd-start_datetime`/`pd-end_datetime` (scheduled keys) and adds `pd-due_datetime` → completable.due_datetime. `effectiveProperty` reads return the `json_object` whole-cell; consumers parse `.at` for the ISO.

**Out of scope of this amendment** (separately tracked):
- `pd-actioned_at` is already `date` in seed (mig 008b) — separate. Reshape if/when Xc surfaces backfill-edit UX.
- Per-occurrence override of datetime (e.g. forward-shift) — handled by occurrence-as-item materialization per dec-0019, not by a new pd.
- Timezone handling (display layer) — `at` is always UTC ISO; UI uses device tz for display. Backlog if user-facing tz override needed.
```

- [ ] **Step 2: Edit data-model.md pd table**

Open `docs/data-model.md`. Find:
- Line 121: `scheduled (required: pd-recurrence; optional: pd-cadence, pd-start_date, pd-end_date, pd-recurs_with_parent)` — change `pd-start_date` → `pd-start_datetime`, `pd-end_date` → `pd-end_datetime`.
- Line 125: `date-bounded (required: pd-start_date, pd-end_date)` — change both to `_datetime`.
- Line 202: `pd-start_date (date, allowed_kinds=[regular])` — replace with `pd-start_datetime (json_object, allowed_kinds=[regular])`.
- Line 203: same for `pd-end_date` → `pd-end_datetime`.
- Insert new line after :203: `pd-due_datetime (json_object, allowed_kinds=[regular])`.

For each edit, use Edit tool with surrounding context to keep replacement uniquely matched.

- [ ] **Step 3: Commit**

```bash
git add docs/decisions/0014-item-property-storage-architecture.md docs/data-model.md
git commit -m "dec-0014 Amendment 2026-05-19 + data-model.md — pd-*_datetime collapse

Date-typed pd-start_date/pd-end_date collapse to json_object pd-start_datetime/
pd-end_datetime carrying {at, token?}. New pd-due_datetime seeded for To-Do
deadline (resolves the pd-end_date vs pd-due_date conflation from
conversation-brainstorm-status-drift-audit:64). data-model.md §Properties + §Behaviors
mirror."
```

### Task 6.4: dec-0024 Amendment — threshold_hours scope shift

**Files:**
- Modify: `docs/decisions/0024-capture-surfaces-sequencing.md`

- [ ] **Step 1: Append amendment**

Per prep doc Resolution status (2026-05-18 entry): "**`threshold_hours` DROPPED from S6.13 Xb scope; shifted to S6.14+ (Xc or later).**" + "dec-0024 key_lock #3 (Xb scope) needs amendment to remove `threshold_hours input` from S6.13 deliverables." Paper-trail-only — already enacted.

Append at file end:

```markdown

## Amendment — 2026-05-19 (threshold_hours scope shift to Xc)

Surfaced during Bundle 3 close 2026-05-18 (Time Picker.html handoff) — no design surface was delivered for `threshold_hours`, and the alertable threshold tuning is post-creation flow (Edit-Item) territory in practice, not capture-speed-critical.

**Locked change.**

- key_lock #3 `S6.13 (Xb Scheduling block)` deliverables drops `threshold_hours input`. Final Xb deliverables: recurrence form (daily/weekly/monthly) + slot picker (HH:MM list via SlotEditorSheet) + single-event datetime + deadline picker.
- key_lock #4 `S6.14 (Xc Quantity/Intent)` deliverables GAINS `alertable.threshold_hours num input` as 6th deliverable. Wires the NumRow primitive (Xa) to write `pd-late_threshold_min` / `pd-early_threshold_min` per existing pd taxonomy. EditItem alertable section is the carrying surface.

**Reason.** NumRow primitive already exists from Xa (S6.11). No design surface needed for a num input — chip + value visually established. Capture-speed argument doesn't apply (alertable thresholds get tuned post-creation in practice). Bundling threshold_hours with Xc Tracker/Habit creation flow keeps it adjacent to count_target / pd-intent pickers that share the same EditItem advanced disclosure.

**Implication.** Xb (S6.13) ships without `threshold_hours`. Xc (S6.14) prep doc gains a forward-plan note (`/pm-sprint-plan-add` against S6.14) to surface this when Xc dispatches. M1-S6.14-prep already exists per Amendment 2026-05-18 file ops.

**Out of scope of this amendment** (separately tracked):
- Tracker reset-cadence DB write — also Xc per existing scope.
- List add-members at-create — forward-plan note carries from S6.11 / Xb prep to Xc evaluation.
```

- [ ] **Step 2: Add forward-plan to S6.14-prep**

Append to `docs/sessions/M1-S6.14-prep.md` `## Forward-plan notes` section:

```markdown
- 2026-05-19: **`threshold_hours` input deliverable added to Xc scope** per dec-0024 Amendment 2026-05-19. NumRow primitive (Xa) + EditItem alertable advanced section. Writes `pd-late_threshold_min` / `pd-early_threshold_min` via writePath. No design bundle needed (NumRow already designed).
```

- [ ] **Step 3: Commit**

```bash
git add docs/decisions/0024-capture-surfaces-sequencing.md docs/sessions/M1-S6.14-prep.md
git commit -m "dec-0024 Amendment 2026-05-19 — threshold_hours scope shift Xb→Xc

Paper-trail of 2026-05-18 Bundle 3 close decision (no design surface delivered;
post-creation tuning territory). key_lock #3 (Xb) loses threshold_hours;
key_lock #4 (Xc) gains it. M1-S6.14-prep forward-plan note added."
```

### Task 6.5: Update docs/ui-map.md w/ Xb surfaces

**Files:**
- Modify: `docs/ui-map.md`

- [ ] **Step 1: Read existing ui-map structure**

Open `docs/ui-map.md` and locate the section listing capture-form surfaces (added at Xa per dec-0024 affected_files list). Match its format.

- [ ] **Step 2: Add Xb surfaces**

Add a subsection or extend the capture-forms section with:

```markdown
### Xb scheduling forms (M1-S6.13, 2026-05-19)

- **`SlotEditorSheet`** (bottom-sheet) — Routine slot picker. Bucket chips (Morning / Afternoon / Evening / Night) seed HH:MM; ±5min nudges refine; Save-as-Anytime escape per Anytime C lock. Persists `Slot` discriminated union row.
- **`DateTimePickerSheet`** (native modal) — Wrapper for `@react-native-community/datetimepicker`. Calendar Event start/end, Reminder When, To-Do Deadline open via this. Android shows native date-then-time flow in datetime mode.
- **`WeeklySubPicker`** (inline-reveal) — Sub-card under top-level Weekly chip. Preset row (Every / Weekdays / Weekends) writes through to per-day chip state. Round-chip multi-select for 7-day pattern.
- **`MonthlySubPicker`** (inline-reveal) — Sub-card under top-level Monthly chip. Segmented control toggles DoM grid (1-31 + last-day) vs DoW ord+weekday selectors.
- **`CustomRecurrenceScreen`** (full-screen route) — Custom… chip pushes this screen (route added in `App.tsx`). Header + preview band + interval stepper + period segmented + sub-picker reuse + Ends Never/On date/After N. Returns RuleObj[] via onSave.
- **`CreateItem` Routine entry** — replaces Xa stub radios with Display A multi-slot list + top-level recurrence chip row. Writes `pd-recurrence` value_json = RuleObj[] built via `recurrenceBuild` helper.
- **`CreateItem` Event/Reminder/To-Do entries** — replace Xa stub `Alert.alert(...)` with `DateTimeRow` + DateTimePickerSheet. Reminder + To-Do also offer quick-pick chips resolving via `quickPickResolve` at tap time.
```

- [ ] **Step 3: Commit**

```bash
git add docs/ui-map.md
git commit -m "ui-map: Xb scheduling form surfaces

5 new components: SlotEditorSheet · DateTimePickerSheet · WeeklySubPicker ·
MonthlySubPicker · CustomRecurrenceScreen. CreateItem rewires for all 4
entries (routine/event/reminder/todo)."
```

### Task 6.6: Update MIGRATION_NOTES.md w/ Phase 6 receipts

**Files:**
- Modify: `MIGRATION_NOTES.md`

- [ ] **Step 1: Append Phase 6 receipts**

```markdown
## Phase 6 receipts (2026-05-19)

- ✅ docs/decisions/0019-occurrence-as-item.md — Amendment 2026-05-19 (Slot[])
- ✅ docs/decisions/0018-notification-trigger-architecture.md — Amendment 2026-05-19 (drop pd-alert_at)
- ✅ docs/decisions/0014-item-property-storage-architecture.md — Amendment 2026-05-19 (pd taxonomy)
- ✅ docs/decisions/0024-capture-surfaces-sequencing.md — Amendment 2026-05-19 (threshold_hours scope shift)
- ✅ docs/data-model.md — §Properties + §Behaviors pd-*_datetime
- ✅ docs/ui-map.md — 5 Xb surfaces
- ✅ docs/sessions/M1-S6.14-prep.md — forward-plan note for threshold_hours

## Final audit pass (2026-05-19)
```

Then re-run the grep to confirm zero remaining unintended refs:

Run: grep through Grep tool — `pd-start_date` / `pd-end_date` / `pd-alert_at`. Anything left should be:
- Historical references in old `docs/sessions/conversation-*/` files — leave (frozen paper-trail)
- Old plan files in `docs/superpowers/plans/` — leave (historical record)
- Old ADR amendment notes referencing the OLD name as superseded — leave (intentional historical citation)

Anything else = drift; fix or document why it's intentional.

- [ ] **Step 2: Commit**

```bash
git add MIGRATION_NOTES.md
git commit -m "S6.13: migration audit ledger — Phase 6 receipts + final pass"
```

---

## Phase 7 — Smoke + sprint-wrap

### Task 7.1: Full jest sweep

- [ ] **Step 1: Run all tests**

Run: `npx jest`
Expected: every test passes (count should be 287 + 7 from Xa Foundation + N from Xb new tests). If anything red, fix before proceeding — Phase 6 docs are easy to roll forward later but code must be green for phone smoke.

- [ ] **Step 2: tsc clean**

Run: `npx tsc --noEmit`
Expected: zero errors.

### Task 7.2: Dev-client phone smoke per CR8

Critical Rule 8 gate: "One session = one working feature on the phone." Soccer-mom amox case is the canonical Xb dogfood unlock per prep doc §Sprint test.

- [ ] **Step 1: Build dev-client (if dep changes require)**

`@react-native-community/datetimepicker` is a native module. If not in last APK, rebuild:

Run: `eas build --profile development --platform android`
(Per CR13 — escalate to EAS if `npx expo run:android` fails twice.)

- [ ] **Step 2: Install + Metro**

User-side: install APK on phone; `npx expo start --dev-client`.

- [ ] **Step 3: Manual smoke — amox 3x/day Routine**

Steps:
1. Open app → Landing.
2. FAB → 8-picker → tap "Routine".
3. Enter name: "Amoxicillin 500mg".
4. Recurrence: tap Daily (chip lights).
5. Times: tap "+ Add time" → SlotEditorSheet opens.
6. Bucket: tap Morning. HH:MM seeds 07:00. Tap +5 → 07:05. Tap "Add slot".
7. Repeat: +Add time → Afternoon → 14:00 → Save. +Add time → Evening → 20:00 → Save.
8. Save the Routine.
9. Verify: item appears on Landing Today tile; `behavior_config` resolves; pd-recurrence persisted (inspect via debug dump or restart and re-render).
10. Edit-flow: open EditItem, confirm pd-recurrence value_json round-trips.

- [ ] **Step 4: Manual smoke — Weekly w/ preset**

1. New Routine → "Morning stretch".
2. Recurrence: Weekly. WeeklySubPicker reveals.
3. Tap "Weekdays" preset — per-day chips light up Mon-Fri.
4. Add time 06:30. Save.
5. Verify pd-recurrence has `freq: 'weekly', byday: ['MO','TU','WE','TH','FR']`.

- [ ] **Step 5: Manual smoke — Monthly DoW (2nd Friday)**

1. New Routine → "Board meeting prep".
2. Recurrence: Monthly. MonthlySubPicker reveals.
3. Tap "Day of week" segment.
4. Tap "2nd" ord, "Fri" weekday.
5. Add anytime slot. Save.
6. Verify pd-recurrence has `byday: ['2FR']`.

- [ ] **Step 6: Manual smoke — Calendar Event datetime**

1. New Event → "Therapy".
2. Tap "Starts" DateTimeRow → native date picker → pick a date. Native time picker → pick a time.
3. Save.
4. Verify pd-start_datetime value_json = `{at: ISO}`.

- [ ] **Step 7: Manual smoke — Reminder quick-pick**

1. New Reminder → "Take vitamin D".
2. Tap "tonight" chip — DateTimeRow displays "<today> · 20:00" (or local equivalent).
3. Save.
4. Verify pd-start_datetime value_json = `{at: ISO, token: 'tonight'}`.

- [ ] **Step 8: Manual smoke — To-Do deadline**

1. New To-Do → "Finish slides".
2. Tap "Today" deadline chip. DateTimeRow displays today 23:59.
3. Save.
4. Verify pd-due_datetime persisted.

- [ ] **Step 9: Manual smoke — Custom recurrence escape**

1. New Routine → "Test custom".
2. Recurrence: Custom… — full-screen CustomRecurrenceScreen pushes.
3. Every 3 weeks on Mon + Thu. Ends after 5.
4. Tap Done. Returns to Routine entry; chip shows "Custom" lit.
5. Add slot 09:00. Save.
6. Verify pd-recurrence has `freq: 'custom', interval: 3, byday: ['MO','TH'], count: 5`.

- [ ] **Step 10: Record smoke results**

Append outcome to `docs/dogfooding-log.md` under a Xb section (use `/pm-dogfood-log` if available; else direct write). Capture: which paths worked, any UX rough edges noted for Xc or backlog.

### Task 7.3: /pm-sprint-wrap

- [ ] **Step 1: Invoke sprint-wrap skill**

Run: `/pm-sprint-wrap M1-S6.13`

Skill writes:
- `CLAUDE.md` Current Status block update (last completed → M1-S6.13, next → S6.14 Xc).
- Resolves `M1-S6.13-prep.md` forward-plan notes addressed to this sprint.
- Surfaces any drift flags from MIGRATION_NOTES.md final pass.

If the skill is unavailable, manually update `CLAUDE.md` Current Status:

```markdown
- **Last completed:** M1-S6.13 (Xb Scheduling — pd-*_date → pd-*_datetime (json_object {at, token?}) via mig 017; RuleObj.slots Slot[] discriminated union; 5 new UI components (SlotEditorSheet/DateTimePickerSheet/WeeklySubPicker/MonthlySubPicker/CustomRecurrenceScreen); CreateItem rewires Routine multi-slot list (Display A) + Event/Reminder/To-Do native picker + To-Do/Reminder quick-pick resolve. 4 ADR amendments paper-trail (dec-0019 Slot[] · dec-0018 drop pd-alert_at · dec-0014 pd taxonomy · dec-0024 threshold_hours scope shift). N+M tests green; tsc clean; phone smoke amox 3x/day + Weekly/Monthly/Custom Routines + Event + Reminder + To-Do per device) — 2026-05-19.
- **Next:** M1-S6.14 (Xc Quantity/Intent — pd-intent 2-radio + count_target num + checklist textarea + per-log-fields bottom-sheet + threshold_hours num + custom-field definition UI on Tracker creation per dec-0025).
```

- [ ] **Step 2: Final commit (if any uncommitted drift)**

```bash
git status
# If clean: skip. Else stage + commit a wrap-cleanup.
```

---

## Out of scope (DO NOT implement this sprint)

Per Bundle 3 + prep-doc locks:

- `threshold_hours` num input — deferred to Xc (S6.14+) per dec-0024 Amendment 2026-05-19.
- List add-members at-create — forward-plan note carries (S6.11 → Xb → Xc evaluation).
- `pd-alert_offset` / `pd-follow_up_offset` writes — M1-S8 territory per dec-0018.
- Notification scheduling consumer reading `pd-start_datetime` — M1-S8.
- Materialization on save (write `lifecycle:cloned mode=materialize_occurrence` at Routine create) — Xb only writes pd-recurrence; materialization fires on first tap per dec-0023 handler arch. S6.14+ if pre-materialization needed.
- `generateOccurrences` monthly + custom slot generation — per dec-0013 S6.8 Q1 lock; daily + weekly only this sprint.
- Tracker reset-cadence DB write — Xc.
- pd-alert_at code refs — none exist; ADR-only amendment.

If a task seems to require any of the above, STOP and check with PM. Scope-creep on locked drops violates the Bundle 3 sign-off.
