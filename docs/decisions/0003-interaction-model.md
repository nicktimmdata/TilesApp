---
id: 0003
title: Two-tap interaction model with armed state
date: 2026-05-02
status: accepted
summary: "Dashboard rows use two-tap-to-act with a visible armed state: tap 1 arms (shows (i) left / (+) right overlay), tap 2 picks destination; long-press = quick-details peek; NFC funnels through the same logAction as right-half tap."
key_locks:
  - "Two-tap-with-armed-state model chosen (option C) over single-tap-logs (A) and single-tap-opens (B)"
  - "Tap 1 arms row with visible overlay showing (i) left-half + (+) right-half affordances"
  - "Tap 2 left-half = open full detail; tap 2 right-half = log entry with soft-green success wash + \"Xm ago\" refresh"
  - "Long-press (any state) = quick-details peek (back-side stats) — independent of arming"
  - "Armed state disarms on 3s timeout, on tap-elsewhere, and is mutually exclusive across rows (arming B disarms A)"
  - "NFC scans and any future trigger source (widget, voice, automation) funnel through the same logAction as right-half tap"
  - "Destination surfaces (quick-details and full detail) are behavior-typed — content shaped by item's behaviors[]"
open_specifics:
  - "Per-behavior content of quick-details and full-detail surfaces filled in across later sessions (stubbed at first; Alert placeholder in M1-S4)"
sprint: M1-S3
north_stars: [3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

How the user triggers the two distinct destinations a tappable item
exposes — "open the detail view" vs. "log an action right now" —
without accidental writes.

## Why now

The dashboard interaction was the gating question for M1-S3 (tap-to-log).
Direct tap-to-log risks accidental writes in pocket / fat-finger
situations; pure long-press hides the most common action behind a less
discoverable gesture. Recorded retroactively after S3 implementation;
the live design conversation is in `docs/design/chats/chat1.md`.

## Options considered

### A — Single tap = log; long-press = open detail

- Direct, fastest path to logging.
- Accidental writes likely (pocket taps, fat fingers).
- Detail view is hidden behind a less discoverable gesture.

### B — Single tap = open detail; long-press = log

- Detail-first; log requires deliberate hold.
- Logging — the most common action — becomes the slower path.
- Long-press conflicts with quick-details preview.

### C — Two-tap with armed state (chosen)

- Tap 1 arms a row (visible overlay shows two affordances: `(i)` left,
  `(+)` right). Tap 2 picks a destination.
- Tap-elsewhere or 3s timeout disarms.
- Long-press independently shows quick-details peek.
- NFC scans funnel through the same `logAction` as right-half tap.

## Decision

C. Two-tap-to-act with a visible armed state.

- **Tap 1** (anywhere on a row/tile) — *arms* the row. An overlay
  appears showing two affordances: `(i)` on the left half, `(+)` on the
  right.
- **Tap 2 on left half** — open full detail / dashboard view for the
  item.
- **Tap 2 on right half** — log entry; row pulses with a soft-green
  success wash and the "Xm ago" label refreshes.
- **Long-press** (any state) — *quick details* peek (back-side stats).
- Armed state disarms on a 3s timeout, on tap-elsewhere (another row or
  blank space), and is mutually exclusive across rows (arming row B
  disarms row A).
- NFC scans funnel through the same `logAction` as a right-half tap.

## Reasoning

NS-3 (user mental model wins). The arming step makes the destination of
the second tap visually obvious — the user sees the affordances before
committing. Both common paths (open vs. log) get equal weight, and
neither requires a held gesture, leaving long-press free for the
quick-details peek.

## Consequences

- **Destination surfaces are behavior-typed.** Both *quick details*
  (long-press) and *full detail* (left-half tap) render content shaped
  by the item's behaviors — `recurring_habit` shows streak/frequency,
  `scheduled` (date-timer) shows time-remaining, `alertable` shows
  next-fire + ack history, `countable` shows running totals, etc. Each
  behavior contributes its own quick-stats and dashboard fragments. See
  CONTEXT.md §4 (`behavior_types` — *Per-behavior UI surfaces*).
- Both surfaces are stubbed at first (Alert placeholder in M1-S4) and
  filled in per-behavior in later sessions.
- Any future trigger source (NFC, widget, voice, automation) funnels
  through `logAction` — equivalent to a right-half tap.

## Notes

Visual prototypes: `docs/design/project/screens-v2.jsx`,
`docs/design/project/tiles-components.jsx`.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
