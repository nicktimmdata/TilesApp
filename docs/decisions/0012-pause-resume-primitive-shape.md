---
id: 0012
title: Pause/resume primitive shape
date: 2026-05-06
status: accepted
summary: "Option A LOCKED 2026-05-14: pause/resume as `lifecycle` events on action_logs (`payload.action ∈ {pause_start, pause_end}`); zero schema impact (vocab already supports per dec-0014 2-channel collapse). Options B (mutable items field), C (behavior_config flag), D (item_pauses table) FORECLOSED. State derived via new `isPaused(item_id, asof_date)` derivation added to dec-0013 catalog (18th seed derivation, S6.5 first citizen). Streak third-state (excused/paused) and other cascades (notification suppression, calendar render) handled at derivation/read time. Pre-dates Routine/Tracker/Habit split (dec-0015) — 'habit' in body = 'routine' in new framing."
key_locks:
  - "Option A LOCKED 2026-05-14: pause = `lifecycle` event w/ `payload.action='pause_start'`, optional `payload.pause_end_at` (scheduled auto-resume) or NULL (manual). Resume = `lifecycle` event w/ `payload.action='pause_end'`. Mirrors archive/clone/materialize lifecycle pattern."
  - "Zero schema impact: no new column, no new table. action_logs 2-channel vocab `{field_set, lifecycle}` per dec-0014 already supports."
  - "State derivation: new `isPaused(item_id, asof_date)` in dec-0013 catalog (18th seed derivation). S6.5 first citizen. Reads last `pause_start | pause_end` lifecycle event ≤ asof; returns true iff last is `pause_start`."
  - "Universal primitive — applies to all 3 dec-0015 primitives (intent, routine/tracker, habit). Streak third-state concern is habit-specific (S7 streak spec per dec-0013 H4 open_specific)."
  - "Auto-resume mechanic: DAO emits `lifecycle:pause_end` when scheduled `payload.pause_end_at` time hits. No separate timer infra — derivation can also short-circuit (treat now > pause_end_at as resumed); DAO writes ground truth on next user action OR via periodic check."
  - "Cascades resolved at read-time (no write-path branching): notification suppression (read `isPaused` at send-time), 'last logged' display (skip paused windows), calendar/dashboard render (paused items render distinctly OR hide per UX), streak (excused-state in S7 spec)."
  - "Foreclosed: B (items.paused_until mutable field — NS-4 ✗), C (behavior_config.recurring.paused — NS-1 ✗ couples to behavior), D (item_pauses state-machine table — NS-2 ✗ new table for fits-in-action_logs)."
  - "Terminology note (2026-05-11): 'habit' in this ADR predates Routine/Tracker/Habit split — re-read with that frame"
open_specifics:
  - "Streak third-state semantics under pause — defer to S7 streak spec per dec-0013 H4 (paused window can't count as 'kept', can't break streak)"
  - "Goal countdown math under pause — excluded time vs pushed due date — defer to M1-S7 goals walk"
  - "Calendar/dashboard render of paused items — UI sprint decision (render distinctly vs hide)"
  - "Auto-resume DAO trigger mechanism — periodic check vs on-next-user-action vs both — impl choice, surfaces at code phase"
  - "Interaction with backfill-effect-on-last-logged — separate lighter decision, backlog edge case"
  - "Pin candidate across data-model.md ↔ this decision (NS-4 invariant interaction) — pin if pause derivation becomes hot-path"
north_stars: [2, 3, 4]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

> **Terminology note (2026-05-11):** This ADR predates the routine / tracker / habit split — "habit" used below mostly means *routine* (scheduled yes/no) in the new framing, with streak/behavior-mod considerations being habit-specific. The pause/resume mechanic still applies to all three primitives; the streak-window concern is habit-specific. See `docs/sessions/conversation-habit-routine-tracker.md` 2026-05-11.

## What's being decided

How a user pauses a recurring item (task or habit) and later resumes it — both the user-facing concept and the underlying event/state shape.

## Why now

Surfaced in user-stories session 3 (2026-05-06) as an open question. Pausing-a-habit-without-tanking-stats was queued as a story but blocked on primitive shape — can't write the path until the mechanic exists.

Habit case is slightly heavier than recurring-task case because of streaks: pause must not break a streak, but also must not let a paused window count as "kept" — there's a third state ("excused / paused") the streak machine has to recognize.

## Options considered

### A — Pause as `action_logs` event

- App: User taps "pause" on item; resume re-enables. Item disappears from active surfaces while paused; reappears on resume.
- Data: `action_logs` gets `paused`/`resumed` event types. State derived from log: item is paused if last pause/resume event is `paused`. Streak math reads paused windows from the same log and excuses them.
- North star fit: NS-4 (state from events) ✓ clean. NS-1 (reusable) ✓ — same primitive for tasks and habits, streak module just opts in.
- Tradeoff: Every state-derivation pass has to fold pause events. More events in the log.

### B — Pause as item-level mutable field

- App: Same UX as A.
- Data: `items.paused_until` (nullable timestamp) or `items.paused` boolean. No log event.
- North star fit: NS-4 ✗ — direct field mutation violates state-from-events. NS-3 (mental model) ≈ — user doesn't see the difference.
- Tradeoff: Simpler reads, but breaks the project's core invariant. Loses the ability to ask "when was this paused, by whom, for how long" from history.

### C — Pause as behavior config tunable

