---
id: 0024
title: Capture-surfaces sequencing — 3-sprint foundational-to-specific
date: 2026-05-17
status: accepted
summary: M1 capture-UI gap closed via 3-sprint sequence (S6.11 Xa Foundation → S6.12 Xb Scheduling → S6.13 Xc Quantity/Intent) before S7 Goals, with one design bundle per sprint on a bundle-gate cadence. Amended 2026-05-17 (custom-fields): Xc gains deliverable #5 (custom-field definition UI on Tracker creation) per dec-0025. Amended 2026-05-18 (design-foundation insert): S6.12 reassigned to Design Foundation (Drawer + Landing); Xb→S6.13, Xc→S6.14; S7 slides 1 sprint right. BottomSheet stays ad-hoc in Xa picker, no primitive extraction.
key_locks:
  - "Shape F: foundational → broad → narrow sequence. Not single mega-sprint (A), not nine micro-sprints. Three sprints of 4-5 deliverables each."
  - "S6.11 (Xa Foundation): 8-picker first screen (dec-0017 routing) + form-row primitives (DateTimeRow, NumRow, TextAreaRow, RadioRow, CommaListRow) + CreateItem refactor to mount form-rows by behavior."
  - "S6.13 (Xb Scheduling block): recurrence form (daily/weekly/monthly) + slot picker (HH:MM list) + single-event datetime + deadline picker + threshold_hours input. (Slot shifted from S6.12 — Amendment 2026-05-18 design-foundation insert.)"
  - "S6.14 (Xc Quantity/Intent): pd-intent 2-radio + count_target num input + checklist textarea (1-per-line) + per-log-fields bottom-sheet on tap (Tracker=num, open-log=textarea, others=skip). (Slot shifted from S6.13 — Amendment 2026-05-18 design-foundation insert.)"
  - "Design cadence: bundle-gate per sprint. Bundle 1 (Xa form-row tokens + 8-picker wires) ✅ shipped. Foundation Bundle (Drawer Direction C + Landing module-rail) gates S6.12 — largely captured during S6.11 in design-rework-plan convo. Bundle 3 (scheduling) gates S6.13. Bundle 4 (quantity/intent) gates S6.14. Per-surface bundles gate S6.15+ incremental swaps. (Supersedes original lead-by-1 bundle list — Amendment 2026-05-18 design-foundation insert.)"
  - "S7 Goals hard-prereq is Xc complete — pd-intent (Tracker vs Habit) and count_target are inputs to Goal-bound Habit, so Goals derivations cannot dogfood without them."
  - "Per-log-fields sheet implemented as additive 4th branch in tap dispatcher per dec-0014 (promptForField branch fires before log write). No refactor of existing 3-branch precedence."
  - "S6.14 (Xc) gains 5th deliverable: custom-field definition UI on Tracker creation. Writes parent-scoped property_defs row with parent_item_id + locked_to_parent flag per dec-0025; reuses Xa form-row primitives. (Amended 2026-05-17 — custom-fields. Slot shifted from S6.13 — Amendment 2026-05-18 design-foundation insert.)"
  - "S6.12 = Design Foundation: Drawer Direction C w/ identity slot + footer gear (`nav.jsx` + `drawer-variants.jsx` → RN) + Landing module-rail (`landing-modulerail.jsx` → RN). Inserted between Xa and Xb to lock drawer/landing contracts before capture-form sprints inherit them. BottomSheet stays ad-hoc in `src/components/picker/` per user 2026-05-18 — no primitive extraction. (Amendment 2026-05-18 design-foundation insert.)"
  - "pd-intent UX (Xc reframe): pd-intent VALUE inferred from Xa entry choice at item create (Routine = scheduled-only / Tracker = per-log-fields + intent=tracker / Habit = per-log-fields + intent=habit). NO 2-radio surface in CreateItem. EditItem renders a 2-radio in advanced section as post-creation flip surface — implements dec-0015 lock 'user-picked at creation, editable' as entry-pick at create + EditItem flip. Drops the contradicting 'pd-intent 2-radio' phrasing from key_lock #4 — that wording was pre-dec-0015 design carryover. (Amendment 2026-05-19 — Xc reframe.)"
  - "S6.14 (Xc) custom-field UI scope broadens: log-fields builder reachable from Routine + Tracker + Habit creation flows (any default per-log-fields carrier — Routine via opt-in composition), not Tracker-only. Backend property_defs.{parent_item_id, locked_to_parent} cols stay universal per dec-0025 — schema honors 'any item with per-log-fields behavior'; UI gates entry points to R/T/H for Xc dogfood scope. Standalone '⋯ → Add custom field' quick-path (one-shot field add from Item Detail menu) forward-planned post-Xc; sooner-than-later priority per user 2026-05-19. (Amendment 2026-05-19 — Xc reframe; was key_lock #8 'on Tracker creation' only.)"
