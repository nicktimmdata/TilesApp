# Conversation: xc-sprint-start

Started: 2026-05-20 (retro-open after Step 4)

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

M1-S6.14 (Xc Quantity/Intent) sprint-start triage. `/pm-sprint-start` outer driver active. Convo doc retro-opened at end of Step 4 after the thread crossed every threshold (multiple doc edits + 5+ skill invocations + plan-spawned decisions).

**Sprint scope locked** per dec-0024 Amendment 2026-05-19 (Xc reframe) + dec-0025 Amendment 2026-05-19 (type picker + flip-to-share UX) + dec-0015 Amendment 2026-05-19 (pd-intent creation-time UX affirmation):

- `pd-intent` UX: inferred from Xa entry choice at CreateItem (NO 2-radio); EditItem advanced 2-radio for flip post-create.
- Custom-field UI scope = Routine + Tracker + Habit creation flows (broadened from "Tracker creation" only). Backend universal per dec-0025; UI gated to R/T/H for Xc.
- 5 types in Xc: scale / number / text / multi-tag / yes-no. Date deferred. Single-tag merged into multi-tag.
- Flip-to-share UX = Settings "Manage log fields" surface, ships post-Xc. Xc creates `locked_to_parent=true` only — no flip UI.
- 3 dec-0025 open_specifics deferred to dogfood-week-1 w/ explicit default leans: parent-item lifecycle (survive), naming-conflict (block at flip), similar-field suggestion (skip v1).
- New pd `pd-tracker_cadences` (json_array text, CommaListRow at create + EditItem advanced) — multi-cadence Tracker support per user 2026-05-20. Light decision in M1-S6.14-prep; formal dec-0014 amendment lands at sprint-wrap.
- Routine opt-in for `per-log-fields` = shape (c) — no opt-in at create, opt-in via EditItem post-create.
- Standalone "⋯ → Add custom field" quick-path forward-planned (post-Xc, sooner-than-later priority).

**Step 4 grep findings** (key shape clarifications, all incorporated into plan):

- mig_017 last; Xc uses mig_018.
- `propertyDefsDao.ts` at `src/db/propertyDefsDao.ts` (S6.5 stub w/ create/get/list; lacks parent_item_id / locked_to_parent).
- pd-count_target + pd-late_threshold_min + pd-early_threshold_min + pd-checklist + pd-tracked_properties all EXIST in mig_008.
- pd-intent + pd-tracker_cadences NEED seeding in mig_018.
- `behaviorConfigCache.PD_TO_BEHAVIOR_KEY` needs 2 new entries (pd-intent → per-log-fields.intent; pd-tracker_cadences → per-log-fields.tracker_cadences).
- `bt-per-log-fields` row optional_properties needs UPDATE in mig_018 to include the 2 new pds.
- `tapDispatcher` has 3-branch precedence (completable > per-log-fields > countable). "4th branch" per dec-0024 key_lock #7 is a pre-write prompt hook in `tapLog.ts`, NOT a new dispatcher branch.
- `pickerPresets.ts` already carries `intent` on tracker/habit entries (lines 26-27) — Xa stubbed in-memory; Xc plumbs to writePath in save handler.
- `writePath.recordAction` takes `fields[]` (RecordActionFieldInput[]); each field maps to one log row + item_properties upsert. One occurrence_id per call.

**Path A locked.** User picked `superpowers:writing-plans` for heavy plan doc. Plan target: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md`.

**Next action:** Wrap this convo (`/pm-conversation-wrap` — temp by default) generating `handoff.md`. Then dispatch `superpowers:writing-plans` with handoff + Step 3 plan sketch + resolved decisions as spec input. `/pm-sprint-start` exits to writing-plans per Step 4.5 Path A.

---

## Parked

- Standalone "⋯ → Add custom field" quick-path — forward-plan in `M1-S6.15-prep.md` + pinned in `backlog.md` Needs-triage. Out of Xc scope.
- Settings "Manage log fields" surface — post-Xc (M1-S6.15+ design swap OR M2). Carries flip-to-share UX + naming-conflict UX when it ships.
- Multi-cadence Tracker dashboard / view surfacing — forward-plan in `M1-S6.15-prep.md`. Wait for dogfood-week-1 signal.
- dec-0014 amendment for pd taxonomy (formalize pd-intent + pd-tracker_cadences) — landing at `/pm-sprint-wrap` Pass A canonical-doc updates.
- Routine opt-in for `per-log-fields` revisit — dogfood-week-1 watch. If shape (c) post-create-only friction kills the use case, coordinate w/ "⋯ → Add custom field" quick-path as alternative opt-in.
- dec-0010 + dec-0013 stale-status (closed but `status: open` in frontmatter) — flag for `/pm-sprint-wrap` Pass C drift sweep.

---

## Drafts

_(none — Step 3 sketch is in Working artifact below; further drafts will accumulate in writing-plans)_

---

## Working artifact

### Step 3 plan sketch (locked — ready for writing-plans spec input)

**Goal (product-owner language):** User can tap a Tracker/Habit and capture per-event detail (count, custom values) via a fast bottom-sheet on tap. User can build a "log template" — list of fields captured per log — on Routine/Tracker/Habit creation flows. Habits and Trackers get count target + checklist + intent surfaced on EditItem advanced; alertable items get threshold tuning. Disney 12x case unlocked end-to-end.

**Files to add (~9 source + tests):**

```
migrations/sqlite/migration_018_property_defs_ownership.sql
  - ALTER property_defs ADD parent_item_id TEXT REFERENCES items(id) NULL
  - ALTER property_defs ADD locked_to_parent INTEGER DEFAULT 1 (user-create)
  - Seed pd-intent (text, allowed_values=['tracker','habit'], allowed_kinds=
    [regular], defaulted=[regular]) — NEW
  - Seed pd-tracker_cadences (json_array, allowed_kinds=[regular], defaulted=
    [regular]) — NEW
  - UPDATE bt-per-log-fields row: optional_properties += pd-intent +
    pd-tracker_cadences
  - Uniqueness migration: drop+recreate UNIQUE(name) → UNIQUE(name,
    parent_item_id) — NOTE: SQLite can't ALTER UNIQUE; requires
    create-new-table + copy-data + swap pattern

