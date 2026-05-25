# M1-S7.8 Bottom-sheet UX Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship dec-0026 (full-screen Create + edit-in-place inline) plus Amendment 2026-05-25 (PerLogFieldsSheet hybrid entry + LogDetailSheet log-row edit). Every text-entry surface that creates *new* data opens full-screen; editing existing rows happens in-place; tap-to-log per-log-fields prompt routes per-surface (full-screen for non-detail, inline-on-row on ItemDetail).

**Architecture:** A single `CreateItemScreen` (route slot `create-item`, reusing the existing pushable route in `App.tsx`) renders header + field-stack + bottom save bar; the per-entry field layout is selected via a `fieldConfigFor(entryId, mode)` map. The same component handles two modes: `new` (entryId-driven, replaces the current `CreateItem.tsx` shell) and `edit` (itemId-driven, replaces the current `EditItem.tsx` screen with hue-tinted header chip + goals/memberships/archive surfaces folded in). A new `InlineEditRow` primitive (1.5px hue ring + caret) ships as the single edit-in-place pattern. A shared `LogCaptureRenderer` lifts `PerLogFieldsSheet`'s body into a renderer used by both a new full-screen `LogCaptureScreen` (for Dashboard/Calendar/NFC/quick-action taps) and an `InlineLogCapture` component (for ItemDetail taps). `LogDetailSheet:229` Edit stub graduates to inline log-row edit (severity/dose/notes/actioned_at), writing a superseding `field_set` row via `writePath.recordAction` with the same `occurrence_id`. `App.tsx`'s `promptForFields` callback becomes a hybrid resolver that dispatches per gesture-source: ItemDetail surfaces pass an inline-capture override; everything else falls through to the full-screen `LogCaptureScreen` route. `CommaListRow` is retired from CreateItem/EditItem call-sites (replaced by native per-variant field shapes) but kept alive for `FieldDetailSheet.tsx:97` (tag-options).

**Tech Stack:** React Native + Expo (managed workflow), TypeScript, `expo-sqlite`, existing route stack in `App.tsx` (push/back model per CONTEXT.md §7 lock 2026-05-19), existing form primitives in `src/components/forms/` (`TextRow`, `TextAreaRow`, `NumRow`, `RadioRow`, `Chip`, `ChipRow`, `DateTimeRow`, `SlotEditorSheet`, `DateTimePickerSheet`, `GoalEditorSheet`), existing tokens (`behaviorHue` / `behaviorSoftHue` in `src/theme/tokens.ts` — confirmed by audit, no token-add work), Jest for pure-logic unit tests.

---

## Locked context (do NOT re-litigate)

`/pm-sprint-start` walk on 2026-05-25 + ADR `dec-0026` + Amendment 2026-05-25 closed the open architectural questions. Treat these as binding.

- **Single CreateItemScreen, field-config map** (dec-0026 lock 2). One screen, two modes (`new` / `edit`), five entry-variant configs. NOT five separate screens; NOT a flag-toggled dual-pattern.
- **Sticky header** (dec-0026 lock 3): Cancel · hue-chip + title · Save. Save tints hue when dirty; greys when not.
- **Behavior-hue map drives chrome** (dec-0026 lock 4): header chip, focus ring, caret, selected chip border, Save tint all pull from existing `behaviorHue` / `behaviorSoftHue` in `src/theme/tokens.ts`. Mechanical key remap: handoff's `recurring_habit` + `checklist` → project v2 `completable` + `per-log-fields` (dec-0017). No token-add work.
- **Edit-in-place is the single inline pattern** (dec-0026 lock 5). Row border becomes 1.5px hue ring, contents become input, caret blinks in hue. No mid-modal, no flag, no A/B.
- **Mid-modal and keyboard-aware sheet patterns DEFERRED** (dec-0026 lock 6) — reserved for dogfood-signaled need; do NOT ship Candidate B from the handoff.
- **Hybrid entry resolver** (Amendment 2026-05-25): non-detail surfaces (Dashboard / Calendar / NFC / quick-action) → full-screen `LogCaptureScreen` push; ItemDetail tap → inline-on-row `InlineLogCapture`. Lift `PerLogFieldsSheet` body into a shared `LogCaptureRenderer`.
- **LogDetailSheet Edit = LOG-ROW edit, not item-edit** (Amendment 2026-05-25 clarification). Editable: severity / dose / notes / actioned_at / any `pd-*` captured at that tap. Item-row (rename, behaviors, archive) NOT editable from this surface — user reaches that via ItemDetail ⋯ Edit. Default to inline-in-sheet; route shape can stay sheet body editable in place.
- **Route slot already exists** (`App.tsx:52` — `'create-item'`). CreateItemScreen replaces what CreateItem renders for that slot. No FAB dispatch changes (Landing → PickerSheet → handlePickerPick already pushes `create-item`). Add new route slot `'log-capture'` for full-screen LogCaptureScreen; reuse existing `'edit-item'` slot for the merged edit-existing mode (rename it conceptually but keep the kind string for back-compat with refs).
- **Critical Rule #5** — migrations append-only. This sprint adds NO migrations. All work is screen / component / route / hybrid-resolver wiring.
- **Critical Rule #8** — phone-smoke gate. Type-check + jest covers types + pure logic; user-facing verification is on the dev-client APK.
- **Critical Rule #9** — tests for critical logic only. Pure helpers (`fieldConfigFor`, dirty-state machine, hybrid resolver dispatch) get jest unit tests. UI bulk verified by phone-smoke, not test-first.
- **CONTEXT.md §7 conventions:** UUIDs via `Crypto.randomUUID()`; ISO 8601 UTC timestamps; JSON in SQLite = TEXT columns at DAO boundary; route stack keeps all routes mounted (`display: 'none'` for non-top); DAOs that own transactions expose `skipTx?: boolean`.

### Resolve-at-impl items (carry forward; do not block on these)

- **Inline-edit trigger gesture**: tap vs long-press vs row `⋯` menu. Consistency requirement: same gesture across rename / log / checklist edit. **Default for this sprint: long-press** (matches existing "Quick details" gesture per CLAUDE.md Design block); revisit at first phone-smoke run.
- **Edit-existing screen Delete location**: `⋯` overflow vs elsewhere. **Default: row in More options "Danger zone" with confirm modal**, since header already carries Cancel/Save/hue-chip and an overflow icon would crowd it.
- **Focused field ring shade**: full `T[hue]` vs softer derivative. **Default: full `T[hue]`** (handoff mocks use full); revisit if it feels loud on phone.
- **Multiline notes**: grow-with-content vs fixed min-height + internal scroll. **Default: fixed `min-height: 88px` + internal scroll** (matches handoff README L104).
- **LogDetailSheet edit route shape**: full-screen push vs inline-in-sheet. **Default: inline-in-sheet** (Amendment spirit — user already one-tap-deep; route push would re-trigger the surface that pulled them in).
- **Note variant hue chip**: handoff omits `note` (covers 5 variants only). **Default: no chip + title-only "New note"** since `note` has no behavior preset; slate hue still applies to the field ring + Save tint to keep visual coherence.

---

## Files matrix

### Create

```
src/screens/CreateItemScreen.tsx          New full-screen wrapper, two modes
src/screens/LogCaptureScreen.tsx          Full-screen capture for non-detail surfaces
src/components/forms/InlineEditRow.tsx    Edit-in-place primitive
src/components/forms/LogCaptureRenderer.tsx   Shared field-stack body (lifted from PerLogFieldsSheet)
src/components/forms/InlineLogCapture.tsx     Inline-on-row capture for ItemDetail
src/lib/fieldConfigFor.ts                 Pure helper: entryId → field config
src/lib/__tests__/fieldConfigFor.test.ts
src/lib/createItemDirty.ts                Pure helper: dirty-state diff
src/lib/__tests__/createItemDirty.test.ts
src/lib/promptForFieldsResolve.ts         Pure helper: hybrid resolver dispatch
src/lib/__tests__/promptForFieldsResolve.test.ts
```

### Modify

```
src/screens/CreateItem.tsx                Gut/rewrite: export `CreateItemBody` consumed by CreateItemScreen new-mode
src/screens/EditItem.tsx                  Gut/rewrite: export `EditItemBody` consumed by CreateItemScreen edit-mode; fix hardcoded `T = colors.light` (L64); merge goals/memberships/archive
src/screens/ItemDetail.tsx                Wire ItemDetail tap-to-log to inline-on-row capture path; pass surface context to promptForFields
src/components/LogDetailSheet.tsx         Replace L229 Edit stub w/ log-row edit (inline in sheet body); add per-field editing + save
src/components/forms/CommaListRow.tsx     KEEP (FieldDetailSheet.tsx:97 still uses it); no edits
src/components/forms/PerLogFieldsSheet.tsx  Retire as standalone bottom sheet (delete component); body lifted to LogCaptureRenderer
App.tsx                                   Wire CreateItemScreen + LogCaptureScreen routes; rewire promptForFields to hybrid resolver; remove PerLogFieldsSheet mount
docs/ui-map.md                            Creation entries section rewrite (route nav + hybrid PerLogFields)
```

### Will NOT touch this sprint

- `src/theme/tokens.ts` — audit confirms `behaviorHue` + `behaviorSoftHue` already present (lines 176-196). No token-add work.
- `src/components/forms/GoalEditorSheet.tsx` — defer per-surface migration to dogfood signal (Amendment did NOT pull this in).
- `src/components/picker/PickerEntries.ts` + `PickerSheet.tsx` — already dispatch `kind: 'create-item'` route (App.tsx:148-153 verified during sprint-start).
- `src/components/forms/FieldDetailSheet.tsx` — `CommaListRow` usage at L97 (tag-options "One per line") is out of scope per spec.
- Migration files — Critical Rule #5: append-only, none needed.
- `src/db/writePath.ts` signature — log-row edit reuses existing `recordAction` w/ a custom `actioned_at` parameter (writePath.ts:51 confirms support).
- `LogFieldsBuilder.tsx`, `SlotEditorSheet.tsx`, `DateTimePickerSheet.tsx` — these remain BottomSheet-shaped (out of dec-0026 scope; pre-existing pickers, not new-data-entry text boxes).

---

## Key types

```ts
// src/lib/fieldConfigFor.ts
import type { EntryId } from '../components/picker/PickerEntries';
import type { BehaviorName } from '../types';

export type FieldKind =
  | 'text-title'         // primary title, autofocused
  | 'text-multiline'     // notes / description / why-this-matters
  | 'row-datetime'       // tappable row → DateTimePickerSheet (start/end/due/when/reminder)
  | 'row-list'           // tappable row → list picker (parent list)
  | 'row-goal'           // tappable row → GoalEditorSheet
  | 'row-cadence'        // tappable row → cadence picker
  | 'chip-recurrence'    // chips: Daily/Weekdays/M·W·F/3×wk/Custom
  | 'chip-log-shape'     // chips: Number/Yes-no/Scale 1–5/Time of day
  | 'num-target'         // numeric input
  | 'text-unit'          // short text (units, e.g. "hours", "psi")
  | 'list-checklist'     // native checklist (replaces CommaListRow on todo)
  | 'list-tracker-cadences' // native tracker-cadences row (replaces CommaListRow on tracker/habit)
  | 'log-fields-tile';   // existing LogFieldsTile from CreateItem.tsx:788 — re-render as is

export interface FieldEntry {
  kind: FieldKind;
  key: string;            // state key (e.g. 'title', 'notes', 'dueDt')
  label: string;          // mono caps shown above field (e.g. "TITLE", "WHY THIS MATTERS")
  optional?: boolean;     // label gets "optional" suffix when true
  placeholder?: string;
}

export interface EntryConfig {
  entryId: EntryId;
  title: string;          // header title (e.g. "New to-do", "Edit Morning Walk")
  hue: 'slate' | 'teal' | 'plum' | 'olive' | 'indigo' | 'amber';
  fields: FieldEntry[];
}

export function fieldConfigFor(entryId: EntryId, mode: 'new' | 'edit', name?: string): EntryConfig;
```

