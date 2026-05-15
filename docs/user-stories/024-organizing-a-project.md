---
id: US-024
title: Organizing a project
date: 2026-05-14
status: shaped
related_to:
  - US-009
---

# Organizing a project

A user wants to capture a project they're working on — paint the kitchen, ship a feature, plan a trip — as a single thing with a list of tasks under it, an optional target end date, and a clear sense of how far along it is. The project itself is the unit; the tasks are children that drive completion.

## Child stories

- **Create the project.** Name + optional deadline.
- **Add tasks.** Children of the project, completable.
- **See progress.** Parent shows X/Y done, percent, soft-due hint.
- **Visualize on a Gantt chart.** See task durations and overlap on a timeline.
- **Auto-complete the project.** All children done → project marks Done.
- **Tag for grouping.** Tag projects ("Kitchen reno", "Q2") to slice across.

## Paths

### Path: Start a project
**Path Goal:** Capture "Paint the kitchen" with a 2-week window.

"+" FAB → name "Paint the kitchen" → behaviors: List + Date-bounded → end: +2 weeks → optional Tag → Save → project row appears, empty list.

---

### Path: Add tasks to the project
**Path Goal:** Break the project into small completable steps.

Open project → "Add task" → "Buy paint" → Save → repeat for "Tape edges", "Prime walls", "First coat", etc.

---

### Path: Complete tasks, watch progress
**Path Goal:** Tick tasks off and see the project move toward done.

Project list → arm task → tap right half → task marks Done → project header updates "3/7 done — 11 days left."

---

### Path: View the project as a Gantt
**Path Goal:** See task timing and overlap on a timeline.

Project → ⋯ → Gantt view → tasks render as bars across the project's window: dated tasks as positioned bars, undated tasks listed below the chart, completed tasks shaded → tap a bar → task detail. *(Per-task start/end + dependencies: TBD.)*

---

### Path: Project auto-completes
**Path Goal:** Last task ticks → whole project resolves.

Final task done → project marks Done — Met → archived; tasks preserved as children.

---

### Path: Reuse the shape for a sprint
**Path Goal:** Apply the project pattern to a 2-week dev sprint or weekend chores list.

Same flow as Paint Kitchen — name "M1-S7", deadline 2 weeks, child tasks, tag "Sprint." (Friday-logoff story covers a related ad-hoc weekend variant.)

---

**Gaps surfaced:**
1. Auto-completion derivation — parent's done-state derives from children; current List doesn't auto-complete.
2. Soft-due-hint propagation — list deadline shown alongside child tasks without forcing each child to inherit a deadline.
3. **Potential "project module" brainstorm** — bundle List + Date-bounded + completable-children + progress-header (and Gantt view) into a single capture flow ("New project") that pre-wires the right behaviors. Queue for `/pm-brainstorm-explore`.
4. Per-task start/end + dependencies — Gantt requires task-level duration and ordering relations; tasks today are completables w/ no timing.
5. Gantt rendering surface — new view, not in M1.
6. Cross-project rollup — "all my projects" view, completion rate over time. Out of scope for M1.