src/screens/LogFieldsBuilder.tsx          full-screen field list + add-CTA
src/components/forms/AddFieldSheet.tsx    Flow B: type grid + pre-shipped chips
                                          + "Custom field…" inline
src/components/forms/FieldDetailSheet.tsx field detail: name + type +
                                          type-config + required + preview
src/components/forms/PerLogFieldsSheet.tsx post-tap capture sheet
src/lib/customFieldTypes.ts               5-type catalog + storage map
src/lib/logFieldsResolve.ts               pure: itemId → LogFieldDef[]
src/lib/perLogFieldsConfig.ts             pure: behavior_config + scoped
                                          property_defs → field list
+ __tests__/ per pure helper
```

**Files to edit (~12):**

```
src/db/propertyDefsDao.ts            +createScoped, +listForItem, +uniqueness
                                     check; extend row schema for new cols
src/db/migrate.ts                    auto-applies mig_018; roundtrip test
src/types/index.ts                   PropertyDef +parent_item_id?/locked_to_parent
                                     +LogFieldDef + TypeConfig union
src/db/behaviorConfigCache.ts        +pd-intent + pd-tracker_cadences entries
                                     in PD_TO_BEHAVIOR_KEY → per-log-fields.*
src/db/writePath.ts                  verify field_set path handles per-log
                                     values (likely already works as-is)
src/screens/CreateItem.tsx           T/H/R entries: "Build log template" CTA
                                     + count_target NumRow + checklist
                                     TextAreaRow + tracker_cadences
                                     CommaListRow; save-handler writes
                                     pd-intent via writePath
src/screens/EditItem.tsx             advanced: pd-intent RadioRow +
                                     threshold_hours NumRow (alertable)
                                     + pd-tracker_cadences CommaListRow
                                     (per-log-fields)
src/lib/tapLog.ts                    pre-write prompt hook: if dispatch
                                     .behavior=per-log-fields AND target's
                                     tracked_properties non-empty, open
                                     PerLogFieldsSheet, merge values,
                                     single recordAction call
src/lib/pickerPresets.ts             (no change — intent already wired Xa;
                                     verify save handler plumbs through)
App.tsx                              route entry for LogFieldsBuilder
docs/data-model.md                   property_defs cols added + new pd
                                     seed entries (announce-first)
docs/ui-map.md                       +log-fields builder + per-log-fields
                                     sheet
docs/sessions/M1-S6.14-prep.md       Resolution status (DONE)
```

**Key data structures:**

```ts
LogFieldDef = { id, name, type, config: TypeConfig, required?, default? }
TypeConfig  = union per type
  | scale    { min: number, max: number }
  | number   { unit?: string, precision?: number }
  | text     { multiline?: boolean }
  | multitag { options: string[] }
  | yesno    {}
PropertyDef += parent_item_id?: string | null; locked_to_parent: boolean
behavior_config['per-log-fields'] = {
  tracked_properties: string[]  // pd ids — already shipped per mig_008
  intent?: 'tracker' | 'habit'  // pd-intent — NEW Xc
  tracker_cadences?: string[]   // pd-tracker_cadences — NEW Xc
  ... (existing keys)
}
```

**Key functions:**

```
resolveLogFields(itemId) → LogFieldDef[]            pure helper
propertyDefsDao.createScoped(itemId, spec)          DAO (uniqueness check
                                                     on (name, parent_item_id))
propertyDefsDao.listForItem(itemId)                 shared pool + scoped
promptForFieldsHook(item, dispatch)                 tapLog pre-write hook
submitLogFields(itemId, values)                     writePath field_set
```

**Won't do this sprint:**

- Standalone "⋯ → Add custom field" quick-path (forward-plan post-Xc)
- Settings "Manage log fields" surface (post-Xc M1-S6.15+ / M2)
- Flip-to-share UX (post-Xc w/ Settings)
- Date type for custom fields (deferred)
- "Similar field exists" suggestion (skip v1)
- Pin tile (separate Bundle; Pin = boolean on item)
- Checklist FULL tile UI (design-swap sprint)
- Adapt Build-a-Tracker stale chips (visual port faithful; label drift cleanup later)
- Multi-cadence dashboard / view consumers (forward-plan)

**NS check:** NS-1 ✓ · NS-2 ✓ · NS-3 ✓ · NS-4 ✓ · NS-5 ✓ · NS-6 ✓ · NS-7 ✓ · NS-8 ✓ — no tensions outstanding (Routine opt-in tension resolved as shape (c)).

---

## Held

_(none)_
