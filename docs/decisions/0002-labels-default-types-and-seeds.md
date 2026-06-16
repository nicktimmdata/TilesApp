---
id: 0002
title: Labels — default types and seed values for M1-S6
date: 2026-05-03
status: accepted
summary: "M1-S6 ships exactly three built-in label types (Tags, Priority, Status) as is_system=1 with seeds — Tags empty, Priority = Low/Medium/High, Status = Open/Done — types protected but individual seeded labels user-editable."
key_locks:
  - "Three built-in label types ship in M1-S6: Tags, Priority, Status (option B) — not Tags-only, not five+"
  - "All three types are is_system=1 (protected from deletion)"
  - "is_system protection lives on the TYPE, not on individual labels — user can delete any seeded Low/Medium/High/Open/Done"
  - "Seed values: Tags=none, Priority=Low/Medium/High (allows_multiple=false), Status=Open/Done (allows_multiple=false)"
  - "Migration 003 seeds 3 label_types rows + 5 labels rows"
  - "Folder stays out — lists already cover folder-like grouping"
open_specifics:
  - "Exact surface placement of each feature (Settings rows, ItemDetail sections, Dashboard chip strip) deferred to M1-S6 implementation chat"
  - "allows_multiple=false semantics — replace existing assignment vs. error-and-require-explicit-unassign — open"
  - "Whether ItemDetail is the assignment surface or a separate EditItem screen is built — open"
sprint: M1-S6
north_stars: [2, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Which built-in label types ship in M1-S6, and what default labels (if any)
are seeded under each.

## Why now

M1-S6 implements labels. Migration 003 needs a definitive seed list before
implementation. Without seeds, first-launch UX is empty for what's meant
to be settled functionality.

## Options considered

### A — Tags only

- App: One feature on day 1 (Tags), no seeded tags.
- Data: One row in `label_types`, zero rows in `labels`.
- North star fit: NS-2 (smallest possible scope).
- Tradeoff: Priority and Status come in later sessions; app doesn't feel
  complete for dogfooding ("can't mark anything urgent or done").

### B — Tags + Priority + Status (chosen)

- App: Three features on day 1. Tags is empty (user creates own values);
  Priority seeded with Low/Medium/High; Status seeded with Open/Done.
- Data: Three rows in `label_types` (all `is_system=1`); five rows in
  `labels` (3 priority + 2 status).
- North star fit: NS-2 (three is what feels complete; folder/etc. not
  earned yet); NS-3 (these are familiar user-mental-model features).
- Tradeoff: Three management surfaces to build instead of one; minimally
  more code.

### C — Tags + Priority + Status + Folder + Filter + ...

- App: Five+ features on day 1.
- Data: Many rows; expanded migration.
- North star fit: Violates NS-2 — Folder overlaps with Lists, Filter is
  view territory; neither is earned by current usage.
- Tradeoff: Bigger session, less clarity, more chance of building unused
  surfaces.

## Decision

B. Ship Tags + Priority + Status as built-in `is_system=1` label types
with the following seeds:

| Type     | `allows_multiple` | Seeded labels       |
|----------|-------------------|---------------------|
| Tags     | true              | (none)              |
| Priority | false             | Low, Medium, High   |
| Status   | false             | Open, Done          |

User can rename, recolor, delete, or add labels under each type. The three
types themselves are protected (`is_system=1`).

## Reasoning

Three is what makes the feature feel complete enough for week-1
dogfooding without violating NS-2. Tag values are personal vocabulary, so
not seeding them is correct (NS-3 — let the user think about what their
tags should be). Priority/Status seeded values cover the universal
defaults; users can extend.

## Consequences

- Migration 003 seeds three `label_types` and five `labels`.
- `is_system` is on the *type*, not the individual labels. User can delete
  any of "Low", "Medium", "High" if they want fewer priorities.
- Adding a fourth built-in type later requires migration 004 (or higher).
- "Folder" stays out for now. If user wants folder-like grouping, lists
  already cover it.

## Notes

Companion decision: [0001 — "label" is a developer concept](0001-labels-are-developer-concept.md).

Open follow-on questions for the M1-S6 implementation chat (tracked
as open decisions there, not here):

- Where exactly each feature surfaces (Settings rows, ItemDetail sections,
  Dashboard chip strip).
- `allows_multiple=false` semantics — replace the existing assignment, or
  error and require explicit unassign first.
- Whether ItemDetail is the assignment surface or a separate EditItem
  screen is built.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
