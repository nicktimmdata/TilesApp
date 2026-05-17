# Conversation handoff: materialization-handler-arch

Wrapped: 2026-05-17 (permanent)
Running doc: `docs/sessions/conversation-materialization-handler-arch/running.md`
Side-quest of: `data-model-rebuild` (parent wrapped permanent @ commit `17d4995`, 2026-05-17)

---

## What's done

- **dec-0023 written + accepted** — materialization handler architecture locked: combo **1B+2A** (global Promise-chain queue + stateless event-log idempotency scan keyed `(origin_id, rule_id, original_slot)`).
- Handler is sole race-safety guard (UNIQUE partial index already dropped per ADR 0019 amendment 2026-05-16, fragment grammar lock).
- NS-2 + NS-4 + NS-5 all favored stateless scan over cached map; per-origin parallel queues + in-memory map cache both foreclosed for M1 (revisit M2 cloud OR >100k action_logs latency).
- All 8 affected_files manifest entries landed + verified (see Pillar 3 below).
- Commits: `fabeb17` (ADR + 5-doc cascade), `5f511bb` (handoff + action_logs blurb completion).

## What's next

- S6.7 plan dispatch can scope handler file `src/db/materializationHandler.ts` w/o open architecture Q.
- Open specifics (queue impl shape, exact index syntax, fault-injection test specifics, materialization-cache side table opt-out, multi-process coordination) all live in dec-0023 frontmatter `open_specifics:` — resolve at code time, not architecture time.
- No follow-on side-quest. Resume only if S6.7 implementation surfaces something architecture-level the ADR didn't anticipate — in that case, name the surprise + walk a dec-0023 amendment via `/pm-decision-explore`.

## Files touched

- `docs/decisions/0023-materialization-handler-arch.md` — NEW (accepted)
- `docs/decisions/0019-occurrence-as-item.md` — handler-design key_lock cite + amendment out-of-scope strike
- `docs/sessions/M1-S6.7-prep.md` — Open decisions strike + Forward-plan note cite
- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — §S6.7 row Carve-out resolved + §Open carve-outs strike
- `docs/data-model.md` — items blurb handler-arch cite + action_logs blurb idempotency-scan dependency note
- `docs/sessions/conversation-materialization-handler-arch/running.md` — State block ✅ + Working artifact ADR landing

## Files to read first (next agent)

1. `docs/decisions/0023-materialization-handler-arch.md` — full ADR (frontmatter `key_locks` covers scope; `open_specifics` covers what's left)
2. `docs/decisions/0019-occurrence-as-item.md` — parent context (race-safety lock + fragment grammar amendment)
3. `docs/sessions/M1-S6.7-prep.md` — sprint-prep state (no open decision on handler arch)
4. `docs/sessions/conversation-materialization-handler-arch/running.md` — full thread state (slim load list, options-walk preview, working artifact)

## Key locked conventions / decisions

- Materialization handler = single global Promise-chain serializer (NOT per-origin).
- Idempotency check = event-log scan against `action_logs` (NOT in-memory map).
- Idempotency key = `(origin_id, rule_id, original_slot)`.
- Handler is sole race-safety guard (DB UNIQUE constraint dropped).
- Handler integrates with `writePath.recordAction` (shipped S6.6 commit `a974912`) via `materializeIfNeeded(origin_id, rule_id, slot) → Promise<item_id>`.
- `lifecycle:cloned` event w/ `payload.mode='materialize_occurrence' + payload.rule_id + payload.original_slot` is the durable record; atomic w/ child INSERT inside SQLite transaction inside queue critical section.
- Composite index requirement on `action_logs (event_type, payload→mode, payload→rule_id, payload→original_slot)`.
- Rebuild canary phase 2 (S6.7 scope) covers `lifecycle:cloned` mode `materialize_occurrence` replay.

## Out of scope (queued separate)

- Queue impl shape (Promise-chain vs Queue class) — dec-0023 `open_specifics`, lean Promise-chain at M1
- Exact index implementation (expression-index vs generated-col) — dec-0023 `open_specifics`, decide at code time
- Fault-injection test specifics — dec-0023 `open_specifics`, S6.7 test plan
- Materialization-cache side table opt-out — dec-0023 `open_specifics`, dogfood-gated
- Multi-process coordination — dec-0023 `open_specifics`, M2 worker/widget concern

## Affected-files verification (Pillar 3)

`dec-0023`:
- ✅ `docs/decisions/0019-occurrence-as-item.md` — key_lock line gained dec-0023 cite ("Handler architecture LOCKED per dec-0023..."); amendment §"Out of scope" struck + cited
- ✅ `docs/sessions/M1-S6.7-prep.md#open-decisions` — entry struck + dec-0023 cite landed
- ✅ `docs/sessions/M1-S6.7-prep.md#forward-plan-notes` — 2026-05-17 cite line added
- ✅ `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md#s67` — §S6.7 row Carve-out cell rewritten w/ RESOLVED + cite
- ✅ `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md#open-carve-outs` — first bullet struck + cite
- ✅ `docs/data-model.md` items blurb (line ~396) — handler-arch cite added inline after race-safety sentence
- ✅ `docs/data-model.md` action_logs blurb (line ~402) — idempotency-scan dependency + composite-index requirement note appended
- ✅ `docs/sessions/conversation-materialization-handler-arch/running.md` — ## State block RESOLVED stamp + ## Working artifact ADR landing

Totals: **8 landed / 0 missed / 0 partial.** Permanent-wrap gate PASSED.

## Drift flags surfaced

None. All canonical-doc impacts declared in ADR `affected_files:` manifest and verified landed. `docs/ui-map.md` not affected (handler is internal DAO; no UI). `docs/NORTHSTAR.md` not in tension (ADR aligns w/ NS-2, NS-4, NS-5). `docs/backlog.md` not touched (materialization-cache side table is dogfood-gated, not a queued M2 item).

## Parked items (permanent-wrap triage)

None. Running doc `## Parked` was empty at wrap time. No items to resolve/migrate/drop.

## Suggested startup prompt for new chat

> Materialization handler arch already resolved — see `docs/decisions/0023-materialization-handler-arch.md` (accepted 2026-05-17, combo 1B+2A: global queue + event-log scan). Do NOT re-litigate. If resuming for S6.7 implementation, route through `superpowers:writing-plans` against `docs/sessions/M1-S6.7-prep.md` ## Re-read at start of implementation chat sequence. If S6.7 code-phase surfaces architecture-level surprise, name the surprise specifically and walk a dec-0023 amendment via `/pm-decision-explore`.
