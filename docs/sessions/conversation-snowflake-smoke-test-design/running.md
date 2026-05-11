# Conversation: snowflake-smoke-test-design

> **Writers:** `/pm-conversation-start` opens this; running edits via direct write to `## State` and `## Drafts`. Skills `/pm-conversation-wrap` (close) and `/pm-conversation-resume` (reopen) read the header. Don't hand-create the handoff file — the wrap skill writes it.

Started: 2026-05-08 (retro-opened during wrap)
Last resumed: 2026-05-09
Side-quest of: none (parent thread inactive — friday-logoff-deepdive temp-wrapped earlier)

---

## State

Brainstorm thread that walked the post-S6.5 data model into a Snowflake smoke-test sandbox design. Reshaped dec-0014 mid-walk (B′ + write-path invariant + event_type vocab + T2 lineage orthogonality) and reversed Friday T1 lock (checklist behavior → checklist as system property_def). Produced a design spec + 18-task implementation plan.

**Resume session 2026-05-08 progress:** Drafted three use-case input files (`snowflake/use-cases/migraine.md`, `amoxicillin.md`, `weekend-tracker.md`) at user request. Iterated each against user feedback through v2.x. All three carry `DRAFT — review before agent dispatch` notice at top — user strips when ready. Also confirmed plan needs no adjustments — use-case-specific schema shapes (recurs_with_parent flag, ghost-row spine, abandoned-reason, lifecycle:cycle_skipped) surface as agent-side schema bends per spec §Iteration loop. Plan Task 18 already validates harness end-to-end before agent dispatch.

**Locked during this session (carry forward):**
- **Antibiotic ghost-row spawn (smoke-test scope, will inform S6.5).** Each scheduled dose slot = ghost row pointing to course instance, inherits properties until overridden. Materializes on log/edit. Implementation choice (denorm projection / recursive CTE / pre-inserted ghost rows) deferred to agent run. Default alert thresholds: 30 min late + 1 hr early-prevention.
- **Template field propagation policy (lean-locked).** Most fields propagate to all descendants including past instances (1-hop fallback through `origin_id` per T2). User cannot think of a clear case where this should NOT propagate.
- **Sub-list shape for nested recurring lists (lean-locked).** Sub-list = list-typed CHILD item w/ `recurs_with_parent`=TRUE flag, schedule inherited from parent — NOT a separate `is_template`=TRUE item. Co-materializes with parent each cycle.
- **Skipped cycle stats policy (locked).** `lifecycle:cycle_skipped` events excluded from completion-rate stats (numerator AND denominator). "Did not do" = miss in denominator. Skipped cycles surface in calendar / per-recurrence views.

**Resume session 2026-05-09 — SQLite smoke test executed; brainstorm in progress.** Snow CLI blocker → SQLite pivot. 13 SQL files mechanically translated. Harness validated end-to-end (`sqlite-smoke-harness-v1` tag). 3 parallel agents (migraine, amoxicillin, weekend-tracker) ran 48 scenarios: 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned. Coordinator produced `sqlite-smoke/runs/_compare-phase.md` (277 lines). Brainstorm walking top 5 items.

**Locked during this brainstorm (carry forward to dec-0014 update):**
- **Per-event vs per-item value semantics (Shape E from compare-phase) — LOCKED.** Drop `event_type='tap'`. Drop `item_event_properties` cache. Rework `action_logs` schema:
  - Add typed value columns: `property_def_id TEXT NOT NULL, value_text, value_num, value_date, value_json`.
  - Add `occurrence_id TEXT` (uuid minted at DAO write; shared across rows of one user action).
  - Add `created_at TEXT` (separate from `actioned_at`; backfill detection).
  - Drop nested JSON for field_set values; payload stays only for `lifecycle` / `status_change` (irregular shapes).
  - `event_type` vocab becomes `{field_set, lifecycle, status_change}`.
  - System property `pd-tap` (per_event, value_num=1) auto-emitted on every user occurrence-action; serves as bare-tap row when no other fields and as occurrence anchor when other fields present.
  - Cache: events ARE the read path; index `(item_id, property_def_id, actioned_at)` and `(occurrence_id, property_def_id)`. `item_properties` cache may stay for true per_item static values (TBD pass).
  - Counts symmetric: `COUNT(DISTINCT occurrence_id)` or `COUNT(*) WHERE property_def_id='pd-tap'`.
  - Reverses dec-0014 framing of `item_properties` as universal cache; `item_event_properties` proposed in compare-phase is dropped before being introduced.
  - Property_defs gain `cardinality TEXT ∈ {per_item, per_event}`.
