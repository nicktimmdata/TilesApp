# Conversation handoff: deepdive-item-types

Wrapped: 2026-05-16 (permanent — supersedes 2026-05-06 temp wrap)
Running doc: `docs/sessions/conversation-deepdive-item-types/running.md`

---

## What's done

- **Parent deepdive permanently closed.** Original goal (resolve user-facing item-type taxonomy vs backend behaviors) fully met by downstream child conversations + dec-0017 / dec-0019 / dec-0020. "Type" lives at user-organization layer (picker entry + tags + views), never as a stored column.
- **Spawned M1-S6.5 cleanup sprint** + child convo `type-behavior-from-stories` (perm-wrapped 2026-05-15 — dec-0017 accepted, dec-0014/0015 amended, 6 Needs-triage backlog entries linked).
- **Authored dec-0013 (derivations registry pattern)** status:open, pinned 2026-05-06. Part 1 (registry) accepted in principle; Part 2 (materialization strategy — Option A pure-functions default vs Option D promotion path) deferred to M1-S7 entry walk via `/pm-decision-explore`.
- **Walked 7 running-doc open questions** to resolution (2026-05-16):
  - Q1 (rename `recurring_habit → loggable`) → resolved: `loggable` **dropped entirely** per dec-0017; migration 006 = drop row + add `per-log-fields`.
  - Q2 (kill `checklist` behavior) → resolved: composition-only via `pd-checklist` json_array or nested To-Dos under List (dec-0017).
  - Q3 (add `completable`) → resolved: in final 8 behaviors (dec-0017).
  - Q4 (Notes `behaviors=[]` or out-of-M1) → resolved: Note = picker entry #1 in 8-entry taxonomy.
  - Q5 (negative habits via `goals.direction='lower'`) → forward-planned to `M1-S7-prep.md`.
  - Q6 (trigger-based habits → M3) → forward-planned to `M1-S7-prep.md`; concept = habit goal evaluated against trigger event (location / person) not time period; Apple Reminders precedent gave examples but no impl shape.
  - Q7 ("on calendar" toggle home) → resolved layered: `scheduled.show_on_calendar` base + dec-0020 `object_settings(key='show_on_calendar', item_id, object_id)` override.
- **Walked 4 still-Parked items from old corpus** (`docs/sessions/M1-deepdive-types.md` items 1-4):
  - Item 1 ("Note" as composable layer) → resolved: Note picker entry #1 in dec-0017.
  - Item 2 (calendar visibility) → resolved: dec-0020 layered model (closed 2026-05-16).
  - Item 3 (event/holiday lifecycle) → resolved-as-natural-composition: Calendar Event picker entry (dec-0017 default `scheduled + alertable + recurrence=annual`) handles birthdays/holidays; surface-side visibility falls out of dec-0020; past virtual-occurrence rendering inherits dec-0019. **No backlog entry needed for item 3 itself.** Subagent concept-fit check (read-only audit, 2026-05-16) confirmed `Note + scheduled` framing was a semantic-word-choice variation of Calendar Event — same backend composition, different mental-model label. Birthday/holiday user-language is date-first → Calendar Event picker entry is canonical home.
  - Item 4 (schema debate: behaviors model vs nullable fields) → resolved: dec-0014 + dec-0017 lock behaviors model as primitive.
- **Surfaced one new residual** during item-3 walk: **past-completable render policy** (overdue To-Dos, missed Routine occurrences, expired count-bounded). Distinct from event past-occurrence (state vs virtual-rule output). Routed to `docs/backlog.md` Needs-triage 2026-05-16.

## What's next

Nothing for this parent thread — permanently closed. Downstream pickup paths:

- **dec-0013 Part 2** (materialization strategy) resolves at M1-S7 entry via `/pm-decision-explore`.
- **Q5 + Q6 follow-ups** sit in `M1-S7-prep.md` Forward-plan notes; resolve during S7 Goals architecture work.
- **Past-completable render policy** (new backlog Needs-triage) refines when dashboard / list-rendering work surfaces overdue states (likely M1-S7 or M1-S8+).
- **M1-S6.5 implementation** (behavior catalog reshape, migration 006, derivations scaffold) is the next sprint blocker before S7 entry.