open_specifics:
  - "Minimum-depth sufficiency — revisit at dogfood-week-1 whether text-input forms are usable in practice or need designer pass before more entries."
affected_files:
  - "docs/milestone-plan.md#m1-sprint-slots — rename S6.11 to 'Capture Foundation (Xa)', add S6.12 'Capture Scheduling (Xb)' + S6.13 'Capture Quantity/Intent (Xc)', shift S7 Goals slot position"
  - "docs/sessions/M1-S6.11-prep.md — resolve anchor decision (foundation-vs-S7-jump) as resolved=foundation-continuation; lock Xa scope per key_lock #2"
  - "docs/sessions/M1-S6.12-prep.md — new prep doc; Xb scope per key_lock #3"
  - "docs/sessions/M1-S6.13-prep.md — new prep doc; Xc scope per key_lock #4"
  - "docs/decisions/0014-item-property-storage-architecture.md — add Amendment 2026-05-17 for tap-dispatcher 4th branch (promptForField) per Xc per-log-fields sheet"
  - "docs/ui-map.md — add capture-form surfaces (Xa form-row primitives, Xb scheduling forms, Xc quantity/intent forms)"
  - "docs/sessions/M1-S6.12-prep.md — REWRITE: was Xb scope, now Design Foundation scope (Drawer + Landing). Per Amendment 2026-05-18 design-foundation insert."
  - "docs/sessions/M1-S6.13-prep.md — RENAME-receive from former S6.12-prep, Xb scope retained verbatim. Per Amendment 2026-05-18 design-foundation insert."
  - "docs/sessions/M1-S6.14-prep.md — RENAME-receive from former S6.13-prep, Xc scope retained verbatim. Per Amendment 2026-05-18 design-foundation insert."
  - "docs/decisions/0015-intent-routine-tracker-habit-split.md — Amendment 2026-05-19 (Xc reframe affirmation): 'user-picked at creation' resolves to Xa entry choice (NOT a 2-radio in CreateItem); editable flip lives on EditItem 2-radio only."
  - "docs/backlog.md — pinned forward-plan entry: standalone '⋯ → Add custom field' quick-path post-Xc surface (sooner-than-later priority)."
  - "docs/sessions/M1-S6.15-prep.md — sprint-plan note (lazy-create): standalone '⋯ → Add custom field' quick-path candidate; per user 2026-05-19 sooner-than-later."
sprint: M1-S6.11
revisit_at: dogfood-week-1
north_stars: [1, 6, 7, 8]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How and when the capture-UI gap (eight entry forms that today are stubbed at raw behavior-chip level) closes in the M1 plan.

## Why now

S6.10 audit (2026-05-17) confirmed M1 trajectory does not slot any sprint for capture-surface buildout. Foundation phase shipped the substrate — `action_logs` uniform write path, derivations scaffold, materialization handler, `property_defs`/`item_properties`, `objects`/`object_settings`, people primitive — but the user cannot enter scheduling data, intent, count targets, or per-log field values. The `scheduled` chip in CreateItem toggles, then accepts no data. Soccer-mom dogfood test (NS-8) confirmed three of four use cases blocked by the capture gap.

## Options considered

### A — Single sprint, all 9 gaps minimal

- **App:** one S6.X sprint scopes the full 8-picker plus every capture form at minimum depth.
- **Data:** same substrate; UI surface only.
- **North star fit:** NS-7 ✓ (single dogfood unlock). NS-1 ✗ (no time to factor form-row primitives — risk of duplicated picker code across nine forms).
- **Tradeoff:** scope-blow risk; partial completion at sprint end leaves dogfood half-shipped.

### B — Two sprints, scheduling block then property block

- **App:** S6.Xa scopes scheduling forms (6 gaps); S6.Xb scopes property/intent forms (3 gaps).
- **Data:** same substrate.
- **North star fit:** NS-1 ✓ (coherent theme per sprint). NS-7 ⚠ (partial dogfood at end of Xa).
- **Tradeoff:** skips the explicit foundation pass — primitives emerge implicitly inside the first sprint, harder to refactor later.

