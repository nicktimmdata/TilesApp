# Conversation: bottom-sheet-ux-pattern

Started: 2026-05-24
Parent: ../conversation-logging-history-tile/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Side-quest from `logging-history-tile` (M1-S7.6 phone smoke, 2026-05-24).

**Problem:** bottom-anchored sheets collide with on-screen keyboard + make text-heavy flows hard to navigate or back out of. Pattern is cross-cutting — affects `LogDetailSheet`, `MultiPicker` (verify path), and likely other sheets across the app.

**Concrete trigger pain (user-reported):** MultiPicker textbox where each new line = new item. Hard to navigate cursor; back-out gesture unclear when keyboard is up. Bottom sheet + keyboard squeeze the textbox into a tiny remaining region.

**Candidate directions (un-vetted, brainstorm fodder):**
1. Top-floating sheet — slides down from top, keyboard rises from bottom without collision.
2. Side panel (right-anchored) — desktop-style, may feel odd on phone.
3. Full-screen modal for text-heavy flows — promote any sheet with multi-line input to its own route.
4. Hybrid — bottom sheet for read-only / single-tap content, full-screen for text-input.
5. Keyboard-aware sheet — sheet auto-expands to fill above-keyboard area; no new pattern, just better avoidance.

**Open Qs to walk:**
- Which sheets exist today + which are text-heavy? (Audit `src/components/*Sheet.tsx`, `MultiPicker`, others.)
- Is the pain specific to multi-line input, or also single-line w/ small targets?
- Does iOS / Android keyboard behavior diverge enough to need platform-specific handling?
- Does this conflict with any locked decision (e.g. `docs/decisions/0003-interaction-model.md` two-tap-to-act, NS-1 reusable & modular)?

**Next move:** brainstorm pass to narrow candidate directions, then audit which sheets are affected, then decide if this becomes an ADR (architectural reuse pattern) vs a single-sheet redesign (component-shape).

**Backlog entry:** `docs/backlog.md` Needs-triage (pinned 2026-05-24) — "Bottom-sheet UX pattern — keyboard/textbox flow friction".

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
