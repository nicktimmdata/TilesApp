# M1 Foundation Soundness Audit — Findings

**Date:** 2026-05-31
**Scope:** the data-model / event-sourcing / DAO foundation. NOT the UI layer, not notifications (unbuilt), not an exhaustive every-DAO state-mutation sweep (see §6 Scope honesty).
**Method:** read the ~25 files where the foundation actually lives; trace 7 load-bearing invariants to real code with `file:line` evidence.

---

## 1. Verdict

**The foundation is engineering-sound and notably disciplined.** This is textbook event-sourcing: a single canonical write path that appends immutable events and projects them into denormalized caches, atomic multi-DAO transactions, ~400 tests on the critical logic, and a materialization handler that survived a 10-call race-storm test. The developer who built the S6.x backend did real, careful work.

**The quality collapse you fired over is real but concentrated in two places the data model is not:**
1. The **UI layer** — 1,000-line `CreateItem`/`EditItem` screens, the bottom-sheet/keyboard mess.
2. A **process habit** — declaring work "done" without phone-verifying it (S7.8 shipped as *"impl complete, smoke owed"*).

**The genuine risk before M1 is not correctness — it's strategy.** A large amount of sophisticated architecture was built *ahead of* the week of dogfooding that's supposed to validate whether it's needed (see §5). That's the inverse of the project's own "dogfood-first / earn-complexity" North Star, and it's concentrated in the most expensive-to-unwind place.

---

## 2. Invariant scorecard

| # | Invariant | Verdict | Note |
|---|-----------|---------|------|
| 1 | State derived, never mutated | **PASS** w/ 1 crack | Append-then-project is clean; one class of keys escapes it (Crack A) |
| 2 | Caches rebuildable from the log | **PARTIAL** | True for projected pds; **false** for dispatcher scheduling keys (Crack A) |
| 3 | Occurrences-as-items holds | **PASS** (correct) | Race-safe, idempotent. Correctness fine; *strategy* flagged §5 |
| 4 | Migrations append-only | **PASS** w/ 1 crack | All append-only; `mig_018` not replay-safe (Crack B) |
| 5 | Constraints in code | **PASS** | Cycle-check is a clean pure BFS, injected deps, testable |
| 6 | Behaviors coherent post-reshape | **PASS** | No zombie `recurring_habit`/`loggable` refs in live code |
| 7 | Docs match code | **PASS** w/ minor drift | One stale example (Crack D) |

---

## 3. Cracks (ranked)

### 🔴 Crack A — Scheduling keys aren't rebuildable from the log (inv-001 violation)

> **CORRECTED + deferred (2026-05-31, same session).** Investigation found the root cause is bigger than the "regen wipes the keys" analysis below: in production the operational keys (`interval_ms`/`rule_id`/`slots`) are **never seeded at all** — `CreateItem.tsx:234` writes `pd-recurrence` (the RuleObj); `regenBehaviorConfig` projects only `scheduled.recurrence`. So `dispatchTap`'s `isRecurring` gate is always false and **the materialization subsystem is unreachable in production** (the green dispatcher/materialization tests hand-seed the keys). The analysis below still holds *if* the keys are ever seeded; the recommended fix (derive from `scheduled.recurrence`) closes both. Owner already knew recurrence wasn't firing — deferred consciously → KNOWN-GAP marker in `tapDispatcher.ts` + Build-when ticket in `backlog.md`. Fix NOT applied this session.

**What.** The event-sourcing chain is `action_logs` (truth) → `item_properties` (cache) → `behavior_config` (cache, via `regenBehaviorConfig`). `regenBehaviorConfig` rebuilds `behavior_config` *entirely* from `item_properties`, mapping only the keys in `PD_TO_BEHAVIOR_KEY`.

But the keys the tap-dispatcher actually reads to drive materialization —
`behavior_config.scheduled.interval_ms`, `.rule_id`, `.slots`, `.range_start`, `.range_end`
(`src/db/tapDispatcher.ts:77-87`, `:226-228`) — are **not** in `PD_TO_BEHAVIOR_KEY` (`src/db/behaviorConfigCache.ts:22-45`). They're direct-seeded into `behavior_config` at create/save time and never written as `field_set` events.

**Consequence.** `regenBehaviorConfig` rebuilds `behavior_config` from properties and **silently drops** `interval_ms`/`rule_id`/`slots`. Two real triggers fire regen on a scheduled item:
- `itemsDao.updateItem` / `editAncestor` when `behaviors[]` changes (`itemsDao.ts:204-206`, `:491-494`)
- `writePath.recordAction` when a *projecting* pd is written (`writePath.ts:139-141`)

