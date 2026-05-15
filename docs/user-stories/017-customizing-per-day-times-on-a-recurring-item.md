---
id: US-017
title: Customizing per-day times on a recurring item
date: 2026-05-14
status: shaped
related_to:
  - dec-0014
  - US-018
  - US-019
---

# Customizing per-day times on a recurring item

A user wants one recurring item to span multiple time slots within a week, where the slots and times vary by day. "Brush teeth at 7am and 9pm Mon–Fri, but 9am and 10pm Sat–Sun." Today this forces four separate items; the user wants one item with a richer schedule.

## Child stories

- **Multiple slots in one day.** "Brush teeth twice today — morning and night."
- **Different slots per weekday.** Mon–Fri pattern differs from Sat–Sun.
- **Edit a single slot.** Move tomorrow's 9pm slot to 10pm without touching the rule.

## Paths

### Path: Set up a multi-slot recurring item
**Path Goal:** One item, two times per day, weekday-specific overrides.

"+" FAB → name "Brush teeth" → Routine → schedule editor → add slot: Mon–Fri 7am → add slot: Mon–Fri 9pm → add slot: Sat–Sun 9am → add slot: Sat–Sun 10pm → Save → row shows next upcoming slot.

---

### Path: Log against the right slot
**Path Goal:** Tap once at 7am, satisfy only the morning slot.

Dashboard (Mon 7:05am) → arm "Brush teeth" (next slot: 7am) → tap right half → log written → row updates "next: 9pm tonight."

---

### Path: Edit a single slot
**Path Goal:** Push tomorrow's 9pm slot to 10pm without changing the rule.

Item Detail → upcoming slots → tap tomorrow 9pm → "Move slot" → 10pm → Save → only that instance shifts.

---

**Gaps surfaced:**
1. Schedule grammar — multi-slot recurrence with weekday-keyed times. New `behavior_config` shape or schedule object.
2. Slot-level overrides — single-instance edits without rewriting the rule (RFC 5545 RECURRENCE-ID parallel).
3. Schedule editor UI — much richer than current recurrence picker.
4. Slot-aware "next up" derivation — display pulls from generated occurrences, not just a frequency.

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

**Major reframe: `pd-recurrence` as fragment array** (replaces single-growing-grammar approach).

```
pd-recurrence = [
  { source, period, schedule: [{day, time}, ...], valid_from, valid_to },
  { source, period, schedule: [{day, time}, ...], valid_from, valid_to },
  ...
]
```

Each fragment tagged w/ source (how user built it) + period + schedule + validity window. `effectiveOccurrences(item, range)` aggregates fragments where `valid_from ≤ date ≤ valid_to`. Always-array shape — single-occurrence case = array of 1.

**Wins:**
- NS-1: one reusable primitive across stories 17, 18, 19.
- NS-3: matches user mental model ("I added this schedule via X").
- NS-4: fragments event-sourced via `field_set` on `pd-recurrence` (dec-0014).
- **Story 19 collapses into same primitive** (per-instance override = fragment w/ `valid_from = valid_to = override_date`).

**Locked sub-decisions:**
- **Duplicates allowed** at same `(date, time)` w/ UI warning. Both render. Real case: 2 separate vitamin doses at 7am.
- `period` stored explicitly, user-picked at create.
- Fragment internal `id` likely needed (deferred).
- Item-level flags (e.g., `allow_early` per story 14) stay item-level.

**Deferred to brainstorm** (queued in `brainstorm-queue.md` 2026-05-12):
- Source enum (custom / item-pick / template / module-install / interruption / ad-hoc-override / …).
- Period taxonomy.
- Storage shape (single json array vs lifecycle events vs field_set replay).
- Migration from current single-rule `pd-recurrence`.
- Edit/delete UX per source.
- NS-2 cost on trivial daily case.

**Status:** **OPEN → BRAINSTORM.** Synthesis at brainstorm-exploration resolution. `pd-recurrence` shape in migration 008 holds until then.