### E — Scaffold + design-pass split

- **App:** S6.Xa scaffolds all 9 gaps as raw text-inputs (functional, ugly); S6.Xb applies the design bundle.
- **Data:** same substrate.
- **North star fit:** NS-7 ✓ (dogfood end of Xa even ugly). NS-3 ✗ (raw-input UI risks shipping user-language gaps that designed forms would catch).
- **Tradeoff:** rework cost if the design bundle changes data shape — every form gets double-touched.

### F — Three sprints, foundational → broad → narrow (CHOSEN)

- **App:** Xa lands the entry layer plus form-row primitives. Xb ships scheduling forms reusing Xa primitives. Xc ships quantity/intent forms reusing Xa primitives.
- **Data:** same substrate; a form-row primitive library is introduced in Xa as reusable React components.
- **North star fit:** NS-1 ✓✓ (primitives factor first, reused across Xb/Xc). NS-6 ✓ (each sprint ships a dogfoodable slice). NS-7 ✓ (all nine gaps land before S7). NS-8 ✓ (minimum-depth forms = fastest entry).
- **Tradeoff:** three sprints pre-S7 instead of two; calendar shift.

## Decision

Shape F: three capture sprints in sequence, then S7 Goals. Final slot assignment (after the Design Foundation insert, see History 2026-05-18):

