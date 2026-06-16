---
id: 0018
title: Notification trigger architecture + storage
date: 2026-05-12
status: open
summary: "Notification triggers parked open w/ recommended direction A: unify three trigger types (time-based, recurrence-based, event-relative) on existing alertable behavior; pending state in new lightweight notifications table mirroring expo-notifications OS queue; past state event-sourced in action_logs via new lifecycle vocab (notification_fired / notification_tapped / notification_dismissed); engagement query joins via target_item_id; three new property_defs (pd-alert_at, pd-alert_offset, pd-follow_up_offset). Amended 2026-05-17: target_occurrence_id → target_item_id reframe (occurrence-as-item per dec-0019); notification points at items.id regardless of kind; consumer reads item.kind to route render. Status STAYS open."
key_locks:
  - "Status = open / parked; recommended direction A; must resolve before M1-S8 implementation begins (per Critical Rule 8)"
  - "Option A chosen as recommendation over pure-event-sourced (B), separate-primitives-per-trigger-type (C), and OS-only-pending (D)"
  - "Three notification trigger types all live on the existing alertable behavior — no new behaviors: time-based (pd-alert_at, per_item date), recurrence-based (existing pd-recurrence + new pd-alert_offset, per_item number — minutes offset), event-relative (new pd-follow_up_offset)"
  - "User mental model: 'Reminder' picker entry (per dec-0017) maps to alertable regardless of trigger flavor"
  - "New notifications table for PENDING state only — columns (id, item_id, scheduled_at, native_id, trigger_type, target_occurrence_id); indexed on (scheduled_at) and (item_id); mirrors expo-notifications OS queue; cleared on fire/cancel"
  - "Past notifications event-sourced in action_logs as lifecycle events: notification_fired, notification_tapped, notification_dismissed; payload carries target_occurrence_id for engagement linkage"
  - "lifecycle vocab extended (adds to dec-0014's pause_start, pause_end, excused, cycle_skipped, cloned, set_template, label_assigned, archived)"
  - "Engagement query = read-time JOIN of lifecycle row to response log via shared occurrence_id"
  - "Two storage homes serve two distinct read shapes: pending = queryable mirror (table); past = event-sourced (action_logs) per NS-4 + Critical Rule 4"
  - "Three new property_defs: pd-alert_at (time-based), pd-alert_offset (recurrence-based), pd-follow_up_offset (event-relative)"
  - "Forecloses: storing pending notifications inside action_logs (B), splitting trigger types across separate behaviors/tables (C), OS-only pending w/ no app-side mirror (D)"
open_specifics:
  - "Final decision pending — A is recommended direction but not locked; must flip open → accepted before M1-S8 dispatch"
  - "pd-follow_up_offset cardinality — per property_def vs per item vs both (def-level default + per-item override). Lean = per property_def w/ optional per-item override"
  - "Cancel-on-edit semantics when user edits pd-recurrence on a habit — reschedule cascade vs invalidate-and-rebuild. Behavior-code convention; specify at lock"
  - "In-notification quick-entry UX — Android expanded notification w/ form fields vs iOS interactive w/ action buttons vs both w/ capability detection. M1-S8 implementation choice"
  - "trigger_type allowed values + recurrence-based cascade — same row updated vs new row written on 'schedule next occurrence after fire'. Decide at lock"
  - "Native ID lifecycle on OS-queue purge — Android may clear OS queue on device restart; reconciliation strategy (read notifications table on cold start, re-register entries w/ scheduled_at > now()) needs spec"
  - "Migration number for notifications table TBD (likely M1-S8-prep decision)"
sprint: M1-S8
revisit_at: M1-S8.1-sprint-start
north_stars: [1, 2, 3, 4]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How notification triggers and notification state are organized across the app — covering three trigger types (time-based, recurrence-based, event-relative), where pending notifications live, where past (fired/tapped/dismissed) notifications live, and how user actions link back to fired notifications for engagement queries.

