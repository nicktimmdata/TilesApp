---
id: 0017
title: User-facing creation taxonomy + behavior catalog reshape
date: 2026-05-11
status: accepted
summary: "Full 8-entry user-facing creation picker (Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit); drop loggable behavior as no-unique-signal pass-through; add tightly-scoped per-log-fields behavior for per-event capture-form declaration; tap-to-log mechanic reanchors to gesture-handler dispatch; pd-tap auto-emit gated by gesture context, not behavior flag; intent stays as property; dec-0015 (3-primitive recurring split) reframed as scope-clean sub-taxonomy."
key_locks:
  - "Option C chosen over status quo (A), full-picker-but-keep-loggable (B), and fold-per-log-fields-into-intent-property (D)"
  - "8 user-facing creation picker entries: Note, To-Do, Calendar Event, List, Reminder, Routine, Tracker, Habit (full taxonomy table w/ default behaviors + composition extensions locked)"
  - "loggable behavior DROPPED from catalog — no unique signal; every claimed responsibility reanchors elsewhere (dec-0014 write-path invariant + dec-0013 derivations + gesture-context)"
  - "per-log-fields behavior ADDED — tightly scoped to 'this item advertises per-event capture form + optional_properties for tracker/habit primitives'"
  - "Tap-to-log mechanic = pass-through dispatch via gesture handler composite predicate: 'tile tap = arm-to-log iff item has any tap-dispatch behavior (completable / countable / per-log-fields) AND lacks list behavior' — one TS function in gesture handler"
  - "pd-tap auto-emit gated by gesture context (occurrence-action), NOT by item behavior flag — dec-0014 amendment"
  - "Post-reshape catalog = 8 behaviors total: scheduled, completable, list, alertable, countable, date-bounded, count-bounded, per-log-fields"
  - "intent property (carried from dec-0015) stays in item_properties as pd-intent; values {tracker, habit}; meaningful only on items w/ per-log-fields; user-picked at creation, editable; Routines do not carry intent"
  - "Checklist is composition-only (pd-checklist json_array on To-Do, OR nested To-Dos under List) — never own picker entry"
  - "Reminder picker entry creates Note (default) + alertable; voice-intent routing to To-Do/Event/Routine is out of M1"
  - "Migration 006 (behaviors_reshape) reshape: drop loggable row, add per-log-fields row; cheapest moment to flip the call (migration unwritten)"
  - "dec-0015 amendment: replace 'loggable + per-log fields' gate w/ 'per-log-fields behavior present'; dec-0014 amendment: pd-tap auto-emit clause clarified to gesture-context"
  - "Forecloses: loggable as standalone behavior, Routine '+ loggable for archive' bolt-on pattern, tap-to-log as behavior-level signal"
open_specifics:
  - "Reminder voice-intent routing (note vs to-do vs event) — out of M1, M2+ backlog"
  - "Module-install convention (story 25) feeding per-log-fields.optional_properties from module catalog — M2+"
affected_files:
  - "docs/data-model.md#user-facing-primitives — rewrite 3-entry primitives list to 8 entries per Decision §User-facing creation picker table"
  - "docs/data-model.md#4-behaviors — drop loggable row, add per-log-fields row (final 8 behaviors)"
  - "CONTEXT.md#4-user-facing-primitives — expand 3 → 8 entries; behaviors list reshape to 8"
  - "docs/ui-map.md#creation-entries — add 8-picker creation surface section + composition extensions table"
  - "docs/decisions/0014-item-property-storage-architecture.md — amendment: pd-tap auto-emit gate = gesture-context, not behavior flag"
  - "docs/decisions/0015-intent-routine-tracker-habit-split.md — amendment: scope-clean as 'recurring-event intent split' (not full primitive taxonomy); replace 'loggable + per-log fields' gate w/ 'per-log-fields behavior present'"
  - "docs/sessions/M1-S6.5-prep.md — migration 006 reshape: drop loggable INSERT, add per-log-fields INSERT; behavior_types.optional_properties registration target = per-log-fields"