- **Rebuild script Phase A coverage (compare-phase #2) — NON-DECISION.** dec-0014 write-path invariant holds structurally — every column flip across all 3 runs traceable to a logged event. Rebuild IS possible. Existing `rebuild_from_logs.sql` has handler-coverage gaps (`set_template`, `label_assigned`, `set_recurs_with_parent`); mechanical TODO, not a model question. Falls out of Shape-E rewrite anyway.
- **`action_logs.created_at` (compare-phase #3) — SUBSUMED by Shape E.** Already part of the Shape-E lock above (separate `actioned_at` vs `created_at`; backfill detection via diff).
- **`behavior_config` write-path invariant (compare-phase #4) — LOCKED (R′).** behavior_config column stays as read cache. Every changeable behavior key (recurrence, count_target, late_threshold, is_adhoc, tracked_properties, etc.) becomes a `pd-*` property_def with `cardinality=per_item`. Mutations write via `field_set` events (uniform with all other property writes). Past values reconstructible via timestamped event log query (`actioned_at <= asof ORDER BY actioned_at DESC LIMIT 1`). Derivation views become timestamp-aware where rules-over-time affect the answer (v_done, v_period_count, completion-rate stats split at any rule change). Amox `count_target → pd-count_target` promotion is the canonical precedent.
- **`recurs_with_parent` (compare-phase #5) — LOCKED (D).** Not a schema column on `items`. Becomes `pd-recurs_with_parent` (per_item, type=number 0/1). Consistent with R′. Hot-read materialization path uses `(item_id, property_def_id)` index. Re-promote to column only if query workload proves join cost matters.
- **Event-log volume — bounded; OK.** ~30 rows/day = ~11k/year for active user; ~2MB/year storage; SQLite-trivial. Heaviness signal to watch: high-frequency trackers (sensor/steps). Compaction strategy queued as future watch-item, not pre-built (CR2 + CR9).

Goal of the smoke test (per spec): iterate the post-S6.5 model in Snowflake with real user-story scenarios *before* committing to SQLite + mobile build. One DB per use case; parallel agents; compare phase brainstorm; canonical migrations port back to SQLite.

Children: schema-dbml-adoption (started 2026-05-10) — adopt DBML as canonical schema source-of-truth; replace Mermaid + CONTEXT.md SQL DDL.

## Drafts

_(none — all proposed edits landed in their canonical homes during the session: dec-0014, friday-logoff running doc + handoff, S6.5-prep, spec, plan, use-case template)_

## Parked

_(none — no gating items; resume condition is purely "user wrote a use-case file")_

## Held

_(empty)_

## Children

_(none)_

## Open questions / lean-locked notes

- countable behavior collapse — surfaces during agent runs or S6.5 walk; not blocking spec.
- Multi-kid amoxicillin handling (separate items vs sub-items vs property-distinguished) — flagged in template-spirit; agent surfaces during execution.
- Skip-a-weekend lifecycle event shape — deferred to weekend-tracker agent run.

## Notes

- This thread is the source brainstorm for spec `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` and plan `docs/superpowers/plans/2026-05-08-snowflake-smoke-test.md`.
- dec-0014 was reshaped 4x in this session (B′ refinement, generic event_type, T2 lineage orthogonality, write-path invariant, checklist-as-property_def). Status remains `open`; resolves at M1-S6.5.
