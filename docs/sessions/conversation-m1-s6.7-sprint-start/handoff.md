# Conversation handoff: m1-s6.7-sprint-start

Wrapped: 2026-05-17 (temp)
Running doc: _(not created — this was a `/pm-sprint-start` skill thread; sprint prep doc + plan file serve the artifact role)_

---

## What's done

- `/pm-sprint-start M1-S6.7` walked Steps 0–4.5; resolved 3 dispatch carve-outs from prep doc:
  - **C1 (dec-0016 cascade amendment)** — CONFIRMED, deferred to mid-sprint `/pm-decision-explore` (plan Task 14).
  - **C2 (dec-0018 target_occurrence_id amendment)** — CONFIRMED, deferred to mid-sprint (plan Task 14).
  - **C3 (migration filename)** — CONFIRMED `migration_008b_seed_pd_occurrence.sql` (sibling of S6.6's `008_seed_pd_regular.sql`).
- Surfaced + resolved plan-spawned scope expansion: **tap dispatcher** (full behavior-composition router at DAO layer). User pushed back on narrow "±10% window helper" framing — principle already locked in dec-0014 Amendment 2026-05-15 + dec-0017 lock #5; this sprint implements the principle. File: `src/db/tapDispatcher.ts`. Branches: `completable` (±10% backfill) > `per-log-fields` (range gate) > `countable` (+1 tally). Lives at DAO layer per NS-8 single write path (CONTEXT.md §2 NFC-as-integration-simulator).
- Wrote 16-task TDD bite-sized plan via `superpowers:writing-plans` at `docs/superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md`.

## What's next

- **Execute the plan in a fresh chat.** See "Suggested startup prompt" below. Plan declares `superpowers:subagent-driven-development` as required sub-skill. 16 tasks; high concurrency risk; TDD-friendly.
- Mid-sprint at code time: invoke `/pm-decision-explore` for the 3 small ADR amendments (Task 14): dec-0014 (dispatcher file cite), dec-0016 (cascade invariants), dec-0018 (target_item_id reframe).
- Sprint complete → `/pm-sprint-wrap` flips Current Status, generates test checklist (dogfood gap accepted through S6.10 per CR8 override).

## Files touched

- `docs/superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md` — NEW. 16-task plan.
- `docs/sessions/conversation-m1-s6.7-sprint-start/handoff.md` — NEW. This file.

(Prep doc `docs/sessions/M1-S6.7-prep.md` not edited — read-locked by `/pm-sprint-start` per skill rule; strikethrough of resolved Open decisions happens mid-sprint in plan Task 14 alongside ADR amendments.)

## Files to read first (next agent)

1. `docs/superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md` — the plan
2. `docs/sessions/M1-S6.7-prep.md` — sprint prep + locks inherited from S6.5/S6.6
3. `docs/decisions/0023-materialization-handler-arch.md` — LOCKED architecture (global Promise-chain queue + stateless event-log scan; idempotency key `(origin_id, rule_id, original_slot)`)
4. `CLAUDE.md` Critical Rules (esp. CR5 append-only migrations, CR8 dogfood gap override active through S6.10, CR9 better-sqlite3 escalation already done)
5. `CONTEXT.md` §3 (architecture) + §4 (schema post-S6.6)
6. `docs/NORTHSTAR.md` — NS-4 (state-from-events, drives rebuild canary phase 2), NS-5 (constraints-in-code, drives handler-as-sole-race-guard), NS-8 (single write path, drives dispatcher at DAO layer)
7. `src/db/writePath.ts` (S6.6 shipped) — handler integrates via `lifecycle_payload` branch already in place at lines 57-78
8. `src/db/__tests__/testDbHelper.ts` — `betterSqliteAsExpoApiAdapter` pattern; new test files copy import + cast

## Key locked conventions / decisions

- **Migration filename:** `migration_008b_seed_pd_occurrence.sql` (sibling pairing w/ S6.6's `008`; 011 free for materialize_occurrence idempotency index this sprint; people primitive bumps to 012 if conflict surfaces).
- **Migration numbering this sprint:** `008b`, `010`, `011`. (009 reserved for S6.9 lt-scope label_type.)
- **Tap dispatcher precedence:** `completable > per-log-fields > countable`. Item with multiple matching behaviors picks the first match in that order. `no_behavior_handler` rejection if none match. `item_not_found` rejection if item doesn't exist.
- **Tap dispatcher location:** DAO layer (`src/db/tapDispatcher.ts`), NOT UI. Dispatcher is pure — returns `TapDispatchResult`, never writes. Caller composes `RecordActionInput` + invokes `writePath.recordAction`.
- **±10% window:** for `completable + scheduled` items, applied to `interval_ms` (e.g. daily = 86_400_000 ms → ±43.2 min window). Inside window AND slot not already completed → backfill that slot; otherwise → next slot.
- **Per-log-fields range gate:** `range_start`/`range_end` in `behavior_config.scheduled` define the daily logging window. Outside range → `reject_reason: 'out_of_range'`. Inside → log on parent directly.
- **Countable:** never materializes, never slot-matches. Every tap = fresh tally event on parent.
- **Mid-sprint amendments routed through `/pm-decision-explore`:** dec-0014, dec-0016, dec-0018. Direct Edit foreclosed per workflow rule.
- **Cascade-on-delete invalid combo:** `past='keep' + stats='drop'` rejected (don't lose stats of items you kept).

## Out of scope (queued separate)

- UI for cascade delete/edit prompts → S6.10+ consumer (dispatcher exposes API; no caller this sprint)
- Notification consumers wiring `target_item_id` → S6.10+ (doc amendment only this sprint)
- Derivations consumer of `effectiveOccurrences` → S6.8 owns derivations registry
- `list` behavior seed → still blocked on brainstorm-queue "List behavior — full management surface"
- Multi-process coordination → M2 (single-process JS assumption locked)
- Per-origin queue parallelism → M2 maybe per dec-0023 open_specifics
- In-memory map cache for idempotency → M2 maybe per dec-0023 open_specifics
- Materialization-cache side table opt-out → M2 maybe

## Affected-files verification (Pillar 3)

No ADRs locked THIS thread. dec-0023 was locked in prior side-quest (`conversation-materialization-handler-arch`, commit `10ef42a`). The 3 mid-sprint amendments (dec-0014, dec-0016, dec-0018) are queued in plan Task 14 — `affected_files` audit deferred to /pm-decision-explore at code time.

Totals: `0 landed / 0 missed / 0 partial` (N/A — no manifests to verify).

## Drift flags surfaced

None. All downstream-doc impacts (data-model.md DBML refresh + 3 ADR amendments) are queued explicitly in plan Tasks 14–15. Not drift; planned.

## Suggested startup prompt for new chat

> Execute `docs/superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md` via `superpowers:subagent-driven-development`. Plan header declares the required sub-skill. 16 tasks; dispatch a fresh subagent per task with review checkpoints. If mid-sprint amendments need re-discussion, `/pm-conversation-resume m1-s6.7-sprint-start` reopens this thread.