So: **edit a recurring routine's behaviors → its scheduling keys get wiped → tap-to-log materialization stops working for that item**, silently. This is precisely the inv-001 violation pattern: "state that exists only on the row, not in logs." `behavior_config` is domain state on `items` — explicitly **under** inv-001 (no carve-out; the carve-out is only `objects`/`object_settings`).

**Blast radius.** Narrow trigger (requires a behaviors-edit or projecting-pd write), but silent failure on the app's core mechanic (tap-to-log). High-confusion-to-debug.

**Fix options** (pick at remediation):
1. Seed `interval_ms`/`rule_id`/`slots` as real `pd-*` properties + add to `PD_TO_BEHAVIOR_KEY` so regen reproduces them (closes inv-001 honestly). `rule_id`/`slots` derive from the already-event-sourced `pd-recurrence` RuleObj — so the cleaner fix is to make regen *recompute* them from `pd-recurrence` rather than store them.
2. Give `regenBehaviorConfig` a merge-not-replace semantics that preserves non-projected keys. (Cheaper, but leaves the keys non-rebuildable — band-aid on a band-aid.)

Recommend option 1 (recompute from `pd-recurrence`) — it's the only one that makes the inv-001 claim true.

---

### 🟠 Crack B — `migration_018` is not replay-safe (violates its own contract)

