---
id: 0001
title: "Label" is a developer concept, not a user-facing word
date: 2026-05-03
status: accepted
summary: "\"Label\" is a code-side abstraction only; Tags / Priority / Status surface as three distinct user-visible features sharing one parameterized DAO + chip component, and the word \"label\" must never appear in user-facing strings."
key_locks:
  - "Surface Tags / Priority / Status as three separate user-visible features (option B), not a unified \"Labels\" feature"
  - "Underlying schema stays unified: one labels system parameterized by label_type_id (shared DAO, shared chip component, shared parameterized management screen)"
  - "Word \"label\" is forbidden in user-facing strings — code / comments / schema / dev-docs only"
  - "Adding a new built-in category requires a new app version + migration (not user-facing UI)"
open_specifics:
  - "User-created custom enum properties: dispatch to labels table vs. future item-properties mechanism is explicitly deferred"
sprint: M1-S6
north_stars: [1, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Whether the user sees a single "Labels" feature or several distinct features
(Tags, Priority, Status) that happen to share infrastructure under the hood.

## Why now

M1-S6 prep surfaced that the term "label" was leaking into UI plans
("Manage Labels", "LABELS section in ItemDetail"). User caught the leak and
challenged the framing — the word "label" is internal jargon; users think
in terms of tagging, prioritizing, statusing.

## Options considered

### A — Surface "Labels" as one feature

- App: A single "Manage Labels" screen with sub-sections; one "LABELS"
  section in ItemDetail listing all assigned labels regardless of type.
- Data: One labels system, one entry point.
- North star fit: Aligns with NS-1 (one system) but violates NS-3 (leaks
  the code abstraction into UI).
- Tradeoff: Simpler to build; opaque to users who don't think "label."

### B — Surface Tags / Priority / Status as separate features

- App: Three rows in Global Settings ("Tags", "Priority", "Status"), three
  separate sections in ItemDetail, three management destinations. Code
  shares one DAO, one chip component, one parameterized management screen.
- Data: Same labels system underneath. UI parameterizes by `label_type_id`.
- North star fit: NS-1 (reusable, modular — code stays unified); NS-3
  (user mental model wins).
- Tradeoff: A bit more nav surface; the user gets three distinct "features"
  they can reason about.

## Decision

B. Surface Tags / Priority / Status as separate user-visible features
sharing one code-side labels system.

## Reasoning

NS-3 is decisive: the user never says "let me label this with priority high"
— they say "let me set the priority to high." The schema's choice to put
all of these in one table is a code-side optimization (NS-1). Both
principles are honored by parameterizing the shared code by `label_type_id`
while the navigation and copy speak the user's language.

## Consequences

- Adding a new built-in category (e.g. "Energy Level") requires shipping
  a new app version with a new migration, not user-facing UI.
- Future "user-created custom enum properties" become a separate UX,
  surfaced as item-property creation. The backend may dispatch to the
  labels table for enum values to inherit filtering, or to a future
  item-properties mechanism for scalar values. That choice is deferred.
- The word "label" must not appear in any user-facing string — only in
  code, comments, schema, and developer docs.

## Notes

Companion decision: [0002 — labels: default types and seed values](0002-labels-default-types-and-seeds.md).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
