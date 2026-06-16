---
id: 0015
title: Routine / Tracker / Habit — 3 primitives with intent property
date: 2026-05-11
status: accepted
summary: "Three distinct user-facing primitives (Routine, Tracker, Habit) differentiated by a new single-value `intent` property on item (`tracker XOR habit`, only meaningful on items w/ `loggable + per-log fields`); Routine = `scheduled + completable` (no intent flag — schedule is the differentiator); Habit and Tracker share behaviors, intent gates UI affordances + analytics modules; no new behaviors, no new tables (reuses item_properties from dec-0014). Amended 2026-05-15: scope-cleaned as recurring-event intent split (NOT full primitive taxonomy — full picker = 8 entries per dec-0017); `loggable + per-log fields` gate phrase RE-READS as `per-log-fields behavior present` post-dec-0017 catalog reshape."
key_locks:
  - "3 distinct user-facing primitives — Routine, Tracker, Habit — user picks at creation, editable later"
  - "New single-value `intent` property on items, allowed values `{tracker, habit}` (XOR — not composable)"
  - "Intent only meaningful on items with `loggable + per-log fields` behaviors; Routines don't carry intent"
  - "Routine differentiator = `scheduled + completable` behaviors (schedule presence is the signal, no intent flag needed)"
  - "Habit and Tracker share `loggable + per-log fields` behaviors — no parallel behavior trees (rejected option D)"
  - "Intent gates UI rendering (streak chrome / correlation heatmap / adherence count) + analytics module surfacing"
  - "Goals (M1-S7) attach to items regardless of intent; goal-meeting copy and streak math live behind `intent=habit` gate"
  - "Habit-ness is explicit user input only — NOT derivable from goal-presence or any other behavior signal (rejected option B; bird-watching-tracker-with-goal counter-example)"
  - "Storage substrate: `intent` lives in `item_properties` per dec-0014, single row, not a schema event"
  - "Composition foreclosed: `intent=[tracker, habit]` on one item is not supported; users wanting both create two items + nest via `item_memberships`"
  - "Doc terminology sweep completed same session — CONTEXT.md §4, data-model.md, 23 use-case doc edits aligned"
  - "Scope-cleaned 2026-05-15 per dec-0017: 3 primitives = recurring-event intent split, NOT full user-facing picker — full picker = 8 entries per dec-0017 §User-facing creation picker"
  - "`loggable + per-log fields` gate phrase amended 2026-05-15 per dec-0017 → re-read as `per-log-fields behavior present`; body phrasing retained as historical, amendment carries modern phrasing"
open_specifics:
  - "Whether `intent` change rewrites historical analytics surfaces (tracker → habit: retroactive streak vs zero-from-flip) — parked as UI-layer concern, addressable when goal/streak features land"
  - "Preset architecture — RESOLVED 2026-05-15 per dec-0017 §User-facing creation picker — 8 distinct picker presets w/ pre-wired behaviors+intent, NOT one universal form. Routine/Tracker/Habit are 3 of the 8 entries."
  - "Whether non-list items with members ('related items' pattern reusing `item_memberships`) need a list-vs-related differentiator on the membership row itself"
  - "Habit Goal Mode semantics still moving (side-quest flag) — not locked in this ADR"
  - "~~`recurring_habit` behavior literal rename deferred to M1-S6.5 sprint~~ RESOLVED 2026-05-15 per dec-0017: `loggable` (the rename target) dropped from catalog entirely; `recurring_habit` row in behavior_types simply DELETES in migration 006 reshape, no rename needed."
  - "~~Creation-time UX for intent picker (sane default vs forced choice) — implementation TBD~~ RESOLVED 2026-05-19 per dec-0024 Amendment 2026-05-19 (Xc reframe): forced choice via Xa 8-picker entry (Routine / Tracker / Habit are 3 of the 8 entries; `pd-intent` value seeded from entry pick — NO 2-radio in CreateItem); editable post-creation via EditItem 2-radio. dec-0017 §'User-facing creation picker' table is the canonical preset spec."
  - "Companion 'Single-number tracker preset' (backlog Needs-triage) surfaced from this thread"