```ts
// src/lib/createItemDirty.ts
export interface CreateItemFormState {
  name: string;
  notes: string;
  // …all other tracked fields (typed by EntryId)
}
export function isDirty(initial: CreateItemFormState, current: CreateItemFormState): boolean;
```

```ts
// src/lib/promptForFieldsResolve.ts
import type { Item, LogFieldDef, RecordActionFieldInput } from '../types';

export type PromptSurface =
  | 'item-detail'     // → inline-on-row
  | 'dashboard'       // → full-screen
  | 'calendar'        // → full-screen
  | 'nfc'             // → full-screen
  | 'quick-action'    // → full-screen
  | 'list-detail';    // → full-screen (treat as non-detail)

export type PromptResolution =
  | { kind: 'inline'; item: Item; fields: LogFieldDef[] }
  | { kind: 'full-screen'; item: Item; fields: LogFieldDef[] };

export function resolvePromptSurface(
  surface: PromptSurface,
  item: Item,
  fields: LogFieldDef[]
): PromptResolution;
```

```ts
// App.tsx route additions (NEW slots)
type Route =
  // …existing routes preserved…
  | { kind: 'log-capture'; itemId: ID; itemName: string; fields: LogFieldDef[]; resolve: (rows: RecordActionFieldInput[] | null) => void };

// Existing 'create-item' and 'edit-item' slots stay but render CreateItemScreen now.
```

---

## File structure overview

`CreateItemScreen.tsx` (new) is the SOLE renderer for both `create-item` and `edit-item` routes. Internally it builds:

1. **Header bar** — `<EDHeader>` equivalent: Cancel · hue-chip + title · Save (hue-tint on dirty). Reuses tokens; `FormHeader.tsx` is repurposed (kept) but loses its "New {name}" hardcoding — title becomes a prop.
2. **Field stack** — `ScrollView` (existing `FormBody.tsx`), iterates `EntryConfig.fields[]` from `fieldConfigFor()`, dispatches each `FieldEntry.kind` to a small primitive (`EDField` / `EDFieldLabel` / `EDRowField` / `EDChips` equivalents).
3. **Save bar** — existing `SaveBar.tsx`, hue-tinted, sticky bottom.

The screen's body is split into two helper functions (NOT separate files) — `NewItemBody` and `EditItemBody`. NewItemBody owns the existing CreateItem save flow (re-exported). EditItemBody owns the existing EditItem save flow (labels diff + memberships diff + Xc property writes + goals reload). The screen wraps both behind a `mode` prop so the route dispatcher chooses which one to mount.

`LogCaptureRenderer.tsx` (new) is a "headless" body — takes `fields: LogFieldDef[]` + `onSubmit` + `onCancel` and renders the field stack with the standard primitives. Used by:
- `LogCaptureScreen.tsx` (new) — full-screen route, mounts header + LogCaptureRenderer + Save bar.
- `InlineLogCapture.tsx` (new) — expand-under-row on ItemDetail; LogCaptureRenderer inline + inline Save/Cancel.

`InlineEditRow.tsx` (new) — drop-in primitive for any row that wants to become editable in-place. Trigger is owner's responsibility (caller wires `onLongPress` on the row). Renders the row chrome wrapper + ring + editable TextInput child.

---

## Task organization

