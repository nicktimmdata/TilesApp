---
id: 0006
title: Detail screens are at-a-glance; editing lives on a separate EditItem screen
date: 2026-05-04
status: accepted
summary: "Layer-1 drill-throughs (ItemDetail / ListDetail) stay at-a-glance read-only with chip strips + Edit affordance; Layer-2 EditItem is the unified edit surface for all items; long-press opens QuickActionSheet with Log/Archive/Edit; armed-overlay text is behavior-keyed; stepping-stone to future per-behavior fragments collapse."
key_locks:
  - "Two-layer split: Layer-1 drill-through (ItemDetail + ListDetail) read-only at-a-glance; Layer-2 EditItem unified edit surface"
  - "New file `src/screens/EditItem.tsx` — sections: name, Tags, Priority, Status, Lists membership; Save/Cancel"
  - "New file `src/components/QuickActionSheet.tsx` — long-press popup with 2 stat lines + Log / Archive / Edit"
  - "Picker UIs move out of ItemDetail (supersedes part of 0004) — chips read-only on Layer-1, edits route to EditItem"
  - "Long-press replaces 'Stats coming soon' Alert placeholder; stats = last-log timestamp + total log count (new `actionLogsDao.countByItemId`)"
  - "Armed-overlay text behavior-keyed in ItemRow: `[ITEMS | LOG]` for list items, `[DETAILS | LOG]` otherwise (checks `behaviors.includes('list')`)"
  - "Rename via EditItem in scope for S6; behavior-edit (changing behaviors[]) deferred to later sprint"
  - "Archive UX via long-press → Archive uses existing `itemsDao.archiveItem`; items hide via existing `is_archived=0` filter"
  - "Migration path to Option-B (single stacked-fragment screen) preserved — both Layer-1 screens collapse when per-behavior fragments become real"
open_specifics:
  - "Unarchive UI deferred — once archived, no in-S6 path back; revisit when archived-items view exists (see 0007)"
  - "Behavior-edit (changing item's behaviors[]) deferred to later sprint with config-schema-validation work"
  - "QuickActionSheet future expansion to behavior-aware menu entries (add nested, add reminder) — backlog"
  - "Edit affordance migration when fragments land — may stay separate edit surface or scroll-to-edit-fragment; TBD"
sprint: M1-S6
north_stars: [1, 3, 8]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Where the user edits an item's properties (name, tags, priority,
status, lists membership), and how editing is reached from the
dashboard and from drill-through screens.

## Why now

M1-S6 ships labels and needs to put their assignment UI somewhere.
The original prep proposal was "ItemDetail is the assignment surface
— no EditItem screen." User pushback: ItemDetail and ListDetail are
conceptually the same thing (a Layer-1 drill-through), and editing
properties should be intuitive to find for *all* items, not just
non-list ones. Resolving this cleanly avoids forking the labels UI
across two screens.

## Options considered

### A — Inline editing on each drill-through screen

- ItemDetail (non-lists): label sections with picker UIs inline.
- ListDetail (lists): some additional surface for label edit (header
  affordance, drawer, modal).
- North star fit: NS-3 mixed (different edit surfaces feel like
  different features); NS-1 ✗ (labels UI forks across two screens).
- Tradeoff: simplest one-screen-at-a-time, painful to keep consistent.

### B — Unified ItemDetail with stacked behavior-fragments

- One screen for all items. Members fragment for lists, properties
  fragment for everyone, future per-behavior fragments stack.
- ListDetail-as-route disappears.
- North star fit: NS-3 ✓; NS-2 ✗ (significant S6 refactor of
  member-management UI into ItemDetail + per-behavior fragment
  registry).
- Tradeoff: right long-term shape, too much for a sprint also
  shipping labels.

### C — Layer-1 drill-through (current routing) + Layer-2 EditItem (chosen)

- **Layer 1: drill-through.** ItemDetail (non-lists) and ListDetail
  (lists) keep their current roles. Both become at-a-glance
  read-only views of the item's labels (chip strip) plus a visible
  Edit affordance.
