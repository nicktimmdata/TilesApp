# Conversation: m1-foundation-audit

Started: 2026-05-31

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Thread:** systematic **foundation-soundness audit before M1 ship.** Opened after the user fired their developer — UI quality collapse, latest example S7.8 bottom-sheet rewrite committed as *"impl complete, smoke owed"* while the thread's own smoke verdict reads *"messy."* User chose review lens = **"is the foundation sound?"** (over ship-readiness / over-build / full-sweep) — reasoning: UX bugs are cheap, a wrong data model after a week of real logs is not.

**Done this session (retro-open):**
- Oriented: `CONTEXT.md`, `milestone-plan.md`, `types/index.ts`, 19 migration files, git log, src map (195 files / ~27.6k LOC / 27 ADRs / 20 migrations).
- Deep-read foundation core: `writePath`, `itemPropertiesDao`, `behaviorConfigCache`, `db`, `migrate`, `itemsDao`, `materializationHandler`, `tapDispatcher`, `goalsDao`, `cycleCheck`, `recurrenceBuild`, `derivations/index`, `migration_018`.
- Greps: zombie behavior keys (clean), `interval_ms` seed path, screen-layer `kind='occurrence'` filter (none found).
- Audited **7 load-bearing invariants.** Full verdicts + evidence → companion **[`findings.md`](./findings.md)**.

**Net verdict:** foundation is **engineering-sound and disciplined** (textbook event-sourcing, atomic txns, ~400 tests, race-storm-tested materialization). Quality collapse is **UI-layer + a "declare-done-without-verifying" habit**, NOT the data model. The expensive-to-change part is the healthy part.

**Findings (ranked):**
- 🔴 **inv-001 violation — scheduling keys not rebuildable.** `behavior_config.scheduled.{interval_ms,rule_id,slots}` (read by `tapDispatcher`) are direct-seeded, never written as `field_set` events; `regenBehaviorConfig` can't reproduce them → a behaviors-edit silently wipes them → tap-to-log materialization breaks. Domain state on `items` must be log-rebuildable (inv-001, no carve-out).
- 🟠 **`migration_018` not replay-safe** — violates its own `wrapInTransaction:false` contract; crash in the commit window → replay throws UNIQUE collision → app won't boot.
- 🟡 **occurrence clones may pollute lists** — `itemsDao.listItems` has no `kind='occurrence'` filter; no screen filters it either. Unverified at the actual dashboard query.
- ⚪ **goals rebuildability claimed, not proven** — event-sourced correctly but likely outside rebuild-canary coverage (post-dates the canary phases).
- 🤔 **Strategic (the big one): over-build vs dogfood-first.** The S6.5+ "foundation phase" (8 sub-sprints) front-loaded occurrences-as-items + EAV property registry + derivations registry + UI-object store + people primitive — much serving M2/M3 features — before the week of real use that's meant to validate need. NS-2 (earn complexity) tension. Occurrence *model* is locked (dec-0019) so not casually litigable; the live lever is **harden-more vs freeze-and-dogfood**, which doesn't touch the lock.

**Next:** user to weigh the strategic question (Q put in chat 2026-05-31); then decide remediation order on the 3 cracks. None of the 3 cracks blocks a dogfood ship except where they intersect real use (the 🔴 is the one most likely to bite during dogfooding).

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
