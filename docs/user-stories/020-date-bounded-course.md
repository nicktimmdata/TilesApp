---
id: US-020
title: Date-bounded course
date: 2026-05-14
status: shaped
related_to:
  - US-023
---

# Date-bounded course

A user wants a finite course with an end date that adjusts when doses are missed. Antibiotic, physical-therapy stretches, post-op exercise plan. Logging happens against the course; missing a day shifts the end date forward.

## Child stories

- **Set the course duration.** Start + end (or duration) at creation.
- **Log a dose / session.** Standard arm + tap.
- **Missed dose extends the course.** End date pushes out automatically.
- **Course completes when satisfied.** Auto-archive on last log.

## Paths

### Path: Start a course
**Path Goal:** Add "Amoxicillin" — twice daily for 10 days.

"+" FAB → name → behaviors: Routine + Date-bounded → schedule: 2x/day → duration: 10 days → Save → row shows "Day 1 of 10."

---

### Path: Log a dose
**Path Goal:** Record this morning's dose.

Dashboard → arm row → tap right half → log → row updates "Day 3 — 5/20 doses taken."

---

### Path: Missed dose pushes end date
**Path Goal:** Skip a dose, end date shifts.

Day passes without log → next morning row reads "Behind by 2 doses — course extends to Day 11." *(Extension rule: TBD — strict 1:1 vs. user-confirmed.)*

---

### Path: Course completes
**Path Goal:** Auto-archive when the last dose is logged.

Final dose logged → row marks Done → moves to archived; preserved in history.

---

**Gaps surfaced:**
1. Date-bounded behavior — `behaviors[]` no current entry.
2. Auto-extension rule — strict 1-for-1 vs. user-confirmed vs. fixed end.
3. Auto-archive on completion — items don't auto-archive today.
4. Course-level vs. lifetime — repeated courses should aggregate (see Antibiotic two-layer).
