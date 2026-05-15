---
id: US-021
title: Count-bounded goal
date: 2026-05-14
status: shaped
---

# Count-bounded goal

A user wants to track progress toward a target count with no time constraint. "Ask out 10 girls." "Submit 25 job applications." "Catch 50 species." Done when the count's hit, regardless of when.

## Child stories

- **Set the target.** Numeric target at creation.
- **Log toward the count.** Each log increments.
- **See progress.** "7 / 10."
- **Completes at target.** Auto-archive when count = target.

## Paths

### Path: Start a count goal
**Path Goal:** Add "Ask out 10 girls" with target 10.

"+" FAB → name → behaviors: Loggable + Count-bounded → target: 10 → Save → row "0 / 10."

---

### Path: Log toward the count
**Path Goal:** Increment progress.

Dashboard → arm row → tap right half → log → row "1 / 10."

---

### Path: Hit the target
**Path Goal:** Complete and archive.

Tenth log written → row marks Done → moves to archived.

---

**Gaps surfaced:**
1. Count-bounded behavior — no current entry in `behaviors[]`.
2. Numeric target field — separate from goals (M1-S7) which are per-period.
3. Open-ended timeframe vs. period-based — current goal model assumes a window.