- **Layer 2: EditItem.** New screen. Unified edit surface for any
  item: name, Tags, Priority, Status, Lists membership. Picker UIs
  live here (moved from the original 0004 plan that had them on
  ItemDetail).
- **Long-press a row** opens a popup with quick stats and three
  default actions: `Log`, `Archive`, `Edit`. Edit pushes EditItem.
- **Armed-overlay text is behavior-keyed.** `[ITEMS | LOG]` for list
  items, `[DETAILS | LOG]` for everyone else. ItemRow checks
  `behaviors.includes('list')`.
- North star fit: NS-1 ✓ (one EditItem screen for any item); NS-3 ✓
  (consistent edit path regardless of behavior); NS-8 ✓ (long-press
  is a fast path to Edit / Log / Archive).
- Tradeoff: Layer 1 stays as two physical screens (ItemDetail and
  ListDetail). Migration path to B is intact: when behavior
  fragments become real, both Layer-1 screens collapse into stacked
  fragments.

## Decision

C.

## Reasoning

NS-1 + NS-3: labels need *one* edit home for the user mental model
to be coherent. Splitting picker UIs across ItemDetail and ListDetail
forks the implementation and creates two different "edit a label"
flows. NS-8: long-press as a fast path to Edit / Log / Archive turns
common actions into one gesture instead of arm-then-tap-then-scroll.

C ships labels in S6 without taking on the full screen-unification
refactor (B). The architectural commitment is to A's stepping-stone
shape: Layer 1 / Layer 2 today, fragments-on-one-screen later when
per-behavior surfaces become real.

## Consequences

- **New file: `src/screens/EditItem.tsx`.** Sections: name (rename),
  Tags (multi), Priority (single), Status (single), Lists membership
  (existing add/remove from list-detail world, surfaced as a section
  here for non-list items too). Save button commits; Cancel discards.
- **New file: `src/components/QuickActionSheet.tsx`** (or similar
  name). The long-press popup. Two stat lines + three buttons.
- **Picker UIs move out of ItemDetail.** Decision 0004 originally
  put TAGS / PRIORITY / STATUS pickers inline on ItemDetail; that
  changes — ItemDetail shows chips read-only and routes editing to
  EditItem. Same pattern on ListDetail (chips below title; Edit in
  the existing context menu).
- **Long-press semantics change.** The current "Stats for X coming
  soon" Alert placeholder is replaced by the QuickActionSheet popup.
  Stats line shows last-log timestamp (already on the row) + total
  log count (new `actionLogsDao.countByItemId` query). Future:
  behavior-aware menu entries (add nested, add reminder, etc.) —
  see backlog.
- **Armed overlay text becomes behavior-keyed.** ~5-line change in
  `ItemRow`: `[ITEMS | LOG]` for list items, `[DETAILS | LOG]` for
  everyone else.
- **Behaviors-edit and rename-via-Edit-Item path** are in scope for
  S6 (rename); behavior-edit (changing what behaviors an item has)
  is deferred to a later sprint with its own
  config-schema-validation work.
- **Archive UX surfaces.** Long-press → Archive button uses the
  existing `itemsDao.archiveItem` DAO method. Items hide from the
  dashboard immediately (existing `is_archived = 0` filter, plus
  decision 0005 for Status=Done). Unarchive UI deferred — once
  archived, items aren't visible to long-press, so no in-S6 path
  back. Acceptable; revisit when archived-items view is a thing.

## Notes

Companion: [0003 — interaction model](0003-interaction-model.md),
[0004 — label surfaces](0004-label-surfaces.md). Decision 0004's
"ItemDetail gets sections with picker UIs" claim is superseded in
part by this decision — see addendum in 0004.

Migration path to full screen unification (B): when per-behavior
detail fragments are built (likely M1-S7 Goals or M2 dogfooding),
ListDetail's members view becomes a fragment, ItemDetail's
properties become a fragment, the Layer-1 / Layer-2 split collapses
into a single stacked-fragment screen. The Edit affordance migrates
from "push EditItem route" to "scroll to edit fragment" or stays as
a separate edit surface depending on what feels right at that point.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
