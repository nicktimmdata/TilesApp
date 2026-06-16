---
id: 0023
title: Materialization handler architecture — global queue + event-log idempotency scan
date: 2026-05-17
status: accepted
summary: "Materialization handler for occurrence-as-item uses a single global sequential queue (no per-origin parallelism) and stateless event-log scan for idempotency check (no in-memory map). Handler is sole race-safety guard since dec-0019 amendment 2026-05-16 dropped the UNIQUE partial index on (origin_id, original_slot). Idempotency key = (origin_id, rule_id, original_slot) per ADR 0019; two stacked rules firing same slot legitimately produce two child rows because rule_id differs. NS-5 (constraints-in-code) + NS-4 (state-from-events) + NS-2 (earn complexity) all favor stateless scan over cached map."
key_locks:
  - "Queue scope = global. Single Promise-chain serializer across ALL origins. Per-origin parallel queues FORECLOSED for M1 (single-user local-first, zero contention to localize)."
  - "Idempotency check = event-log scan. Before INSERT child row, query action_logs WHERE event_type='lifecycle' AND json_extract(payload,'$.mode')='materialize_occurrence' AND json_extract(payload,'$.rule_id')=? AND json_extract(payload,'$.original_slot')=? — if row exists, return that child's item_id; else proceed with materialize."
  - "Handler is stateless. NO in-memory Map<(origin_id, rule_id, slot), item_id>. NO cold-start replay path. NO map↔log drift bug class. Restart-immune by construction."
  - "Idempotency key shape = (origin_id, rule_id, original_slot). Matches ADR 0019 handler key spec. origin_id + rule_id together discriminate stacked rules at same slot (vitamin 7am dual-dose overlap lock 2026-05-12) — two stacked rules legitimately produce 2 child rows."
  - "Handler is sole race-safety guard. UNIQUE partial index on items(origin_id, original_slot) WHERE kind='occurrence' DROPPED per ADR 0019 amendment 2026-05-16. No DB-level constraint backstop. JS single-threaded event-loop + global queue = serialization primitive."
  - "Sequential processing per JS event-loop. Each materializeIfNeeded(origin_id, rule_id, slot) call awaits prior call's completion before scan→insert. Concurrent recordAction() callers see consistent state because all enqueue on the same chain."
  - "Index requirement on action_logs for O(log n) scan: composite index on (event_type, json_extract(payload, '$.mode'), json_extract(payload, '$.rule_id'), json_extract(payload, '$.original_slot')) via expression index OR generated-column-backed equivalent. Specific shape decided at code time per expo-sqlite capability."
  - "Handler file: src/db/materializationHandler.ts (new in S6.7 per foundation-split spec §S6.7 DAO row)."
  - "Handler integrates with writePath.recordAction (shipped S6.6 commit a974912). When recordAction targets a recurring parent that lacks an occurrence row for the slot, recordAction delegates to materializationHandler.materializeIfNeeded(origin_id, rule_id, slot) → returns child item_id → field_set rows write to child."
  - "lifecycle:cloned event with payload.mode='materialize_occurrence' + payload.rule_id + payload.original_slot is the durable record (per dec-0016 amendment 2026-05-14 + dec-0019 amendment 2026-05-16). Event write happens atomically with child INSERT inside the same SQLite transaction wrapped by the queue's critical section."
  - "Forecloses: per-origin queue parallelism (revisit at M2 cloud/multi-user if measured contention warrants); in-memory map cache (revisit only if log-scan latency degrades at >100k action_logs rows, far beyond M1 volume budget per dec-0014 ~11k/yr)."
