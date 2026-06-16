---
id: 0005
title: Hide Done and archived items from the dashboard by default
date: 2026-05-04
status: accepted
summary: "Dashboard hardcodes hiding of items with Status=Done and is_archived=1 in M1-S6; no \"show all\" toggle yet; re-opening a Done item requires editing Status back to Open via ItemDetail."
key_locks:
  - "Hide Done + archived by default chosen (option B) over no-filter (A) or defer-until-M2 (C)"
  - "Dashboard query clause: is_archived = 0 AND id NOT IN (items assigned to Status=Done)"
  - "Hardcoded single behavior — no \"show all\" toggle UI in M1-S6"
  - "Re-open UX = edit Status back to Open in ItemDetail (not optimized for; revisit only if dogfooding shows pain)"
  - "Query is cheap because Status is single-select (at most one row per item in label_assignments)"
open_specifics:
  - "\"Show Done\" toggle deferred — when it lands, single state flag on dashboard screen, no schema change"
sprint: M1-S6
north_stars: [3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Whether the dashboard hides items with Status=Done and `is_archived=1`
by default, with no toggle UI yet.

## Why now

M1-S6 ships Status. The dashboard becoming a graveyard of completed
items is the obvious failure mode. Resolving while the Status feature
is being built means the filter lands with the feature, not after.

## Options considered

### A — No filter; rely on user archiving Done items

- Dashboard query unchanged. User archives manually to clean up.
- North star fit: NS-3 ✗ — Status=Done means nothing if the row stays.
- Tradeoff: Doubles the lifecycle (mark Done, then archive).

### B — Hide Done + archived by default, no toggle UI (chosen)

- Dashboard query excludes items with Status=Done and items where
  `is_archived = 1`.
- No "show all" toggle yet — single hardcoded behavior.
- North star fit: NS-3 ✓.
- Tradeoff: Re-opening a Done item requires editing Status back to
  Open via ItemDetail (or the list it belongs to).

### C — Defer until views ship in M2

- Dashboard shows everything; user uses views to filter.
- Tradeoff: Status is useless until M2.

## Decision

B.

## Reasoning

NS-3. Marking an item Done means it's done; default behavior should
match. The "show all" toggle is a small later addition; the default
is the load-bearing piece.

## Consequences

- Dashboard query gains a clause: `is_archived = 0 AND id NOT IN
  (items assigned to Status=Done)`. Cheap — Status is single-select,
  so at most one row per item in `label_assignments`.
- "Show Done" toggle is deferred. When it lands, single state flag
  on the dashboard screen, no schema change.
- "Re-open" UX = edit Status back to Open in ItemDetail. Not
  optimized for; revisit if dogfooding shows pain.

## Notes

Companion: [0004](0004-label-surfaces.md).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
