---
id: 0007
title: Archive UX — remove from views vs visual decay
date: 2026-05-06
status: open
summary: "Whether `is_archived=1` items are removed from views entirely (today's hide-only), visually decayed (gray + strikethrough in list contexts only), or split into a three-state lifecycle (active/archived/trashed); decision pending — M1-S6 shipped hide-only, formalize before user muscle memory forms."
key_locks:
  - "Status: open; decision pending — three options framed (A hide-only, B per-surface visual decay, C three-state lifecycle)"
  - "Today's shipped state: hide-only (`items.is_archived` boolean + `WHERE is_archived = 0` on every read)"
  - "Trigger to formalize: third dogfood note of 'can't find archived thing' OR M2 views/filter UI work begins"
  - "Revisit window: dogfood-week-1 OR M2-views-start"
open_specifics:
  - "Decision / Reasoning / Consequences sections all TBD until resolved"
  - "Option-C requires schema migration mid-M1 (replace `is_archived` boolean with `archive_state` enum or two booleans)"
  - "Option-B requires per-surface render forking (two render rules vs one)"
  - "Dogfood signal is the gating data — capture via `/pm-dogfood-add`, triage via `/pm-dogfood-triage`"
sprint: M1-S6
revisit_at: dogfood-week-1 OR M2-views-start
north_stars: [3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Whether `is_archived = 1` items are *removed* from views entirely, or *visually decayed* (gray + strikethrough, deprioritized sort) but still reachable. M1-S6 ships hide-only; pick the long-term model before users build muscle memory.

## Why now

Migrated from backlog "Open design decisions" 2026-05-06. M1-S6 ships archive (long-press → Archive on QuickActionSheet) using `is_archived=1` plus a `WHERE is_archived = 0` clause on every read. Decision 0006 explicitly deferred unarchive UI. Trigger to formalize: third dogfood note of "I can't find the thing I archived," OR when M2 views/filter UI work begins.

## Options considered

### A — Hide-only (today)

- App: archived items vanish from every surface — dashboard, list-detail children, edit pickers. No in-app way back until M2 ships a "Show archived" toggle in drawer or filter strip.
- Data: `items.is_archived` column + `WHERE is_archived = 0` filter. (Already shipped.)
- North star fit: NS-3 — matches Gmail/Notion mental model (hide and forget).
- Tradeoff: archived items are inaccessible until views layer lands. User can't "find that thing I archived last week."

### B — Visual decay (gray + strikethrough) on lists; full-hide on dashboard

- App: archived items show in list contexts they belong to, gray + strikethrough + deprioritized sort. Dashboard hides them entirely.
- Data: same `is_archived` column; surface-specific render rules.
- North star fit: NS-3 — matches Things/OmniFocus mental model (deprioritize but reachable in context).
- Tradeoff: per-surface render forking. Two render rules vs one.

### C — Three states: active / archived (decay) / trashed (hidden)

- App: explicit three-tier lifecycle. Active = normal. Archived = visible but decayed. Trashed = hidden, recoverable from trash view.
- Data: replace `is_archived` boolean with `archive_state` enum (or two booleans). Migration required.
- North star fit: NS-3 — most explicit mental model; matches macOS Finder.
- Tradeoff: schema migration mid-M1. New trash UI surface. Cognitive overhead — "archived vs trashed" is a learned distinction.

## Decision

Pending.

## Reasoning

TBD when resolved.

## Consequences

TBD when resolved.

## Notes

Companion: [0006 — detail-edit architecture](0006-detail-edit-architecture.md) (defers unarchive UI). Dogfood signal is the gating data — capture friction notes via `/pm-dogfood-add` and triage via `/pm-dogfood-triage`.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
