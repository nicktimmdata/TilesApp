---
id: US-016
title: Backfilling past logs
date: 2026-05-14
status: shaped
related_to:
  - dec-0014
  - M1-S6.5
---

# Backfilling past logs

A user forgot to log for a stretch of days and wants to fill in retroactively — sometimes a single past event ("had a migraine Tuesday"), sometimes a week's worth of counts at once ("drank water 6x Mon, 8x Tue, 4x Wed"). Backfilled logs should affect stats and streaks the same as in-the-moment logs but be marked in the audit trail so the user can tell them apart.

## Child stories

- **Backfill a single past day.** Tap-and-hold a past day → log against that date.
- **Multi-day backfill.** Week grid for filling counts across multiple days at once.
- **Backfilled logs are marked.** `is_backfilled = true` flag for audit transparency.

## Paths

### Path: Backfill a single missed event
**Path Goal:** Log Tuesday's migraine on Wednesday morning.

Item Detail → history strip → tap-and-hold Tuesday → "Add log here" → optional time picker → Save → Tuesday cell fills; streak/stats recompute.

---

### Path: Multi-day backfill
**Path Goal:** Fill in a week of water counts at once.

Item Detail → ⋯ → Backfill → week grid → enter counts per day (Mon: 6, Tue: 8, Wed: 4, Thu: —, Fri: —) → Save → matching `action_log` rows written with backdated event time.

---

### Path: See that a log was backfilled
**Path Goal:** Distinguish backfilled logs from in-the-moment ones.

Item Detail → history → tap a log entry → detail shows "Backfilled on {date}" alongside event time. *(Surface: TBD.)*

---

**Gaps surfaced:**
1. Event time vs. row-creation time — `action_logs` likely needs an explicit `event_at` separate from `created_at`.
2. `is_backfilled` flag on `action_logs`.
3. Multi-day backfill UI surface — week grid not in M1.
4. "Last logged" / current-period progress derivations must use event time, not creation time.
5. Backfill + excused-miss interaction — backfilling a miss vs. marking it excused (see Pausing a habit story) are two different operations.

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

Cross-cutting mechanic, not a primitive. **No new behaviors, no new schema** — dec-0014 reshape already covers it.

- `action_logs.actioned_at` + `created_at` already in migration 007. Backfill detection = diff `actioned_at < created_at`; **no separate `is_backfilled` column**.
- All `pd-tap`-reading derivations (`lastLogged`, `periodCount`, `done`) already use `actioned_at` per T5 lock #3. Backfill "just works."
- Backfill credits cycle containing `actioned_at` (T5 #3 — even if cycle closed).

**Backfilled-marker rule (resolved 2026-05-12):**
- **Scheduled item:** `actioned_at` in current cycle window → on-time. Out-of-window → backfilled.
- **Non-scheduled item:** marker doesn't apply — no cycle = no late notion.
- Reuses `effectiveOccurrences` cycle math (S6.5 seed). No threshold constant, no new property.
- Form-left-open edge: UX implementation — form re-fetches `actioned_at = now()` on submit, not on open.

**Backfill ≠ excused** (gap 5):
- Backfill = "I did it, I just didn't log in time" → real log w/ past `actioned_at`. Streak/stats credit.
- Excused = "I didn't do it but it doesn't count" → Interruption Event per story 15. No log, no miss.
- Two distinct operations; both work cleanly under current schema.

**Open Qs (M2):**
1. Multi-day week-grid UI for batch backfill. M1 ships single-day via tap-and-hold history strip cell.
2. `pd-backfill_reason` (per_event, text) — capture mechanism: auto-empty vs prompt vs never. Defer until dogfood demands.

**Status:** **NONE.** dec-0014 (migration 007) + T5 #3 already lock everything. S6.5 work = verify migration 007 lands + document cycle-relative marker convention.