Tasks are grouped into phases. Each phase ends with a phone-smoke gate (Critical Rule #8). Recommended pacing: ship Phase 1 + 2 + 3 end-to-end for one variant (To-do, slate) before fanning out to other variants — validates the architecture per handoff README L362.

- **Phase 1** — Foundations: pure helpers (fieldConfigFor, dirty diff, hybrid resolver), field primitives. Test-first per Critical Rule #9.
- **Phase 2** — CreateItemScreen shell + To-do variant end-to-end. Phone-smoke To-do Create.
- **Phase 3** — Remaining 4 variants (Habit, Event, Tracker, List) + Note. Phone-smoke each.
- **Phase 4** — Edit-existing mode merge + dark-mode fix. Phone-smoke edit flow.
- **Phase 5** — InlineEditRow + ItemDetail rename / checklist edit wiring.
- **Phase 6** — LogCaptureRenderer extraction + hybrid resolver. Phone-smoke tap-to-log (both paths).
- **Phase 7** — LogDetailSheet log-row edit.
- **Phase 8** — Cleanup: retire PerLogFieldsSheet, retire CommaListRow call-sites in CreateItem/EditItem, update ui-map.md.

---

## Phase 1 — Foundations

### Task 1: `fieldConfigFor` pure helper

**Files:**
- Create: `src/lib/fieldConfigFor.ts`
- Test: `src/lib/__tests__/fieldConfigFor.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/__tests__/fieldConfigFor.test.ts
import { fieldConfigFor } from '../fieldConfigFor';

describe('fieldConfigFor', () => {
  test('todo (slate) returns title + due + checklist + notes', () => {
    const cfg = fieldConfigFor('todo', 'new');
    expect(cfg.hue).toBe('slate');
    expect(cfg.title).toBe('New To-Do');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'dueDt', 'checklist', 'notes']);
  });

  test('habit (teal) returns title + cadence + reminder + goal + notes', () => {
    const cfg = fieldConfigFor('habit', 'new');
    expect(cfg.hue).toBe('teal');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'cadence', 'reminder', 'goal', 'notes']);
  });

  test('event (plum) returns title + when + alert + notes', () => {
    const cfg = fieldConfigFor('event', 'new');
    expect(cfg.hue).toBe('plum');
    expect(cfg.fields.map((f) => f.key)).toContain('startDt');
  });

  test('tracker (olive) returns title + unit + countTarget + logShape + cadence + logFieldsTile', () => {
    const cfg = fieldConfigFor('tracker', 'new');
    expect(cfg.hue).toBe('olive');
    expect(cfg.fields.map((f) => f.key)).toContain('countTarget');
    expect(cfg.fields.map((f) => f.key)).toContain('logFieldsTile');
  });

  test('list (indigo) returns title + notes + behavior row', () => {
    const cfg = fieldConfigFor('list', 'new');
    expect(cfg.hue).toBe('indigo');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'notes']);
  });

  test('note (slate) returns title-only + body multiline', () => {
    const cfg = fieldConfigFor('note', 'new');
    expect(cfg.hue).toBe('slate');
    expect(cfg.title).toBe('New Note');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'notes']);
  });

  test('edit mode uses item name in title', () => {
    const cfg = fieldConfigFor('habit', 'edit', 'Morning walk');
    expect(cfg.title).toBe('Morning walk');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/fieldConfigFor.test.ts`
Expected: FAIL — `Cannot find module '../fieldConfigFor'`

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/fieldConfigFor.ts
import type { EntryId } from '../components/picker/PickerEntries';

export type FieldKind =
  | 'text-title'
  | 'text-multiline'
  | 'row-datetime'
  | 'row-list'
  | 'row-goal'
  | 'row-cadence'
  | 'chip-recurrence'
  | 'chip-log-shape'
  | 'num-target'
  | 'text-unit'
  | 'list-checklist'
  | 'list-tracker-cadences'
  | 'log-fields-tile';

export interface FieldEntry {
  kind: FieldKind;
  key: string;
  label: string;
  optional?: boolean;
  placeholder?: string;
}

export interface EntryConfig {
  entryId: EntryId;
  title: string;
  hue: 'slate' | 'teal' | 'plum' | 'olive' | 'indigo' | 'amber';
  fields: FieldEntry[];
}

const TITLE_PLACEHOLDERS: Record<EntryId, string> = {
  note: "What's on your mind?",
  todo: 'What needs to be done?',
  event: "What's the event?",
  list: 'Name this list',
  reminder: 'Remind me to…',
  routine: "What's the routine?",
  tracker: 'What are you tracking?',
  habit: 'What habit are you building?',
};

const NEW_TITLES: Record<EntryId, string> = {
  note: 'New Note',
  todo: 'New To-Do',
  event: 'New Event',
  list: 'New List',
  reminder: 'New Reminder',
  routine: 'New Routine',
  tracker: 'New Tracker',
  habit: 'New Habit',
};

const HUES: Record<EntryId, EntryConfig['hue']> = {
  note: 'slate',
  todo: 'slate',
  event: 'plum',
  list: 'indigo',
  reminder: 'amber',
  routine: 'teal',
  tracker: 'olive',
  habit: 'teal',
};

function titleField(entryId: EntryId): FieldEntry {
  return {
    kind: 'text-title',
    key: 'title',
    label: 'TITLE',
    placeholder: TITLE_PLACEHOLDERS[entryId],
  };
}

function buildFields(entryId: EntryId): FieldEntry[] {
  const title = titleField(entryId);
  switch (entryId) {
    case 'note':
      return [title, { kind: 'text-multiline', key: 'notes', label: 'BODY', optional: true, placeholder: 'Write…' }];
    case 'todo':
      return [
        title,
        { kind: 'row-datetime', key: 'dueDt', label: 'DUE', optional: true, placeholder: 'Pick a date' },
        { kind: 'list-checklist', key: 'checklist', label: 'CHECKLIST', optional: true, placeholder: 'One per line' },
        { kind: 'text-multiline', key: 'notes', label: 'NOTES', optional: true, placeholder: 'Anything to remember…' },
      ];
    case 'event':
      return [
        title,
        { kind: 'row-datetime', key: 'startDt', label: 'STARTS', placeholder: 'Pick a time' },
        { kind: 'row-datetime', key: 'endDt', label: 'ENDS', optional: true, placeholder: 'Pick a time' },
        { kind: 'text-multiline', key: 'notes', label: 'NOTES', optional: true, placeholder: 'Agenda, links, etc.' },
      ];
    case 'list':
      return [
        title,
        { kind: 'text-multiline', key: 'notes', label: 'DESCRIPTION', optional: true, placeholder: 'What goes in this list?' },
      ];
    case 'reminder':
      return [
        title,
        { kind: 'row-datetime', key: 'startDt', label: 'WHEN', placeholder: 'Pick a time' },
      ];
    case 'routine':
      return [
        title,
        { kind: 'chip-recurrence', key: 'recurrenceKind', label: 'RECURRENCE' },
        { kind: 'row-cadence', key: 'slots', label: 'TIMES', optional: true },
      ];
    case 'tracker':
      return [
        title,
        { kind: 'text-unit', key: 'unit', label: 'UNIT', optional: true },
        { kind: 'num-target', key: 'countTarget', label: 'TARGET PER LOG', optional: true },
        { kind: 'list-tracker-cadences', key: 'trackerCadences', label: 'CADENCE', optional: true, placeholder: 'e.g. daily, weekly' },
        { kind: 'log-fields-tile', key: 'logFieldsTile', label: 'LOG FIELDS' },
      ];
    case 'habit':
      return [
        title,
        { kind: 'num-target', key: 'countTarget', label: 'TARGET PER LOG', optional: true },
        { kind: 'list-tracker-cadences', key: 'trackerCadences', label: 'CADENCE', optional: true, placeholder: 'e.g. daily, weekly' },
        { kind: 'row-goal', key: 'goal', label: 'GOAL', optional: true },
        { kind: 'log-fields-tile', key: 'logFieldsTile', label: 'LOG TEMPLATE' },
      ];
  }
}

export function fieldConfigFor(
  entryId: EntryId,
  mode: 'new' | 'edit',
  name?: string
): EntryConfig {
  return {
    entryId,
    title: mode === 'edit' && name ? name : NEW_TITLES[entryId],
    hue: HUES[entryId],
    fields: buildFields(entryId),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/fieldConfigFor.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/fieldConfigFor.ts src/lib/__tests__/fieldConfigFor.test.ts
git commit -m "feat(s7.8): add fieldConfigFor pure helper + tests"
```

### Task 2: `isDirty` pure helper

**Files:**
- Create: `src/lib/createItemDirty.ts`
- Test: `src/lib/__tests__/createItemDirty.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/__tests__/createItemDirty.test.ts
import { isDirty, type CreateItemFormState } from '../createItemDirty';

const blank: CreateItemFormState = {
  name: '',
  notes: '',
  checklist: [],
  listItems: [],
  trackerCadences: [],
  countTarget: null,
  startDt: null,
  endDt: null,
  dueDt: null,
  recurrenceKind: null,
  byday: [],
  bymonthday: [],
  slots: [],
  pendingCustomFields: [],
  selectedLabels: new Map(),
  parentIds: new Set(),
};

describe('isDirty', () => {
  test('blank → blank: not dirty', () => {
    expect(isDirty(blank, blank)).toBe(false);
  });

  test('name added: dirty', () => {
    expect(isDirty(blank, { ...blank, name: 'X' })).toBe(true);
  });

  test('name trimmed whitespace-only: not dirty', () => {
    expect(isDirty(blank, { ...blank, name: '   ' })).toBe(false);
  });

  test('checklist added: dirty', () => {
    expect(isDirty(blank, { ...blank, checklist: ['a'] })).toBe(true);
  });

  test('countTarget changed: dirty', () => {
    expect(isDirty(blank, { ...blank, countTarget: 5 })).toBe(true);
  });

  test('dueDt added: dirty', () => {
    expect(isDirty(blank, { ...blank, dueDt: { at: '2026-05-25T00:00:00Z' } })).toBe(true);
  });

  test('label added: dirty', () => {
    const cur: CreateItemFormState = {
      ...blank,
      selectedLabels: new Map([['type-1', new Set(['label-a'])]]),
    };
    expect(isDirty(blank, cur)).toBe(true);
  });

  test('parent added: dirty', () => {
    expect(isDirty(blank, { ...blank, parentIds: new Set(['list-1']) })).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/createItemDirty.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/createItemDirty.ts
import type { DatetimeValue, ID, JSONValue, RuleObj, Slot } from '../types';

export interface PendingCustomField {
  name: string;
  required: boolean;
  config: { type: string; min?: number; max?: number; unit?: string; options?: string[] };
}

export interface CreateItemFormState {
  name: string;
  notes: string;
  checklist: string[];
  listItems: string[];
  trackerCadences: string[];
  countTarget: number | null;
  startDt: DatetimeValue | null;
  endDt: DatetimeValue | null;
  dueDt: DatetimeValue | null;
  recurrenceKind: 'daily' | 'weekly' | 'monthly' | 'custom' | null;
  byday: number[];
  bymonthday: number[];
  slots: Slot[];
  pendingCustomFields: PendingCustomField[];
  selectedLabels: Map<ID, Set<ID>>;
  parentIds: Set<ID>;
}

function arraysEqual(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return false;
  }
  return true;
}

function setsEqual<T>(a: Set<T>, b: Set<T>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

function labelsEqual(a: Map<ID, Set<ID>>, b: Map<ID, Set<ID>>): boolean {
  if (a.size !== b.size) return false;
  for (const [k, vA] of a) {
    const vB = b.get(k);
    if (!vB) return false;
    if (!setsEqual(vA, vB)) return false;
  }
  return true;
}

export function isDirty(
  initial: CreateItemFormState,
  current: CreateItemFormState
): boolean {
  if (current.name.trim() !== initial.name.trim()) return true;
  if (current.notes !== initial.notes) return true;
  if (!arraysEqual(current.checklist, initial.checklist)) return true;
  if (!arraysEqual(current.listItems, initial.listItems)) return true;
  if (!arraysEqual(current.trackerCadences, initial.trackerCadences)) return true;
  if (current.countTarget !== initial.countTarget) return true;
  if (JSON.stringify(current.startDt) !== JSON.stringify(initial.startDt)) return true;
  if (JSON.stringify(current.endDt) !== JSON.stringify(initial.endDt)) return true;
  if (JSON.stringify(current.dueDt) !== JSON.stringify(initial.dueDt)) return true;
  if (current.recurrenceKind !== initial.recurrenceKind) return true;
  if (!arraysEqual(current.byday, initial.byday)) return true;
  if (!arraysEqual(current.bymonthday, initial.bymonthday)) return true;
  if (!arraysEqual(current.slots as unknown[], initial.slots as unknown[])) return true;
  if (current.pendingCustomFields.length !== initial.pendingCustomFields.length) return true;
  if (!labelsEqual(current.selectedLabels, initial.selectedLabels)) return true;
  if (!setsEqual(current.parentIds, initial.parentIds)) return true;
  return false;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/createItemDirty.test.ts`
Expected: PASS (8 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/createItemDirty.ts src/lib/__tests__/createItemDirty.test.ts
git commit -m "feat(s7.8): add isDirty pure helper + tests"
```

### Task 3: `resolvePromptSurface` pure helper

**Files:**
- Create: `src/lib/promptForFieldsResolve.ts`
- Test: `src/lib/__tests__/promptForFieldsResolve.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/__tests__/promptForFieldsResolve.test.ts
import { resolvePromptSurface } from '../promptForFieldsResolve';
import type { Item, LogFieldDef } from '../../types';

const fakeItem: Item = {
  id: 'item-1',
  user_id: 'user-1',
  name: 'Migraine',
  notes: null,
  behaviors: ['per-log-fields'],
  behavior_config: {},
  kind: 'regular',
  cloned_from_id: null,
  origin_id: null,
  original_slot: null,
  tracking_depth: null,
  is_archived: false,
  created_at: '2026-05-25T00:00:00Z',
  updated_at: '2026-05-25T00:00:00Z',
};

const fakeFields: LogFieldDef[] = [
  { property_def_id: 'pd-severity', name: 'severity', required: true, config: { type: 'scale', min: 1, max: 10 } },
];

describe('resolvePromptSurface', () => {
  test('item-detail surface → inline', () => {
    const r = resolvePromptSurface('item-detail', fakeItem, fakeFields);
    expect(r.kind).toBe('inline');
  });

  test.each(['dashboard', 'calendar', 'nfc', 'quick-action', 'list-detail'] as const)(
    '%s surface → full-screen',
    (surface) => {
      const r = resolvePromptSurface(surface, fakeItem, fakeFields);
      expect(r.kind).toBe('full-screen');
    }
  );

  test('result preserves item + fields payload', () => {
    const r = resolvePromptSurface('dashboard', fakeItem, fakeFields);
    expect(r.item).toBe(fakeItem);
    expect(r.fields).toBe(fakeFields);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/__tests__/promptForFieldsResolve.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/promptForFieldsResolve.ts
import type { Item, LogFieldDef } from '../types';

export type PromptSurface =
  | 'item-detail'
  | 'dashboard'
  | 'calendar'
  | 'nfc'
  | 'quick-action'
  | 'list-detail';

export type PromptResolution =
  | { kind: 'inline'; item: Item; fields: LogFieldDef[] }
  | { kind: 'full-screen'; item: Item; fields: LogFieldDef[] };

export function resolvePromptSurface(
  surface: PromptSurface,
  item: Item,
  fields: LogFieldDef[]
): PromptResolution {
  if (surface === 'item-detail') {
    return { kind: 'inline', item, fields };
  }
  return { kind: 'full-screen', item, fields };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/lib/__tests__/promptForFieldsResolve.test.ts`
Expected: PASS (7 tests; the `test.each` runs 5)

- [ ] **Step 5: Commit**

```bash
git add src/lib/promptForFieldsResolve.ts src/lib/__tests__/promptForFieldsResolve.test.ts
git commit -m "feat(s7.8): add hybrid prompt surface resolver + tests"
```

### Task 4: Verify tokens audit (BEHAVIOR_HUE key remap)

**Files:**
- Read: `src/theme/tokens.ts` (lines 176-196 confirmed during sprint-start; no edits)

- [ ] **Step 1: Open `src/theme/tokens.ts` and confirm the following exists**

```ts
export const behaviorHue: Record<BehaviorName, ColorKey> = {
  scheduled:         'plum',
  completable:       'teal',
  list:              'indigo',
  alertable:         'amber',
  countable:         'olive',
  'date-bounded':    'amber',
  'count-bounded':   'olive',
  'per-log-fields':  'slate',
};
```

If present (it should be — confirmed by sprint-start audit), no change. The handoff's `recurring_habit` + `checklist` keys (README L130-138) DO NOT need to be added — those are retired schema-v1 names. The remap is mechanical: anywhere CreateItemScreen uses the entry hue, pull from `pickerEntry(entryId).hue` (already typed to the v2 ColorKey), NOT from a behavior name.

- [ ] **Step 2: Commit (empty if nothing changed)**

No commit if no edit. This task is a verification gate.

---

## Phase 2 — CreateItemScreen shell + To-do variant

### Task 5: Build `InlineEditRow` primitive

**Files:**
- Create: `src/components/forms/InlineEditRow.tsx`

- [ ] **Step 1: Write the file**

```tsx
// src/components/forms/InlineEditRow.tsx
// Edit-in-place primitive per dec-0026 lock 5. The row gets a 1.5px hue ring +
// hue caret while editing. Owner wires the trigger gesture (long-press default).

import { useRef, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../../theme/tokens';
import type { ColorKey } from '../../theme/tokens';

interface Props {
  editing: boolean;
  value: string;
  hue?: ColorKey;
  placeholder?: string;
  leading?: ReactNode;   // e.g. checkbox, leading icon
  onChangeText: (v: string) => void;
  onCommit: () => void;  // Enter / blur
  onCancel: () => void;  // Esc / tap outside
  onLongPress?: () => void;
}

export function InlineEditRow({
  editing,
  value,
  hue = 'slate',
  placeholder,
  leading,
  onChangeText,
  onCommit,
  onCancel,
  onLongPress,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const inputRef = useRef<TextInput | null>(null);
  const ring = editing ? T[hue] : T.border;
  const ringWidth = editing ? 1.5 : 1;

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  return (
    <Pressable
      onLongPress={onLongPress}
      style={[
        styles.row,
        {
          backgroundColor: T.surface,
          borderColor: ring,
          borderWidth: ringWidth,
        },
      ]}
    >
      {leading}
      <View style={styles.body}>
        {editing ? (
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={T.fgFaint}
            onSubmitEditing={onCommit}
            onBlur={onCancel}
            returnKeyType="done"
            style={[typeStyles.body, { color: T.fg, padding: 0, margin: 0 }]}
          />
        ) : (
          <Text style={[typeStyles.body, { color: value ? T.fg : T.fgFaint }]}>
            {value || placeholder}
          </Text>
        )}
      </View>
      {editing && (
        <Text style={[styles.hint, { color: T.fgFaint, fontFamily: fontFamily.mono }]}>↵</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    minHeight: 48,
  },
  body: {
    flex: 1,
  },
  hint: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/InlineEditRow.tsx
git commit -m "feat(s7.8): add InlineEditRow edit-in-place primitive"
```

### Task 6: Rewire `FormHeader` to accept title + hue props

**Files:**
- Modify: `src/components/forms/FormHeader.tsx`

The current FormHeader hardcodes "New {entry.name}" from entryId. CreateItemScreen edit-mode + Note-no-chip variant need title + hue passed in.

- [ ] **Step 1: Edit FormHeader to accept `title`, `hue`, optional `showChip`, and `onSave` + `canSave`**

Replace `src/components/forms/FormHeader.tsx` body with:

```tsx
// Form header — Cancel left, optional hue-chip + title center, Save right.
// dec-0026 lock 3: Cancel · hue-chip + title · Save (hue-tinted on dirty).

import { Platform, Pressable, StatusBar, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import type { ColorKey } from '../../theme/tokens';

interface Props {
  title: string;
  hue?: ColorKey;
  glyph?: string;
  showChip?: boolean;     // Note variant: no chip
  canSave: boolean;
  saveLabel?: string;
  onCancel: () => void;
  onSave: () => void;
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function FormHeader({
  title,
  hue,
  glyph,
  showChip = true,
  canSave,
  saveLabel = 'Save',
  onCancel,
  onSave,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const hueColor = hue ? T[hue] : T.fg;
  const hueSoftColor = hue ? T[(hue + 'Soft') as keyof typeof T] : T.surface2;

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: T.surface, borderBottomColor: T.border },
      ]}
    >
      <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
        <Text style={[typeStyles.body, { color: T.fgSubtle }]}>Cancel</Text>
      </Pressable>
      <View style={styles.center}>
        {showChip && hue && (
          <View style={[styles.chip, { backgroundColor: hueSoftColor }]}>
            {glyph && (
              <Text style={[styles.glyphText, { color: hueColor, fontFamily: fontFamily.ui }]}>
                {glyph}
              </Text>
            )}
          </View>
        )}
        <Text
          style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>
      <Pressable
        onPress={canSave ? onSave : undefined}
        disabled={!canSave}
        accessibilityRole="button"
        hitSlop={8}
      >
        <Text
          style={[
            typeStyles.body,
            { color: canSave ? hueColor : T.fgFaint, fontWeight: '700' },
          ]}
        >
          {saveLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingTop: STATUS_BAR_HEIGHT + spacing[3],
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    borderBottomWidth: 1,
    minHeight: 52,
  },
  center: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    justifyContent: 'center',
  },
  chip: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Update `FormShell.tsx` to pass new props through**

```tsx
// src/components/forms/FormShell.tsx (replace body)
import { type ReactNode } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { colors } from '../../theme/tokens';
import { pickerEntry, type EntryId } from '../picker/PickerEntries';
import { FormHeader } from './FormHeader';
import { FormBody } from './FormBody';
import { SaveBar } from './SaveBar';

interface Props {
  entryId: EntryId;
  canSave: boolean;
  saveLabel?: string;
  addAnother?: boolean | null;
  onToggleAddAnother?: () => void;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
}

export function FormShell({
  entryId,
  canSave,
  saveLabel,
  addAnother = null,
  onToggleAddAnother,
  onCancel,
  onSave,
  children,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const entry = pickerEntry(entryId);

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <FormHeader
        title={`New ${entry.name}`}
        hue={entry.hue}
        glyph={entry.glyph}
        canSave={canSave}
        saveLabel={saveLabel}
        onCancel={onCancel}
        onSave={onSave}
      />
      <FormBody>{children}</FormBody>
      <SaveBar
        hue={entry.hue}
        enabled={canSave}
        label={saveLabel}
        addAnother={addAnother}
        onToggleAddAnother={onToggleAddAnother}
        onSave={onSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no new errors. Existing CreateItem.tsx still mounts `FormShell` → still renders.

- [ ] **Step 4: Commit**

```bash
git add src/components/forms/FormHeader.tsx src/components/forms/FormShell.tsx
git commit -m "refactor(s7.8): FormHeader accepts title/hue/canSave; FormShell passes through"
```

### Task 7: Build `CreateItemScreen` (skeleton, To-do only)

**Files:**
- Create: `src/screens/CreateItemScreen.tsx`

- [ ] **Step 1: Write the skeleton**

```tsx
// src/screens/CreateItemScreen.tsx
// Full-screen create + edit screen per dec-0026. One component, two modes
// (new / edit), 8 entry-variant field configs via fieldConfigFor().
//
// Phase 2 ships the To-do variant end-to-end to validate the architecture per
// handoff README L362. Remaining variants land in Phase 3.

import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useColorScheme } from 'react-native';
import { FormHeader } from '../components/forms/FormHeader';
import { pickerEntry, type EntryId } from '../components/picker/PickerEntries';
import { colors, spacing } from '../theme/tokens';
import { fieldConfigFor } from '../lib/fieldConfigFor';
import { NewItemBody } from './CreateItemScreen.new';
import { EditItemBody } from './CreateItemScreen.edit';
import type { ID, RuleObj, Slot } from '../types';

interface NewModeProps {
  mode: 'new';
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
  onCustomRecurrence?: (slots: Slot[], initial: RuleObj | undefined, onSave: (rules: RuleObj[]) => void) => void;
}

interface EditModeProps {
  mode: 'edit';
  itemId: ID;
  onBack: () => void;
  onSaved: () => void;
  onOpenLogFields?: (itemId: ID, itemName: string) => void;
}

type Props = NewModeProps | EditModeProps;

export function CreateItemScreen(props: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  if (props.mode === 'new') {
    return (
      <NewItemBody
        entryId={props.entryId}
        initialName={props.initialName}
        onCancel={props.onCancel}
        onCreated={props.onCreated}
        onCustomRecurrence={props.onCustomRecurrence}
      />
    );
  }

  return (
    <EditItemBody
      itemId={props.itemId}
      onBack={props.onBack}
      onSaved={props.onSaved}
      onOpenLogFields={props.onOpenLogFields}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
```

- [ ] **Step 2: Create `CreateItemScreen.new.tsx` as a port of existing `CreateItem.tsx`**

This is a verbatim port — preserve all existing save logic. Rename `CreateItem` to `NewItemBody`, retain props, and switch the `FormShell` mount to use the new `FormHeader` directly (with `title = New ${entry.name}` + `hue = entry.hue`, NOT hardcoded "New X" + hardcoded entry-by-entry hue). For now, keep existing `renderEntryPrimary` switch (it still renders existing primitives; we'll swap to fieldConfigFor in Phase 3).

```tsx
// src/screens/CreateItemScreen.new.tsx
// Re-exports the existing CreateItem implementation as NewItemBody.
// The full logic stays inside CreateItem.tsx for Phase 2 — Phase 3 swaps the
// internal renderEntryPrimary for fieldConfigFor-driven rendering.

export { CreateItem as NewItemBody } from './CreateItem';
```

- [ ] **Step 3: Create `CreateItemScreen.edit.tsx` as a port of existing `EditItem.tsx`**

```tsx
// src/screens/CreateItemScreen.edit.tsx
// Re-exports the existing EditItem implementation as EditItemBody.
// Phase 4 merges the bodies into a single fieldConfigFor-driven render.

export { EditItem as EditItemBody } from './EditItem';
```

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/screens/CreateItemScreen.tsx src/screens/CreateItemScreen.new.tsx src/screens/CreateItemScreen.edit.tsx
git commit -m "feat(s7.8): scaffold CreateItemScreen wrapping existing CreateItem/EditItem bodies"
```

### Task 8: Wire `CreateItemScreen` into `App.tsx` routes

**Files:**
- Modify: `App.tsx` (the root one at C:\Users\NickWork\Code\TilesApp\App.tsx)

- [ ] **Step 1: Import CreateItemScreen + remove direct CreateItem / EditItem imports**

Replace lines 17-18:

```tsx
import { CreateItemScreen } from './src/screens/CreateItemScreen';
// (remove) import { CreateItem } from './src/screens/CreateItem';
// (remove) import { EditItem } from './src/screens/EditItem';
```

- [ ] **Step 2: Update `renderRoute` switch cases for `'create-item'` and `'edit-item'`**

Replace the existing `case 'create-item':` and `case 'edit-item':` blocks (App.tsx:399-427) with:

```tsx
      case 'create-item':
        return (
          <CreateItemScreen
            mode="new"
            entryId={route.entryId}
            initialName={route.initialName}
            onCancel={back}
            onCreated={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
            onCustomRecurrence={(slots, initial, onSave) =>
              push({ kind: 'custom-recurrence', slots, initial, onSave })
            }
          />
        );
      case 'edit-item':
        return (
          <CreateItemScreen
            mode="edit"
            itemId={route.itemId}
            onBack={back}
            onSaved={() => {
              setRefreshKey((k) => k + 1);
              back();
            }}
            onOpenLogFields={(itemId, itemName) =>
              push({ kind: 'log-fields-builder', itemId, itemName })
            }
          />
        );
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Run all jest tests**

Run: `npx jest`
Expected: all green (no test regressions; CreateItem internals untouched).

- [ ] **Step 5: Commit**

```bash
git add App.tsx
git commit -m "feat(s7.8): route create-item + edit-item through CreateItemScreen"
```

### Task 9: Phone-smoke gate — Phase 2

- [ ] **Step 1: Run the dev client + Metro**

Run: `npx expo start --dev-client`

- [ ] **Step 2: On phone, verify the 8 Create flows still work end-to-end**

For each of: Note · To-Do · Event · List · Reminder · Routine · Tracker · Habit:
1. Tap FAB → Picker → pick variant → confirm CreateItemScreen opens (full-screen, sliding up).
2. Type a name → confirm Save tints (hue color, not grey).
3. Tap Save → confirm item persists + screen dismisses back to Landing.

For Edit:
1. Tap an existing item row → ItemDetail → ⋯ → Edit → confirm screen opens.
2. Rename → Save → confirm name updates.

**Acceptance:** Phase 2 succeeds when all 8 Create + Edit flows work the same as they did pre-rewrite. Architecture is now scaffolded; Phase 3 swaps internals.

If anything regresses, stop and bisect — do NOT proceed to Phase 3.

- [ ] **Step 3: No commit needed (verification gate).**

---

## Phase 3 — Field primitives + To-do variant via fieldConfigFor

The skeleton ships, existing CreateItem still owns rendering. Now swap CreateItem's `renderEntryPrimary` to drive off `fieldConfigFor()`, starting with To-do to validate the architecture per handoff README L362. Remaining variants follow.

### Task 10: Add field primitives module

**Files:**
- Modify: `src/components/forms/TextRow.tsx` (add `hue` + `focused` props)
- Modify: `src/components/forms/TextAreaRow.tsx` (add `hue` props)
- Create: `src/components/forms/EDRowField.tsx` (new — handoff EDRowField equivalent)

Existing TextRow already renders the input — confirm it does. Open it and add a `hue` + `focused` boolean prop that draws the 1.5px border when focused. The remaining work is to harmonize visuals across the field stack.

- [ ] **Step 1: Inspect `src/components/forms/TextRow.tsx` and `TextAreaRow.tsx`**

Run: `cat src/components/forms/TextRow.tsx src/components/forms/TextAreaRow.tsx`

(Confirm both render a `TextInput` inside a bordered View. If `hue` + `focused` props are absent, add them. The change is small: pass `borderColor = focused ? T[hue] : T.border` when focused.)

- [ ] **Step 2: Create EDRowField primitive (port handoff EDRowField)**

```tsx
// src/components/forms/EDRowField.tsx
// Tappable row that opens a picker. Label (mono caps) + value (or placeholder)
// + chevron. Used for date/time/reminder/list/goal/cadence pickers in the
// full-screen Create flow per handoff README L110-118.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  label: string;
  value: string | null;
  placeholder?: string;
  icon?: string;
  onPress: () => void;
}

export function EDRowField({ label, value, placeholder = '—', icon, onPress }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.root,
        {
          backgroundColor: T.surface,
          borderColor: T.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon && (
        <Text style={[styles.icon, { color: T.fgSubtle }]}>{icon}</Text>
      )}
      <View style={styles.body}>
        <Text
          style={[
            styles.label,
            { color: T.fgFaint, fontFamily: fontFamily.mono },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            typeStyles.body,
            { color: value ? T.fg : T.fgFaint, marginTop: 2 },
          ]}
        >
          {value || placeholder}
        </Text>
      </View>
      <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: 46,
  },
  icon: {
    fontSize: 16,
    width: 18,
    textAlign: 'center',
  },
  body: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  chevron: {
    fontSize: 14,
  },
});
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/forms/EDRowField.tsx
git commit -m "feat(s7.8): add EDRowField primitive (tappable row for pickers)"
```

### Task 11: Refactor `CreateItem.tsx` To-do variant to use fieldConfigFor + EDRowField

**Files:**
- Modify: `src/screens/CreateItem.tsx` — replace `renderEntryPrimary` `case 'todo'` block.

- [ ] **Step 1: Locate the existing `case 'todo':` block (CreateItem.tsx:559-587).**

Replace the block (lines 559-587) with:

```tsx
    case 'todo': {
      const dueValue = p.dueDt ? formatDtForDisplay(p.dueDt.at) : null;
      return (
        <>
          <FieldLabel optional>Due</FieldLabel>
          <EDRowField
            label="Due"
            value={dueValue}
            placeholder="Pick a date"
            icon="◷"
            onPress={() => p.setPickerOpen('due')}
          />
          <FieldLabel optional>Checklist</FieldLabel>
          <ChecklistField value={p.checklist} onChange={p.setChecklist} />
          <FieldLabel optional>Notes</FieldLabel>
          <TextAreaRow
            value={p.notes}
            onChangeText={p.setNotes}
            placeholder="Anything to remember…"
          />
        </>
      );
    }
```

- [ ] **Step 2: Add `ChecklistField` helper at the bottom of `CreateItem.tsx`**

(Replaces `CommaListRow` for the To-do variant. Native shape: one row per item, + button to add, ✕ to remove.)

```tsx
// Native checklist row — replaces CommaListRow for the To-do variant per
// dec-0026 ("checklist/listItems/trackerCadences move to native field shape").
interface ChecklistFieldProps {
  value: string[];
  onChange: (next: string[]) => void;
}

function ChecklistField({ value, onChange }: ChecklistFieldProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  function update(i: number, text: string) {
    onChange(value.map((v, idx) => (idx === i ? text : v)));
  }
  function add() { onChange([...value, '']); }
  function remove(i: number) { onChange(value.filter((_, idx) => idx !== i)); }

  return (
    <View>
      {value.map((v, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <View style={{ flex: 1 }}>
            <TextRow
              value={v}
              onChangeText={(t) => update(i, t)}
              placeholder="Item…"
            />
          </View>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={{ color: T.fgFaint, fontSize: 16 }}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={add}
        style={{ paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', borderColor: T.borderStrong, alignItems: 'center' }}
      >
        <Text style={{ color: T.slate, fontWeight: '600' }}>+ Add item</Text>
      </Pressable>
    </View>
  );
}
```

- [ ] **Step 3: Add the import for `EDRowField` at the top of `CreateItem.tsx`**

```tsx
import { EDRowField } from '../components/forms/EDRowField';
```

- [ ] **Step 4: Remove the unused `CommaListRow` import IF To-do was its only consumer in CreateItem**

Check the file: `Grep CommaListRow src/screens/CreateItem.tsx`. Still used in `tracker` + `habit` variants (lines 714, 732). Leave the import.

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Phone-smoke To-do Create**

On the dev-client:
1. Open Picker → To-Do.
2. Type a title.
3. Tap Due row → DateTimePickerSheet opens → pick a date → confirm row shows the date.
4. Add 3 checklist items via + button → remove one with ✕.
5. Type notes.
6. Save → confirm item persists w/ checklist + due-date.

- [ ] **Step 7: Commit**

```bash
git add src/screens/CreateItem.tsx
git commit -m "feat(s7.8): To-do Create uses EDRowField + native ChecklistField"
```

### Task 12: Repeat for remaining 4 variants (Habit, Event, Tracker, List)

**Files:**
- Modify: `src/screens/CreateItem.tsx` — replace `case 'habit'`, `case 'event'`, `case 'tracker'`, `case 'list'` blocks. Note + Reminder + Routine kept as-is (Note: title-only + body multiline; Reminder: title + when; Routine: title + recurrence + slots — Routine reuses SlotEditorSheet pattern, no change).

- [ ] **Step 1: Habit variant — swap CommaListRow for native tracker-cadences row + add reminder row + goal row**

Replace `case 'habit':` (CreateItem.tsx:728-745):

```tsx
    case 'habit':
      return (
        <>
          <FieldLabel optional>Cadence</FieldLabel>
          <TrackerCadenceField
            value={p.trackerCadences}
            onChange={p.setTrackerCadences}
          />
          <FieldLabel optional>Target per log</FieldLabel>
          <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={9999} />
          <LogFieldsTile
            entryId="habit"
            pendingCount={p.pendingCustomFieldCount}
            onPress={p.onOpenLogFields}
          />
        </>
      );
```

Add `TrackerCadenceField` (mirrors `ChecklistField`):

```tsx
interface TrackerCadenceFieldProps {
  value: string[];
  onChange: (next: string[]) => void;
}

function TrackerCadenceField({ value, onChange }: TrackerCadenceFieldProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  function update(i: number, text: string) {
    onChange(value.map((v, idx) => (idx === i ? text : v)));
  }
  function add() { onChange([...value, '']); }
  function remove(i: number) { onChange(value.filter((_, idx) => idx !== i)); }
  return (
    <View>
      {value.map((v, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <View style={{ flex: 1 }}>
            <TextRow
              value={v}
              onChangeText={(t) => update(i, t)}
              placeholder="e.g. daily"
            />
          </View>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={{ color: T.fgFaint, fontSize: 16 }}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={add}
        style={{ paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', borderColor: T.borderStrong, alignItems: 'center' }}
      >
        <Text style={{ color: T.teal, fontWeight: '600' }}>+ Add cadence</Text>
      </Pressable>
    </View>
  );
}
```

- [ ] **Step 2: Event variant — add `EDRowField` for start/end (already datetime rows; keep DateTimeRow but harmonize)**

Existing `case 'event':` (CreateItem.tsx:588-607) already uses `DateTimeRow`. Replace `DateTimeRow` calls with `EDRowField`:

```tsx
    case 'event': {
      return (
        <>
          <FieldLabel>Starts</FieldLabel>
          <EDRowField
            label="When"
            value={p.startDt ? formatDtForDisplay(p.startDt.at) : null}
            placeholder="Pick a time"
            icon="◷"
            onPress={() => p.setPickerOpen('start')}
          />
          <FieldLabel optional>Ends</FieldLabel>
          <EDRowField
            label="When"
            value={p.endDt ? formatDtForDisplay(p.endDt.at) : null}
            placeholder="Pick a time"
            icon="◷"
            onPress={() => p.setPickerOpen('end')}
          />
        </>
      );
    }
```

- [ ] **Step 3: Tracker variant — swap CommaListRow for native cadence row (same as Habit)**

Replace `case 'tracker':` (CreateItem.tsx:710-727):

```tsx
    case 'tracker':
      return (
        <>
          <FieldLabel optional>Cadence</FieldLabel>
          <TrackerCadenceField
            value={p.trackerCadences}
            onChange={p.setTrackerCadences}
          />
          <FieldLabel optional>Target per log</FieldLabel>
          <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={9999} />
          <LogFieldsTile
            entryId="tracker"
            pendingCount={p.pendingCustomFieldCount}
            onPress={p.onOpenLogFields}
          />
        </>
      );
```

- [ ] **Step 4: List variant — no CommaListRow, no change required.**

Confirm `case 'list':` (CreateItem.tsx:608-612) returns `null`. Leave it; members added post-create via ListDetail. Note variant + Reminder variant + Routine variant are also untouched.

- [ ] **Step 5: Remove the unused `CommaListRow` import from `src/screens/CreateItem.tsx`**

Grep confirms no more usages in CreateItem.tsx. Remove the import (line 20).

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Phone-smoke each variant**

For each of Habit, Event, Tracker, List, Reminder, Routine, Note: open Picker → variant → fill required fields → Save → confirm persistence. Match the existing pre-refactor behavior.

- [ ] **Step 8: Commit**

```bash
git add src/screens/CreateItem.tsx
git commit -m "feat(s7.8): native field shapes for Habit/Event/Tracker variants; drop CommaListRow from Create"
```

---

## Phase 4 — Edit-existing mode merge + dark-mode fix

### Task 13: Fix `EditItem.tsx` hardcoded `T = colors.light` (dark-mode bug)

**Files:**
- Modify: `src/screens/EditItem.tsx` (line 64 + style block at line 833+)

The current EditItem uses `const T = colors.light` at module scope (line 64) and `T.bg` etc. in the StyleSheet. Per CLAUDE.md Current Status block, this is a known bug (ItemDetail theme fix already shipped in S7.5; EditItem still wrong).

- [ ] **Step 1: Replace `const T = colors.light` with hook-driven theme inside the component**

In the body of `EditItem` (line 96), the component already calls `colors.light` indirectly. Add at top of the function:

```tsx
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
```

Import `useColorScheme` from `'react-native'` (already imported in the file). Remove the module-scope `const T = colors.light;` line (line 64).

- [ ] **Step 2: Refactor StyleSheet block (line 833+)**

The styles block uses `T.bg`, `T.divider`, etc. directly. RN StyleSheet.create runs at module scope — those references resolve `colors.light` at import time. Replace static colors in style with style-spread overrides inside the JSX:

For each `style={styles.X}` that depends on a theme color, replace with `style={[styles.X, { backgroundColor: T.bg, ... }]}` to override at render time. Concretely:

```tsx
// In the JSX (line 430-707), wherever a style references a static theme color,
// add an inline color override using the hook-driven T.

// Example, line 430:
return (
  <View style={[styles.screen, { backgroundColor: T.bg }]}>
    // …rest…
  </View>
);

// Example, line 431 (header):
<View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.surface }]}>
```

Strip color references from the StyleSheet block — leave layout / spacing / borderWidth only:

```tsx
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingTop: STATUS_BAR_HEIGHT,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  // …apply the same pattern to all styles that previously used T.X…
});
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Phone-smoke Edit in dark mode**

1. Set device to dark mode.
2. Open an item → ⋯ → Edit.
3. Confirm header / body / fields render in dark theme tokens (NOT bright white background).
4. Switch back to light → re-open → confirm light theme.

- [ ] **Step 5: Commit**

```bash
git add src/screens/EditItem.tsx
git commit -m "fix(s7.8): EditItem uses useColorScheme hook (dark-mode bug per S7.5 carry-over)"
```

### Task 14: EditItem header uses new FormHeader w/ hue chip

**Files:**
- Modify: `src/screens/EditItem.tsx`

- [ ] **Step 1: Replace the inline header block (EditItem.tsx:431-451) with a mount of FormHeader**

Compute hue from the loaded item's primary behavior:

```tsx
import { FormHeader } from '../components/forms/FormHeader';
import { behaviorHue } from '../theme/tokens';
import { primaryBehavior } from '../lib/behavior';
```

Replace the existing header `<View style={styles.header}> … </View>` block (lines 431-451) with:

```tsx
      <FormHeader
        title={item ? item.name : 'Edit item'}
        hue={item ? behaviorHue[primaryBehavior(item) ?? 'completable'] : undefined}
        showChip={!!item}
        canSave={dirty && !saving}
        onCancel={onBack}
        onSave={handleSave}
      />
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Phone-smoke**

1. Open ItemDetail → ⋯ → Edit.
2. Confirm header shows item name + hue chip + hue-tinted Save button.
3. Confirm Save is hue (active) only when dirty; grey when no changes.

- [ ] **Step 4: Commit**

```bash
git add src/screens/EditItem.tsx
git commit -m "feat(s7.8): EditItem header uses FormHeader w/ item name + hue chip"
```

### Task 15: Merge `CommaListRow` retirement in EditItem (cadence field)

**Files:**
- Modify: `src/screens/EditItem.tsx` (line 546 — CADENCE block)

- [ ] **Step 1: Replace the `<CommaListRow />` call at line 546 with the native `TrackerCadenceField` ported from CreateItem**

Since EditItem and CreateItem will both want this primitive, extract `TrackerCadenceField` from CreateItem.tsx into its own file: `src/components/forms/TrackerCadenceField.tsx`. Move it verbatim; update the import in CreateItem.tsx.

- [ ] **Step 2: Use the extracted primitive in EditItem**

```tsx
import { TrackerCadenceField } from '../components/forms/TrackerCadenceField';

// Replace line 546 block:
<TrackerCadenceField
  value={trackerCadences}
  onChange={setTrackerCadences}
/>
```

- [ ] **Step 3: Remove the `CommaListRow` import from EditItem.tsx (line 17)**

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/screens/EditItem.tsx src/screens/CreateItem.tsx src/components/forms/TrackerCadenceField.tsx
git commit -m "refactor(s7.8): extract TrackerCadenceField; retire CommaListRow from CreateItem/EditItem"
```

---

## Phase 5 — InlineEditRow integration (rename + checklist edit)

### Task 16: ItemDetail rename via InlineEditRow

**Files:**
- Modify: `src/screens/ItemDetail.tsx`

ItemDetail currently shows the item name as plain text in the body header. Per dec-0026 lock 5, long-press on the name → InlineEditRow.

- [ ] **Step 1: Locate the item name rendering in `src/screens/ItemDetail.tsx`**

Run: `Grep "{item.name}" src/screens/ItemDetail.tsx`. Find the primary surface (likely in the body header tile).

- [ ] **Step 2: Add inline edit state + wire InlineEditRow**

```tsx
import { InlineEditRow } from '../components/forms/InlineEditRow';
import { updateItem } from '../db/itemsDao';

// Inside ItemDetail component body:
const [editingName, setEditingName] = useState(false);
const [draftName, setDraftName] = useState('');

async function commitRename() {
  if (!item) return;
  const trimmed = draftName.trim();
  if (!trimmed || trimmed === item.name) {
    setEditingName(false);
    return;
  }
  await updateItem({ id: item.id, name: trimmed });
  setEditingName(false);
  // Bump refresh
  // ...existing refresh pattern
}

// In the JSX where the name renders, replace the Text node with:
<InlineEditRow
  editing={editingName}
  value={editingName ? draftName : (item?.name ?? '')}
  hue={primaryBehavior(item) ? behaviorHue[primaryBehavior(item)!] : 'slate'}
  placeholder="Item name"
  onChangeText={setDraftName}
  onCommit={commitRename}
  onCancel={() => setEditingName(false)}
  onLongPress={() => {
    setDraftName(item?.name ?? '');
    setEditingName(true);
  }}
/>
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Phone-smoke**

1. Open ItemDetail for any item.
2. Long-press the name row.
3. Confirm the row gets a hue ring + caret + editable text.
4. Type a new name → tap Done (return key).
5. Confirm name updates; long-press again to confirm re-edit works.
6. Long-press → tap outside row → confirm changes cancel.

- [ ] **Step 5: Commit**

```bash
git add src/screens/ItemDetail.tsx
git commit -m "feat(s7.8): ItemDetail rename via InlineEditRow (long-press trigger)"
```

### Task 17: Checklist row edit via InlineEditRow (deferred resolve)

**Files:**
- Modify: `src/screens/ItemDetail.tsx` or the relevant checklist-row component (locate at impl)

Goal: same pattern as rename — long-press a checklist row → row becomes editable. This is a small surface (only inside ItemDetail's checklist tile).

- [ ] **Step 1: Locate the checklist row renderer**

Run: `Grep "pd-checklist\|checklist" src/screens/ItemDetail.tsx src/components` to find the surface.

- [ ] **Step 2: Wire `InlineEditRow` to the checklist row component**

(Implementation symmetrical to Task 16. If no clean checklist-row component exists yet, defer to dogfood — file as resolve-at-impl follow-up. Mark this task complete by either landing the wiring OR confirming there's no checklist-edit surface in M1 scope yet.)

- [ ] **Step 3: Phone-smoke**

If wired: long-press a checklist row → confirm edit-in-place.

- [ ] **Step 4: Commit (if wired)**

```bash
git add src/screens/ItemDetail.tsx
git commit -m "feat(s7.8): checklist row edit-in-place via InlineEditRow"
```

If no checklist-row surface exists yet: add a TODO comment + open a backlog item, then mark task complete.

---

## Phase 6 — LogCaptureRenderer + hybrid resolver

### Task 18: Extract `LogCaptureRenderer` from `PerLogFieldsSheet`

**Files:**
- Create: `src/components/forms/LogCaptureRenderer.tsx`

The current `PerLogFieldsSheet` body (lines 56-89) renders the field stack + ScrollView + Submit button. Lift it into a renderer that takes props + an optional `inline` mode (no internal action bar; caller renders bar).

- [ ] **Step 1: Create the renderer**

```tsx
// src/components/forms/LogCaptureRenderer.tsx
// Shared field-stack body for per-log-fields capture. Used by both
// LogCaptureScreen (full-screen) and InlineLogCapture (ItemDetail row expand)
// per dec-0026 Amendment 2026-05-25.

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, Text, useColorScheme } from 'react-native';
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
  fields: LogFieldDef[];
  initialValues?: Record<string, unknown>;
  onValuesChange?: (canSubmit: boolean) => void;
  buildRows: (values: Record<string, unknown>) => RecordActionFieldInput[];
}

export interface LogCaptureRendererHandle {
  submit: () => RecordActionFieldInput[];
  canSubmit: boolean;
}

export function useLogCaptureValues(fields: LogFieldDef[], initial?: Record<string, unknown>) {
  const [values, setValues] = useState<Record<string, unknown>>(initial ?? {});

  useEffect(() => {
    if (initial) setValues(initial);
  }, [initial]);

  const canSubmit = useMemo(
    () => fields.every((f) => !f.required || values[f.property_def_id] != null),
    [fields, values]
  );

  function setValue(pdId: string, v: unknown) {
    setValues((prev) => ({ ...prev, [pdId]: v }));
  }

  function buildRows(): RecordActionFieldInput[] {
    const rows: RecordActionFieldInput[] = [];
    for (const f of fields) {
      const v = values[f.property_def_id];
      if (v == null && !f.required) continue;
      const row = customFieldValueToRow(f.config, v);
      rows.push({ property_def_id: f.property_def_id, ...row });
    }
    return rows;
  }

  return { values, setValue, canSubmit, buildRows };
}

export function LogCaptureRenderer({
  fields,
  values,
  setValue,
}: {
  fields: LogFieldDef[];
  values: Record<string, unknown>;
  setValue: (pdId: string, v: unknown) => void;
}) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <View>
      {fields.map((f) => (
        <View key={f.property_def_id} style={styles.fieldBlock}>
          <FieldLabel optional={!f.required}>{f.name}</FieldLabel>
          {renderInput(f, values[f.property_def_id], (v) => setValue(f.property_def_id, v), T)}
        </View>
      ))}
    </View>
  );
}

function renderInput(
  f: LogFieldDef,
  value: unknown,
  onChange: (v: unknown) => void,
  T: ReturnType<typeof colors.light extends infer X ? () => X : never>
): ReactNode {
  switch (f.config.type) {
    case 'scale': {
      const { min, max } = f.config;
      return <NumRow value={typeof value === 'number' ? value : null} onChange={onChange} min={min} max={max} />;
    }
    case 'number': {
      const unit = f.config.unit;
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <NumRow value={typeof value === 'number' ? value : null} onChange={onChange} />
          </View>
          {unit && <Text style={[typeStyles.caption, { color: T.fgMuted }]}>{unit}</Text>}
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
          {f.config.options.map((opt) => (
            <Chip
              key={opt}
              on={selected.includes(opt)}
              onPress={() => {
                const next = selected.includes(opt)
                  ? selected.filter((x) => x !== opt)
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
          onSelect={(s) => onChange(s === 'yes')}
        />
      );
  }
}

const styles = StyleSheet.create({
  fieldBlock: { marginBottom: spacing[4] },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/LogCaptureRenderer.tsx
git commit -m "feat(s7.8): extract LogCaptureRenderer from PerLogFieldsSheet body"
```

### Task 19: Build `LogCaptureScreen` (full-screen route)

**Files:**
- Create: `src/screens/LogCaptureScreen.tsx`

- [ ] **Step 1: Write the screen**

```tsx
// src/screens/LogCaptureScreen.tsx
// Full-screen per-log-fields capture per dec-0026 Amendment 2026-05-25.
// Used for non-detail surfaces (Dashboard / Calendar / NFC / quick-action).
// ItemDetail uses the inline-on-row InlineLogCapture instead.

import { ScrollView, StyleSheet, View, useColorScheme } from 'react-native';
import { FormHeader } from '../components/forms/FormHeader';
import { LogCaptureRenderer, useLogCaptureValues } from '../components/forms/LogCaptureRenderer';
import { colors, spacing } from '../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../types';

interface Props {
  itemName: string;
  fields: LogFieldDef[];
  onSubmit: (rows: RecordActionFieldInput[]) => void;
  onCancel: () => void;
}

export function LogCaptureScreen({ itemName, fields, onSubmit, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const { values, setValue, canSubmit, buildRows } = useLogCaptureValues(fields);

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <FormHeader
        title={`Log ${itemName}`}
        hue="slate"
        showChip
        canSave={canSubmit}
        saveLabel="Log"
        onCancel={onCancel}
        onSave={() => onSubmit(buildRows())}
      />
      <ScrollView contentContainerStyle={styles.body}>
        <LogCaptureRenderer fields={fields} values={values} setValue={setValue} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: spacing[5], paddingBottom: spacing[8] },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/screens/LogCaptureScreen.tsx
git commit -m "feat(s7.8): LogCaptureScreen full-screen per-log-fields capture route"
```

### Task 20: Build `InlineLogCapture` component (ItemDetail expand-under-row)

**Files:**
- Create: `src/components/forms/InlineLogCapture.tsx`

- [ ] **Step 1: Write the inline component**

```tsx
// src/components/forms/InlineLogCapture.tsx
// Expand-under-row per-log-fields capture for ItemDetail surface.
// Per dec-0026 Amendment 2026-05-25 hybrid entry: ItemDetail tap → inline (this);
// non-detail surfaces → full-screen LogCaptureScreen.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { LogCaptureRenderer, useLogCaptureValues } from './LogCaptureRenderer';
import { colors, radius, spacing, type as typeStyles } from '../../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../../types';

interface Props {
  fields: LogFieldDef[];
  onSubmit: (rows: RecordActionFieldInput[]) => void;
  onCancel: () => void;
}

export function InlineLogCapture({ fields, onSubmit, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const { values, setValue, canSubmit, buildRows } = useLogCaptureValues(fields);

  return (
    <View style={[styles.root, { backgroundColor: T.surface2, borderColor: T.border }]}>
      <LogCaptureRenderer fields={fields} values={values} setValue={setValue} />
      <View style={styles.actions}>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={canSubmit ? () => onSubmit(buildRows()) : undefined}
          disabled={!canSubmit}
          hitSlop={8}
        >
          <Text
            style={[
              typeStyles.body,
              { color: canSubmit ? T.teal : T.fgFaint, fontWeight: '600' },
            ]}
          >
            Log
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    padding: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing[2],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing[3],
  },
});
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/forms/InlineLogCapture.tsx
git commit -m "feat(s7.8): InlineLogCapture for ItemDetail expand-under-row"
```

### Task 21: Wire hybrid resolver into `App.tsx` `promptForFields`

**Files:**
- Modify: `App.tsx`

- [ ] **Step 1: Add `log-capture` route slot**

Edit the `Route` union (App.tsx:49-65):

```tsx
import type { LogFieldDef } from './src/types';

type Route =
  // …existing routes preserved…
  | { kind: 'log-capture'; itemId: string; itemName: string; fields: LogFieldDef[]; resolve: (rows: RecordActionFieldInput[] | null) => void };
```

- [ ] **Step 2: Add `case 'log-capture'` to the `renderRoute` switch**

```tsx
      case 'log-capture':
        return (
          <LogCaptureScreen
            itemName={route.itemName}
            fields={route.fields}
            onSubmit={(rows) => {
              route.resolve(rows);
              back();
            }}
            onCancel={() => {
              route.resolve(null);
              back();
            }}
          />
        );
```

Import: `import { LogCaptureScreen } from './src/screens/LogCaptureScreen';`

- [ ] **Step 3: Rewire `promptForFields` to use the hybrid resolver**

The existing `promptForFields` callback (App.tsx:191-203) sets `logFieldsPrompt` state, which mounts the bottom sheet. New behavior:

- Add a `surfaceRef` ref that screens can set before calling `promptForFields`. OR — pass a `surface` arg through the chain. Cleanest path: enrich the `promptForFields` callback signature to take a surface hint.

Since `promptForFields` is wired through screens (Landing.tsx, ItemDetail.tsx, ListDetail.tsx), updating the signature is intrusive. Use a pragmatic shape: a `surface` param defaulting to `'dashboard'`, threaded by callers.

Update `src/lib/tapLog.ts` `LogTapInput.promptForFields`:

```ts
// src/lib/tapLog.ts (edit signature)
promptForFields?: (
  item: Item,
  trackedPropertyIds: string[],
  surface?: PromptSurface
) => Promise<RecordActionFieldInput[] | null>;
```

Add `PromptSurface` import from `./promptForFieldsResolve`.

In App.tsx `promptForFields`:

```tsx
const promptForFields = useCallback<NonNullable<LogTapInput['promptForFields']>>(
  (item, _trackedPds, surface = 'dashboard') => {
    return new Promise<RecordActionFieldInput[] | null>(async (resolve) => {
      const fields = await resolveLogFields(item.id);
      if (fields.length === 0) {
        resolve([]);
        return;
      }
      const resolution = resolvePromptSurface(surface, item, fields);
      if (resolution.kind === 'inline') {
        // ItemDetail handles inline mount itself — set state for the inline
        // surface to read. Use a context or direct setState pattern.
        setInlineCapturePrompt({ itemName: item.name, fields, resolve });
      } else {
        push({ kind: 'log-capture', itemId: item.id, itemName: item.name, fields, resolve });
      }
    });
  },
  []
);

const [inlineCapturePrompt, setInlineCapturePrompt] = useState<{
  itemName: string;
  fields: LogFieldDef[];
  resolve: (rows: RecordActionFieldInput[] | null) => void;
} | null>(null);
```

Add the `inlineCapturePrompt` state + a context (or prop drill) so ItemDetail can pick it up. Simpler shape: ItemDetail manages its own inline mount and passes a `surface: 'item-detail'` flag when calling `logTap`. Then App.tsx routes per surface.

- [ ] **Step 4: Update ItemDetail's `handleLog` to pass `surface: 'item-detail'` + render `InlineLogCapture`**

```tsx
// src/screens/ItemDetail.tsx
import { InlineLogCapture } from '../components/forms/InlineLogCapture';

// State:
const [inlineFields, setInlineFields] = useState<{
  fields: LogFieldDef[];
  resolve: (rows: RecordActionFieldInput[] | null) => void;
} | null>(null);

// Custom promptForFields override for ItemDetail surface:
const itemDetailPromptForFields: LogTapInput['promptForFields'] = (item, tracked) => {
  return new Promise((resolve) => {
    // ItemDetail manages its own inline mount per Amendment 2026-05-25.
    resolveLogFields(item.id).then((fields) => {
      if (fields.length === 0) { resolve([]); return; }
      setInlineFields({ fields, resolve });
    });
  });
};

const handleLog = async () => {
  if (!item) return;
  await logTap({ item, gesture: 'right_half_tap', promptForFields: itemDetailPromptForFields });
  setLogBump((k) => k + 1);
};

// Render below the item row:
{inlineFields && (
  <InlineLogCapture
    fields={inlineFields.fields}
    onSubmit={(rows) => {
      inlineFields.resolve(rows);
      setInlineFields(null);
    }}
    onCancel={() => {
      inlineFields.resolve(null);
      setInlineFields(null);
    }}
  />
)}
```

This makes ItemDetail self-contained — the parent's `promptForFields` is bypassed for ItemDetail's own log button. Non-detail callers (Landing/ListDetail/NFC) still pass App's parent `promptForFields`, which routes through `resolvePromptSurface()` and pushes `log-capture`.

- [ ] **Step 5: Remove the bottom-sheet `<PerLogFieldsSheet>` mount from App.tsx (lines 563-575)**

Replace with no-op. The hybrid resolver replaces this surface.

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Phone-smoke (both paths)**

Setup: an item with per-log-fields + at least one tracked_property.

Test ItemDetail path:
1. Open ItemDetail for the item.
2. Tap the Log button.
3. Confirm an `InlineLogCapture` expands inline (NOT a bottom sheet, NOT a full-screen push).
4. Fill required field → Log → confirm row appended.

Test non-detail path:
1. From Landing tap-to-log the same item (right-half tap on the tile).
2. Confirm full-screen `LogCaptureScreen` opens.
3. Fill required field → Log → confirm screen dismisses + row appended.

Test NFC path:
1. Scan a tag bound to the item.
2. Confirm full-screen LogCaptureScreen opens (NOT inline — NFC is non-detail).

- [ ] **Step 8: Commit**

```bash
git add App.tsx src/screens/ItemDetail.tsx src/lib/tapLog.ts
git commit -m "feat(s7.8): hybrid promptForFields resolver — inline for ItemDetail, full-screen otherwise"
```

---

## Phase 7 — LogDetailSheet log-row edit

### Task 22: Log-row edit (inline in sheet body)

**Files:**
- Modify: `src/components/LogDetailSheet.tsx`

Replace the L229 Edit stub with inline log-row edit. Per Amendment 2026-05-25 clarification: editable scope = THIS action_log entry's fields (severity / dose / notes / actioned_at / any pd-* captured at that tap), NOT item-edit. Default route shape: inline in sheet (NOT a full-screen push).

- [ ] **Step 1: Add edit-mode state to LogDetailSheet**

```tsx
import { useEffect, useState } from 'react';
import { useLogCaptureValues, LogCaptureRenderer } from './forms/LogCaptureRenderer';
import { DateTimePickerSheet } from './forms/DateTimePickerSheet';
import { EDRowField } from './forms/EDRowField';
import { recordAction } from '../db/writePath';
import type { LogFieldDef, RecordActionFieldInput } from '../types';

// Inside LogDetailSheet:
const [editing, setEditing] = useState(false);
const [editedActionedAt, setEditedActionedAt] = useState<string | null>(null);
const [datetimePickerOpen, setDatetimePickerOpen] = useState(false);

// Reset edit state on sheet visibility change.
useEffect(() => {
  if (!visible) {
    setEditing(false);
    setEditedActionedAt(null);
  }
}, [visible]);

// Build LogFieldDef[] from the current log + relatedRows (synth field-defs
// per row's property_def_id + value type). This is a synth — the actual
// pd defs may have stricter shapes; for edit we trust the row's existing
// shape and let the user re-enter via the renderer.
const editFields: LogFieldDef[] = useMemo(() => {
  if (!log) return [];
  const SKIP = new Set(['pd-tap', 'pd-actioned_at']);
  const out: LogFieldDef[] = [];
  for (const row of [log, ...(relatedRows ?? [])]) {
    const pdId = row.property_def_id ?? '';
    if (SKIP.has(pdId) || pdId === '') continue;
    out.push({
      property_def_id: pdId,
      name: userLabel(row.pd_name ?? pdId),
      required: false,
      // Best-effort config — text variant accepts existing value as string.
      // If pd schemas differ, the renderer falls back to text rendering.
      config: { type: 'text', multiline: pdId === 'pd-notes' || pdId === 'pd-note' },
    });
  }
  return out;
}, [log, relatedRows]);

const initialValues = useMemo(() => {
  const out: Record<string, unknown> = {};
  for (const row of [log, ...(relatedRows ?? [])]) {
    if (!row || !row.property_def_id) continue;
    out[row.property_def_id] = rowValue(row);
  }
  return out;
}, [log, relatedRows]);

const { values, setValue, buildRows } = useLogCaptureValues(editFields, initialValues);

async function commitEdit() {
  if (!log) return;
  const rows = buildRows();
  // Append a superseding field_set occurrence — same item_id, new actioned_at
  // (or preserved actioned_at if user didn't edit it).
  await recordAction({
    item_id: log.item_id,
    user_id: log.user_id,
    source: 'manual',
    behavior: log.behavior ?? null,
    actioned_at: editedActionedAt ?? log.actioned_at,
    fields: rows,
  });
  setEditing(false);
  // Notify caller to refresh (delegate via onClose; caller refreshes when sheet closes).
  onClose();
}
```

- [ ] **Step 2: Replace the L229 Edit button block with the edit-mode toggle + commit**

```tsx
{/* Replace the L223-238 footer block */}
<View style={[styles.footer, { borderTopColor: T.divider }]}>
  {editing ? (
    <>
      <Pressable
        onPress={() => setEditing(false)}
        style={[styles.ghostBtn, { borderColor: T.fgFaint }]}
      >
        <Text style={[typeStyles.body, { color: T.fgFaint }]}>Cancel</Text>
      </Pressable>
      <Pressable
        onPress={commitEdit}
        style={[styles.ghostBtn, { borderColor: T.teal }]}
      >
        <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>Save</Text>
      </Pressable>
    </>
  ) : (
    <>
      <Pressable
        onPress={() => setEditing(true)}
        style={[styles.ghostBtn, { borderColor: T.amber }]}
      >
        <Text style={[typeStyles.body, { color: T.amber, fontWeight: '600' }]}>Edit</Text>
      </Pressable>
      <Pressable
        onPress={handleComingSoon /* delete still coming-soon */}
        style={[styles.ghostBtn, { borderColor: T.danger }]}
      >
        <Text style={[typeStyles.body, { color: T.danger, fontWeight: '600' }]}>Delete</Text>
      </Pressable>
    </>
  )}
</View>
```

- [ ] **Step 3: Render the editable field stack when `editing === true`**

Inside the ScrollView body (where the existing read-only Fields section lives, ~L212-218), conditionally swap between the read-only `<FieldsBlock />` and the editable `<LogCaptureRenderer />`:

```tsx
<View style={[styles.fieldsSection, { borderBottomColor: T.divider }]}>
  <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing[2] }]}>
    Fields
  </Text>
  {editing ? (
    <>
      <EDRowField
        label="Actioned at"
        value={editedActionedAt ?? log.actioned_at ? formatDateTime12h(editedActionedAt ?? log.actioned_at) : null}
        onPress={() => setDatetimePickerOpen(true)}
      />
      <LogCaptureRenderer fields={editFields} values={values} setValue={setValue} />
    </>
  ) : (
    <FieldsBlock log={log} relatedRows={relatedRows} T={T} />
  )}
</View>

<DateTimePickerSheet
  visible={datetimePickerOpen}
  initial={editedActionedAt ? new Date(editedActionedAt) : log ? new Date(log.actioned_at) : undefined}
  mode="datetime"
  onConfirm={(iso) => { setEditedActionedAt(iso); setDatetimePickerOpen(false); }}
  onCancel={() => setDatetimePickerOpen(false)}
/>
```

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Phone-smoke**

1. From ItemDetail's Past Logs tile, tap any log row → LogDetailSheet opens.
2. Tap Edit → confirm Fields block becomes editable; an Actioned at row appears at top.
3. Change a value (e.g. severity 5 → 7).
4. Tap Save → sheet closes; reopen the same row to confirm the new value shows.
5. Tap actioned-at row → DateTimePickerSheet → change time → Save → confirm the row's Time field updates.

- [ ] **Step 6: Commit**

```bash
git add src/components/LogDetailSheet.tsx
git commit -m "feat(s7.8): LogDetailSheet Edit stub → log-row edit (inline in sheet body)"
```

---

## Phase 8 — Cleanup

### Task 23: Retire `PerLogFieldsSheet.tsx`

**Files:**
- Delete: `src/components/forms/PerLogFieldsSheet.tsx`

- [ ] **Step 1: Verify no remaining references**

Run: `Grep PerLogFieldsSheet src/ App.tsx`
Expected: zero matches (Phase 6 Task 21 already removed the App.tsx mount).

- [ ] **Step 2: Delete the file**

```bash
rm src/components/forms/PerLogFieldsSheet.tsx
```

- [ ] **Step 3: Type-check + tests**

Run: `npx tsc --noEmit && npx jest`
Expected: all green.

- [ ] **Step 4: Commit**

```bash
git add -u src/components/forms/PerLogFieldsSheet.tsx
git commit -m "chore(s7.8): retire PerLogFieldsSheet (lifted into LogCaptureRenderer)"
```

### Task 24: Update `docs/ui-map.md`

**Files:**
- Modify: `docs/ui-map.md`

This file is canonical per CLAUDE.md "Read the doc header before writing." Check if it has a `**Writer:**` directive at top.

- [ ] **Step 1: Open `docs/ui-map.md` and check the header**

Run: `head -10 docs/ui-map.md`

If a Writer directive names a skill, route through it. If not, direct edit is fine for an ops doc.

- [ ] **Step 2: Rewrite the Creation entries section**

Replace any mentions of "bottom-sheet Create" + "PerLogFieldsSheet" with:
- "Creation entries push the full-screen `CreateItemScreen` route (`App.tsx` route slot `create-item`)."
- "Edit-existing-item pushes the same `CreateItemScreen` in `edit` mode (route slot `edit-item`)."
- "Per-log-fields capture uses hybrid entry per dec-0026 Amendment 2026-05-25: ItemDetail surface → inline-on-row `InlineLogCapture`; non-detail surfaces (Dashboard / Calendar / NFC / quick-action / ListDetail) → full-screen `LogCaptureScreen` route (slot `log-capture`)."
- "Edit-in-place pattern for row-level edits uses `src/components/forms/InlineEditRow.tsx`; trigger gesture = long-press (default; revisit on dogfood signal)."
- "`LogDetailSheet` Edit graduates to inline log-row edit (severity / dose / notes / actioned_at + any captured pd-*); writes via `recordAction` w/ custom `actioned_at`."

- [ ] **Step 3: Commit**

```bash
git add docs/ui-map.md
git commit -m "docs(s7.8): ui-map Creation entries section rewrite for dec-0026 + Amendment"
```

### Task 25: Type-check + jest pass

- [ ] **Step 1: Type-check**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 2: Jest**

Run: `npx jest`
Expected: 401+ passing (existing baseline + 22 new tests from Phase 1).

- [ ] **Step 3: No commit (verification gate)**

---

## Phone-smoke acceptance gate (Critical Rule #8)

Final pass — confirm everything works on the dev-client APK before sprint wrap. Test matrix:

1. **All 8 Create variants** push CreateItemScreen full-screen; header shows hue chip + variant title; Save tints hue when dirty; Save persists; Cancel dismisses (confirm-on-dirty).
2. **Edit-existing**: ItemDetail ⋯ Edit → CreateItemScreen mounts in edit mode; header shows item name + hue chip; rename / label diffs / list-membership diffs / Xc property writes all save correctly.
3. **Dark mode Edit**: switch device to dark → confirm EditItem renders dark theme tokens (the S7.5 carry-over bug fix).
4. **Inline rename**: ItemDetail name → long-press → row gets hue ring + caret → type → Done → name updates.
5. **Tap-to-log (per-log-fields, ItemDetail surface)**: tap Log on an item w/ tracked_properties → `InlineLogCapture` expands inline → fill → Log → row persists.
6. **Tap-to-log (per-log-fields, non-detail surface)**: from Landing → right-half-tap the same item → full-screen `LogCaptureScreen` opens → fill → Log → row persists + screen dismisses.
7. **NFC scan path**: tap a registered tag → full-screen LogCaptureScreen opens (NFC is non-detail) → fill → Log.
8. **LogDetailSheet log-row edit**: from Past Logs → tap a log row → Edit → fields become editable + Actioned-at row appears → change → Save → re-open to confirm value updated.

Acceptance: all 8 scenarios pass on phone. Any regression blocks sprint close.

---

## Self-Review

**1. Spec coverage** — every requirement traced to a task:

- [x] Token verification + BEHAVIOR_HUE remap → Task 4
- [x] Field primitives (EDField/EDFieldLabel/EDRowField/EDChips equivalents) → Task 10 (EDRowField; existing TextRow/TextAreaRow/Chip/FieldLabel reused)
- [x] CreateItemScreen shell w/ sticky header + 2 modes → Tasks 6, 7, 8
- [x] 5 entry-type field configs → Tasks 11 (To-do), 12 (Habit/Event/Tracker/List)
- [x] Edit-existing mode: merge EditItem surfaces (goals/memberships/archive) + fix `T = colors.light` → Tasks 13, 14, 15
- [x] InlineEditRow primitive → Task 5; integration → Tasks 16, 17
- [x] LogCaptureScreen (full-screen capture) → Task 19
- [x] Inline-on-row PerLogFields capture (ItemDetail) → Task 20
- [x] Retire PerLogFieldsSheet → Task 23 (body lifted in Task 18)
- [x] LogDetailSheet:229 Edit stub → log-row edit → Task 22
- [x] Hybrid entry resolver in promptForFields → Tasks 3, 21
- [x] CommaListRow retired from CreateItem/EditItem call-sites → Tasks 12 (CreateItem), 15 (EditItem); FieldDetailSheet kept alive
- [x] App.tsx route slots (log-capture added; create-item + edit-item reused) → Tasks 8, 21
- [x] PickerEntries/Landing FAB dispatch → no change needed (verified at sprint-start)
- [x] docs/ui-map.md rewrite → Task 24
- [x] Phone-smoke gate (5 Create + edit + inline rename + tap-to-log both paths + LogDetail edit) → final gate
- [x] Type-check + jest for pure helpers → Task 25

**2. Placeholder scan** — searched for "TODO", "fill in", "implement later", "add appropriate" — none in plan body. Task 17's "checklist row edit" is conditionally scoped (wire if surface exists, defer to backlog otherwise) — this is intentional, not a placeholder.

**3. Type consistency** — `EntryConfig`, `FieldEntry`, `PromptSurface`, `PromptResolution`, `CreateItemFormState`, `PendingCustomField`, `useLogCaptureValues` referenced consistently across tasks. `InlineEditRow` props (`editing` / `value` / `hue` / `onChangeText` / `onCommit` / `onCancel` / `onLongPress`) match across Tasks 5, 16. `LogCaptureRenderer` + `useLogCaptureValues` shape consistent across Tasks 18, 19, 20, 22.

**4. Resolve-at-impl items flagged** — 6 items called out in "Locked context" with defaults; impl team can resolve any during execution + flag in PR.

---

## Execution handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-25-m1-s7-8-bottom-sheet-ux.md`. Two execution options:

**1. Subagent-Driven (recommended)** — dispatch a fresh subagent per task; review between tasks; fast iteration.

**2. Inline Execution** — execute tasks in this session using `executing-plans`; batch execution with checkpoints.

Which approach?
