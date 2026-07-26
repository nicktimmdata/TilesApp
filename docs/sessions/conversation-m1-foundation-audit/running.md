# Conversation: m1-foundation-audit

Started: 2026-05-31
Last resumed: 2026-07-26

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Thread:** systematic **foundation-soundness audit before M1 ship.** Opened after a UI quality regression — latest example S7.8 bottom-sheet rewrite committed as *"impl complete, smoke owed"* while the thread's own smoke verdict reads *"messy."* User chose review lens = **"is the foundation sound?"** (over ship-readiness / over-build / full-sweep) — reasoning: UX bugs are cheap, a wrong data model after a week of real logs is not.

**Done this session (retro-open):**
- Oriented: `CONTEXT.md`, `milestone-plan.md`, `types/index.ts`, 19 migration files, git log, src map (195 files / ~27.6k LOC / 27 ADRs / 20 migrations).
- Deep-read foundation core: `writePath`, `itemPropertiesDao`, `behaviorConfigCache`, `db`, `migrate`, `itemsDao`, `materializationHandler`, `tapDispatcher`, `goalsDao`, `cycleCheck`, `recurrenceBuild`, `derivations/index`, `migration_018`.
- Greps: zombie behavior keys (clean), `interval_ms` seed path, screen-layer `kind='occurrence'` filter (none found).
- Audited **7 load-bearing invariants.** Full verdicts + evidence → companion **[`findings.md`](./findings.md)**.

**Net verdict:** foundation is **engineering-sound and disciplined** (textbook event-sourcing, atomic txns, ~400 tests, race-storm-tested materialization). The quality issues are **UI-layer + a "declare-done-without-verifying" habit**, NOT the data model. The expensive-to-change part is the healthy part.

**Findings (ranked):**
- 🔴 **inv-001 violation — scheduling keys not rebuildable.** `behavior_config.scheduled.{interval_ms,rule_id,slots}` (read by `tapDispatcher`) are direct-seeded, never written as `field_set` events; `regenBehaviorConfig` can't reproduce them → a behaviors-edit silently wipes them → tap-to-log materialization breaks. Domain state on `items` must be log-rebuildable (inv-001, no carve-out).
- 🟠 **`migration_018` not replay-safe** — violates its own `wrapInTransaction:false` contract; crash in the commit window → replay throws UNIQUE collision → app won't boot.
- 🟡 **occurrence clones may pollute lists** — `itemsDao.listItems` has no `kind='occurrence'` filter; no screen filters it either. Unverified at the actual dashboard query.
- ⚪ **goals rebuildability claimed, not proven** — event-sourced correctly but likely outside rebuild-canary coverage (post-dates the canary phases).
- 🤔 **Strategic (the big one): over-build vs dogfood-first.** The S6.5+ "foundation phase" (8 sub-sprints) front-loaded occurrences-as-items + EAV property registry + derivations registry + UI-object store + people primitive — much serving M2/M3 features — before the week of real use that's meant to validate need. NS-2 (earn complexity) tension. Occurrence *model* is locked (dec-0019) so not casually litigable; the live lever is **harden-more vs freeze-and-dogfood**, which doesn't touch the lock.

**Resolution (2026-05-31, same session):**
- 🔴 **Crack A CORRECTED + deferred.** Real root cause is bigger than "regen wipes keys": the operational scheduling keys (`interval_ms`/`rule_id`/`slots`) are **never seeded in production** — `CreateItem.tsx:234` writes `pd-recurrence` (RuleObj), regen projects only `scheduled.recurrence`, so `isRecurring` is always false and **materialization is unreachable in prod** (tests mask it by hand-seeding). Owner already knew recurrence wasn't firing; assumed it was slotted — it was NOT (docs say "S6.7 SHIPPED"). Deferred consciously; **KNOWN-GAP marker** in `tapDispatcher.ts` (commit `5afd3e6`); **filed** Build-when "Wire recurrence materialization to the production tap path" (`backlog.md`).
- 🟠 **Crack B FIXED + verified.** `migration_018` idempotent (`DROP IF EXISTS` + `INSERT OR IGNORE`) + replay-safety regression test; 9/9 green, tsc clean (commit `5afd3e6`). Owner-authorized CR5 exception, drift-free.
- 🟡 **Crack C bundled into A's ticket.** Occurrences can't exist in prod until A wires → a `listItems` filter now = dead code.
- ⚪ **Crack D RESOLVED:** doc-drift fixed (`CONTEXT.md:206`, commit `5afd3e6`); goals rebuildability ALREADY proven — `rebuildCanary.test.ts:529` phase 3.5 wipes + replays goal_* lifecycle. My "unproven" guess was wrong; no canary extension needed. `data-model.md:496` "SHIPPED" → "built, not wired" corrected (owner-approved).
- 🤔 **Over-build:** acknowledged by owner ("as annoying as that sounds") + "nowhere near dogfooding." Strategic pace question dropped (premise wrong). Materialization-unreachable = the concrete face of the over-build finding.
- **Owed:** correct `data-model.md:496` "S6.7 SHIPPED" → "shipped-but-unwired" (announce-first doc — pending owner nod).

**M1 path (agreed 2026-05-31):**
1. Culture fix — "done = phone-smoked" → CLAUDE.md **CR15** (commit `54e3457`).
2. Finish create/edit screens (S7.8) — only real in-flight phantom-done. Handoff refreshed (`conversation-bottom-sheet-ux-pattern/handoff.md`); runs in a fresh window.
3. Then real M1 sprints as planned: S8 notifications → S9 export → S10 views — each phone-smoked before done.
4. Freeze new foundation — parked over-build (people, UI-objects, materialization) stays parked until dogfood proves need.
5. Minor — dead-behaviors cleanup (filed Needs-triage 2026-05-31).

**Next:** all audit cracks dispositioned + `data-model.md` corrected (`d839b91`). Thread complete — temp-wrapped 2026-05-31. Reopen only to pull a filed Build-when into a sprint.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

Full audit report lives in companion **[`findings.md`](./findings.md)** (severity-ranked, `file:line` evidence). Not in canonical-doc shape — it's a standalone review deliverable, not a block destined for `data-model.md`/`CONTEXT.md`. If any finding graduates to a fix, the fix-spec is what lands canonically.

---

## Held

_(none)_
