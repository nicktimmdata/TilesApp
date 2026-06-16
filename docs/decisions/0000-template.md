---
id: 0000
title: <short noun phrase>
date: YYYY-MM-DD
status: template
summary: <ONE sentence, current truth only, <=30 words, no dates/semicolons>
key_locks:
  - "<sub-decision 1 — covers what the body actually locks>"
  - "<sub-decision N — one bullet per lock, no compressing multi-topic ADR into title>"
open_specifics:  # optional — carve-outs still soft / deferred / impl-choice
  - "<under-explored detail>"
affected_files:  # mandatory — every canonical doc/section this ADR's locks require editing. One bullet per target. Read by /pm-conversation-wrap verification gate.
  - "docs/data-model.md#<section-anchor> — <one-line: what changes>"
  - "CONTEXT.md#<section-anchor> — <one-line: what changes>"
sprint: M1-SX  (introduced in / most relevant to; optional)
revisit_at: M1-SX | post-M1-SX | dogfood-week-X | M2  (optional)
supersedes: NNNN  (optional)
north_stars: [1, 3]  (which numbered NS principles applied; empty array if none)
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided
One sentence.

## Why now
What triggered this.

## Options considered

### A — <label>
- App: <what the user sees>
- Data: <what changes structurally>
- North star fit: <alignment or tension>
- Tradeoff: <one line>

### B — <label>
(same shape)

## Decision
What was picked, in one line. (Omit or write "Pending" if status is open.)

## Reasoning
2–3 sentences max. Reference north stars by number when they were the deciding factor.

## Consequences
What this commits to. What it forecloses. What it leaves open.

## Notes
Optional — links to related discussion, follow-up decisions, etc.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### YYYY-MM-DD — <what changed>
<1-3 sentences: old -> new and why. Relocated superseded text lives HERE.>
