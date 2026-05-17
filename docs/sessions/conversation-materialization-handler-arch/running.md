# Conversation: materialization-handler-arch

Started: 2026-05-17
Last resumed: 2026-05-17
Parent: ../conversation-data-model-rebuild/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Side-quest spin-off from `data-model-rebuild` (wrapping permanent post-amendment commit `17d4995`).** ~~Open: resolve materialization handler architecture decision.~~ **RESOLVED 2026-05-17 → dec-0023 (1B+2A: global queue + event-log scan).** Side-quest ready to wrap. Carve-out from S6.7 sprint scope per original split spec §"Open carve-outs at sprint dispatch" + `M1-S6.7-prep.md` ## Open decisions block — both edited to cite dec-0023.

**Bounded decision: 2 axes × 2 options = 4 combos. Walk via `/pm-decision-explore`. Output: new ADR (next-numbered, likely `dec-0023`) lockable for `/pm-sprint-start M1-S6.7`.**

**Axis 1 — Queue scope:**
- Option 1A: **per-origin queue** (one queue per `origin_id`)
- Option 1B: **global queue** (single sequential queue across all origins)

**Axis 2 — Idempotency check mechanism:**
- Option 2A: **event-log scan** — query `action_logs WHERE event_type='lifecycle' AND payload->>'mode'='materialize_occurrence' AND payload->>'rule_id'=? AND payload->>'original_slot'=?` before insert
- Option 2B: **in-memory map** — `Map<key=${origin_id}:${rule_id}:${slot}, value=item_id>` populated at boot from `action_logs` replay

### Slim load list (next chat — DO NOT load full parent thread)

Parent thread is ~130k+ tokens (full ReworkNotes 19-gap audit + S6.7-S6.9 amendment + People primitive walk). Load ONLY:

1. **Entry point:** `docs/sessions/M1-S6.7-prep.md` ## Open decisions block — names this decision + 3 adjacent (dec-0016/0018 amendments, 008 split)
2. **Lineage context:** `docs/decisions/0016-item-lineage-architecture.md` key_locks frontmatter — lineage cols (cloned_from_id, origin_id, kind enum), 3 clone modes (use-template / duplicate / materialize_occurrence), `templates` side table (migration 010)
3. **Fragment grammar (load-bearing):** `docs/decisions/0019-occurrence-as-item.md` key_locks — `pd-recurrence` json_array shape, `payload.rule_id` per fragment, race-safety drop of UNIQUE index on `(origin_id, original_slot)` (handler is sole guard post-drop)
4. **Original carve-out source:** `docs/sessions/M1-S6.5-prep.md` lines 109-114 — materialization trigger semantics + R′ regen + handler architecture carve-out note
5. **Sprint context:** `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` §S6.7 row + §Amendments 2026-05-17 §S6.7 amendment (handler must also support cascade-on-delete + cascade-at-write APIs)
6. **Predecessor sprint integration:** `docs/superpowers/plans/2026-05-16-m1-s6-6-action-logs-rewrite.md` §`writePath.recordAction` signature (Task 7) — handler integrates here; `field_set` rows + `occurrence_id` minting already shipped (commit `a974912`)
7. **Sandbox refs:** `sqlite-smoke/migrations/` + `sqlite-smoke/queries/` — port references if needed
8. **Standard:** `CLAUDE.md` (esp. CR8 dogfood-first + CR9 test infra escalation, already overridden), `docs/NORTHSTAR.md` (NS-4 state-from-events; NS-5 constraints-in-code)

### Decision shape preview (for `/pm-decision-explore`)

**Key tradeoffs to walk:**

- **1A vs 1B (queue scope):** per-origin localizes contention but multiplies state (N queues to manage); global is single-state simple but serializes unrelated origins. Local-first single-user (M1) likely doesn't see contention at scale; M2+ cloud could.
- **2A vs 2B (idempotency):** event-log scan is durable + survives restart w/o state load, but adds query per write (perf hit on hot path); in-memory map is fast but requires boot-replay (cold start cost; bug class = drift between map and log).
- **Combo interactions:** 1B+2B (global+in-memory) is simplest in code but couples failure modes; 1A+2A (per-origin+event-log) is most-decoupled but most-LOC. 1A+2B and 1B+2A are middle-grounds.
- **NS-5 (constraints-in-code) tension:** event-log scan = constraint enforced via app query (NS-5 win); in-memory map = constraint enforced via memory state + replay correctness (NS-5 weaker).
- **Test surface:** 2A needs SQL-level test fixtures; 2B needs Map-state assertions + boot-replay test.

### Out of scope (do NOT re-litigate)

- ReworkNotes 19-gap reconciliation — resolved in parent `data-model-rebuild` thread (committed `17d4995`)
- People primitive (S6.9 add) — unrelated to materialization handler
- `dec-0016` amendment (cascade invariants), `dec-0018` amendment (`target_occurrence_id` reframe), migration 008 split — separate `/pm-decision-explore` walks if needed; not this side-quest

### Suggested startup prompt (next chat)

> Resume `materialization-handler-arch` side-quest. Read this running.md ## State block + Slim load list. Invoke `/pm-decision-explore` for materialization handler architecture (2 axes, 4 combos). Output: new ADR `dec-0023` (or next-numbered) — written + committed + lockable for `/pm-sprint-start M1-S6.7`. After ADR lands, wrap this side-quest temp (perm only if certain no follow-on needed).

---

## Parked

_(none)_

---

## Drafts

_(none — option-comparison matrix lands here during `/pm-decision-explore` walk)_

---

## Working artifact

**ADR LANDED 2026-05-17 → [docs/decisions/0023-materialization-handler-arch.md](../../decisions/0023-materialization-handler-arch.md).** Decision = combo **1B+2A** (global Promise-chain queue + stateless event-log idempotency scan keyed `(origin_id, rule_id, original_slot)`). Status `accepted`, sprint `M1-S6.7`, revisit `post-M1-S6.7`. NS-2 + NS-4 + NS-5 all favored stateless scan over cached map. Side-quest objective complete — ready to wrap.

---

## Held

_(none)_
