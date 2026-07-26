---
id: 0026
title: Text-entry pattern — full-screen for heavy, in-place inline elsewhere
date: 2026-05-24
status: accepted
summary: New-data-entry flows use full-screen takeover. Inline edits use edit-in-place rows. Add-then-apply pop-ups are a third shape. Mid-modal declined.
key_locks:
  - "Full-screen takeover is canonical Create pattern for all item variants (to-do, habit, event, tracker, list) and any future entry type"
  - "Single CreateItemScreen component w/ field-config map per behavior; not 5 separate screens"
  - "Header shape locked: Cancel · hue-chip + title · Save (hue-tinted on dirty). Sticky/fixed."
  - "Behavior-hue map drives header chip, focus ring, caret, selected chip border, Save tint — pulled from existing src/theme/tokens.ts behaviorHue / behaviorSoftHue records"
  - "Inline-edit default = edit-in-place (row borders become hue-ringed input). No flag, no A/B."
  - "Keyboard-aware bottom sheets shipped — BottomSheet + FormShell lift above the IME (see History 2026-07-26)"
  - "Mid-modal (scrim + centred card) declined — pop-up entry aligns to the bottom-sheet shape instead (see History 2026-07-26)"
  - "Entry patterns are a family, not one pattern. The `+ Add` → fill in pop-up → save and apply family collapses to one behaviour; edit-in-place stays its own pattern. NOT a collapse of all entry surfaces."
  - "LogDetailSheet Edit stub graduates to inline-in-sheet log-row edit (LogCaptureRenderer mounted in the sheet body)"
open_specifics:
  - "Edit-existing-item screen Delete affordance location (overflow vs other) — Delete kept in its current location at M1-S7.8 impl; More-options Danger zone still deferred"
affected_files:
  - "src/screens/CreateItem.tsx — full rewrite to full-screen pattern + field-config map per variant"
  - "src/screens/EditItem.tsx — reuse CreateItemScreen w/ existing-item header variant; remove standalone implementation"
  - "src/components/LogDetailSheet.tsx — replace Edit stub (line 229) w/ LOG-ROW edit (NOT item-edit, per Amendment 2026-05-25 clarification). Edit applies to THIS action_log entry's fields (severity / dose / notes / actioned_at). Route (LogEditScreen push) vs inline (sheet body becomes editable in place) — open, resolve at impl. Likely inline per Amendment spirit (LogDetailSheet is sheet surface; user already deep)."
  - "src/components/forms/CommaListRow.tsx — re-evaluate or retire (current MultiPicker pain source); checklist/listItems/trackerCadences move to native field shape in full-screen variant"
  - "src/components/forms/GoalEditorSheet.tsx — open question, may migrate to full-screen Create variant"
  - "src/components/forms/PerLogFieldsSheet.tsx — migrate per Amendment 2026-05-25 (hybrid entry: full-screen for non-detail surfaces, inline-on-row for ItemDetail). Retire as standalone bottom sheet; lift body into shared capture renderer used by both surfaces."
  - "docs/ui-map.md — Creation entries section: replace bottom-sheet Create surfaces w/ full-screen route"
  - "docs/sessions/M1-S7.8-prep.md — prep doc for the sprint that shipped this ADR"
  - "docs/backlog.md — graduate Bottom-sheet UX pattern Needs-triage entry"
sprint: M1-S7.8
revisit_at: dogfood-week-1
north_stars: [1, 2, 3, 6]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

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
B' — full-screen Create canonical, edit-in-place as the inline pattern, and an add-then-apply pop-up family as a third legitimate shape. Mid-modal declined; keyboard-aware sheets shipped.

## Reasoning
NS-1 reuse pays — one `CreateItemScreen` with five field-configs is leaner than five screens or a flag-toggled dual-pattern. NS-3 demands full keyboard-free visibility during text entry (phone smoke proves the pain). NS-2 prefers shipping one pattern over two parallel candidates; if in-place misfits a surface, swap that surface, not the whole app. NS-6 still satisfied: dogfood drives refinement of the open specifics (trigger gesture, ring shade, etc.), not selection between patterns.

