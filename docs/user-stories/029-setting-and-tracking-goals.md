---
id: US-029
title: Setting and tracking goals
date: 2026-05-14
sprint: M1-S7
status: resolved
resolution: shipped
resolved_at: 2026-05-21
---

# Setting and tracking goals

A user wants to set a target for how often something should happen ("water 8x/day") and see whether they're meeting it. Goals support multiple periods (daily / weekly / custom) and date-bounded overrides that auto-deactivate when the window passes.

## Child stories

- **Default goal per item.** Standing target the user expects to hit on most periods.
- **Date-bounded override.** Temporary higher/lower target for a known window. Auto-falls-off.
- **Glance at progress.** Dashboard hint of current period's progress without drilling in.

## Paths

### Path: Add a daily goal
**Path Goal:** Set a daily target on an item so progress shows up.

Item Detail → "Add goal" (location TBD) → Goal Editor → period: Daily, target: 8, direction: higher → Save → Item Detail shows "X / 8 today."

---

### Path: Add a date-bounded override goal
**Path Goal:** Override the default for a known window without editing the original.

Item Detail → Goal Editor → new goal: Daily, target: 12, start: trip start, end: trip end → Save → during window the override applies; afterward the default takes over with no manual cleanup.

---

### Path: Check current progress
**Path Goal:** See current-period progress at a glance.

Dashboard → row shows progress indicator ("3 / 8 today") → optional: tap into Item Detail for fuller view of attainment over time.
