---
id: 0012
title: Pause/resume primitive shape
date: 2026-05-06
status: open
summary: "Pending decision on whether pause/resume lives as action_logs events (A), mutable item field (B), behavior config tunable (C), or separate state-machine table (D); habit case adds streak third-state (excused/paused) requirement; pre-dates Routine/Tracker/Habit split (dec-0015) — 'habit' below mostly means routine in new framing."
key_locks:
  - "Decision deferred — status open; four options framed: A (action_logs events), B (items.paused_until field), C (behavior_config flag), D (item_pauses table)"
  - "Streak math must recognize a third state — paused windows can't count as 'kept' but can't break streak (habit-specific concern post-dec-0015)"
  - "Pause primitive must apply across tasks + habits + (new framing) all three primitives; streak-window concern is habit-only"
  - "Terminology note (2026-05-11): 'habit' in this ADR predates Routine/Tracker/Habit split — re-read with that frame"
open_specifics:
  - "Option selection (A/B/C/D) — pending walk"
  - "Cascade decisions named but unresolved: streak derivation rules under pause, goal countdown math (excluded time vs pushed due date), notification suppression, 'last logged' display under pause, calendar/dashboard rendering"
  - "Interaction with backfill-effect-on-last-logged — flagged as likely separate, lighter decision"
  - "Pin candidate across data-model.md ↔ this decision once resolved (NS-4 invariant interaction)"
north_stars: [2, 3, 4]
---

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

Pending.

## Reasoning

Pending — to be filled when walked.

## Consequences

Pending — depends on choice. Likely cascades:
- Habit streak derivation rules (must recognize paused windows).
- Goal countdown / due-date math (paused time excluded? or pushes due date?).
- Notification suppression (paused items shouldn't fire reminders).
- "Last logged" display under pause (interacts with [open question on backfill effect](#) — likely separate decision).
- Calendar / dashboard rendering of paused items.

## Notes

- Source: user-stories conversation, 2026-05-06 (`docs/sessions/conversation-user-stories/running.md`).
- Related: backfill-effect-on-last-logged (likely separate, lighter decision — backlog edge case).
- Pin candidate across `data-model.md` ↔ this decision once resolved (interactions with NS-4 invariant).