## Consequences
**Commits to:**
- One Create component; edit-in-place for row-level edits; an add-then-apply pop-up for surfaces shaped like Tags "New value"
- Bottom sheets lift above the keyboard (`BottomSheet` + `FormShell`), so a pop-up never traps its own Save under the IME
- Hue-driven theming pulled from existing `behaviorHue` / `behaviorSoftHue` (no token-add)
- `CommaListRow` re-evaluation (MultiPicker pain source — likely retire in favor of native field shape per variant)
- `LogDetailSheet` Edit graduates to **log-row edit** (THIS action_log entry's fields: severity / dose / notes / actioned_at / any per_event property), NOT item-edit. Item-row changes (rename, behaviors, archive) reached via ItemDetail ⋯ Edit. Route shape (inline-in-sheet vs full-screen push) open, defaults to inline (see History 2026-05-25).
- `PerLogFieldsSheet` migrates to hybrid entry: full-screen capture for non-detail surfaces (Dashboard / Calendar / NFC / quick-action), inline-on-row for ItemDetail tap-to-log. Retire as standalone bottom sheet; lift body into a shared capture renderer consumed by both surfaces (see History 2026-05-25).

**Forecloses:**
- Mid-modal pattern (scrim + centred card) — declined outright, not held in reserve
- Flag-gated A/B inline experimentation

**Leaves open:**
- Delete affordance location on the edit-existing screen (frontmatter)
- Whether `GoalEditorSheet` / `PickerSheet` etc. migrate or stay sheet-shaped (dogfood-driven, per surface). `PerLogFieldsSheet` migration is now required, not open (see History 2026-05-25).
- Eventual M2 cloud-sync impact on inline-edit conflict resolution

## Notes
- Design handoff bundle: `user_inputs/design_handoff_text_entry_redesign/` (README + `Entry Direction.html` mid-fi + `entry-direction.jsx` + `tokens.js`)
- Audit findings (token + surface gap) captured in `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md ## State`
- Schema-key remap (`recurring_habit` → `completable`, `checklist` → `per-log-fields`) per dec-0017
- Revisit at dogfood-week-1: which open-specifics resolved, did in-place hold for all surfaces, did any surface push back toward mid-modal

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### Amendment 2026-05-25 — PerLogFieldsSheet hybrid entry (pulled into M1-S7.8 scope)

**What changed.** PerLogFieldsSheet graduates from "keep as-is OR migrate (open, dogfood-driven)" to required migration in M1-S7.8. Hybrid entry pattern:
- **Non-detail surfaces** (Dashboard / Calendar / NFC / quick-action / any tap-to-log fired outside ItemDetail) → full-screen capture (consistent w/ Create takeover; reuses field-config + field primitives from CreateItemScreen).
- **ItemDetail tap-to-log** → inline-on-row (edit-in-place per lock 5; fields render below the row, commit in place — user already in deep context, full-screen takeover would be heavy).

**Why now.** Dogfood signal arrived earlier than dec-0026's `revisit_at: dogfood-week-1` gate — PerLogFieldsSheet bottom-sheet IS painful in current use (keyboard collision + cramped feel mirrors the same friction that drove the dec-0026 Create-flow lock). NS-2 (earn complexity) bar cleared.

**Open specific added.** LogDetailSheet edit path: full-screen or inline? Resolve at impl alongside trigger gesture + Delete location.

**Implementation note.** Retire PerLogFieldsSheet as standalone bottom sheet. Lift its body into a shared capture renderer (likely `LogCaptureRenderer` or capture-mode of `CreateItemScreen`) consumed by both (a) full-screen `LogCaptureScreen` (or capture-mode push of `CreateItemScreen`) for non-detail surfaces, and (b) inline-on-row component for ItemDetail surface.

**LogDetailSheet Edit clarification (resolved 2026-05-25 during M1-S7.8 `/pm-sprint-start` Step 4; the inline default was taken at impl):** Edit graduates to **log-row edit** (THIS action_log entry's fields), NOT item-edit. Earlier dec-0026 Notes phrasing ("reuses CreateItemScreen w/ existing-item header variant") was wrong — that's the item-edit path; LogDetailSheet Edit operates on a single log row. Scope of editable fields: severity / dose / notes / actioned_at / any per_event property captured at that tap. Item-row (rename, behaviors, archive) NOT editable from this surface; user reaches that via ItemDetail ⋯ Edit. Route shape (full-screen push vs inline in sheet) open; defaults to inline in sheet per Amendment spirit (one-tap-deep already).

### 2026-07-26 — Entry patterns are a family; lock 6 splits; five open specifics resolved

**Entry patterns are a family, not one pattern (new lock).** On reviewing the M1-S7.8 smoke report the owner rejected the framing that every text-entry surface should collapse onto a single pattern. Some entry belongs in line with the thing being edited; some belongs in a pop-up. The family that *does* collapse to one behaviour is `+ Add` → fill in pop-up → save and apply. Edit-in-place stays its own pattern. This sharpens the ADR rather than reversing it: the pop-up is named as a third legitimate shape with its own justification, not a deviation to be eliminated. Trigger that fired: the Tags "New value" pop-up, found during the 2026-07-26 emulator smoke.

**Lock 6 splits in two.** It read *"Mid-modal + keyboard-aware sheet patterns NOT shipped; deferred to dogfood-signaled need."* The two halves ended differently, so collapsing them into "resolved" would hide that. **Keyboard-aware shipped** — `BottomSheet` + `FormShell` gained IME lift on 2026-06-09, verified on the `tiles_pixel` emulator 2026-07-26. **Mid-modal was declined** — the new lock aligns pop-ups to the bottom-sheet shape instead of adopting a centred-modal pattern, so mid-modal moves from "held in reserve" to foreclosed.

**Cancel-confirms-if-dirty reaffirmed, not changed.** Reviewed on the same pass; the auto-save-draft alternative was considered and rejected, so it isn't re-litigated later. Nothing above the fold moves — lock 3's confirm-if-dirty stands. `CreateItem.tsx` does not yet implement it; that is an unbuilt piece of an accepted decision, not a regression.

**Five open specifics deleted, each verified against the code first:** trigger gesture = long-press (`InlineEditRow.tsx:50`) · ring shade = full `T[hue]` (`InlineEditRow.tsx:41,56`) · multiline = fixed `minHeight: 120` + internal scroll (`TextAreaRow.tsx:25,36`) · `BEHAVIOR_HUE` remap to `completable` / `per-log-fields` (`tokens.ts:176-196`) · hybrid entry resolver landed (`promptForFieldsResolve.ts`, `PerLogFieldsSheet.tsx` deleted). Delete-affordance location stays open — Delete kept its existing location at impl and the More-options Danger zone is still deferred. `affected_files` entry 8 also corrected: the prep doc landed at `docs/sessions/M1-S7.8-prep.md`, not `M1-S8.x`.