sprint: M1-S6.5
revisit_at: M2
north_stars: [1, 2, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How to differentiate scheduled-yes/no items from data-capture items in the user's mental model — one primitive, two, or three.

## Why now

Conversation `habit-routine-tracker` (2026-05-11) surfaced that documentation conflated "habit", "routine", and "tracker" — same word used for distinct user needs. User clarified mental model: a routine is anything scheduled (do this at this time, yes/no); a tracker is a record of what happened (descriptive + diagnostic); a habit is a tracker tagged for behavior modification (prescriptive, unlocks streaks/accountability). Without this split, presets, analytics surfaces, and feature affordances couldn't be designed coherently.

## Options considered

### A — Single primitive ("trackable item")

- App: user picks behaviors only; no primitive distinction. The same item can act like a routine, tracker, or habit by configuring behaviors.
- Data: no new property. `behaviors[]` array carries all signal.
- North star fit: NS-1 (reusable) maximal; NS-3 (mental model) violated — leaks composition complexity to user.
- Tradeoff: feature surfacing has no anchor — UI can't tell whether to render streak chrome, correlation heatmap, or adherence count. User has to think in behaviors.

### B — 2 primitives (Routine vs Tracker; habit = tracker with goal)

- App: routine = scheduled + completable; tracker = data capture. Habit is *derived* — tracker that has a goal.
- Data: no new property. Habit-ness derived from `has_active_goal`.
- North star fit: NS-1 maximal; NS-3 partial — user still picks between routine and tracker.
- Tradeoff: counter-example breaks the derivation. Bird-watching tracker with "100 species this year" goal is clearly still a tracker, not a habit. Goal-presence ≠ behavior-modification intent.

### C — 3 primitives with `intent` property — **CHOSEN**

- App: 3 distinct user-facing primitives — Routine, Tracker, Habit. User picks intent at creation; editable later. Intent gates feature surfacing (streaks/accountability appear on habits; correlation heatmaps/life-list on trackers; adherence on routines).
- Data: new single-value `intent` property on item (`tracker XOR habit`, only applies to items with `loggable + per-log fields`). No new tables, no new behaviors. Routines use `scheduled + completable` behaviors and don't carry intent.
- North star fit: NS-1 (habit and tracker share `loggable + per-log fields` behaviors — no parallel behavior trees); NS-2 (single property add, reuses `item_properties` machinery from dec-0014, no new tables); NS-3 (user explicitly picks intent — matches the three words the user already uses).
- Tradeoff: requires honoring the intent flag in UI rendering logic and analytics module gating; another field for users to set (mitigated by sane preset defaults and editability).

### D — 3 primitives with separate behaviors per intent

- App: same 3 primitives; differentiator is behavior identity, not a flag.
- Data: new behaviors `tracker_behavior` and `habit_behavior` parallel to `loggable`.
- North star fit: NS-1 violated — two behaviors with identical shape and write path differentiated only by label.
- Tradeoff: doubles behavior catalogue without separating actual mechanics; intent change becomes a behavior swap rather than a property flip.

## Decision

3 distinct user-facing primitives — Routine, Tracker, Habit — with `intent` property on item (single value, `tracker XOR habit`, user-picked at creation, editable). Habit and Tracker share `loggable + per-log fields` behaviors; intent flag gates UI affordances and analytics modules. Routine is `scheduled + completable` (no intent flag — schedule is the differentiator).

## Reasoning

NS-1 forced rejection of (D) — parallel behaviors with identical shape are duplication, not modularity. NS-2 forced rejection of new tables — `item_properties` (dec-0014) already carries arbitrary item-scoped properties, so `intent` is one row, not a schema event. NS-3 forced rejection of (A) and (B) — the user uses three distinct words because they mean three distinct things, and the bird-tracker-with-goal counter-example proved goal-presence cannot be the discriminator for habit-ness.

## Consequences

**Commits to:**
- New `intent` property in `item_properties` (per dec-0014 storage architecture) — single-value, allowed values `{tracker, habit}`, only meaningful on items with `loggable + per-log fields` behaviors.
- UI render logic must check `intent` to decide which feature affordances surface (streak chrome, correlation heatmap, adherence count, etc.).
- Goals (M1-S7) attach to items regardless of intent. Goal-meeting copy and streak math live behind `intent=habit` gate.
- Creation-time UX must surface intent picker for tracker/habit items (or sane default with edit-later).
- Doc terminology: in catalogue/index sections, name all 3 primitives explicitly. In narrative, use the correct word per user mental model.

**Forecloses:**
- Composing intents on one item (`intent=[tracker, habit]`). Users who want both surfaces create two items and nest via `item_memberships` (reuse existing relation, no new table).
- Deriving habit-ness from goal presence or any other behavior signal — `intent` is explicit user input only.

**Leaves open:**
- Whether `intent` change rewrites historical analytics surfaces (e.g., flip tracker → habit: does a streak appear retroactively, or zero-from-flip?). Conversation parked this as not impacting data model — addressable at UI layer when goal/streak features land.
- Preset architecture: are Routine / Tracker / Habit creation entries distinct presets with pre-wired behaviors + intent, or one universal `+ Item` form with behavior + intent picker? Separate open decision.
- Whether non-list items with members ("related items" pattern, reusing `item_memberships`) need a list-vs-related differentiator on the membership row itself.

## Notes

- Source conversation: `docs/sessions/conversation-habit-routine-tracker/running.md` (running) + `docs/sessions/conversation-habit-routine-tracker/handoff.md` (wrap).
- Related: dec-0014 (item property storage architecture — provides the storage substrate for `intent`); dec-0013 (derivations registry — habit-only/tracker-only analytics surfaces are derivations gated by intent).
- Doc terminology sweep completed in same session — CONTEXT.md §4, data-model.md "User-facing primitives" subsection, plus 23 edits across use-case docs to align "habit" usage with the new framing. `recurring_habit` behavior literal: dropped (not renamed) — migration 006 reshape DELETES the row from `behavior_types`, no rename needed (see History 2026-05-15).
- Companion brainstorm/backlog: `docs/backlog.md` Needs-triage "Single-number tracker preset" surfaced from this thread.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

## Amendment 2026-05-15 — scope-clean as recurring-event intent split + gate phrase rename

Surfaced in parent conversation `type-behavior-from-stories` walk-end synthesis 2026-05-15. dec-0017 (User-facing creation taxonomy + behavior catalog reshape, accepted 2026-05-15) reframed the user-facing creation picker: full picker = 8 entries (Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit), not 3. dec-0015's "3 distinct user-facing primitives" was scope-overstated — actually distinguishes recurring-event intent (Routine vs Tracker vs Habit) within the broader 8-entry picker, not the full taxonomy. dec-0017 also dropped `loggable` from the behavior catalog entirely (replaced by `per-log-fields`); dec-0015's references to `loggable + per-log fields` gate need phrase update.

**Locked changes.**

1. **Scope-clean.** "3 distinct user-facing primitives" READS as "3 user-facing primitives **for recurring-event items**" — NOT the full picker. Full picker = 8 entries per dec-0017 §"User-facing creation picker" table. Note / To-Do / Calendar Event / List / Reminder are NEW picker entries dec-0015 did not address. dec-0015's body locks survive: Routine = `scheduled + completable`; Tracker / Habit share `per-log-fields`; `intent` property differentiates Tracker vs Habit.

2. **Gate phrase rename.** Body references to "items w/ `loggable + per-log fields`" READ as "items w/ `per-log-fields` behavior present" post-dec-0017 lock #5 (`loggable` dropped, `per-log-fields` added as the registration carrier for per-event capture form). Phrasing change only — semantics identical (gate fires when the registration carrier is present). Body lines 6, 10, 12, 61, 62 retain historical phrasing; this amendment carries the modern phrasing.

3. **`recurring_habit` rename open_specific RESOLVED.** Original open_specific "`recurring_habit` behavior literal rename deferred to M1-S6.5 sprint" — closed by dec-0017 dropping `loggable` (the rename target) entirely. M1-S6.5 migration 006 reshape simply DELETES the `recurring_habit` row from `behavior_types` (no rename) and adds the `per-log-fields` row.

4. **Preset architecture open_specific RESOLVED.** Original open_specific "distinct Routine/Tracker/Habit creation entries with pre-wired behaviors+intent, vs one universal `+ Item` form with picker" — answered by dec-0017 §"User-facing creation picker (8 entries)" table. 8 distinct picker presets w/ pre-wired backend default behaviors + composition extensions, NOT one universal form. Routine / Tracker / Habit are 3 of the 8 entries.

**Implication.** key_locks updated (2 new lines: scope-clean + gate phrase). open_specifics pruned (2 resolved entries marked w/ strikethrough). No body re-write; historical phrasing retained as record. CONTEXT.md §4 + data-model.md §"User-facing primitives" 3→8 rewrites are separate canonical-doc edits per dec-0017 `affected_files` — NOT this ADR's scope.

**Out of scope of this amendment** (separately tracked):
- dec-0017 itself — source of truth for 8-entry picker + behavior catalog reshape.
- CONTEXT.md / data-model.md / ui-map.md rewrites — separate canonical doc edits per dec-0017 `affected_files`.
- dec-0014 amendment for `pd-tap` gesture-context gate — sibling amendment, separate file.

## Amendment 2026-05-19 — pd-intent creation-time UX affirmation (Xc reframe)

Surfaced during M1-S6.14 `/pm-sprint-start` Step 1 context-load 2026-05-19. dec-0024 Xc-reframe amendment (same date) needs dec-0015 to be unambiguous about what "user-picked at creation, editable" means in code.

**Locked phrasing.** key_lock "user picks at creation, editable later" (line 8) resolves to:

- **At create:** `pd-intent` value is seeded from the Xa 8-picker entry choice. User picking "Tracker" from the picker → CreateItem opens with `pd-intent=tracker` already set (via `src/lib/pickerPresets.ts`). User picking "Habit" → `pd-intent=habit`. User picking "Routine" → no `pd-intent` row (Routine doesn't carry intent per key_lock #3). NO 2-radio surface in CreateItem.
- **Post-create:** EditItem advanced section renders a 2-radio (RadioRow, Xa primitive) labeled "Intent" with options `Tracker / Habit`. Flipping writes a `field_set` event on `pd-intent` via the standard writePath. Only meaningful on items already carrying `per-log-fields` behavior (Routine items don't show the radio; Tracker/Habit items do, and so does any custom-composed item with `per-log-fields` added).

**Reason.** dec-0017 8-picker already discriminates Tracker vs Habit at the entry layer — a 2-radio in CreateItem would duplicate the entry choice without adding signal. NS-2 (earn complexity) blocks redundancy. NS-3 (mental model) preserved: user picked "Habit" from the picker → form opens as a Habit form; they don't see a second "are you SURE this is a Habit?" radio.

**Implication.** No frontmatter `key_locks` rewrites (the 2026-05-15 Amendment already resolved preset architecture to 8 distinct presets). One open_specific moves from open → RESOLVED ("Creation-time UX for intent picker"). Body line 8 retains "user picks at creation, editable later" phrasing — this Amendment's affirmation block carries the modern interpretation.

**Out of scope of this amendment:**
- EditItem advanced-section layout (RadioRow placement relative to `threshold_hours` NumRow, alertable section, etc.) — implementation detail.
- Whether `pd-intent` row is materialized eagerly at create or lazily on first flip — DAO concern, not UX lock.
