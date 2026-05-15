---
id: US-022
title: Time-and-count goal (either-bounded)
date: 2026-05-14
status: shaped
---

# Time-and-count goal (either-bounded)

A user wants a target combined with a deadline; whichever fires first ends it. "Read 12 books this year." "Run 500 miles before December." Done at count or deadline, whichever comes first.

## Child stories

- **Set both a target and a deadline.** Count + end date.
- **See dual progress.** Count + time-remaining.
- **Resolves on whichever fires first.** Hit count → Met. Hit deadline → resolved (Met or Missed).

## Paths

### Path: Start a year-long target
**Path Goal:** Add "Read 12 books this year" — target 12, end Dec 31.

"+" FAB → name → behaviors: Loggable + Date-bounded + Count-bounded → target: 12 → end: Dec 31 → Save → row "0 / 12 — 365 days left."

---

### Path: Log progress
**Path Goal:** Tick a book read.

Dashboard → arm row → tap right half → log → row "3 / 12 — 280 days left."

---

### Path: Hit the count early
**Path Goal:** Reach 12 in October — auto-complete.

Twelfth log written → row marks Done — Met → archived.

---

### Path: Deadline passes under target
**Path Goal:** Dec 31 arrives at 9 books — resolves as Missed.

Date crosses end → row marks Done — Missed (9/12) → archived; preserved for review.

---

**Gaps surfaced:**
1. Combined behavior composition — Loggable + Date-bounded + Count-bounded must compose.
2. Resolution semantics — "Met early" vs. "Missed at deadline" distinction in archived state.
3. Dual-progress display — count meter + time-remaining co-rendered on row.
