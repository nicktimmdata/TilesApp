# Conversation handoff: brainstorm-status-drift-audit

Wrapped: 2026-05-16 (permanent)
Running doc: `docs/sessions/conversation-brainstorm-status-drift-audit/running.md`

---

## What's done

- **Full 9-entry audit complete.** Cross-checked open brainstorm-queue entries against recent S6.5-prep + ADR work for silent-resolution drift. All 9 walked one-by-one; verdict matrix in running.md State.
- **#1 Notes-as-behavior** — RESOLVED 2026-05-16 out-of-band via sidebar debate (Advocate / Skeptic / Judge). B verdict ruled high-confidence: pd-notes stays universal property; no `behavior_types` catalog row. Status flipped `dropped` with full reasoning preserved. Re-open trigger captured in `backlog.md` Edge cases ("Item-detail composition-predicate confusion").
- **#2 Dual timestamps** — `untouched` → `promoted-to-decision`. Cite: dec-0014 Amendment R' invariant (2026-05-14) + migration 007 (`action_logs.actioned_at` + `action_logs.created_at` split).
- **#3 List behavior** — Tier 1 collapsed via property-inheritance-model loose lock (no list-axis inheritance in M1); Tier 2 sub-locks captured (cascade-completion prompt + 100%-completable auto; cascade_archive YES+warn; recurring-member-in-todo M1 drop). Remaining open surface (10 Qs covering per-membership shape, list-level config keys, hierarchy, lifecycle, display, logging, edge cases, project-as-module) **spawned side convo `list-surface-coverage` 2026-05-16**. Brainstorm stays `exploring`. Mig 006 `list` seed UNBLOCKED under YAGNI.
- **#4 Right-tap on list cascade** — RESOLVED 2026-05-16 via dec-0020 (cascade-on-tap = `object_settings` key w/ per-key `PRECEDENCE` const, item>mode). Brainstorm-queue entry flipped `promoted` via `ui-object-architecture` permanent-wrap.
- **#5 Status rollup for nested items** — `dropped` per user — original premise (`recurring_habit` parent + children) moot post dec-0017 lock #5 (behavior dropped). Concrete rollup case not pressing.
- **#6 Antibiotic two-layer + behavior-conflict** — `dropped` per user — reframed to generic "template + per-person aggregation over time"; covered by `origin_id` chain + dec-0013 derivations modulo People primitive (M2+, `backlog.md:390`). Surfaces naturally when People work begins.
- **#7 Schedule fragment grammar** — NO schema overlap, BUT real design Qs open. **Spawned side convo `schedule-fragment-grammar` 2026-05-16** to deep-dive (fork: lock grammar now before mig 008 hardens single-rule shape vs accept single-rule M1 + draft M2 migration path). Brainstorm stays `untouched` pending side-convo outcome.
- **#8 Item motivation framing** — SAFE-TO-DEFER confirmed via dispatched subagent audit. Schema fit when re-triggered = `pd-motivation` property_def (mirrors `pd-intent` shape; no schema/ADR conflict; no in-flight blocker). Re-trigger: chore/family-mode design lands. Stays `untouched`, no write.
- **#9 Chore primitives** — `dropped` — superseded by backlog "Chores / family-task tracker module (preset template)" (Needs-triage, `backlog.md:80`) — backlog item already owns M2+ readiness intent (composition pattern + US-011 gate).
- **Side convos opened:** `property-inheritance-model` (permanent-wrapped 2026-05-15), `ui-object-architecture` (permanent-wrapped 2026-05-16, dec-0020 accepted), `schedule-fragment-grammar` (open 2026-05-16), `list-surface-coverage` (open 2026-05-16).

## What's next

- **Walk `list-surface-coverage` side convo** — 10 Qs queued in State (Q8 per-membership shape, Q1 list-level config keys, Q4 hierarchy first per suggested order). Will produce M1 schema decisions + M2+ backlog entries.
- **Walk `schedule-fragment-grammar` side convo** — start w/ framing-round fork (lock grammar pre-mig-008 vs single-rule M1 + M2 migration path).
- **Continue `projected-data-model-drift` side convo** — independent thread, untouched this session.
- **dec-0013 amendment for `v_effective_property` scope narrowing** — deferred to S6.5 sprint kick (carried from property-inheritance-model handoff).
- **#8 re-trigger watch** — when chore-module or family-mode design lands, re-walk `pd-motivation` as property_def addition (append-only migration per CR5).

## Files touched

