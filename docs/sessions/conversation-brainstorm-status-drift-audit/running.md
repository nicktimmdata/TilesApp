# Conversation: brainstorm-status-drift-audit

Started: 2026-05-15
Last resumed: 2026-05-16

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Children: ../conversation-property-inheritance-model/running.md (perm-wrapped 2026-05-15) · ../conversation-projected-data-model-drift/running.md (started 2026-05-15) · ../conversation-ui-object-architecture/running.md (perm-wrapped 2026-05-16, dec-0020 accepted)

**Goal:** cycle through open brainstorm-queue entries to find ones that may have been silently resolved (or partially resolved) by recent S6.5-prep work + ADRs without the brainstorm entry being status-updated. Specifically: "items made it to decisions without realizing overlap with brainstorm."

**Retro-open context (this session, 2026-05-15):**

Pre-existing work before opening this doc:
1. Read `docs/brainstorm-queue.md` + `docs/sessions/M1-S6.5-prep.md` + decisions/ index.
2. Dispatched **6 parallel `cavecrew-investigator` agents** — one per high-overlap-likelihood brainstorm. Verdicts:

| # | Brainstorm | Verdict | Driver cites |
|---|---|---|---|
| 1 | Notes as behavior | FULL OVERLAP (but locked call inherited friction — see Parked) | ADR 0019; dec-0017 lock #5; dec-0014 amend 2026-05-14; S6.5-prep mig 008 |
| 2 | Dual timestamps | FULL OVERLAP | mig 007; dec-0014 R'; data-model.md:214 |
| 3 | List behavior — full management surface | PARTIAL (5 of 11 surface items resolved; 2 blockers open) | dec-0019; dec-0016 amend; dec-0017 #5; S6.5-prep:97,134,142,149-150 |
| 4 | Right-tap on list — log-only vs cascade-children | RESOLVED 2026-05-16 via dec-0020 (cascade-on-tap = `object_settings` key w/ per-key `PRECEDENCE` const, item>mode); brainstorm-queue entry flipped `promoted` | dec-0017 #5; dec-0020 |
| 5 | Status rollup for nested items | PARTIAL (`recurring_habit` dropped; `v_list_completion_state` locked; cascade direction open). Dep on #3. | dec-0013; S6.5-prep:124-125,145,150 |
| 6 | Antibiotic two-layer + behavior-conflict | PARTIAL (origin_id lineage + 3 bounded behaviors locked; motivation half = entry 13) | dec-0016 amend; dec-0017 #5 |
| 7 | Schedule fragment grammar | NO OVERLAP — explicitly deferred; ADR 0019 agnostic | conv type-behavior synthesis-prep Q1 |
| 8 | Item motivation framing | NO OVERLAP — dec-0015 `intent` ≠ motivation | dec-0015 amend 2026-05-15 |
| 9 | Chore primitives | NO OVERLAP — readiness forecast, M2+ | — |

3. Walked #1 one-by-one w/ user. User instinct: "behavior felt correct when working w/ design team. Filtering/views friction." Built counter-arguments. **Parked w/ addendum** in brainstorm-queue.md (see Parked section).

4. Walked #2 one-by-one. User said "lock this — apparently already prepped + associated decision." Flipped status `untouched` → `promoted-to-decision` via `/pm-brainstorm-explore`. Cite: dec-0014 Amendment R' invariant (2026-05-14) + migration 007. Downstream Qs (streak math, pause-window crossover, NFC sync, edit-as-correction, mental-model UI) remain latent — non-blocking. **Done.**

**Where we are right now:** 4 of 9 walked. #1 parked, #2 flipped to `promoted-to-decision`, #3 partial-locks captured (Tier 1 collapsed via property-inheritance-model loose lock, Tier 2 sub-locks: completion cascade prompt-on-situation w/ 100%-completable auto-cascade exception, cascade_archive YES+warn, recurring-in-list dropped as not-load-bearing M1). #4 RESOLVED 2026-05-16 via dec-0020 (cascade-on-tap = `object_settings` key + per-key `PRECEDENCE` const); brainstorm-queue entry flipped `promoted` from `ui-object-architecture` permanent-wrap. Side convos: `property-inheritance-model` permanent-wrapped 2026-05-15 (no list-axis inheritance in M1; `origin_id`-axis kept); `ui-object-architecture` permanent-wrapped 2026-05-16 (dec-0020). #5-#9 still to walk.

---

## Parked

- **#1 Notes as behavior — primitive vs property** — locked call inherited filter/view friction design team flagged. Addendum written to `docs/brainstorm-queue.md` entry (post-Adjacent-work block, pre-Side-quest-of). Status STAYS `untouched`. Likely next walk = 9th behavior in catalog (amends dec-0017 lock #5); possibly behavior+property both (orthogonal questions: "is a Note" vs "has notes attached"). User said: "will want to finalize and apply later."

---

## Drafts

_(none yet — verdict matrix above lives in State for now; promote to Drafts when shape iterates)_

---

## Working artifact

_(none — this audit produces status flips + addenda in `docs/brainstorm-queue.md`, not new canonical-doc content)_

---

## Held

_(none)_
