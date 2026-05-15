---
id: US-003
title: The daily logging loop
date: 2026-05-14
sprint: M1-S3
status: resolved
resolution: shipped
related_to:
  - dec-0003
---

# The daily logging loop

A user wants to record that something happened. Logging needs to feel light but be deliberate enough to avoid pocket-tap mistakes. Two-tap armed-state mechanic from [decision 0003](../decisions/0003-interaction-model.md) governs all paths.

## Child stories

- **Log without nav.** Most common case — log and stay on the dashboard.
- **Cancel before committing.** Wait (timeout) or tap elsewhere.
- **Switch targets mid-arm.** Change mind and arm a different row.
- **Open detail instead of logging.** Same arm step, opposite half.
- **Peek without committing.** Long-press shows quick-details, no log, no nav.
- **Log from inside a list.** Same mechanic, list context recorded for analytics.

## Paths

### Path: Log — standard two-tap flow
**Path Goal:** Log that a thing just happened, stay on the dashboard.

Dashboard → tap row (arm — overlay shows `(i)` left, `(+)` right) → tap right half → row pulses green → "Xm ago" → 0m ago.

---

### Path: Log — arm times out
**Path Goal:** Back out of an accidental arm by doing nothing.

Tap row (arm) → wait 3s → overlay fades → row at rest → nothing logged.

---

### Path: Log — cancel by tapping elsewhere
**Path Goal:** Back out of an arm by tapping somewhere safe.

Tap row (arm) → tap empty space → row disarms → nothing logged.

---

### Path: Log — switch armed rows
**Path Goal:** Change mind mid-arm and log a different row.

Tap Row A (arm) → tap Row B → A disarms, B arms → tap B right half → B logs and pulses green.

---

### Path: Open Item Detail instead of logging
**Path Goal:** See full detail for an item without writing a log entry.

Tap row (arm) → tap left half → Item Detail opens.

---

### Path: Quick-details peek via long-press
**Path Goal:** See an item's recent stats without arming or logging.

Long-press row → quick-details sheet slides up (streak / count / last logged) → release → sheet dismisses.

---

### Path: Log an item that lives in multiple lists
**Path Goal:** Log a shared item from whichever list/view is open and have it count once.

Open list (or dashboard) → arm row → tap right half → row pulses green → log recorded against item once; current list silently captured for later analytics.
