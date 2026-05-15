---
id: US-018
title: Custom recurrence intervals
date: 2026-05-14
status: shaped
related_to:
  - US-017
---

# Custom recurrence intervals

A user wants recurrence rules richer than picking specific weekdays — every-N-day cycles, weekday subsets as the primary rule, and monthly-by-weekday-position. Today the recurrence editor only supports fixed weekday lists.

## Paths

### Path: Every-N-days
**Path Goal:** Log a vitamin every 3 days regardless of weekday.
"+" FAB → name "Vitamin D" → Routine → Every 3 days starting today → Save → daily dashboard shows it on day 0, 3, 6…; off-cycle days don't render.

---

### Path: Weekday subset
**Path Goal:** Surface gym only Mon/Wed/Fri.
"+" FAB → "Gym" → Routine → Weekdays: Mon, Wed, Fri → Save → Tue/Thu/weekend = no card; missed M/W/F renders as missed.

---

### Path: Monthly-by-weekday-position
**Path Goal:** Pay rent first Monday of each month.
"+" FAB → "Rent" → Routine → Monthly → First Monday → Save → calendar renders one slot per month on the right Monday, not weekly.

---

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

Pure `pd-recurrence` grammar extension. **No new behaviors, no new property_defs.**

Three new rule shapes:
- `interval` — `{kind: "interval", every: N, unit: "day", anchor: ISO_date}`
- `byweekday[]` — `{kind: "weekdays", days: ["MO","WE","FR"]}`
- `monthly_nth_weekday` — `{kind: "monthly_nth", nth: 1, weekday: "MO"}`

**Under fragment-array reframe (story 17):** each rule shape = a fragment's `period` value or `schedule` sub-shape. Single brainstorm entry covers full taxonomy resolution.

**Off-cycle vs non-day:**
- Off-cycle = rule says no occurrence (this story).
- Non-day = Interruption Event / EXDATE scope says skip (story 15).
- Same render state from one angle; semantically distinct. `dayState` (S7+) discriminates.

**S6.5 work:**
- Extend `pd-recurrence` JSON Schema validation for 3 new shapes.
- Implement parser in `effectiveOccurrences` (S6.5).
- Monthly-nth render math may defer to S7 (calendar surface S7+).

**Open Qs (lean-resolved):**
1. Monthly-nth math: parser S6.5, render S7. Lean accepted.
2. Every-N anchor: explicit `anchor` field; defaults to `pd-start_date` else `created_at`. Lean accepted.
3. Editor UI: schema supports all S6.5; UI ships weekday-subset (already exists), every-N + monthly-nth S7+. Lean accepted.

**Status:** **NONE.** Low-risk grammar extension; absorbed by fragment-array reframe.
