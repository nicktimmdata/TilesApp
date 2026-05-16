# Conversation: schedule-fragment-grammar

Started: 2026-05-16
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Spun from drift-audit walk #7 (`brainstorm-queue.md:142` "Schedule fragment grammar — pd-recurrence as fragment array"). Brainstorm reframes `pd-recurrence` storage from "single rule with growing grammar" to "array of schedule fragments, each tagged with source / period / schedule shape / validity window." Aggregation in `effectiveOccurrences`.

**Why a side convo:** drift-audit was status-check only — #7 has real open Qs that need design walk before mig 008 (currently seeds single-rule shape) hardens. Drift-audit verdict was "NO OVERLAP, explicitly deferred" but user wants to deep-dive whether to lock fragment grammar now OR accept single-rule M1 + defer fragment grammar to M2.

**Open Qs to walk** (from brainstorm-queue entry):
- Source enum vocab — `custom` / `item-pick` / `template` / `module-install` / `interruption` / `ad-hoc-override` — what's load-bearing in M1 vs M2?
- Period taxonomy — `range-recurring` / `weekly` / `single` / `multi-day` / `open-ended` — what grammar covers stories 17, 18, 19, 20-22, 24?
- Schedule shape per source — universal `[{day, time}]` shape, or per-source sub-shape?
- Storage shape — fragments as single `pd-recurrence` json array (mutations via `field_set`) OR fragments as `lifecycle:schedule_fragment_*` events (replayable per dec-0014)?
- Migration story — existing items have `pd-recurrence` as single rule; upgrade w/o data loss?
- Edit/delete affordances per source — UI per source type?
- NS-2 earn-complexity — trivial daily case (`array of 1`) earn fragment-array overhead?
- Overlap w/ calendar-clutter (render layer) brainstorm — fragment-array changes what `effectiveOccurrences` emits; render-side filtering still needed.

**Adjacent existing work:**
- `conversation-type-behavior-from-stories/review-windowA.md` story 17 entry (source reframe)
- dec-0014 (item-property-storage) — `per_item` / `per_event` defs + `field_set` + `lifecycle` event vocab
- dec-0017 (creation taxonomy) — `scheduled` behavior + 8-entry picker
- `M1-S6.5-prep.md` mig 008 — current `pd-recurrence` seed (per_item json, single rule)
- `brainstorm-queue.md` "Calendar clutter" — render-side concern; tightly paired
- US-017 (multi-slot), US-018 (custom intervals), US-019 (single-instance edit) — schedule-complexity story cluster

**Locked sub-decisions (already, from 2026-05-12 parent conversation):**
- Conflict resolution: allow duplicates `(date, time)` w/ UI warning in fragment editor (real case: 2 vitamin doses at 7am).
- `period` stored explicitly, user-picked at create.
- Fragment internal `id` likely needed for edit-targeting; defer until cross-story need surfaces.

**Where to start:** likely framing-round first — is the goal (a) lock fragment grammar now before mig 008 hardens, or (b) confirm single-rule M1 + draft M2 migration path for fragment-array upgrade. That fork drives everything else.

---

## Parked

_(none)_

---

## Drafts

_(none yet)_

---

## Working artifact

_(none yet)_

---

## Held

_(none)_
