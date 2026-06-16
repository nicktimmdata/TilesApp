---
id: 0011
title: Capture-surface parity — write-path uniformity
date: 2026-05-06
status: open
summary: "Pending decision on whether all quick-capture surfaces (Siri/voice, share-sheet, widget) funnel through the same write pipeline as manual + NFC, or take leaner paths; three options (uniform pipeline w/ review queue, per-item defaults, hybrid inheritance) on the table; trigger to resolve is second quick-capture surface beyond NFC landing."
key_locks:
  - "Decision deferred — status open; trigger is queueing of surface 3 (Siri/voice, share-sheet, or widget per M1-S10)"
  - "Today's pattern locked at 2 surfaces: manual (+ FAB) and NFC scan both funnel through same DAO write (validated M1-S4.6)"
  - "Three options framed: A (uniform pipeline + 'needs review' queue), B (per-item quick_capture_defaults JSON), C (hybrid inheritance from context)"
  - "North-star tensions named: NS-3 (consistent shape) vs NS-8 (fastest path) — each option resolves the tension differently"
open_specifics:
  - "Final option choice (A vs B vs C) — pending until surface 3 queues"
  - "Inheritance rule design (option C) — flagged as its own downstream decision"
  - "Whether 'needs review' queue (option A) becomes a permanent surface or a transitional one"
revisit_at: second-quick-capture-surface-queued
north_stars: [3, 8]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Whether all quick-capture surfaces (Siri/voice, OS share-sheet, home-screen widget) write through the same pipeline as manual create + NFC scan, or take leaner paths that capture less metadata.

## Why now

Migrated from backlog "Open design decisions" 2026-05-06. Trigger to formalize: when a second quick-capture surface beyond NFC is queued — Siri/voice, OS share-sheet, home-screen widget. Today only manual ("+" FAB) and NFC scan write items/logs; both validated.

## Options considered

### A — All paths funnel through one create-pipeline; quick surfaces defer field prompts

- App: quick-capture writes minimal item; user reviews/completes via "needs review" queue surface.
- Data: shared validation pipeline; "incomplete" flag on items pending review.
- North star fit: NS-3 ✓ — consistent shape regardless of capture path. NS-8 ✗ — review queue adds friction.
- Tradeoff: review queue is a new surface; users may forget to drain it.

### B — Per-item pre-config — quick surfaces use saved defaults

- App: each item declares "default tags / behaviors apply on quick capture." Siri / widget create fully-formed items without prompts.
- Data: per-item `quick_capture_defaults` JSON.
- North star fit: NS-8 ✓ — fastest path. NS-3 ✗ — quick-captured items differ in shape from manual.
- Tradeoff: pre-config burden falls on user. Forgotten defaults produce silently wrong items.

### C — Hybrid — inheritance rules fill defaults from context

- App: quick capture writes minimal item; label / behavior inheritance rules fill defaults from active list / recent tags / time of day / location.
- Data: inheritance rules in code (not user-configurable for v1).
- North star fit: NS-8 ✓ — no prompts. NS-3 ✓ — inheritance is predictable when rules are simple.
- Tradeoff: inheritance rule design is its own decision. Users may not understand why a tag appeared.

## Decision

Pending.

## Reasoning

TBD when resolved.

## Consequences

TBD when resolved.

## Notes

NFC funnels through the same DAO write as a right-half tap (M1-S4.6). Manual create writes via the items create form. Pattern locked at 2 surfaces today; decision needed when surface 3 (likely widget per M1-S10) lands.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