## Files touched

This session (2026-05-16 resume + permanent wrap):

- `docs/sessions/conversation-deepdive-item-types/running.md` — `Last resumed: 2026-05-16` stamp.
- `docs/sessions/M1-S7-prep.md` — 2 forward-plan notes added (Q5 negative habits + Q6 trigger-based habits).
- `docs/backlog.md` — Needs-triage entry "Past-completable render policy" inserted at section top.
- `docs/sessions/conversation-deepdive-item-types/handoff.md` — this file (rewrites prior temp wrap).

Prior sessions (already captured in pre-existing handoff or child convos): dec-0013 authoring, M1-S6.5 sprint creation, child convo spawn, workflow extensions (pin schema, chunk-discipline hook).

## Files to read first (next agent)

1. `docs/decisions/0017-user-facing-creation-taxonomy.md` — 8-entry creation taxonomy + final 8-behavior catalog. The load-bearing output of the parent deepdive's downstream child convo.
2. `docs/decisions/0020-ui-object-storage.md` — UI Objects 2-table model; owns surface-side overrides (e.g. `show_on_calendar`).
3. `docs/decisions/0019-occurrence-as-item.md` — occurrence framework for recurring events.
4. `docs/decisions/0013-derivations-registry.md` — status:open, Part 2 resolves at S7 entry.
5. `docs/sessions/M1-S7-prep.md` — forward-plan accumulator for residuals from this thread.

## Key locked conventions / decisions

- "Type" = derivation from `behaviors[]` + picker-entry + tags + views. Never a stored column.
- 8 user-facing creation picker entries: Note, To-Do, Calendar Event, List, Reminder, Routine, Tracker, Habit (dec-0017).
- 8 backend behaviors: `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields` (dec-0017; `loggable` dropped, `checklist` killed, `completable` added).
- `done` = derivation, not stored. Contributors: manual `completable` log · date-bounded `scheduled.ends_at` · count-bounded config.
- Surface-side UI settings (e.g. `show_on_calendar`) live in `object_settings` per-(item × surface); item-default lives on owning behavior config (dec-0020 carve-out).
- Calendar Event picker entry handles birthdays/holidays via `scheduled + alertable + recurrence=annual` — no separate event/holiday type.

## Out of scope (queued separate)

- dec-0013 Part 2 (materialization strategy) → M1-S7 entry walk.
- Negative habits UX (Q5) → `M1-S7-prep.md` Forward-plan.
- Trigger-based habits (Q6) → `M1-S7-prep.md` Forward-plan; tentative M3 routing.
- Past-completable render policy → `docs/backlog.md` Needs-triage (this wrap).
- Per-log metadata primitive (Cluster D) → child convo open Qs (now perm-wrapped).
- Pause/resume primitive shape → dec-0012 open; orthogonal.

## Affected-files verification (Pillar 3)

Only ADR authored in THIS parent thread = dec-0013 (status:open). No `affected_files` manifest required while open. Children (dec-0017, dec-0019, dec-0020) audited in their own wraps:

- dec-0017: audited in `conversation-type-behavior-from-stories/handoff.md`.
- dec-0019: audited in `conversation-occurrence-as-item-reframe/handoff.md`.
- dec-0020: audited in `conversation-ui-object-architecture/handoff.md` (7 landed / 0 missed / 0 partial).

**Totals (this thread): N/A (open ADR, manifest gated to acceptance).** Permanent-wrap unblocked.

## Drift flags surfaced

None new. All canonical-doc drift handled inside child convo wraps + this wrap's targeted edits (M1-S7-prep, backlog).

## Suggested startup prompt for new chat

> Parent `deepdive-item-types` is **permanently closed** (2026-05-16). All open Qs resolved via dec-0017 / dec-0019 / dec-0020 or routed to `M1-S7-prep.md` (Q5 negative habits, Q6 trigger-based habits) / `docs/backlog.md` Needs-triage (past-completable render policy). Next blocker for S7 entry = M1-S6.5 implementation pickup. If picking up dec-0013 Part 2 (materialization strategy), route via `/pm-decision-explore` at S7 entry, not here.
