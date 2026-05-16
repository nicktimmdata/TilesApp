# Conversation handoff: brainstorm-status-drift-audit

Wrapped: 2026-05-15 (temp)
Running doc: `docs/sessions/conversation-brainstorm-status-drift-audit/running.md`

---

## What's done

- **Cross-check audit:** dispatched 6 parallel investigator agents over open brainstorm-queue entries (9-row verdict matrix in running doc State). Filtered for "already resolved silently during S6.5-prep work without entry status updated."
- **#1 Notes as behavior** — kept `untouched` w/ design-team friction addendum written to brainstorm-queue.md. Locked schema (pd-notes universal property, no catalog row) inherited filter/view friction. Counter-args + walk-readiness checklist captured for next walk. Likely outcome: 9th behavior in catalog amending dec-0017 lock #5.
- **#2 Dual timestamps** — flipped `untouched` → `promoted-to-decision` via `/pm-brainstorm-explore`. Cite: dec-0014 Amendment R' invariant (2026-05-14) + migration 007 (`action_logs.actioned_at` + `action_logs.created_at` split).
- **#3 List behavior** — partial locks captured (`exploring` retained):
  - Tier 1 collapsed via property-inheritance-model loose lock (no list-axis inheritance in M1; `origin_id`-axis kept). Killed parent→child override precedence rule + `pd-deadline_propagation` shape blockers.
  - Tier 2 sub-locks: completion cascade = prompt-on-situation w/ auto-cascade IFF 100% of children completable AND all complete; `cascade_archive_on_archive` = YES+warn (user can promote out); recurring member in to-do list = DROPPED as not load-bearing for M1.
  - Mig 006 `list` seed now unblocked under YAGNI lock.
- **#4 Right-tap on list — log-only vs cascade-children** — mid-walk. User reframed feature Q into architecture fork: should UI-level config live in separate "UI Object" table? Spun side convo `ui-object-architecture` --from this thread. #4 stays `untouched` pending side-quest outcome.
- **Side convos opened:** `property-inheritance-model` (permanent-wrapped — loose lock no list-axis inheritance); `ui-object-architecture` (active).

## What's next

- **Walk #4 right-tap cascade** AFTER `ui-object-architecture` side convo lands a direction. Defer-A path no longer the only option (could land as UI Object property cheaply).
- **Walk #5 Status rollup for nested items** — mostly resolved by #3 Tier 2 cascade-completion lock + `v_list_completion_state`. Likely fast flip.
- **Walk #6 Antibiotic two-layer + behavior-conflict** — `origin_id` lineage + 3 bounded behaviors already locked. Motivation half (entry #13) is separate brainstorm.
- **#7-#9 NO OVERLAP** per agent verdicts (schedule-fragments deferred, motivation ≠ intent, chore primitives M2+). Quick confirms each, then leave alone.
- **Open follow-up from #3:** dec-0013 amendment for `v_effective_property` scope narrowing — deferred to S6.5 sprint kick (inherited from property-inheritance-model handoff).

## Files touched

- `docs/brainstorm-queue.md` — #1 addendum (design-team friction), #2 status flip, #3 addendum (Tier 1 collapse + Tier 2 sub-locks)
- `docs/sessions/conversation-brainstorm-status-drift-audit/running.md` — this thread's running doc (matrix + Parked #1 + Children linkage)
- `docs/sessions/conversation-property-inheritance-model/` — opened + permanent-wrapped (side-quest from #3)
- `docs/sessions/conversation-ui-object-architecture/` — opened, active (side-quest from #4)

## Files to read first (next agent)

1. This handoff (`handoff.md`)
2. Running doc (`running.md`) — 9-row verdict matrix in State
3. `docs/brainstorm-queue.md` — current state of all walked entries (#1 addendum, #3 addendum, #2 status flipped)
4. `docs/sessions/conversation-ui-object-architecture/running.md` — gates #4 resume
5. `docs/sessions/conversation-property-inheritance-model/handoff.md` — for context on #3 Tier 1 collapse

## Key locked conventions / decisions

- **Dual timestamps:** `action_logs.actioned_at` ("happened_at") + `action_logs.created_at` ("logged_at") — split locked, `pd-logged_at` NOT seeded.
- **List behavior Tier 2:** cascade-completion = prompt-on-situation w/ 100%-completable auto-exception; cascade_archive = YES+warn; recurring-in-list = M1 drop.
- **Mig 006 `list` seed:** can proceed w/ minimal `behavior_config.list` shape (cascade-completion default + cascade-archive flag).
- **#1 Notes-as-behavior:** schema locked but filter/view friction unresolved. Counter-args durable in brainstorm-queue addendum.

## Out of scope (queued separate)

- `ui-object-architecture` side convo — active. Gates #4 final lock.
- #5-#9 brainstorm walks (5 entries) — unwalked here.
- `dec-0013 amendment` for `v_effective_property` scope narrowing — deferred to S6.5 sprint kick.
- `pd-end_date` vs `pd-due_date` semantic conflation (mig 008) — drift flag carried from property-inheritance-model handoff.
- `#13 Item motivation framing` — separate brainstorm; tied to #6 antibiotic motivation half.

## Affected-files verification (Pillar 3)

No ADRs locked or amended within this thread. Status flips + addenda landed in `docs/brainstorm-queue.md`; ADR-level decisions (dec-0014 R', dec-0017 lock #5, dec-0019, dec-0016 amend) pre-existed and were CITED, not authored, by this audit.

`N/A — 0 ADRs in scope, 0 manifests to verify.`

## Drift flags surfaced

- `docs/sessions/M1-S6.5-prep.md` — Tier 2 cascade locks (completion + archive) should land in "Use-case-locked conventions" section to be referenced by mig 006 list seed. Not yet written; capture at S6.5 kick.
- `docs/data-model.md` — `list` behavior blurb may need note on cascade defaults once mig 006 seeds. Not yet written.
- `docs/sessions/M1-S6.5-prep.md:99` — mig 008 seeds `pd-end_date` but no `pd-due_date`. Carried from property-inheritance-model wrap.

## Suggested startup prompt for new chat

> Resume `brainstorm-status-drift-audit`. Read `handoff.md` + `running.md` matrix. 5 entries walked (#1-#4 + side convos); 5 remaining (#5-#9). Next moves: walk #5 status-rollup (likely fast flip — mostly resolved by #3 locks), then #6 antibiotic two-layer, then quick-confirm #7-#9 NO-OVERLAP verdicts. #4 right-tap cascade pending `ui-object-architecture` side convo outcome.
