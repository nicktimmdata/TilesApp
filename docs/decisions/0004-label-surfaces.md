---
id: 0004
title: Where Tags / Priority / Status surface in the app
date: 2026-05-04
status: accepted
summary: "Asymmetric surfacing per category: Settings has three rows, ItemDetail has three sections (read-only chips per 0006 addendum), Dashboard shows Priority chip only (Status/Tags don't surface), CreateItem captures all three at create time, and Done items hide from dashboard by default per 0005."
key_locks:
  - "Asymmetric per-category surfacing chosen (option B) over symmetric-all-three-on-dashboard (A) or defer-all (C)"
  - "Settings: three rows (Tags / Priority / Status)"
  - "ItemDetail: three sections (TAGS, PRIORITY, STATUS) above LISTS — read-only chips per 0006 addendum (pickers moved to EditItem)"
  - "Dashboard ItemRow: Priority chip only; Status and Tags do NOT surface on rows"
  - "CreateItem captures all three at create time (name + behaviors + priority + status + tags) — all optional, Tags = existing-only picker with empty-state hint to Settings"
  - "Done items hide from dashboard by default (delegates to 0005)"
  - "Filter UI (e.g. \"only High priority\") deferred to M2 custom views"
open_specifics:
  - "Status chip on Dashboard ItemRow: TBD mid-sprint — decide after seeing dashboard with Priority alone; add if small indicator feels needed while chip-strip code is fresh"
sprint: M1-S6
north_stars: [3, 8]
---
<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

For each user-facing label category (Tags, Priority, Status), where in
the app the user finds it, sees it, and assigns it.

## Why now

M1-S6 ships these three categories for the first time. Their surface
shape — entry points, dashboard visibility, presence in capture flows
— defines the user's mental model of the feature. Settling it before
implementation avoids re-litigating layout mid-sprint.

## Options considered

### A — Symmetric: all three on dashboard rows, label-free CreateItem

- Settings: three rows. ItemDetail: three sections.
- Dashboard: chip strip showing all three categories on every row.
- CreateItem: name + behaviors only; user assigns labels after create.
- North star fit: NS-3 neutral (more info, also more clutter on empty
  rows). NS-8 ✗ — capture is a 2-step flow.
- Tradeoff: Visual noise on first launch (Tags ship empty; phantom
  slots). Capture friction lasts forever after.

### B — Asymmetric per category, full capture in CreateItem (chosen)

- Settings: three rows. ItemDetail: three sections.
- Dashboard: Priority chip only. Status and Tags don't surface on rows.
  Items with Status=Done hide from dashboard by default (companion
  decision 0005).
- CreateItem: pickers for Priority + Status + Tags. Tags shows
  existing tags only (no inline-create in S6); empty-state hint
  points to Settings.
- North star fit: NS-3 ✓ (Priority is at-a-glance; Status mostly
  filters; Tags are vocabulary). NS-8 ✓ (capture surface gets all
  three).
- Tradeoff: Status mid-sprint judgment call (see Consequences).

### C — Defer all dashboard surfaces; minimal CreateItem

- Settings + ItemDetail only.
- Dashboard: no chips. CreateItem: label-free.
- North star fit: NS-3 ✗ (Priority=High is invisible). NS-8 ✗.
- Tradeoff: Ships less; both at-a-glance and capture suffer.

## Decision

B.

## Reasoning

NS-3 splits the three categories: Priority is at-a-glance, Status is
mostly a filter dimension and secondarily a possible small indicator,
Tags are vocabulary and a filter input. NS-8 says capture surfaces get
everything — losing capture moments to "edit later" is permanent.

## Consequences

- ItemDetail / ListDetail show three label sections (TAGS, PRIORITY,
  STATUS) above the existing LISTS section as **read-only chips** with
  an Edit affordance routing to EditItem (pickers live on EditItem per
  0006; see History 2026-05-04).
- CreateItem grows: name + behaviors → name + behaviors + priority +
  status + tags. All three optional. Tags = existing-only picker with
  a "no tags yet, manage in Settings → Tags" empty state.
- Dashboard ItemRow gets a Priority chip slot. Status chip is TBD —
  decide mid-sprint after seeing the dashboard with Priority alone.
  If a small Status indicator feels needed and is easy while the chip
  strip code is fresh, add it then.
- Filter UI (e.g. "only High priority") is M2 custom views. Default
  Done-hidden behavior is hardcoded for now — see 0005.

## Notes

Companion: [0001](0001-labels-are-developer-concept.md),
[0002](0002-labels-default-types-and-seeds.md),
[0005](0005-hide-done-and-archived-from-dashboard.md),
[0006](0006-detail-edit-architecture.md).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### Amendment (2026-05-04, after 0006)

This decision originally placed picker UIs (TAGS / PRIORITY / STATUS
sections with inline editing) on ItemDetail. [Decision 0006](0006-detail-edit-architecture.md)
supersedes that part: pickers live on a new EditItem screen
(Layer 2), and ItemDetail / ListDetail show **read-only label
chips** with an Edit affordance routing to EditItem.

The rest of 0004 stands: Settings has three rows (Tags / Priority /
Status); Dashboard ItemRow shows a Priority chip only; CreateItem
gets pickers for all three at create time; Tags-on-dashboard and
filter UI stay deferred.
