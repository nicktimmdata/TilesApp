# Window B synthesis (stories 14-19)

Parent: `docs/sessions/conversation-type-behavior-from-stories.md`.
Source rows: `conversation-type-behavior-from-stories-windowB.md` (kept separate as raw walk data).
Scope: Window B's own walk findings, narrowly scoped to stories 14-19. NOT a cross-window peer review (that's `-synthesis.md` at the parent level — note: that broader doc was built on top of the consolidated matrix, not on a true parallel walk).
Author: Window B.
Date: 2026-05-07.

---

## New behavior candidates
None new — all 6 stories ride existing `scheduled` + `loggable` anchors.

## New properties on existing behaviors
- `scheduled.allow_early_completion` (bool, story 14)
- `scheduled.recurrence_rule` extended (every-N-days, weekday-subset, monthly-by-position) (story 18)
- `scheduled` schedule grammar enriched: multi-slot + weekday-keyed times (story 17)
- `scheduled.recurrence_exceptions` (RRULE EXDATE — weekday + date) (story 15)

## New primitives surfaced (cross-cutting)
- **`action_logs.event_at`** separate from `created_at` (story 16) — schema change, affects every loggable-derived metric
- **`action_logs.is_backfilled`** flag (story 16) — audit transparency
- **`action_logs.event_type`** REUSED from story 13 (Window A) — pause-start/pause-end/excused as event-type rows (story 15)
- **`slot_overrides` / per-instance overrides** (RECURRENCE-ID parallel) — shared by stories 17 + 19, design once
- **`instance_skip`** flag — story 19 (slot absent ≠ miss)
- **`series_split` markers** for "this and future" edits (story 19) — TBD: duplicate-with-end-date vs versioned-config

## New derivations
- `slot_satisfaction` (story 14)
- `next_slot` (stories 14, 17)
- `streak` enriched: respects pause + exception + excused (story 15)
- `history_state` 5-state ∈ {hit, miss, excused, non-day, paused} (story 15)
- `is_paused`, `expected_today` (story 15)
- `last_logged_at` / `current_period_progress` MUST use `event_at` (story 16) — refactor existing derivations
- `occurrence_generation`, `occurrences_for_window` (stories 17, 18)
- `effective_rule_at_date`, `effective_slot_for_occurrence`, `is_skipped_instance` (story 19)

## Cluster confirmations (within Window B's scope)
- **Cluster D (per-log metadata) — partial signal:** story 16 adds two new fields to `action_logs` schema (`event_at`, `is_backfilled`); story 15 reuses `event_type` from Window A story 13. Reinforces that `action_logs` schema needs structured fields beyond `note`.
- **Single-instance override = shared primitive:** stories 17 + 19 both need it. Design once — coordinate during S6.5 implementation.
- **History-state semantics:** 3 distinct "no log here" states surface — non-day (off-cycle, story 18), excused (story 15), skipped (story 19), miss (story 15). Plus paused, plus hit. Total 5+ history-strip cells.

## Open questions for cluster review (Window B's view)
1. **Pause primitive**: log-event rows (`start_pause`, `end_pause`) vs item-field on `items`. Window B *leans* event (event-sourced per Critical Rule 4) — not yet group decision.
2. **Series-split for "this and future"**: duplicate item w/ end-date on old rule (clean rows, more queries) vs versioned config (one row, complex date-aware reads). TBD during S6.5.
3. **Recurrence exceptions** vs **off-cycle days** vs **skipped instances**: 3 different "no expected log" states from stories 15, 18, 19. Are they one primitive or three? Likely two (off-cycle = recurrence rule output; exception/skip = override layer).
4. **Refuse vs warn** for blocked early-completion taps (story 14): UX call.

## User-type observations
No new user-type at creation entries surfaced. All 6 stories fit the existing 5 user-types (mostly Habit, with story 19 spanning any `scheduled`).