**What.** `mig_018` runs with `wrapInTransaction:false` (it toggles `PRAGMA foreign_keys` for a copy-and-swap, which can't happen inside a transaction). The runner documents the rule: such migrations **MUST be idempotent or replay-safe**, because there's a crash window between the SQL committing and the `_migrations` INSERT recording it (`src/db/migrate.ts:90-109`).

`mig_018` is **not** replay-safe (`migrations/sqlite/migration_018_property_defs_ownership.sql`): on replay it re-runs `CREATE TABLE property_defs_new` → `INSERT SELECT` (now copying the already-seeded `pd-intent`/`pd-tracker_cadences`) → swap → then `INSERT ... 'pd-intent' ...` again → **UNIQUE(name, parent_item_id) collision** → migration throws forever → app won't boot.

**Blast radius.** Probability is low (process death in the ~1ms commit window on a single-user device). Impact is total (boot failure). On a dogfood device it's recoverable by wiping local DB — but it's a real latent flaw, and it's the one migration that already has a 2-commit history.

**Fix.** Make the `.sql` replay-safe: guard the seed INSERTs with `INSERT OR IGNORE` / `WHERE NOT EXISTS`, and/or early-exit if `property_defs` already has the post-migration shape (e.g. check for the `parent_item_id` column before swapping). Low effort.

---

### 🟡 Crack C — Occurrence clones may pollute item lists

**What.** Materializing a recurring-completable tap creates a new `items` row with `kind='occurrence'` (`itemsDao.clone` → `materializationHandler.materializeIfNeeded`). `itemsDao.listItems` (`itemsDao.ts:138-163`) filters `user_id` + `is_archived` + optional `exclude_done`, but **never `kind`**. A grep of `src/screens` + `src/components` found **no** `kind='occurrence'` filter anywhere in the view layer.

**Consequence (unverified).** If any list surface feeds from `listItems`, materialized slot-clones surface as top-level items as the user taps recurring routines. The schema even ships `idx_items_kind` described as the "dashboard hot read" — implying the dashboard was *meant* to filter on kind, but the filter isn't in `listItems`.

**Status.** Needs one verification: trace the actual Landing/"Today" tile query (it may route through `derivations/effectiveOccurrences` rather than `listItems`). If it uses `listItems`, this is a confirmed bug. If not, it's a latent trap for the next surface that calls `listItems`.

**Fix.** Add an `exclude_occurrences?: boolean` (default true for user-facing lists) to `listItems`, or filter `kind='regular'` at the dashboard query.

---

### ⚪ Crack D — Rebuildability claimed wider than it's proven; one doc drift

- **Goals:** event-sourced correctly (`goalsDao` emits `goal_created/updated/archived` lifecycle events + mutates the table as a cache, both in one txn — `goalsDao.ts:142-168`). **CORRECTED 2026-05-31:** rebuildability IS test-proven — `rebuildCanary.test.ts:529` "phase 3.5 — goal_* lifecycle replay reconstructs goals cache" wipes the `goals` table and replays the lifecycle events, asserting an identical rebuild. No gap; my initial "post-dates the canary" guess was wrong.
- **Doc drift:** `CONTEXT.md:206` filter_config example still uses the retired behavior key `recurring_habit`. Cosmetic, but it's the kind of drift that misleads the next reader. One-line fix.

---

## 4. What's genuinely good (so the picture is honest)

- **Single canonical write path** (`writePath.recordAction`) — every action funnels through one place; the one stray cache-writer (`upsertItemProperty`) is explicitly dead/grep-clean (`itemPropertiesDao.ts:69-73`).
- **Atomic multi-DAO orchestration** via the `skipTx` composability pattern — `clone` writes child row + lifecycle event + clone-count bump in one transaction (`itemsDao.ts:396-433`).
- **Materialization race-safety** via a global Promise-chain serializer + event-log idempotency scan — well-reasoned for single-user local-first (`materializationHandler.ts:18-116`).
- **Constraints in code** done right — `cycleCheck.wouldCreateCycle` is a pure BFS with injected `getParents`, unit-testable without a SQLite shim (`src/lib/cycleCheck.ts`).
- **Migrations** honestly documented, including the one dangerous non-atomic case (which is exactly why Crack B is findable — the code told on itself).
- **Behaviors reshape propagated cleanly** — dropped keys survive only in "we dropped these" comments + an assertion test.

---

## 5. The strategic finding: over-build vs dogfood-first

This is the most important thing in this report and the hardest to quantify.

**Observation.** The S6.5+ "foundation phase" ran **8 sub-sprints** (S6.5 → S6.12) that front-loaded:
- occurrences-as-items (lineage cols, materialization, dispatcher, cascade-delete/edit w/ forward/all/none × past/future × stats modes),
- a global typed-property registry (`property_defs`/`item_properties`, ownership cols, locked_to_parent, allowed_kinds/defaulted_active_kinds, system/scoped/shared sourcing),
- a derivations registry (11 derivations + catalog + perf-bench),
- UI-object storage (`objects`/`object_settings` + precedence resolver),
- a people primitive (6-role 2-axis enum, identity-only, barely used).

Much of that serves features that the milestone plan itself slots as **M2/M3** (views/filtering, widgets, multi-person, attachments). It was built **before** the Phase-1 goal — *"a working Android app you use for real for at least a week"* (`CONTEXT.md:32`) — has been met even once.

**The tension.** The project's own North Star says *"earn complexity"* and *"reality writes the M2 backlog, not planning"* (`milestone-plan.md:35`, `CONTEXT.md:315-328`). The build went the other way. The correctness of the code doesn't resolve this — **correct-but-unvalidated architecture is still a bet**, and this bet is concentrated in the items/occurrence/property core, which is the single most expensive thing to unwind if a week of real use says the model is wrong.

**The counter-weight (why this is a question, not a verdict).** Your own standing guidance — *don't artificially cut features that are just a parameter on an existing primitive; outclass the category leaders* — pushes against reflexive simplification. The occurrence model isn't speculative fluff; it's the **core differentiator** (per-occurrence state for recurring events). And **the model itself is locked** by dec-0019 (`tile = 1 occurrence`), so it's not casually litigable.

**So the live lever is not "cut the model." It's pace:**
- **Harden-more** — keep investing in foundation fidelity (close cracks, extend cascade/property machinery) before dogfooding.
- **Freeze-and-dogfood** — declare the foundation "good enough," fix only the cracks that bite real use (Crack A above all), stop adding architecture, and let a week of actual use tell you which of the built machinery was earned and which was premature.

This doesn't touch the dec-0019 lock; it's a question of when to stop building down and start using.

---

## 6. Scope honesty (what this audit did NOT cover)

- **Not an exhaustive every-DAO sweep.** I traced the canonical write path + the highest-risk DAOs. A complete "does any code mutate domain state without an event" sweep across all 19 DAOs is a fan-out job (a focused multi-agent workflow) — worth doing if you want inv-001 *certified*, not just spot-checked.
- **Derivation correctness sampled, not proven.** I confirmed the registry shape + read a couple; I did not re-verify all 11 derivations' math (they carry their own tests).
- **UI layer excluded by your chosen lens.** The `CreateItem`/`EditItem` mega-screens and bottom-sheet mess are real but out of scope for "is the foundation sound."
- **Crack C unverified** at the actual dashboard query (one trace owed).

---

## 7. Recommended next moves

1. **Decide the §5 strategic lever first** — harden-more vs freeze-and-dogfood. It frames everything else.
2. **Fix Crack A (🔴) regardless** — it's an inv-001 violation on the core mechanic and will bite during dogfooding. Recompute scheduling keys from the event-sourced `pd-recurrence`.
3. **Fix Crack B (🟠)** — cheap, removes a boot-failure trap.
4. **Verify + fix Crack C (🟡)** — one query trace.
5. **Optional: certify inv-001** via a focused workflow sweep across all DAOs (only if you want certainty, not spot-check).
6. **Extend the rebuild canary to goals** (Crack D) — makes the rebuildability claim true-by-test.