sprint: M1-S6.5
revisit_at: post-M1-S8
north_stars: [1, 2, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore` (formal authoring). This file was hand-drafted during the `type-behavior-from-stories` walk on 2026-05-11 to capture in-flight locks ahead of the full S6.5 walk-end synthesis. Promoted to accepted at S6.5 walk-end; revisit when UI-facing picker entries land in S6.10+.

## What's being decided

Two coupled questions surfaced together during the walk resume on 2026-05-11:

1. **User-facing creation taxonomy** — what entries appear in the "+ New" picker, and how does each map to behavior composition. Specifically: dec-0015 (Routine / Tracker / Habit) was scope-overstated as the *full* user-facing primitive set, when it is actually the *intent split for recurring-event items*. The full picker is broader and includes non-recurring entries (Note, To-Do, Calendar Event, List, Reminder).
2. **Behavior catalog reshape — drop `loggable`.** The walk surfaced that `loggable` is a pass-through dispatch surface, not a distinct primitive. Every signal it claimed to carry (tap-to-log mechanic, `pd-tap` auto-emit gate, per-event capture form, derivation `appliesTo`, NFC bind predicate) reanchors elsewhere (gesture context, owning behavior, dec-0014 invariant). Drop `loggable`; introduce tightly-scoped `per-log-fields` behavior for the per-event capture-form declaration.

## Why now

- Walk resumed 2026-05-11 after `conversation-friday-logoff-deepdive` wrapped permanent. Stories 10+ surfaced taxonomy confusion (5 entries vs 3 primitives vs ???) and behavior-catalog smell (Routine's "+ loggable for archive" bolt-on, redundancy w/ dec-0014 write-path invariant).
- Walk paused before agents run remaining stories (11-26). Locking taxonomy + catalog reshape now lets agents map each story against a stable target.
- M1-S6.5 migration 006 (`behaviors_reshape`) is unwritten. Renaming `recurring_habit → loggable` was the prior plan; flipping that to `recurring_habit → (drop)` + add `per-log-fields` is the cheapest moment to change the call.

Touches NS-1 (one primitive per job, drop redundant catalog rows), NS-2 (don't carry a behavior that adds no unique signal), NS-3 (user mental model — user says "tracker," "habit," "log it," "Note," "To-Do," not "loggable").

## Options considered

### A — Status quo (3 user-facing primitives + `loggable` behavior, as documented 2026-05-11 pre-walk)

- **App:** picker = 3 entries (Routine / Tracker / Habit). Behaviors catalog includes `loggable` as the universal tap-to-log primitive.
- **Tradeoff:** misses non-recurring entries (Note, To-Do, Event, List, Reminder) — user has to either pick one of the 3 recurring primitives or fall through to a generic creation form. Behavior catalog carries `loggable` row that is redundant w/ dec-0014 write-path invariant (every state change writes events) + auto-emitted `pd-tap` on user occurrence-actions. Routines bolt `+ loggable for archive` purely for history-surface — smell.
- **NS fit:** NS-3 ✗ (mental-model under-coverage on non-recurring entries). NS-1 ✗ (two flags for one fact — write-path invariant + `loggable`). NS-2 ✗ (premature complexity in catalog).

### B — Full 8-entry picker + `loggable` retained

- **App:** picker = 8 entries (Note, To-Do, Calendar Event, List, Reminder, Routine, Tracker, Habit). `loggable` survives in catalog.
- **Tradeoff:** fixes the taxonomy gap but leaves the behavior-catalog smell. `loggable` keeps adding no unique signal.
- **NS fit:** NS-3 ✓ (full mental-model coverage). NS-1 ✗ / NS-2 ✗ (still carries `loggable`).

### C — Full 8-entry picker + drop `loggable`, introduce `per-log-fields` — **CHOSEN (draft)**

- **App:** picker = 8 entries (full taxonomy). Behavior catalog drops `loggable`; introduces `per-log-fields` (tightly scoped: "this item advertises per-event capture form + optional_properties for trackers/habits"). Tap-to-log mechanic is pass-through dispatch over composed behaviors (`completable`, `countable`, `per-log-fields`, etc.).
- **Tradeoff:** behavior catalog reshape lands in S6.5 migration 006. Tap-dispatch logic moves to gesture handler (composite predicate: "any tap-dispatch behavior present, AND no `list` behavior").
- **NS fit:** NS-1 ✓ (one primitive per job). NS-2 ✓ (drop catalog row w/ no unique signal). NS-3 ✓ (full picker covers all user-named primitives).

### D — Full 8-entry picker + drop `loggable`, fold per-log-fields into `intent` property

- **App:** same picker as C. Per-event capture form declaration lives on the `intent` property — when `intent ∈ {tracker, habit}`, the item gets per-event form rendering.
- **Tradeoff:** simpler catalog (8 → 7 behaviors). But `intent` is a *property* (dec-0015 line 38), not a behavior — properties don't carry `required_properties` / `optional_properties` (that surface is `behavior_types`-scoped per dec-0014 line 60). So per-log capture-form declaration has nowhere clean to live. Could reshape `behavior_types` to allow property-scoped declarations, but that's a larger model change.
- **NS fit:** NS-1 ≈ (tighter catalog). NS-2 ✗ (reshapes behavior_types schema for a cleanup-only win). Rejected for scope.

## Decision (draft)

**C.** Full 8-entry picker. Drop `loggable`. Add `per-log-fields` behavior.

### User-facing creation picker (8 entries)

| Picker entry | Backend default behaviors | Composition extensions |
|---|---|---|
| **Note** | (text only; no behaviors needed for v1) | + `alertable` (reminder attached), + `per-log-fields` if user later wants tap-to-log read events (rare) |
| **To-Do** | `completable` | + `scheduled` (deadline), + `alertable`, + `pd-checklist` property, + `pd-count_target` property (soft target), + `countable` (if user wants tap-to-count surface) |
| **Calendar Event** | `scheduled` (single occurrence) + `alertable` | + `completable` (mark attended), + `scheduled.recurrence` (recurring via sub-form toggle), + `pd-count_target` (e.g., "ship as many orders as possible Sun 1-3") |
| **List** | `list` | + `scheduled + completable` (list-as-routine, e.g., Friday-logoff bundle) |
| **Reminder** | UX picker only — creates Note (default) + `alertable`; voice-intent may route to To-Do/Event/Routine instead (out of M1) | Always lives as child of host item |
| **Routine** | `scheduled + completable` | + `countable` (count daily reps), + recurrence config |
| **Tracker** | `per-log-fields` + `intent=tracker` | + `countable` (count + tracker fields), + `scheduled.recurrence` (periodic reset), + per-event `property_defs` (severity, dose, mood, etc.) |
| **Habit** | `per-log-fields` + `intent=habit` (user-picked) | + `countable` (tap-to-count habit, e.g., water 8x/day), + `scheduled.recurrence` (daily/weekly window), + `pd-count_target` |

**Composition-only (not picker entries):**
- **Checklist** — `pd-checklist` (json_array) on a To-Do, OR formal nested To-Dos under a List. Never own creation entry.

### Behavior catalog after reshape

| Behavior | Role |
|---|---|
| `scheduled` | Time-anchor (schedule + recurrence + windows) |
| `completable` | Manual mark-done mechanic + bound-completion semantic |
| `list` | Container; nests members; tap = navigate |
| `alertable` | Notification trigger surface |
| `countable` | "Count is meaningful" — UI/reporting/tap-to-count surfaces; orthogonal to per-log-fields |
| `date-bounded` | Auto-archive when end_date reached (Cluster A) |
| `count-bounded` | Auto-archive when count_target reached (Cluster A) |
| `per-log-fields` | Advertises per-event capture form + `optional_properties` for tracker/habit primitives |

8 behaviors total post-reshape. (`loggable` was dropped here; tap-to-log is now pass-through dispatch over other behaviors and `pd-tap` auto-emit is gated by gesture-context, not a behavior flag — see History.)

### `intent` property (carried from dec-0015)

- `intent ∈ {tracker, habit}`, only meaningful on items w/ `per-log-fields` behavior (replaces dec-0015's "loggable + per-log fields" gate).
- User-picked at creation, editable. Routines do not carry intent.

## Reasoning

**NS-1 (reusable & modular).** `loggable` had two implicit jobs: (a) declare tap-to-log mechanic gate, (b) declare per-event capture form. Splitting these:
- (a) reanchors to gesture handler (dispatch by gesture context + composed behaviors) — no catalog row needed.
- (b) reanchors to `per-log-fields` behavior — tightly scoped, owns `optional_properties` for trackers/habits.

Two cleaner anchors instead of one muddy one.

**NS-2 (earn complexity).** `loggable` was carrying no unique signal in a dec-0014 + dec-0015 + dec-0013 world. Every claimed responsibility had an existing alternative carrier. Dropping the row removes catalog bloat at the cheapest moment (migration 006 unwritten).

**NS-3 (user mental model wins).** The 3-primitive recurring-event split (dec-0015) is correct but partial. Users say "Note," "To-Do," "Event," "List," "Reminder" alongside "Routine," "Tracker," "Habit." Eight entries match the eight nouns users use. The behavior catalog should carry words that gate distinct mechanics; `loggable` failed that test (it gated nothing other behaviors didn't already gate).

## Consequences

**Commits to:**
- 8-entry picker UX. UI lands during S6.5 or S7 depending on dispatch.
- Migration 006 reshape: drop `loggable` row, add `per-log-fields` row, keep rename of `recurring_habit` → (well-named replacement TBD — likely `per-log-fields` if `recurring_habit` was the same primitive).
- Gesture handler composite predicate: "tile tap = arm-to-log iff item has any tap-dispatch behavior AND lacks `list` behavior." Tap-dispatch behaviors = `completable`, `countable`, `per-log-fields`. Predicate is one TS function in the gesture handler.
- `pd-tap` auto-emit gated by gesture context (occurrence-action), NOT by item behavior. DAO writes pd-tap row when handler classifies action as occurrence.
- `per-log-fields.optional_properties` is the registration point for per-event `property_defs` (severity, aura, dose, mood, etc.). Module-install (story 25) seeds property_defs against `per-log-fields`.
- dec-0015 amendment: replace "loggable + per-log fields" gate w/ "`per-log-fields` behavior present." dec-0014 amendment: `pd-tap` auto-emit gating clause clarified to gesture-context, not behavior-flag.
- `data-model.md` §"User-facing primitives" expansion from 3 → 8 entries.
- `CONTEXT.md` §4 same expansion.
- `ui-map.md` creation surface section addition.

**Forecloses:**
- `loggable` as a standalone behavior. Past references reanchor at the migration moment.
- Bolt-on patterns like Routine's "+ loggable for archive" — history works via `action_logs` query on any item.
- Treating tap-to-log mechanic as a behavior-level signal. It's a gesture-dispatch concern.

**Leaves open:**
- Final name for the per-log-fields behavior (`per-log-fields`, `trackable`, `capture-form`, etc.) — picked during S6.5 catalog walk. Draft uses `per-log-fields` for clarity-over-brevity.
- Whether `intent` graduates to a behavior or stays as property (dec-0015 keeps it as property; this draft preserves that — `intent` lives in `item_properties` w/ `pd-intent`).
- To-Do default behaviors — is `completable` alone enough, or `completable + countable` by default to enable tap-to-count? Draft locks `completable` alone; user can add `countable` if needed.
- Reminder voice-intent routing (note vs to-do vs event) — out of M1.
- Module-install convention (story 25) — feeds `per-log-fields.optional_properties` from module catalog. M2+.

## Notes

- Source: `docs/sessions/conversation-type-behavior-from-stories/running.md` (resume on 2026-05-11), `debate-loggable-defend.md` + `debate-loggable-drop.md` (round 1 debate, 2026-05-11).
- Round 1 of the debate established that some row MUST exist (DAO gesture-dispatch + NFC + derivation `appliesTo` need a lookup key). Round 2 was skipped after user reframed: tap-to-log is pass-through dispatch, not primitive — concession #1 from Agent B (rename to a more accurate label) absorbed into the C decision (drop `loggable`, add `per-log-fields`).
- Related: dec-0013 (derivations registry — `lastLogged` / `periodCount` / `goalMet` now read pd-tap from any item, no `appliesTo: [loggable]` filter); dec-0014 (write-path invariant — clarify pd-tap auto-emit gate is gesture-context, not behavior); dec-0015 (3-primitive split scope-clean as recurring-event intent split, full picker is broader); dec-0016 (lineage architecture — unchanged by this decision).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

- **dec-0019 downstream interaction (2026-05-14).** dec-0019 (Occurrence-as-item) reanchored per-occurrence-data storage primitive and superseded W-B's Story 19 per_event pds lock (`pd-occurrence_skip` / `pd-occurrence_note` / `pd-occurrence_actioned_at` DROPPED; replaced by materialized occurrence-item w/ `is_archived` + `pd-notes` + `pd-scheduled_at`). dec-0019 also dropped `property_defs.cardinality` enum in favor of `allowed_kinds[]` + `defaulted_active_kinds[]` JSON cols, and replaced `items.is_template` w/ `items.kind` enum + `templates` side-table. **None of these amendments change dec-0017's locks** — 8-entry picker + 8-behavior catalog + `per-log-fields` ADD + `loggable` DROP all hold. dec-0017 body references to `cardinality=per_event` / `cardinality=per_item` re-read as `allowed_kinds=[occurrence]` / `allowed_kinds=[regular]` post-dec-0019.
- **Behavior catalog reshape (migration 006).** `loggable` row dropped; `per-log-fields` row added (the "NEW" behavior in the catalog). Tap-to-log mechanic reanchored as pass-through dispatch over composed behaviors; `pd-tap` auto-emit gated by gesture-context (occurrence vs edit vs nav), not by a behavior flag.
- **Accepted 2026-05-15.** Walk completed 2026-05-12 (stories 11-18 via `review-windowA.md`, stories 19-26 via `handoff-walk-resumed-windowB.md`). All 6 original open_specifics resolved or deferred-by-design: walk-end gate met; per-log-fields default name held (no rename surfaced); intent stays as property (`pd-intent`); To-Do default = completable alone; Reminder voice-intent + Module-install convention deferred M2+ (kept in open_specifics).
- **affected_files manifest cleanup 2026-05-15.** Original manifest listed `docs/decisions/0013-derivations-registry.md` as needing an amendment (drop `loggable` filter on `lastLogged`/`periodCount`/`goalMet` `appliesTo` refs). Pillar 3 audit found dec-0013 already aligned via its Amendment 2026-05-14 — no `[loggable]` `appliesTo` filter survives; derivations declare generic `appliesTo: BehaviorName[]` mechanic but don't bake `loggable` as a specific target. Manifest entry was over-stated; dropped.
- **2026-05-16 — [dec-0021](0021-notes-as-property-not-behavior.md) re-affirms 8-behavior catalog.** Sidebar debate (Advocate / Skeptic / Judge) walked "should `notes` be a 9th behavior?" Judge ruled B (status quo) high-confidence. Note picker row stays at `(text only) | Title, body | no behaviors needed for v1`. `pd-notes` remains the canonical cross-kind anchor per dec-0014 amend 2026-05-14; "IS a Note" classification (if needed) reuses `pd-intent`-shape or system label, not a behavior row. dec-0021 sets `revisit_at` to dogfood trigger (composition-predicate confusion symptom in `docs/backlog.md` Edge cases to watch). dec-0017 lock #5 holds at 8.
