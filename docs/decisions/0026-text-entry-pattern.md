---
id: 0026
title: Text-entry pattern — full-screen for heavy, in-place inline elsewhere
date: 2026-05-24
status: accepted
summary: All new-data-entry flows use full-screen takeover; inline edits use edit-in-place row pattern; mid-modal / keyboard-aware sheets deferred to dogfood signal.
key_locks:
  - "Full-screen takeover is canonical Create pattern for all item variants (to-do, habit, event, tracker, list) and any future entry type"
  - "Single CreateItemScreen component w/ field-config map per behavior; not 5 separate screens"
  - "Header shape locked: Cancel · hue-chip + title · Save (hue-tinted on dirty). Sticky/fixed."
  - "Behavior-hue map drives header chip, focus ring, caret, selected chip border, Save tint — pulled from existing src/theme/tokens.ts behaviorHue / behaviorSoftHue records"
  - "Inline-edit default = edit-in-place (row borders become hue-ringed input). No flag, no A/B."
  - "Mid-modal + keyboard-aware sheet patterns NOT shipped; deferred to dogfood-signaled need"
  - "LogDetailSheet Edit stub graduates via full-screen edit route (reuses CreateItemScreen w/ existing-item header variant)"
open_specifics:
  - "Inline-edit trigger gesture: tap vs long-press vs row ⋯ menu (pick at impl, must be consistent across rename / log / checklist edit)"
  - "Edit-existing-item screen Delete affordance location (overflow vs other)"
  - "Focused field ring shade: full T[hue] vs softer derivative"
  - "Multiline notes field: grow-with-content vs fixed min-height + internal scroll"
  - "BEHAVIOR_HUE key remap: handoff uses retired recurring_habit/checklist; project schema v2 = completable/per-log-fields (rewire at impl, no token-add work)"
affected_files:
  - "src/screens/CreateItem.tsx — full rewrite to full-screen pattern + field-config map per variant"
  - "src/screens/EditItem.tsx — reuse CreateItemScreen w/ existing-item header variant; remove standalone implementation"
  - "src/components/LogDetailSheet.tsx — replace Edit stub (line 229) w/ route to full-screen edit"
  - "src/components/forms/CommaListRow.tsx — re-evaluate or retire (current MultiPicker pain source); checklist/listItems/trackerCadences move to native field shape in full-screen variant"
  - "src/components/forms/GoalEditorSheet.tsx — open question, may migrate to full-screen Create variant"
  - "src/components/forms/PerLogFieldsSheet.tsx — keep as-is OR migrate (open, dogfood-driven)"
  - "docs/ui-map.md — Creation entries section: replace bottom-sheet Create surfaces w/ full-screen route"
  - "docs/sessions/M1-S8.x-prep.md — new prep doc (separate from S8.1 notifications)"
  - "docs/backlog.md — graduate Bottom-sheet UX pattern Needs-triage entry"
sprint: M1-S8.x
revisit_at: dogfood-week-1
north_stars: [1, 2, 3, 6]
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions.

## What's being decided
The pattern for all text-entry surfaces — Create flows, log-entry edits, rename/inline-edit affordances.

## Why now
M1-S7.6 phone smoke surfaced cross-cutting pain: bottom-anchored sheets collide with keyboard, multi-line input squeezed (`MultiPicker` via `CommaListRow`), `LogDetailSheet` Edit blocked. Design agent shipped mid-fi direction 2026-05-24 (`user_inputs/design_handoff_text_entry_redesign/`).

## Options considered

### A — Status quo (bottom-sheet Create everywhere)
- App: keyboard collides with field stack; multi-line input squeezed
- Data: no change
- North star fit: violates NS-3 (mental model broken when user can't see what they type)
- Tradeoff: zero impl cost, escalating user friction

### B — Full-screen Create + flag-gated inline A/B (design-handoff direction)
- App: full-screen for "New X"; inline edits ship 2 candidates (in-place vs mid-modal) behind feature flag for dogfood A/B
- Data: 1 `CreateItemScreen` w/ field-config map; flag setting; A/B tracking instrumentation
- North star fit: NS-1 strong, NS-3 strong, NS-6 strong (A/B dogfood)
- Tradeoff: flag infra + parallel inline patterns = friction during dogfood; A/B noise vs simply picking and iterating

### B' — Full-screen Create + single in-place inline (picked)
- App: full-screen for "New X"; inline edits ship one pattern (edit-in-place); mid-modal + keyboard-aware reserved for future dogfood-signaled need
- Data: 1 `CreateItemScreen` w/ field-config map; one inline-edit component; no flag, no A/B
- North star fit: NS-1 strong (reuse), NS-2 stronger than B (less infra), NS-3 strong, NS-6 still strong (dogfood drives further refinement, just without parallel patterns)
- Tradeoff: if in-place wrong for some surface, swap pattern later (acceptable — single pattern at a time is easier to redirect than two competing)

### C — Hybrid (bottom-sheet for short, full-screen for long)
- App: 1-field flows stay sheet; multi-field / multi-line go full-screen
- Data: conditional dispatch per surface
- North star fit: NS-2 leaner, but NS-1 weaker (2 patterns, decision tax per new surface)
- Tradeoff: pattern bifurcation = inconsistent feel; new-surface decisions multiply

### D — Keyboard-aware bottom sheet
- App: existing sheets auto-resize above keyboard
- Data: wrap sheets in `KeyboardAvoidingView`
- North star fit: NS-2 (no new pattern)
- Tradeoff: doesn't solve cramped feel; smallest UX win

## Decision
B' — full-screen Create canonical, edit-in-place as single inline pattern, mid-modal/keyboard-aware deferred to dogfood signal.

## Reasoning
NS-1 reuse pays — one `CreateItemScreen` with five field-configs is leaner than five screens or a flag-toggled dual-pattern. NS-3 demands full keyboard-free visibility during text entry (phone smoke proves the pain). NS-2 prefers shipping one pattern over two parallel candidates; if in-place misfits a surface, swap that surface, not the whole app. NS-6 still satisfied: dogfood drives refinement of the open specifics (trigger gesture, ring shade, etc.), not selection between patterns.

## Consequences
**Commits to:**
- One Create component, one inline-edit pattern across the app
- Hue-driven theming pulled from existing `behaviorHue` / `behaviorSoftHue` (no token-add)
- `CommaListRow` re-evaluation (MultiPicker pain source — likely retire in favor of native field shape per variant)
- `LogDetailSheet` Edit graduates to full-screen route (replaces stub)

**Forecloses (for now):**
- Mid-modal pattern (held in reserve)
- Keyboard-aware bottom sheet (held in reserve)
- Flag-gated A/B inline experimentation

**Leaves open:**
- Open specifics listed in frontmatter
- Whether `GoalEditorSheet` / `PerLogFieldsSheet` / `PickerSheet` etc. migrate or stay sheet-shaped (dogfood-driven, per surface)
- Eventual M2 cloud-sync impact on inline-edit conflict resolution

## Notes
- Design handoff bundle: `user_inputs/design_handoff_text_entry_redesign/` (README + `Entry Direction.html` mid-fi + `entry-direction.jsx` + `tokens.js`)
- Audit findings (token + surface gap) captured in `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md ## State`
- Schema-key remap (`recurring_habit` → `completable`, `checklist` → `per-log-fields`) per dec-0017
- Revisit at dogfood-week-1: which open-specifics resolved, did in-place hold for all surfaces, did any surface push back toward mid-modal