## Why now

Surfaced 2026-05-12 in `conversation-type-behavior-from-stories` story-26 review. Late-arriving follow-up workflow ("did the medication relieve the migraine? push notification 4h after onset with quick-entry") raised three read-path questions:

1. How does the app list pending notifications across items?
2. How does the app know whether a past notification was actioned?
3. How does an event-relative trigger ("offset from a specific log event") fit alongside the time-based + recurrence-based triggers already in scope?

M1-S8 (Getting notified) implementation depends on this lock; running ahead without resolution risks a single-trigger-type implementation getting refactored when the other trigger types or read-path queries arrive.

## Options considered

### A — Unified on `alertable` + lightweight `notifications` table + `action_logs` lifecycle events (recommended)

- **App:** Three notification trigger types all live on the existing `alertable` behavior.
  - **Time-based** ("Remind me Tuesday 9am") writes `pd-start_datetime` directly (a standalone alertable Reminder's fire-time IS its start datetime) — no dedicated pd (see History 2026-05-19).
  - **Recurrence-based** ("Habit alert at 8am daily") uses existing `pd-recurrence` + new `pd-alert_offset` (per_item, number — minutes offset from occurrence-time).
  - **Event-relative** ("4h after migraine onset, ask about relief") uses new `pd-follow_up_offset` (cardinality TBD — see Leaves open).
  - User mental model = "Reminder" picker entry (per dec-0017) maps to `alertable` behavior regardless of trigger flavor.
- **Data:** New `notifications` table for pending state — `(id, item_id, scheduled_at, native_id, trigger_type, target_item_id)` where `target_item_id` is a TEXT FK → `items.id` regardless of `item.kind` (see History 2026-05-17). Mirrors expo-notifications OS queue; cleared on fire/cancel. Past notifications = `action_logs` lifecycle events with `payload.action ∈ {notification_fired, notification_tapped, notification_dismissed}` and `payload.target_item_id` linking to the originating item. Engagement query at read-time joins lifecycle row to response log via `target_item_id` directly, or via the shared `occurrence_id` write-action uuid (final pick at accept time).
- **North star fit:** NS-1 ✓ (one behavior unifies three trigger types); NS-2 partial (new table is real cost but lightweight + justified by cross-item pending queries); NS-3 ✓ (user concept "Reminder" stable across triggers); NS-4 ✓ (past notification state from action_logs lifecycle events — Critical Rule 4).
- **Tradeoff:** New `notifications` table introduces a parallel state-store next to action_logs. Mitigated by: pending-only scope (fired notifications drop out of the table into action_logs); narrow row shape; queryability gain vs alternative OS-only async calls.

### B — Pure event-sourced (no `notifications` table)

- **App:** Same three trigger types on `alertable`. Pending notifications stored as `lifecycle:notification_scheduled` events in action_logs.
- **Data:** No new table. Read pending = scan action_logs for `notification_scheduled` events that have no later `notification_fired` or `notification_cancelled` event with matching `native_id`. OS state mirrored via `native_id` payload field.
- **North star fit:** NS-1 ✓; NS-2 ✓ (zero new schema); NS-4 strongest fit (strict Critical Rule 4); NS-3 same as A.
- **Tradeoff:** Pending queries become "scan + filter unfired/uncancelled" — every cross-item pending list materialized at read time. Cancel-on-edit semantics require writing more lifecycle events for state that's inherently ephemeral. Loses index-friendliness vs a dedicated table indexed on `(scheduled_at, item_id)`.

### C — Separate primitives per trigger type

- **App:** Time-based triggers on `alertable`; recurrence-based on a new `recurring_alerts` table; event-relative as a third primitive (new behavior or new property cluster).
- **Data:** Three separate storage paths. `alertable` covers time-based only; `recurring_alerts(item_id, rrule, alert_offset)` parallels; event-relative as its own scheme.
- **North star fit:** NS-1 ✗ (fragmented — same user concept "I get reminded" split across primitives); NS-3 ✗ (fragmented mental model); NS-2 ✗ (more tables); NS-4 same as A.
- **Tradeoff:** Each trigger type's schema is cleanest in isolation. But composition (a habit that needs both recurrence-based morning alerts AND event-relative follow-up alerts) requires multiple primitives instead of one behavior + config.

### D — OS-only pending (no app-side pending table)

- **App:** Same three trigger types on `alertable`. Pending state lives only in expo-notifications OS queue; app queries OS via `getAllScheduledNotificationsAsync()`.
- **Data:** No new table for pending. Past = action_logs lifecycle events (same as A).
- **North star fit:** NS-1 same as A; NS-2 ✓ (zero new schema); NS-3 same as A; NS-4 same as A.
- **Tradeoff:** Cross-item pending queries require async OS call (no SQL JOIN to items). Cold-start recovery requires reading OS state + reconciling with item config — fragile when OS clears the queue (device restart on Android in some conditions). Hard to surface in debugging / settings views without query infrastructure.

## Decision

**Pending — parked open.** Recommended direction: A. Must resolve before M1-S8 implementation begins.

## Reasoning

A wins on read-path: lightweight `notifications` table makes "list all my pending reminders," "cancel everything for habit X," and "what fires in the next hour" each a single index-friendly query rather than an async OS scan (D) or a filter-scan over action_logs (B). NS-2 cost of one new table is justified by the cross-item query shape that recurs across multiple M1-S8 features (pending list, settings → "all reminders," cancel-on-disable, debugging surface, kiosk "what's next"). Past notifications stay event-sourced in action_logs per NS-4 + Critical Rule 4 — fired notifications are state that needs replay-from-log; pending notifications are ephemeral OS-queue state that needs queryability mirror. Two storage homes serve two distinct read shapes.

## Consequences

**Commits to (if A locks):**

- Three notification trigger types as `alertable` behavior configurations. **No new behaviors.**
- New `notifications` table (migration TBD — likely M1-S8-prep decision on number) with columns `(id, item_id, scheduled_at, native_id, trigger_type, target_item_id)` where `target_item_id` is a TEXT FK → `items.id`. Indexed on `(scheduled_at)` and `(item_id)`.
- `action_logs` lifecycle event vocab extended: `notification_fired`, `notification_tapped`, `notification_dismissed`. Payload carries `target_item_id` for engagement linkage. Adds to the existing lifecycle vocab locked in dec-0014 (`pause_start, pause_end, excused, cycle_skipped, cloned, set_template, label_assigned, archived`).
- New property_def `pd-follow_up_offset` for event-relative triggers.
- New property_def `pd-alert_offset` for recurrence-based triggers.
- Time-based triggers write `pd-start_datetime` directly — no dedicated property_def (see History 2026-05-19).

**Forecloses:**

- Storing pending notifications inside action_logs lifecycle events (option B).
- Splitting trigger types across separate behaviors / tables (option C).
- OS-only pending state with no app-side mirror (option D).

**Leaves open (to resolve at lock time, not at parking):**

- **`pd-follow_up_offset` cardinality** — per property_def (all items sharing that per-event field use the same offset) vs per item (per-item override allowed) vs both (def-level default + per-item override). Lean = per property_def with optional per-item override.
- **Cancel-on-edit semantics** — when user edits `pd-recurrence` on a habit, what happens to existing scheduled notifications? Reschedule cascade vs invalidate-and-rebuild. Likely behavior-code convention; not architectural for this decision but must be specified at lock.
- **In-notification quick-entry UX** — Android expanded notification with form fields vs iOS interactive notification with action buttons vs both with capability detection. Likely M1-S8 implementation choice, not architecture.
- **`trigger_type` allowed values + recurrence-based cascade** — how does a recurrence-based pending entry handle "schedule next occurrence after fire"? Same row updated vs new row written. Decide at lock.
- **Native ID lifecycle on OS-queue purge** — Android may clear the OS notification queue on device restart in some configurations. Reconciliation strategy (read `notifications` table on cold start, re-register entries with `scheduled_at > now()`) needs spec.

## Notes

- Surfaced in `conversation-type-behavior-from-stories` story-26 review (`docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowB.md` §26).
- Connects to story 18 (custom recurrence intervals) and story 17 (multi-slot recurring) — both produce pending notifications via recurrence-based trigger.
- Connects to story 11 (kitchen display / kiosk mode) — kiosk surface may consume the pending-notifications query for "what's due next."
- Action linkage via `target_item_id` (FK → `items.id`) reuses the per-instance-override targeting primitive (story 19 lock 2026-05-11) — reinforces `occurrence_id` as the canonical event-correlation field on the response log.
- Late-arriving data on a logged event (story-26 sub-thread) is architecturally absorbed by dec-0014's `occurrence_id` + multi-row-per-occurrence pattern; the follow-up notification mechanism is the new piece this decision adds.
- Must lock before M1-S8 begins. Per CLAUDE.md Critical Rule 8 (one session = one working feature), M1-S8 dispatch should not begin until this decision flips `open → accepted`.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

## Amendment 2026-05-17 — target_occurrence_id → target_item_id reframe (occurrence-as-item)

Surfaced during M1-S6.7 execution. dec-0019 occurrence-as-item lock (2026-05-14) collapsed the prior occurrence-as-separate-row model: occurrences ARE items now (`kind='occurrence'`, `origin_id=parent`). There is no separate occurrence row to target. This ADR's prior references to `target_occurrence_id` (key_lock line 13, line 14 engagement query, line 15 storage homes, Option A description) need reframing for the new model.

**Locked change.** All `target_occurrence_id` references in this ADR (status: open) reframe to **`target_item_id`** — a FK to `items.id` regardless of `item.kind`. When the notification points at:
- a regular item (e.g., one-shot todo "Remind me Tuesday 9am") → `target_item_id = items.id` where kind='regular'
- an occurrence (e.g., today's instance of "daily vitamin 7am") → `target_item_id = items.id` where kind='occurrence' (materialized via `materializationHandler.materializeIfNeeded` per [dec-0023](0023-materialization-handler-arch.md))

The notification consumer (S6.10+ UI sprint) resolves the correct UI surface by reading `item.kind` — same field, different render. No new columns needed; `target_occurrence_id` was a placeholder for the old separate-table model.

**Engagement linkage** (Option A line 14): the JOIN of lifecycle notification_fired/tapped/dismissed row to response log was via `target_occurrence_id`. Reframes to: JOIN via `target_item_id` directly, OR via `occurrence_id` on the response log (the shared write-action uuid per dec-0014). Both work; the lock at this ADR's eventual accept time picks one.

**Notifications table** (Option A line 12): the column `target_occurrence_id` reshapes to `target_item_id` (TEXT FK → items.id). Same nullability semantics.

**Implication.** Status STAYS `open` (this ADR still must lock before M1-S8). The reframe is doc-only — no code touched this sprint (no notification consumers exist yet). At M1-S8 lock time, the implementer reads the reframe + the dec-0023 materialization handler API and wires the consumer accordingly. M1-S6.7 itself does NOT implement notifications (out-of-scope per plan §"Out of scope for this sprint").

**Out of scope of this amendment** (separately tracked):
- Final accept-flip of this ADR — must happen pre-M1-S8 dispatch (per Critical Rule 8 + sprint timing).
- M1-S8 implementation — wires the renamed `target_item_id` field, reads `item.kind` to route render, uses materializationHandler if recurring.
- Backlog adjustments to `pd-follow_up_offset` cardinality + cancel-on-edit semantics — still open_specifics, untouched by this amendment.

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
