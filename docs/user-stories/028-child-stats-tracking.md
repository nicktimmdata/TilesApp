---
id: US-028
title: Child stats tracking
date: 2026-05-14
status: shaped
related_to:
  - US-011
  - US-026
---

# Child stats tracking

A parent wants to log child-specific metrics — weight, height, sleep hours, fever temp — under one container per kid. Each metric is a number, not a count. Logging needs to feel natural mid-chaos: arm row, type a number, done.

## Child stories

- **Set up a per-kid container.** "ChildA Tracking" list holding their metrics.
- **Add a number-tracker metric.** Weight / height / sleep — pre-wired single-number entry.
- **Log a number quickly.** Arm row → number pad → Save, no extra form chrome.
- **See history-by-value.** Trend chart per metric (weight over time, etc.).
- **Multiple kids.** Repeat the container shape per child.

## Paths

### Path: Set up a kid's tracking container
**Path Goal:** Create one list per child that will hold their metrics.

"+" FAB → name "ChildA Tracking" → select List behavior → Save → empty list row appears.

---

### Path: Add a number-tracker metric
**Path Goal:** Add "Weight" as a single-number tracker under the kid's container.

Open "ChildA Tracking" → "Add item" → name "Weight" → select Tracker preset → choose single-number field (unit: lb) → Save → metric appears as child row. *(Single-number-tracker preset: TBD — backlog.)*

---

### Path: Log a number mid-chaos
**Path Goal:** Record today's weight without a multi-step form.

Open container → arm "Weight" → number pad appears → type "42" → Save → row updates "42 lb — today" → trend chart refreshes.

---

### Path: Review trend over time
**Path Goal:** See weight trajectory across all past logs.

Tap "Weight" → Item Detail → history shows numeric chart (date × value); list of past entries below.

---

**Gaps surfaced:**
1. Single-number tracker preset — pre-wires `loggable + per-log fields (type: number)` w/ unit field. Not in catalog. (Backlog.)
2. Number-pad capture surface — `action_logs.quantity`-style or per-log structured number field via Cluster D.
3. History-by-value chart for numeric fields — generic count chart insufficient.
4. Unit field — lb vs kg, in vs cm. Per-tracker config, displayed on row.
5. Per-kid "container" pattern — list works, but "ChildA Tracking" implies child-as-entity. People primitive (M2, story 11) would supersede plain-list grouping.