- `docs/brainstorm-queue.md` — status flips on entries #1 (dropped), #2 (promoted-to-decision), #5 (dropped), #6 (dropped), #9 (dropped); addenda on #1 (design-team friction → resolved by sidebar) and #3 (Tier 1 collapse + Tier 2 sub-locks)
- `docs/sessions/conversation-brainstorm-status-drift-audit/running.md` — 9-row verdict matrix, Parked, Children, State updates
- `docs/sessions/conversation-property-inheritance-model/` — opened + permanent-wrapped (side-quest from #3 Tier 1)
- `docs/sessions/conversation-ui-object-architecture/` — opened + permanent-wrapped (side-quest from #4); produced dec-0020
- `docs/sessions/conversation-schedule-fragment-grammar/` — opened 2026-05-16 (side-quest from #7)
- `docs/sessions/conversation-list-surface-coverage/` — opened 2026-05-16 (side-quest from #3 remaining surface)

## Files to read first (next agent)

1. This handoff (`handoff.md`)
2. Running doc (`running.md`) — 9-row verdict matrix in State
3. `docs/brainstorm-queue.md` — current state of all walked entries (terminal verdicts + #3 addendum + #1 sidebar-debate outcome)
4. `docs/sessions/conversation-list-surface-coverage/running.md` — primary follow-up for #3 remaining surface
5. `docs/sessions/conversation-schedule-fragment-grammar/running.md` — secondary follow-up for #7
6. `docs/decisions/0020-ui-object-storage.md` — new ADR (authored by side convo `ui-object-architecture`); cited heavily here
7. `docs/sessions/conversation-property-inheritance-model/handoff.md` — for context on #3 Tier 1 collapse

## Key locked conventions / decisions

- **Dual timestamps:** `action_logs.actioned_at` ("happened_at") + `action_logs.created_at` ("logged_at") split locked, `pd-logged_at` NOT seeded. (#2 outcome.)
- **List behavior Tier 1:** no list-axis (`item_memberships`) inheritance in M1; `origin_id`-axis kept. Render-time join replaces stored-inherit. (Property-inheritance-model loose lock.)
- **List behavior Tier 2:** cascade-completion = prompt-on-situation w/ 100%-completable auto-cascade exception; `cascade_archive_on_archive` = YES+warn; recurring-member-in-todo = M1 drop. (#3 Tier 2 sub-locks.)
- **Mig 006 `list` seed:** can proceed under YAGNI w/ minimal `behavior_config.list` shape (cascade-completion default + cascade-archive flag).
- **#1 Notes-as-behavior:** pd-notes stays universal property; no `behavior_types` catalog row. Surface-scoped UI knobs (e.g. `pin_to_top`) live in `object_settings` per dec-0020.
- **dec-0020 UI Object Storage:** 2-table model (`objects` + `object_settings`) + per-key `PRECEDENCE` const resolver. Authored by side convo `ui-object-architecture` but driven from this audit's #4 walk.

## Out of scope (queued separate)

- `list-surface-coverage` side convo — active. Owns #3 remaining surface (10 Qs).
- `schedule-fragment-grammar` side convo — active. Owns #7 design-Q deep-dive.
- `projected-data-model-drift` side convo — independent, untouched this session.
- `dec-0013 amendment` for `v_effective_property` scope narrowing — deferred to S6.5 sprint kick.
- `pd-end_date` vs `pd-due_date` semantic conflation (mig 008) — drift flag carried from property-inheritance-model handoff.
- #8 re-trigger watch — `pd-motivation` property_def addition when chore/family-mode design lands.

## Affected-files verification (Pillar 3)

No ADRs authored or amended directly within this audit thread. Status flips + addenda landed in `docs/brainstorm-queue.md`; ADR-level decisions cited but not authored here:
- dec-0014 R' (pre-existed) — cited by #2
- dec-0017 lock #5 (pre-existed) — cited by #1, #3, #5, #9
- dec-0019 (pre-existed) — cited by #3
- dec-0016 amend (pre-existed) — cited by #3, #6
- dec-0020 (authored by `ui-object-architecture` side convo, manifest verified in that thread's wrap) — cited by #1, #4

`N/A — 0 ADRs authored in this thread, 0 manifests to verify.`

## Drift flags surfaced

- `docs/sessions/M1-S6.5-prep.md` — Tier 2 cascade locks (completion + archive) should land in "Use-case-locked conventions" section to be referenced by mig 006 `list` seed. Not yet written; capture at S6.5 kick.
- `docs/data-model.md` — `list` behavior blurb may need note on cascade defaults once mig 006 seeds. Not yet written.
- `docs/sessions/M1-S6.5-prep.md:99` — mig 008 seeds `pd-end_date` but no `pd-due_date`. Carried from property-inheritance-model wrap; semantic conflation risk for list deadline use case.

## Suggested startup prompt for new chat

> Drift-audit thread permanent-wrapped 2026-05-16. All 9 brainstorm entries terminal or homed in own side convos. Two active follow-ups: `list-surface-coverage` (owns #3 remaining 10-Q surface — start w/ per-membership shape + list-level config keys) and `schedule-fragment-grammar` (owns #7 — start w/ framing fork: lock grammar pre-mig-008 vs single-rule M1 + M2 migration path). dec-0020 (UI Object Storage) accepted from sibling convo `ui-object-architecture`. dec-0013 v_effective_property scope-narrowing amendment deferred to S6.5 sprint kick. Drift flags open on M1-S6.5-prep cascade-locks block + data-model.md list blurb + mig 008 pd-end_date/pd-due_date conflation.