| Slot | Sprint |
|---|---|
| S6.11 | Xa Foundation |
| S6.12 | Design Foundation (Drawer Direction C + identity slot + footer gear; Landing module-rail) |
| S6.13 | Xb Scheduling |
| S6.14 | Xc Quantity/Intent |
| S6.15+ | Incremental design swaps (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder) |
| S7 | Goals (Xc→S7 hard-prereq holds per key_lock #6) |

## Reasoning

NS-1 (reusable, modular) is the deciding factor: factoring form-row primitives in a dedicated foundation sprint avoids duplicated picker code across the nine capture forms. NS-6 (dogfood-first) is preserved because each sprint ships a coherent dogfoodable slice — Xb unlocks the soccer-mom amox routine case, Xc unlocks the Disney 12x quantity case. NS-7 (no shipped gaps) holds because all nine gaps land before S7 Goals begins, and S7's derivations have a hard prerequisite on Xc (pd-intent + count_target as inputs to Goal-bound Habit).

## Consequences

**Commits to:** three capture sprints (plus a Design Foundation sprint, see History 2026-05-18) before S7 Goals; a form-row primitive library introduced in Xa as the reusable component layer for every later capture surface; a tap dispatcher 4th branch for post-tap field prompting (Amendment to dec-0014); design hand-off on a bundle-gate cadence (one bundle gates each sprint, per key_lock #5).

**Forecloses:** running S7 Goals in parallel with Xc — they share input substrate (intent, count_target). Forecloses single-sprint mega-buildout (Shape A) and scaffold-then-polish (Shape E). Also forecloses Xb/Xc shipping in parallel with the Design Foundation sprint (would re-introduce two-mental-model risk, see History 2026-05-18).

**Leaves open:** Minimum-depth sufficiency of the text-input forms — revisit at dogfood-week-1 whether they are usable in practice or need a designer pass before more entries (the only remaining `open_specific`).

## Notes

- Conversation: `docs/sessions/conversation-m1-capture-surfaces-gap/running.md`.
- Related: dec-0017 (user-facing creation taxonomy — the 8 entries Xa routes to); dec-0015 (intent routine/tracker/habit split — `pd-intent` inferred from the Xa entry pick at create, flippable on EditItem; see History 2026-05-19 Xc reframe); dec-0014 (item-property storage — Xc's tap-dispatcher 4th branch is an amendment); dec-0023 (materialization handler — already shipped, Xb's scheduling forms feed it); dec-0025 (custom-field property_defs columns — Xc's log-fields builder writes them).
- Distinct from dec-0011 (capture-surface parity), which addresses quick-capture entry surfaces (Siri / widget / share-sheet) — different domain.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

## Amendment — 2026-05-18 (Xa landed)

Two open_specifics close at Xa land:

- **Bundle 1 ready-date** — gate MET 2026-05-18 per `docs/sessions/M1-S6.11-prep.md` Resolution status entry. Bundle 1 = 47-file design handoff in `docs/design/project/` (picker v1+v2, all 8 forms empty/filled/advanced states, form chrome scaffolding).
- **Form-row primitive component naming** — locked at Xa land. Form chrome matches design-source names (`FormShell` / `FormHeader` / `FormBody` / `SaveBar` / `FieldLabel` / `MoreOptions` / `Chip` / `ChipRow` / `BottomSheet`). Form-row primitives carry the **Row** suffix per key_lock #2: `TextRow` (single-line), `TextAreaRow` (multi-line), `DateTimeRow` (combined date+time tile; internals stub-only in Xa), `NumRow` (−/value/+ integer stepper), `RadioRow` (single-select chip group built atop `ChipRow` + `Chip`), `CommaListRow` (multi-line text → string[] with local raw-text state so trailing newlines survive). Pure-logic helpers tested (`autoPickFor`, `pickerPresets`, `createItem.presets`).

Xa shipped the 8-entry picker as a BottomSheet (per dec-0009 v2-hardcoded) + form-row primitive library + CreateItem refactor mounting per-entry layouts seeded from `src/lib/pickerPresets.ts`. Rich-row state (recurrence/cadence/target/deadline/etc.) is rendered visually but persisted in-memory only — DB wires for those values are Xb (scheduling) and Xc (intent/count/checklist/per-log-fields) deliverables.

One open_specific remains for dogfood-week-1:
- Minimum-depth sufficiency of Xa's text-input forms (vs needing designer pass before more entries).

S6.11 wrap UX call: **List add-members at-create** dropped from Xa to keep scope tight (item-picker already exists in edit-list flow; duplicating into Create would expand scope). Forward-plan note filed against S6.12 to add member-picker to Create List flow — NS-8 capture-speed reason. **Note (per Amendment 2026-05-18 design-foundation insert):** this forward-plan note travels with Xb scope to the new S6.13 prep doc.

## Amendment — 2026-05-18 (design-foundation insert)

S6.12 slot reassigned from Xb Scheduling → Design Foundation (Drawer + Landing). Xb shifts to S6.13. Xc shifts to S6.14. S7 Goals slides 1 sprint right. Xa (S6.11) already shipped pre-amendment.

**New sequence:**

| Slot | Sprint |
|---|---|
| S6.11 | Xa Foundation ✅ shipped |
| S6.12 | **Design Foundation** (Drawer Direction C + identity slot + footer gear; Landing module-rail) — NEW |
| S6.13 | Xb Scheduling (was S6.12) |
| S6.14 | Xc Quantity/Intent (was S6.13) |
| S6.15+ | Incremental design swaps (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder) |
| S7 | Goals (slides 1 sprint right; Xc→S7 hard-prereq holds per key_lock #6) |

**Rationale.** Without Foundation insertion, Xb/Xc capture forms ship against current shell + re-ship after design swap = double-touch on every CreateItem-routed surface. Foundation-first locks drawer/landing contracts so Xb/Xc forms inherit final shell first-touch. Matches user direction 2026-05-18 to get design sprints going ASAP + answers two-mental-model concern raised in `conversation-design-rework-plan` (one shell from S6.12 onward, no hybrid). NS-1 (drawer/landing factored once, every surface inherits) + NS-3 (consistent shell from S6.12) decisive. NS-7 still holds — capture gaps still close before S7.

**Sub-decision: BottomSheet stays ad-hoc.** Per user 2026-05-18, picker v2 BottomSheet inside `src/components/picker/` is fine as-is. No primitive extraction in Foundation sprint scope. Future picker / add-field / menu consumers may extract on demand if a third consumer materializes.

**Foreclosed:** Xb/Xc shipping in parallel with Foundation (would re-introduce two-mental-model risk). Single-sprint Foundation+Xb merge (scope explosion).

**Leaves open:** Foundation Bundle sign-off verification (per `open_specifics` entry added in this amendment). Saved Views section in drawer remains deferred to S10 per drawer lock in design-rework-plan convo.

**Mechanical file ops executed this amendment:**

- `git mv docs/sessions/M1-S6.13-prep.md docs/sessions/M1-S6.14-prep.md` (Xc scope retained)
- `git mv docs/sessions/M1-S6.12-prep.md docs/sessions/M1-S6.13-prep.md` (Xb scope retained)
- New `docs/sessions/M1-S6.12-prep.md` written w/ Foundation scope

Source: `docs/sessions/conversation-design-rework-plan/running.md` Working artifact (Option C hybrid locked 2026-05-18) — this amendment operationalizes that lock into sprint slots.

## Amendment — 2026-05-19 (threshold_hours scope shift to Xc)

Surfaced during Bundle 3 close 2026-05-18 (Time Picker.html handoff) — no design surface was delivered for `threshold_hours`, and the alertable threshold tuning is post-creation flow (Edit-Item) territory in practice, not capture-speed-critical.

**Locked change.**

- key_lock #3 `S6.13 (Xb Scheduling block)` deliverables drops `threshold_hours input`. Final Xb deliverables: recurrence form (daily/weekly/monthly) + slot picker (HH:MM list via SlotEditorSheet) + single-event datetime + deadline picker.
- key_lock #4 `S6.14 (Xc Quantity/Intent)` deliverables GAINS `alertable.threshold_hours num input` as 6th deliverable. Wires the NumRow primitive (Xa) to write `pd-late_threshold_min` / `pd-early_threshold_min` per existing pd taxonomy. EditItem alertable section is the carrying surface.

**Reason.** NumRow primitive already exists from Xa (S6.11). No design surface needed for a num input — chip + value visually established. Capture-speed argument doesn't apply (alertable thresholds get tuned post-creation in practice). Bundling threshold_hours with Xc Tracker/Habit creation flow keeps it adjacent to count_target / pd-intent pickers that share the same EditItem advanced disclosure.

**Implication.** Xb (S6.13) ships without `threshold_hours`. Xc (S6.14) prep doc gains a forward-plan note (`/pm-sprint-plan-add` against S6.14) to surface this when Xc dispatches. M1-S6.14-prep already exists per Amendment 2026-05-18 file ops.

**Out of scope of this amendment** (separately tracked):
- Tracker reset-cadence DB write — also Xc per existing scope.
- List add-members at-create — forward-plan note carries from S6.11 / Xb prep to Xc evaluation.

## Amendment — 2026-05-18 (landing-vs-8-picker resolved by Option C drawer lock)

`open_specifics` entry "Whether in-flight landing-redesign supersedes the 8-picker layout entirely, or 8-picker sits as one screen behind a new landing" — RESOLVED.

Resolution per S6.12 Foundation Bundle inventory pass (`docs/sessions/M1-S6.12-prep.md` Resolution status §3 — Option C drawer lock):

- **Landing** = 6-tile module-rail per `docs/design/project/landing-modulerail.jsx#allTiles` (lines 394-401): Pinned · Today · Calendar · Inbox · Notes · Lists. Replaces Dashboard-as-landing posture.
- **8-picker (S6.11 Xa BottomSheet picker)** = accessed via FAB on landing, NOT the landing itself. FAB migrates to module-rail landing surface in S6.12 port.

Frontmatter `open_specifics` entry struck; "Amendment — 2026-05-18 (Xa landed)" closing-paragraph open_specifics list reduced from 2 to 1.

## Amendment — 2026-05-18 (Foundation Bundle shipped)

S6.12 Design Foundation landed. `open_specifics` entry "Foundation Bundle sign-off — verify drawer/landing locks constitute complete bundle before `/pm-sprint-start M1-S6.12` dispatches" — RESOLVED. Bundle was signed off pre-dispatch in `docs/sessions/M1-S6.12-prep.md` Resolution status §1-§5 (7/7 locks resolved) and the sprint shipped 2026-05-18 with the RN port: `src/components/drawer/*` (DrawerSheet, IdentitySlot, MyDashboardsSection, ModulesSection, FooterGearRow, DrawerSection, coMountRule) + `src/screens/Landing.tsx` + `src/components/landing/WidgetTile.tsx` + `src/lib/{moduleNav,landingTiles}.ts` + `src/screens/ModulePlaceholder.tsx`. Dashboard.tsx retired; tap-to-log preserved on Today tile rows per locked answer #1. 287/287 tests green; tsc clean; phone smoke OK after status-bar regression fix.

Capture-form sprints (S6.13 Xb / S6.14 Xc) now inherit final shell first-touch — no two-mental-model risk, no post-design rewire on CreateItem-routed surfaces. Foundation lock holds; Goals (S7) slot stays 1 right per key_lock #6.

Frontmatter `open_specifics` reduced from 2 to 1: only "Minimum-depth sufficiency" remains (dogfood-week-1).

## Amendment — 2026-05-19 (Xc reframe — pd-intent UX + custom-field UI scope broadening)

Surfaced during M1-S6.14 `/pm-sprint-start` Step 1 context-load 2026-05-19. Two discrepancies between this ADR's frontmatter and downstream decisions:

1. **key_lock #4 says "pd-intent 2-radio"** but dec-0015 lock says "user-picked at creation, editable" and dec-0017 8-picker already routes Tracker vs Habit as separate entries. The 2-radio at create is redundant with the entry choice.
2. **key_lock #8 says "custom-field definition UI on Tracker creation"** but the design surface (Build-a-Tracker.html + builder-{core,flows,entry,simple}.jsx, locked v2 per `docs/design/project/CLAUDE.md` §2) is really a universal "Build custom log fields" UI applicable to any item carrying `per-log-fields` behavior — Tracker is one of several default carriers.

**Locked changes.**

- **pd-intent UX (new key_lock #10):** value inferred from Xa entry pick (Routine / Tracker / Habit) at item create — NO 2-radio surface in CreateItem. EditItem renders a 2-radio in advanced section as post-creation flip surface (NS-3 mental model — user can change their mind without re-creating). Implements dec-0015 lock "user-picked at creation, editable" as: entry-pick at create + EditItem 2-radio for flips. Drops the contradicting "pd-intent 2-radio" phrasing from key_lock #4 — that text was pre-dec-0015 design carryover (and is still present verbatim in #4 to preserve amendment paper-trail; reader follows the chronologically-latest lock).
- **Custom-field UI scope (new key_lock #11):** broadens key_lock #8 "Tracker creation" → "Routine + Tracker + Habit creation" (any default `per-log-fields` carrier). Routine doesn't carry `per-log-fields` by default but can opt-in via behavior composition — when it does, log-fields builder is reachable from its CreateItem flow. Backend property_defs.{parent_item_id, locked_to_parent} cols stay universal per dec-0025 — schema honors "any item with `per-log-fields` behavior" without UI-level discrimination. Xc gates entry points to R/T/H for dogfood scope (NS-7 — don't surface where there's no signal to learn from).
- **Standalone "⋯ → Add custom field" forward-planned.** Not in Xc scope. Faster surface than the full log-fields builder (one-shot field add from Item Detail ⋯ menu, shown as a popover in the locked design's `ItemDetailMenu` mock). User flagged sooner-than-later priority. Forward-plan note files against `M1-S6.15-prep.md` (lazy-create) and a pinned entry against `docs/backlog.md`.

**Reason.** dec-0015 lock + dec-0017 8-picker shape already discriminate Tracker vs Habit at entry. A 2-radio in CreateItem duplicates the entry choice without adding signal — violates NS-2 (earn complexity). Moving the radio to EditItem keeps the edit surface honest (NS-3) without redundancy at create. Backend universality for custom-fields (any per-log-fields carrier) preserves NS-1 (one registry, one storage shape) while UI gating reflects Xc's narrower dogfood scope (NS-7).

**Implication.**

- Code plan: CreateItem `pd-intent` is set as a side effect of Xa entry routing (preset table in `src/lib/pickerPresets.ts` seeds the intent value) — NOT exposed as a form-row at create. EditItem advanced section gains a `pd-intent` RadioRow above the `threshold_hours` NumRow.
- Code plan: log-fields builder entry reachable from CreateItem for Routine/Tracker/Habit (via "Build log template" CTA on the Tracker/Habit forms; Routine surfaces only if user composes `per-log-fields` behavior in advanced disclosure); same builder surface reachable from Item Detail ⋯ menu for any item with `per-log-fields` composed.
- Schema: no change. dec-0025 columns stay as-is.
- dec-0015 gets a one-line Amendment 2026-05-19 affirmation note (separate edit; same `/pm-sprint-start` Step 2 walk).
- `M1-S6.15-prep.md` (lazy-create) gains forward-plan note. `backlog.md` gains pinned entry.

**Out of scope of this amendment** (still tracked):
- Standalone "⋯ Add custom field" surface (forward-planned, post-Xc).
- M2 module install flow (out of M1 per prior amendments).

**Frontmatter updates this amendment:** 2 new key_locks (#10 pd-intent UX + #11 custom-field UI scope broadening); 3 new `affected_files` entries (dec-0015 affirmation amendment, backlog pinned entry, M1-S6.15-prep lazy-create).