open_specifics:
  - "Queue impl shape — simple Promise-chain serializer (let q=Promise.resolve(); enqueue=fn=>q=q.then(fn)) vs explicit Queue class with metrics hooks. Lean: Promise-chain at M1; class only if metrics needed at M2."
  - "Index implementation specifics — expression index on json_extract() vs generated columns (items.materialize_rule_id, items.materialize_original_slot stored generated). expo-sqlite version capability needs confirmation at code time. Generated-col path adds 2 cols but cheaper grep."
  - "Fault injection test surface — fake-timer-driven 2 concurrent recordAction() calls on same (origin_id, rule_id, slot) → assert single child row, single lifecycle:cloned event, deterministic item_id assignment. Specifics defer to S6.7 test plan."
  - "Materialization-cache side table opt-out — if scan latency profiles bad at scale, introduce cache table rebuilt from logs (NS-5-safe iff rebuild canary covers). Deferred unless dogfood shows hot-path latency."
  - "Cross-process coordination — handler assumes single JS process (Expo dev-client / device). Multi-process invalidates queue. M1 single-process; M2 worker/widget would need DB-level coordination. Document at M2."
affected_files:
  - "docs/decisions/0019-occurrence-as-item.md — cite dec-0023 in handler-design lock (replaces 'M1-S6.5 forward-plan' marker on materialization handler key_lock). Amendment via /pm-decision-explore."
  - "docs/sessions/M1-S6.7-prep.md — strike 'Materialization handler architecture' from ## Open decisions (resolved); add cite to dec-0023 in ## Forward-plan notes."
  - "docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md — §Per-sprint scope §S6.7 row 'Carve-out at dispatch' resolved; §Open carve-outs first bullet drop."
  - "docs/data-model.md — action_logs blurb gains note on idempotency-scan dependency (composite index requirement); new materializationHandler subsection under §DAO patterns OR §indexes section, brief."
  - "docs/sessions/conversation-materialization-handler-arch/running.md — Working artifact section gets ADR cite + side-quest wrap signal."
sprint: M1-S6.7
revisit_at: M2
north_stars: [2, 4, 5]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How the materialization handler (the app-layer code that turns the abstract "next occurrence of this recurring item" into a concrete `items` row when needed) guarantees exactly-once semantics under concurrent writes, and where that bookkeeping lives.

## Why now

ADR 0019 amendment 2026-05-16 dropped the `UNIQUE (origin_id, original_slot) WHERE kind='occurrence'` partial index because multi-rule stacking (vitamin 7am daily + Tue/Thu extra dose = two legitimate rules firing same slot) needs two child rows, not collision. The DB constraint is gone; the handler is now the sole guard. M1-S6.7 begins; the handler file (`src/db/materializationHandler.ts`) is the largest and highest-risk surface in the sprint. Architecture call shapes file structure, test strategy, ADR amendments downstream (dec-0019 handler-design lock needs cite; dec-0016 amendment cascades), and the materialization-cache deferral question. Foundation-split spec flagged this as the S6.7 carve-out at dispatch.

## Options considered

### 1A+2A — per-origin queue + event-log scan
- App: invisible. Per-origin `Map<origin_id, PromiseChain>` serializes within origin; cross-origin parallel. Each materialize scans `action_logs` for prior write.
- Data: handler holds Map of active queues. Per-write SQL query against indexed `action_logs`.
- North star fit: NS-5 strong (constraint via query); NS-2 weak (per-origin Map = speculative parallelism w/ zero M1 contention).
- Tradeoff: queue management code multiplies; cold-start = empty Map fills lazily.

### 1A+2B — per-origin queue + in-memory map
- App: invisible.
- Data: per-origin queue + `Map<(origin_id, rule_id, slot), item_id>` populated at boot via log replay.
- North star fit: NS-5 weak (state lives twice — log + map); NS-2 weak (both axes go heavy).
- Tradeoff: O(1) lookup but largest LOC + replay-on-boot cost + drift-bug-class.

