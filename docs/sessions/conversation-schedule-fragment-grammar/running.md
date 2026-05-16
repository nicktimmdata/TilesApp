# Conversation: schedule-fragment-grammar

Started: 2026-05-16
Last resumed: 2026-05-16
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## Locked (2026-05-16)

Data-model shape resolved. Source/period/schedule-shape vocab + UI affordances still open.

**Six locks (ADR 0019 Amendment 2026-05-16 + dec-0014 Amendment 2026-05-16):**

1. **`pd-recurrence` shape:** `Rule` → `Rule[]` (array of rule fragments). Single-rule case = `[{rule}]`. Empty allowed.
2. **Rule identity:** each fragment carries stable uuid `id` inside `value_json`. Precedent: dec-0014 checklist bullet ids.
3. **Event payload:** `field_set` whole-array replace `{ property_def_id: 'pd-recurrence', value_json: [...all rules] }`. Optional `payload.source_details.rule_id` for per-rule audit. New `lifecycle:rule_*` vocab REJECTED.
4. **UNIQUE index `(origin_id, original_slot) WHERE kind='occurrence'` DROPPED.** Race-safety moves to app-level materialization handler keyed by `(origin_id, rule_id, slot)`, sequential per JS event-loop. NO `original_rule_id` column on items.
5. **`lifecycle:cloned.payload.mode='materialize_occurrence'` carries `rule_id`** alongside `original_slot`.
6. **Multi-rule overlap allowed** w/ UI warning. Stats roll up to origin item. No per-rule reporting (users wanting split create separate items).

**Q5/Q6 also resolved:**
- Mig 008: `pd-recurrence` validation = `array<RuleObj>`. Bracket-char cost pre-launch.
- `effectiveOccurrences` derivation: union-of-rules loop, allow duplicates per overlap lock. Perf ~linear; M1-acceptable.

**Vocab defaults (low-priority, applied 2026-05-16):**
- **Source enum:** M1 = `custom` only. M2 = `template` / `module-install` / `interruption` / `item-pick` (defer until those features land). `ad-hoc-override` DROPPED — single-occurrence edits go through occurrence-row materialization per ADR 0019, not new fragment.
- **Period taxonomy:** M1 = `weekly` (covers daily, every-Tue, multi-slot) + `single` (one-off scheduled event). M2 = `range-recurring` w/ bounded validity, `multi-day` (courses), `open-ended` (ongoing).
- **Schedule shape per source:** universal `[{day, time}]` array. Per-source sub-shapes deferred until M2 source values land.
- **UI affordances per source:** moot at M1 (only `custom`). Revisit when M2 sources land.
- **NS-2 earn-complexity:** answered implicitly — array shape committed; trivial daily = `[{rule}]`; earns keep on multi-rule cases (vitamin doses, doctor protocols, list-inheritance).
- **Calendar-clutter render overlap:** separate brainstorm-queue entry, render-layer concern. No-op in this thread.

**Forward-plan to M1-S6.5:** materialization handler architecture (queue location, idempotency check mechanism) — handler design carve-out at dispatch.

**dec-0018 follow-up:** notification trigger needs `target_rule_id` alongside `target_occurrence_id` reframe — bundled into deferred M1-S8 amendment.

**Docs touched 2026-05-16:**
- `docs/decisions/0019-occurrence-as-item.md` — Amendment 2026-05-16 added; 6 new key_locks.
- `docs/decisions/0014-item-property-storage-architecture.md` — Amendment 2026-05-16 added; new key_lock.
- `docs/data-model.md` — items.original_slot note + Note + property_defs `pd-recurrence` blurb.
- `docs/sessions/M1-S6.5-prep.md` — forward-plan entry; mig 005 UNIQUE drop; mig 008 array validation; DAO materialization-trigger w/ rule_id.
- `docs/brainstorm-queue.md` — entry status flip `untouched` → `promoted-to-decision`.

---

## State

Spun from drift-audit walk #7 (`brainstorm-queue.md:142` "Schedule fragment grammar — pd-recurrence as fragment array"). Brainstorm reframes `pd-recurrence` storage from "single rule with growing grammar" to "array of schedule fragments, each tagged with source / period / schedule shape / validity window." Aggregation in `effectiveOccurrences`. **Data-model shape locked 2026-05-16 — see Locked section above.**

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
