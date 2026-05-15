---
id: US-014
title: Completing a scheduled recurring item early
date: 2026-05-14
status: shaped
related_to:
  - dec-0017
  - M1-S6.5
---

# Completing a scheduled recurring item early

A user has scheduled recurring items — some pegged to a tight time slot (brush teeth PM — must happen at night) and others tied to a date but flexible about when within or before that date (take out trash Thursday morning). For flexible ones the user wants to do them early — Wed night — and have it count for Thursday's slot. For tight ones, an early tap shouldn't satisfy the slot.

## Child stories

- **Allow early completion (flexible-slot).** "Take out trash Thu morning" → done Wed evening counts for Thursday.
- **Block early completion (tight-slot).** "Brush teeth PM" → mid-morning tap doesn't satisfy tonight's slot.
- **Set the flag at creation or Edit.** Per-item, switchable later.

## Paths

### Path: Complete a flexible scheduled item early
**Path Goal:** Take Thursday's trash out Wednesday night, have it count.

Dashboard (Wed 9pm) → arm "Take out trash" (next slot: Thu 7am) → tap right half → log written; Thu slot satisfied → row shows "Done — next Thu."

---

### Path: Try to complete a tight scheduled item early
**Path Goal:** Block accidental early completion on tight-slot items.

Dashboard (Tue 10am) → arm "Brush teeth (PM)" → tap right half → app refuses or warns; no log against tonight's slot. *(Refuse vs warn: TBD.)*

---

### Path: Toggle the flag at creation
**Path Goal:** Pick whether a new item allows early completion.

"+" FAB → name → select Scheduled / Recurring → toggle "Allow early completion" → Save.

---

### Path: Change the flag later
**Path Goal:** Switch a tight item to flexible (or vice versa) after the fact.

Item Detail → Edit → toggle "Allow early completion" → Save → future slots respect new setting; past logs preserved.

---

**Gaps surfaced:**
1. Per-item "allow early completion" flag on scheduled-recurring items — new field or `behavior_config` key.
2. Slot resolution when an early log lands — which upcoming slot does it satisfy? Closest, next, by-rule? *(TBD.)*
3. Refuse-vs-warn UX for blocked early taps.

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

Composition over dec-0017 catalog. **No new behaviors.**

- **Type:** Routine (`scheduled + completable`).
- **Property:** `pd-allow_early` (per_item, 0/1) — already seeded in migration 008 per M1-S6.5-prep.

**Tile-occurrence binding principle (NEW lock, 2026-05-12):**
- **Tile = 1 occurrence.** Visible tile carries its `occurrence_date`. Tap satisfies THAT slot. NS-5 ✓ + NS-3 ✓.
- **Slot-resolution moves from tap-time to render-time.** No invisible matching at tap.
- Render-time question: which occurrences appear on which surface (today vs week vs month).

**Render-policy (NEW open Q):**
- `pd-week_view_mode` (per_item, enum: `compressed` | `expanded`) OR pure frequency-based derivation.
- Default heuristic: daily/sub-daily → `compressed` (1 next + overdue marker); weekly+ → `expanded`.
- Defer to render-layer design pass. Not S6.5 work.

**Open UX calls:**
1. Refuse-vs-warn for blocked early taps on tight items. Lean: toast + no-log.
2. Create-time default — tight (`=0`) vs flexible (`=1`). Lean: explicit user pick, no global default.
3. Week-view rendering policy for high-frequency items.

**Status:** **NONE.** `pd-allow_early` already seeded. Tile-occurrence 1:1 principle = architectural lock w/o schema change.