### 1B+2A — global queue + event-log scan (LOCKED)
- App: invisible.
- Data: single Promise-chain serializer across all origins. Each materialize queries `action_logs` for prior `lifecycle:cloned` w/ matching key before INSERT.
- North star fit: NS-5 strong (single source of truth = log); NS-4 strong (handler reads from event log, doesn't cache); NS-2 strong (lowest LOC, no speculative parallelism).
- Tradeoff: cross-origin materializes serialize (zero impact at M1 single-user; revisit M2).

### 1B+2B — global queue + in-memory map
- App: invisible.
- Data: single queue + boot-replay-built Map.
- North star fit: NS-5 weak (cache duplicates log state); NS-2 mid.
- Tradeoff: O(1) lookup; carries map-drift bug class + cold-start path that 1B+2A avoids entirely.

## Decision

**1B+2A — global queue + event-log scan.** Single Promise-chain serializer; stateless idempotency check against `action_logs` keyed `(origin_id, rule_id, original_slot)`.

## Reasoning

NS-5 is load-bearing: idempotency enforced via query against the canonical log is a single-source-of-truth constraint; an in-memory map makes the constraint live in two places, which is the exact NS-5 anti-pattern (and the same trap CR4 + the rebuild canary exist to prevent). NS-2 confirms: per-origin parallel queues solve a contention problem M1 does not have (single user, single device, sub-second tap-to-log) — speculative complexity by definition. NS-4 alignment: the handler reads state from the log rather than caching it; the rebuild canary continues to cover materialization correctness because `lifecycle:cloned` events are the durable record of every materialized child. Operational: stateless = restart-immune, no cold-start replay path, no drift-bug-class to test for. Cost is +1 indexed query per materialize on hot path; M1 volume is ~3.6k materializes/yr (well inside SQLite trivial), and a composite index on `action_logs (event_type, payload→mode, payload→rule_id, payload→original_slot)` keeps scan O(log n).

## Consequences

**Commits to:**
- Single global Promise-chain serializer in `src/db/materializationHandler.ts`. Exported API: `materializeIfNeeded(origin_id, rule_id, slot) → Promise<item_id>`.
- Per-call critical section: scan `action_logs` → if hit, return existing child item_id; else INSERT child + write `lifecycle:cloned` event (atomic SQLite transaction) → return new item_id.
- Composite index on `action_logs` covering the idempotency-scan predicate (specific shape decided at code time per expo-sqlite capability — expression index on `json_extract` vs generated-column-backed).
- Integration with `writePath.recordAction` (shipped S6.6 commit `a974912`): when target item is a recurring parent w/o an occurrence row for the slot, `recordAction` awaits `materializeIfNeeded` and writes subsequent `field_set` rows against the returned child id.
- Rebuild canary phase 2 (S6.7 per foundation-split spec) covers `lifecycle:cloned` mode `materialize_occurrence` replay end-to-end: drop cache → replay → diff zero.

**Forecloses:**
- Per-origin queue parallelism (revisit only if M2 cloud/multi-user surfaces measured contention).
- In-memory map of `(origin_id, rule_id, slot) → item_id` (revisit only if log-scan latency degrades at >100k `action_logs` rows; M1 budget ~11k/yr per dec-0014).
- DB-level UNIQUE constraint as backstop (dropped per ADR 0019 amendment 2026-05-16; handler is sole guard — confirmed not re-introduced).

**Leaves open:** see `open_specifics` frontmatter — queue impl shape, exact index syntax, fault-injection test specifics, materialization-cache side table deferral, multi-process coordination at M2.

## Notes

- Source conversation: `docs/sessions/conversation-materialization-handler-arch/running.md` (side-quest spun 2026-05-17 from `conversation-data-model-rebuild`; parent wrapped permanent commit `17d4995`).
- Related ADRs: dec-0019 (occurrence-as-item — race-safety moved app-level, this ADR is the app-level resolution); dec-0016 (lineage architecture — handler writes `lifecycle:cloned` per its mode enum); dec-0014 (storage path — uniform `field_set` writes flow through handler when targeting occurrence child).
- Sprint: M1-S6.7 plan dispatch reads this ADR to scope handler file structure + test surface.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
