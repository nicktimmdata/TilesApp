---
id: US-023
title: Tracking repeated courses with a lifetime aggregate
date: 2026-05-14
status: shaped
related_to:
  - US-020
---

# Tracking repeated courses with a lifetime aggregate

A parent wants two layers around recurring medical events: a finite course (this round of antibiotics — start date, end date, dose log) and a lifetime tracker (every ear infection ever — count of courses, cumulative exposure). New courses are children of the lifetime tracker, so the parent can answer both "are we on track with this round?" and "how many ear infections has she had this year?"

## Child stories

- **Create a lifetime tracker.** Long-lived parent item.
- **Start a new course as a child.** Date-bounded course nested under the parent.
- **See lifetime aggregates.** Parent shows "5 courses this year, 12 total" derived from children.
- **Drill from parent to course.** Tap a past course → open its detail.

## Paths

### Path: Set up the lifetime tracker
**Path Goal:** Create the parent that will collect every future ear infection.

"+" FAB → name "Ear infections" → behaviors: List + tracker → Save → row appears, empty.

---

### Path: Add a new course
**Path Goal:** Start this round as a child of the lifetime tracker.

Open "Ear infections" → "Add course" → name "Round 3 — Mar 2026" → Date-bounded course (10 days, twice daily) → Save → course appears as child row.

---

### Path: Log doses against the active course
**Path Goal:** Tap the course tile, log a dose like any item.

Dashboard or list → arm "Round 3" → tap right half → log written; course day-count advances.

---

### Path: View lifetime aggregates
**Path Goal:** See "5 courses this year, 12 total."

Open "Ear infections" → header shows aggregate (courses YTD + lifetime, total days on antibiotics, last course end date). *(Aggregate UI: TBD.)*

---

### Path: Drill into a past course
**Path Goal:** Review a specific past round's dose log.

"Ear infections" → tap completed-course row → course's Item Detail opens with full dose history.

---

**Gaps surfaced:**
1. Parent-aggregates-from-children query — derived counts/sums from children; `item_memberships` is membership-only.
2. Lifecycle of completed-but-historical children — parent still surfaces them, read-only.
3. Cross-course pattern detection (frequency, gaps between courses) — M2+.
4. Schema vs. convention — is "lifetime tracker" a new behavior, or a List with a derived header? *(Likely the latter.)*
