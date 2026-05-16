# Conversation: brainstorm-status-drift-audit

Started: 2026-05-15
Last resumed: 2026-05-16

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Children: ../conversation-property-inheritance-model/running.md (perm-wrapped 2026-05-15) · ../conversation-projected-data-model-drift/running.md (started 2026-05-15) · ../conversation-ui-object-architecture/running.md (perm-wrapped 2026-05-16, dec-0020 accepted) · ../conversation-schedule-fragment-grammar/running.md (started 2026-05-16) · ../conversation-list-surface-coverage/running.md (started 2026-05-16)

**Goal:** cycle through open brainstorm-queue entries to find ones that may have been silently resolved (or partially resolved) by recent S6.5-prep work + ADRs without the brainstorm entry being status-updated. Specifically: "items made it to decisions without realizing overlap with brainstorm."

**Retro-open context (this session, 2026-05-15):**

Pre-existing work before opening this doc:
1. Read `docs/brainstorm-queue.md` + `docs/sessions/M1-S6.5-prep.md` + decisions/ index.
2. Dispatched **6 parallel `cavecrew-investigator` agents** — one per high-overlap-likelihood brainstorm. Verdicts:

| # | Brainstorm | Verdict | Driver cites |
|---|---|---|---|
| 1 | Notes as behavior | RESOLVED 2026-05-16 out-of-band via sidebar debate (Advocate/Skeptic/Judge) — B verdict: pd-notes stays universal property, no `behavior_types` catalog row. Status flipped `dropped`. Re-open trigger captured in `backlog.md` Edge cases ("Item-detail composition-predicate confusion"). | ADR 0019; dec-0017 lock #5; dec-0014 amend; dec-0020 (owns future surface-scoped UI knobs); `brainstorm-queue.md` #1 status block |
| 2 | Dual timestamps | FULL OVERLAP | mig 007; dec-0014 R'; data-model.md:214 |
| 3 | List behavior — full management surface | PARTIAL — Tier 1 + Tier 2 sub-locks captured; remaining open surface (10 Qs: per-membership shape, list-level config keys, hierarchy, lifecycle, display, logging, edge cases, project-as-module) spawned side convo `list-surface-coverage` 2026-05-16. None blocking S6.5 (mig 006 list seed UNBLOCKED under YAGNI). Brainstorm stays `exploring`. | dec-0019; dec-0016 amend; dec-0017 #5; S6.5-prep:97,134,142,149-150 |
| 4 | Right-tap on list — log-only vs cascade-children | RESOLVED 2026-05-16 via dec-0020 (cascade-on-tap = `object_settings` key w/ per-key `PRECEDENCE` const, item>mode); brainstorm-queue entry flipped `promoted` | dec-0017 #5; dec-0020 |
| 5 | Status rollup for nested items | DROPPED 2026-05-16 per user — premise (`recurring_habit` parent) moot post dec-0017 lock #5; concrete rollup case not pressing. Revisit if surfaces in dogfood/build. | dec-0017 #5; #3 Tier 2 |
| 6 | Antibiotic two-layer + behavior-conflict | DROPPED 2026-05-16 per user — reframed to generic "template + per-person aggregation over time"; covered by `origin_id` chain + dec-0013 derivations modulo People primitive (M2+, `backlog.md:390`). Surfaces naturally w/ People work. | dec-0014/0016; dec-0013; backlog.md:390 |
| 7 | Schedule fragment grammar | NO schema overlap, BUT real design Qs open — spun side convo `schedule-fragment-grammar` 2026-05-16 to deep-dive (fork: lock grammar now before mig 008 hardens vs accept single-rule M1 + draft M2 migration path). Brainstorm stays `untouched` pending side-convo outcome. | conv type-behavior synthesis-prep Q1; mig 008 single-rule seed |
| 8 | Item motivation framing | NO OVERLAP — SAFE-TO-DEFER (subagent audit 2026-05-16). Schema fit when re-triggered = `pd-motivation` property_def (mirrors `pd-intent`, no schema/ADR conflict). Re-trigger: chore/family-mode design lands. Stays `untouched`. | dec-0015 amend 2026-05-15; mig 008 seed does NOT need pd-motivation |
| 9 | Chore primitives | OVERLAP w/ backlog — superseded. Status flipped `dropped` 2026-05-16; backlog "Chores / family-task tracker module (preset template)" (`backlog.md:80`, Needs-triage, gates US-011 walk) owns same M2+ readiness intent. | `backlog.md:80`; dec-0017 lock 8c (module = template extension) |

3. Walked #1 one-by-one w/ user. User instinct: "behavior felt correct when working w/ design team. Filtering/views friction." Built counter-arguments. **Parked w/ addendum** in brainstorm-queue.md (see Parked section).

4. Walked #2 one-by-one. User said "lock this — apparently already prepped + associated decision." Flipped status `untouched` → `promoted-to-decision` via `/pm-brainstorm-explore`. Cite: dec-0014 Amendment R' invariant (2026-05-14) + migration 007. Downstream Qs (streak math, pause-window crossover, NFC sync, edit-as-correction, mental-model UI) remain latent — non-blocking. **Done.**

**Where we are right now:** 9 of 9 walked. **All remaining open items now have homes outside this thread.** #1 RESOLVED out-of-band via sidebar debate (B verdict, `dropped`), #2 `promoted-to-decision`, #3 remaining surface spawned side convo `list-surface-coverage` (brainstorm stays `exploring`), #4 RESOLVED via dec-0020, #5 dropped, #6 dropped, #7 spawned side convo `schedule-fragment-grammar` (brainstorm stays `untouched`), #8 SAFE-TO-DEFER (stays `untouched`), #9 dropped (superseded by backlog `backlog.md:80`). Side convos: `property-inheritance-model` perm-wrapped 2026-05-15, `ui-object-architecture` perm-wrapped 2026-05-16 (dec-0020), `schedule-fragment-grammar` open 2026-05-16, `list-surface-coverage` open 2026-05-16. **Audit cycle complete — ready to wrap.**

---

## Parked

_(none — #1 Notes-as-behavior resolved 2026-05-16 out-of-band via sidebar debate, B verdict, status `dropped`. See matrix row #1.)_

---

## Drafts

_(none yet — verdict matrix above lives in State for now; promote to Drafts when shape iterates)_

---

## Working artifact

_(none — this audit produces status flips + addenda in `docs/brainstorm-queue.md`, not new canonical-doc content)_

---

## Held

_(none)_