- App: Same UX. Pause toggles a config flag on the item's `recurring` (or equivalent) behavior.
- Data: `behavior_config.recurring.paused = true` or similar. Mutable JSON.
- North star fit: NS-4 ✗ same as B (mutable). NS-1 ≈ — couples pause to a specific behavior rather than being a universal item primitive.
- Tradeoff: Fragments pause across behavior types — a habit and a task that both pause use different config keys. Doesn't compose with non-recurring items that might still want a "snooze."

### D — Pause as a separate state-machine table

- App: Same UX.
- Data: New `item_pauses` table with start/end rows. Active pause = open row.
- North star fit: NS-4 ✓ (rows are events). NS-2 (earn complexity) ✗ — new table for something that fits in `action_logs`.
- Tradeoff: Easier to query active pauses, but a second event log to keep coherent with the first.

## Decision

**Option A LOCKED 2026-05-14: pause/resume as `lifecycle` events on `action_logs`.**

Concrete shape:
- **Pause start:** `action_logs` row w/ `event_type='lifecycle'`, `payload.action='pause_start'`, optional `payload.pause_end_at` (ISO 8601 — scheduled auto-resume) or NULL (manual resume only). `actioned_at` = pause start time.
- **Pause end:** `action_logs` row w/ `event_type='lifecycle'`, `payload.action='pause_end'`. `actioned_at` = resume time.
- **State derivation:** `isPaused(item_id, asof_date)` — new derivation, added to dec-0013 catalog (18th seed, S6.5 first citizen). Returns true iff last `pause_start | pause_end` event ≤ asof is `pause_start`.

Options B (mutable `items.paused_until` field), C (`behavior_config.recurring.paused` flag), D (separate `item_pauses` table) FORECLOSED.

## Reasoning

**NS-4 (state from events) is load-bearing.** dec-0014's write-path invariant requires every state change be sourced from an event in `action_logs`; mutable fields (B) and JSON config flags (C) break the rebuild-from-log canary. Pause is a state transition — same category as archive, clone, complete — and the project's 2-channel event vocab (`{field_set, lifecycle}` per dec-0014 Amendment 2026-05-12) already covers it.

**Pattern match to existing arch.** `lifecycle:archived`, `lifecycle:cloned`, `lifecycle:materialize_occurrence`, `lifecycle:label_assigned` are all the same shape: `event_type='lifecycle'` + `payload.action=<verb>`. Pause is the next verb. ADR 0019 / `conversation-occurrence-as-item-reframe` running.md ALREADY assumed this shape (referencing `parent's lifecycle:pause_start..pause_end covers date` in virtual-occurrence state table) without this ADR being formally walked. Walking it makes the assumption explicit.

**NS-1 (universal primitive).** Pause applies across all 3 dec-0015 primitives (intent, routine/tracker, habit) AND non-recurring items that might want "snooze." Option A's `lifecycle:pause_*` shape is item-level — works for anything. Option C (behavior_config) would fragment pause across behavior configs — break the universal property.

**NS-2 (don't earn complexity).** Option D's new `item_pauses` table earns nothing over `action_logs` — same shape (start/end rows), second event log to keep coherent. NS-2 ✗.

## Consequences

**Commits to:**
- New `isPaused(item_id, asof_date)` derivation in dec-0013 catalog — added 2026-05-14 as 18th seed derivation, S6.5 first citizen. Pure log scan; cheap (LIMIT 1 lookup).
- DAO write path for "pause this item" UI gesture → emits `lifecycle:pause_start` event (with optional `pause_end_at` in payload).
- DAO write path for "resume" → emits `lifecycle:pause_end` event.
- Auto-resume mechanic: when scheduled `pause_end_at` time hits, DAO emits `lifecycle:pause_end`. Trigger mechanism (periodic check vs on-next-user-action vs both) — impl choice at code phase.
- Read-time pause check at multiple sites: notification scheduler (skip if paused at send time), dashboard render (hide or render distinctly), calendar render (skip or distinct), `lastLogged` display (skip paused windows).
- Pause does NOT materialize occurrences. Untouched paused-period future stays virtual per ADR 0019 §"Untouched past/future = virtual."

**Forecloses:**
- B (`items.paused_until` mutable field) — direct mutation bypasses event log, breaks NS-4 rebuild canary.
- C (`behavior_config.recurring.paused` JSON flag) — couples pause to specific behavior; can't compose with non-recurring items wanting snooze; NS-1 ✗.
- D (`item_pauses(start, end)` state-machine table) — second event log; NS-2 ✗.

**Leaves open** (open_specifics):
- Streak third-state semantics (S7 streak spec).
- Goal countdown math under pause (M1-S7 goals walk).
- Calendar/dashboard render of paused items (UI sprint).
- Auto-resume trigger mechanism (impl choice at code phase).

## Notes

- Source: user-stories conversation, 2026-05-06 (`docs/sessions/conversation-user-stories/running.md`).
- Locked 2026-05-14 in `conversation-occurrence-as-item-reframe` session 4 — the pre-existing assumption of `lifecycle:pause_start..pause_end` in ADR 0019 running.md state table forced the explicit lock.
- Related: backfill-effect-on-last-logged (likely separate, lighter decision — backlog edge case).
- Cross-references: dec-0013 §"Initial registry seed" (added `isPaused` derivation), dec-0014 Amendment 2026-05-12 (event_type vocab collapse to {field_set, lifecycle}), ADR 0019 §"Untouched past/future = virtual" (paused state inferred from rule + log).
- Pin candidate across `data-model.md` ↔ this decision — pin if pause derivation becomes hot-path enough to promote per dec-0013 Option D.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
