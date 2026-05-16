# Conversation handoff: schedule-fragment-grammar

Wrapped: 2026-05-16 (permanent)
Running doc: `docs/sessions/conversation-schedule-fragment-grammar/running.md`
Side-quest of: `conversation-brainstorm-status-drift-audit` (walk #7)

---

## What's done

- Six data-model shape locks landed via ADR 0019 Amendment 2026-05-16 + dec-0014 Amendment 2026-05-16:
  1. `pd-recurrence` shape `Rule` → `Rule[]` (array of rule fragments).
  2. Rule identity: stable uuid `id` per fragment inside `value_json` (precedent: dec-0014 checklist bullet ids).
  3. Event payload: `field_set` whole-array replace; optional `payload.source_details.rule_id` provenance. New `lifecycle:rule_*` vocab REJECTED.
  4. UNIQUE partial index `(origin_id, original_slot) WHERE kind='occurrence'` DROPPED. Race-safety moves to app-level materialization handler keyed by `(origin_id, rule_id, slot)`. NO `original_rule_id` column on items.
  5. `lifecycle:cloned.payload.mode='materialize_occurrence'` carries `rule_id` alongside `original_slot`.
  6. Multi-rule overlap allowed w/ UI warn; stats roll up to origin (no per-rule reporting).
- Migration 008 `pd-recurrence` validation reshapes to `array<RuleObj>` (bracket-char cost pre-launch).
- `effectiveOccurrences` derivation extends: union-of-rules loop, allow duplicates per overlap lock. Perf ~linear, M1-acceptable.
- 3 parallel decision agents ran (B1+B2 / B3 / B5+B6). PM reframe of B3 collapsed it (race-safety → app-level handler, not DB UNIQUE).
- Vocab defaults applied for the 6 open Qs in running.md State (source enum / period / schedule-shape / UI affordances / NS-2 / calendar-clutter) — see Locked block in running doc.
- Brainstorm-queue entry status flipped `untouched` → `promoted-to-decision`.

## What's next

**Not in this thread anymore — explicitly deferred:**

1. **Materialization handler architecture** — queue location per-origin vs global, idempotency check via event log scan vs in-memory map. **M1-S6.5 forward-plan carve-out** (logged in `M1-S6.5-prep.md`). Pick at sprint dispatch.
2. **dec-0018 amendment** — notification trigger needs `target_rule_id` alongside existing deferred `target_occurrence_id` reframe. Bundle into M1-S8 dispatch when dec-0018 flips accepted.
3. **M2 source enum values** — `template` / `module-install` / `interruption` / `item-pick` land when those features ship.
4. **M2 period taxonomy values** — `range-recurring` w/ bounds, `multi-day`, `open-ended` when courses / vacations / ongoing-tracking surface.
5. **Calendar-clutter render dedupe** — separate brainstorm-queue entry, adjacent thread.
6. **`affected_files` manifest backfill** — ADR 0019 + dec-0014 missing manifests (Pillar 1 violation, not specific to this thread). Backlog cleanup item.

## Files touched

- `docs/decisions/0019-occurrence-as-item.md` — frontmatter summary + 6 new key_locks; Amendment 2026-05-16 section.
- `docs/decisions/0014-item-property-storage-architecture.md` — frontmatter summary + 1 new key_lock; Amendment 2026-05-16 section.
- `docs/data-model.md` — items.original_slot note (UNIQUE strike); items Note (UNIQUE strike); property_defs `pd-recurrence` blurb (array shape).
- `docs/sessions/M1-S6.5-prep.md` — Forward-plan note 2026-05-16; mig 005 UNIQUE strike; mig 008 `pd-recurrence` validation reshape; DAO materialization-trigger w/ rule_id + handler architecture forward-plan.
- `docs/brainstorm-queue.md` — "Schedule fragment grammar" entry: status flip, locked sub-decisions update, data-model locks block, brainstorm prompts strike-throughs.
- `docs/sessions/conversation-schedule-fragment-grammar/running.md` — Locked block (6 locks + Q5/Q6 + vocab defaults + forward-plan + dec-0018 follow-up + docs touched).
- `docs/sessions/conversation-schedule-fragment-grammar/handoff.md` — this file.

## Files to read first (next agent / next chat)

1. **This handoff** — terse re-entry.
2. **`docs/decisions/0019-occurrence-as-item.md` §Amendment 2026-05-16** — full reasoning + 6 locks.
3. **`docs/decisions/0014-item-property-storage-architecture.md` §Amendment 2026-05-16** — `pd-recurrence` shape + payload conventions.
4. **`docs/sessions/M1-S6.5-prep.md`** — mig 005 + mig 008 + DAO materialization-trigger updates; handler architecture forward-plan.
5. **`docs/sessions/conversation-schedule-fragment-grammar/running.md`** — full conversation state.

## Key locked conventions / decisions

- **`pd-recurrence` is an array.** One origin item can stack multiple recurrence rules. Trivial daily = `[{rule}]`. Empty allowed.
- **Each rule fragment carries stable uuid `id`** inside `value_json`. Same precedent as checklist bullet ids (dec-0014).
- **Mutations via `field_set` whole-array replace.** No per-rule event vocab. Optional `payload.source_details.rule_id` for audit grain.
- **Race-safety is an app-level concern**, not a DB constraint. Materialization handler keys on `(origin_id, rule_id, slot)`, processes sequentially per JS event-loop. UNIQUE partial index on items dropped.
- **`lifecycle:cloned` materialize_occurrence payload carries `rule_id`** alongside `original_slot`.
- **Multi-rule overlap at same slot allowed.** UI warn. Stats roll up to origin.
- **Source enum M1 = `custom` only.** `ad-hoc-override` dropped (handled by occurrence-row edits per ADR 0019). Rest deferred to M2.
- **Period M1 = `weekly` + `single`.** Rest deferred to M2.

## Out of scope (queued separate)

- Materialization handler architecture — M1-S6.5 forward-plan.
- dec-0018 `target_rule_id` amendment — M1-S8 dispatch.
- M2 source enum + period taxonomy expansions — feature-driven apply.
- Calendar-clutter render dedupe — separate brainstorm-queue entry.
- `affected_files` manifest backfill on ADR 0019 + dec-0014 — backlog cleanup.

## Affected-files verification (Pillar 3)

`dec-0014` (Amendment 2026-05-16):
- ⚠️ manifest missing — Pillar 1 violation. Backfill is a separate cleanup item; not specific to this thread's deliverables. Edits landed in `docs/data-model.md` + `M1-S6.5-prep.md` via direct edit (consistent w/ prior amendment pattern on 0014).

`dec-0019` (Amendment 2026-05-16):
- ⚠️ manifest missing — Pillar 1 violation. Same disposition as 0014.

Totals: `0 landed / 0 missed / 2 partial (manifest missing)`. Permanent wrap proceeds — manifest-missing is pre-existing Pillar 1 drift not introduced by this thread.

## Drift flags surfaced

- `docs/decisions/0019-occurrence-as-item.md` — no `affected_files` frontmatter (Pillar 1 violation; pre-existing).
- `docs/decisions/0014-item-property-storage-architecture.md` — no `affected_files` frontmatter (Pillar 1 violation; pre-existing).
- `docs/ui-map.md` — no edit needed at this thread's scope; M2 source-enum UI affordances will require ui-map.md sweep when those values land.
- `docs/decisions/0013-derivations-registry.md` — `effectiveOccurrences` already designed for replay + extends w/ child-overlay per ADR 0019; multi-rule union noted in running.md but no separate dec-0013 amendment written. Consider light amendment if/when handler design surfaces per-rule derivation read patterns.

## Suggested startup prompt for new chat

> Conversation `schedule-fragment-grammar` is PERMANENTLY WRAPPED as of 2026-05-16. Six data-model locks landed (`pd-recurrence` shape `Rule` → `Rule[]`, race-safety to app-level handler, UNIQUE partial index dropped, materialize payload carries `rule_id`, multi-rule overlap allowed, stats roll up to origin). Architecture is locked — do NOT re-open. Open follow-ups: materialization handler design (M1-S6.5 forward-plan, see `M1-S6.5-prep.md`), dec-0018 `target_rule_id` (M1-S8 amendment), M2 source/period vocab expansions when features land. For ADR context: `docs/decisions/0019-occurrence-as-item.md` §Amendment 2026-05-16 + `docs/decisions/0014-item-property-storage-architecture.md` §Amendment 2026-05-16.
