# Conversation handoff: design-workflow

Wrapped: 2026-07-26 (permanent — supersedes 2026-05-18 temp wrap; demoted to backlog)
Running doc: `docs/sessions/conversation-design-workflow/running.md`
Side-quest of: design-rework-plan

---

## ⭐ Permanent-wrap audit (2026-07-26)

**Closed because the mechanism question was settled by precedent three days after this thread wrapped.** `docs/visuals-lifecycle.md` landed in `5565e55` (2026-05-21) with a folder map, the `{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html` naming convention, and a 5-state promotion lifecycle — mechanism, owner, and enforcement, for PM-generated renders. Nobody came back to tell this thread.

**The 5 open questions:**

| # | Question | Verdict |
|---|---|---|
| 1 | Where does "canonical" get recorded? | PARTIAL — answered for renders (`visuals-lifecycle.md:46-58`); `_incoming/` not covered |
| 2 | Whose job? | PARTIAL — `/pm-conversation-wrap` + `/pm-sprint-wrap` Pass E own renders; nobody owns bundle drops |
| 3 | What catches a lapse? | PARTIAL — see enforcement note below |
| 4 | Must every UI lock spawn an ADR? | **ANSWERED: no.** ADR-backing is 1 of 5 optional states (`visuals-lifecycle.md:53`) |
| 5 | Worth the friction? | Mooted — the analogous mechanism shipped for renders with no friction complaint |

**Rejected candidates, now stale:** `/explorations/` subfolder, `[FINAL]` filename suffix, per-surface ADR. Precedent picked folder-based promotion; re-litigating is waste. Also stale: "the Claude Design handoff prompt template" as the rule's home — never located across two threads; in-repo surfaces are the practical lever.

**Enforcement gap worth knowing:** `/pm-conversation-wrap` step 2d (visuals triage) fires on **permanent wrap only**, but `CLAUDE.md` defaults every wrap to temp — so it has effectively never run. Evidence: `docs/visuals/` has never been created, meaning no ADR or story promotion has ever happened. `/pm-sprint-wrap` Pass E carries the whole load.

**Residual → `docs/backlog.md` Build-when** ("Design-bundle hygiene"): extend the folder map to cover `_incoming/` + `design/project/`, and add a bundle-triage step to Pass E. The original clutter is intact and measured: `docs/design/_incoming/tilesapp/` holds **78 files, 0 git-tracked**, including `drawer-explorations.jsx`, `nav-directions (archive).jsx`, `Build-a-Tracker v1 (archive).html` — stripped from `design/project/` on 2026-05-18 (`e66a5af`, `14135f0`) but never removed here. `handoff-drafts/` is at 29 files.

Bounded deliverable with a natural trigger (next bundle drop) = backlog shape, not conversation shape.

---

## What's done

- Side-quest scoped + opened (parent: `conversation-design-rework-plan`).
- Problem framed: design handoffs from Claude Design accumulate competing exploration variants past lock; no canonical-lock signal in design files; future agents have no fast way to know which artboard won. Triggered by `~30 untracked` files needing manual audit + decision pass in parent thread.
- Initial recommendation drafted in `## State`: add rule to Claude Design handoff prompt = "if shipping a FINAL direction chosen from N exploration variants, update `docs/design/project/CLAUDE.md` §2 canonical list AND delete/move rejected variants in same handoff." User deferred adoption → wanted standalone thread for full design.

## What's next

1. Walk the 5 open questions in `## State` of running doc — pick the actual mechanism (handoff prompt rule? `/explorations/` subfolder? per-surface ADR? filename suffix?).
2. Decide enforcement layer: Claude Design prompt addition only, OR `/pm-sprint-start` audit, OR both.
3. If rule changes Claude Design handoff template, may need to update wherever that template lives (likely needs grep — not located this session).
4. If rule lands in `docs/workflow.md`, route through workflow-doc writer convention.

## Files touched

- `docs/sessions/conversation-design-workflow/running.md` — convo scaffold + State block w/ problem framing + 5 open Qs + initial recommendation.
- `docs/sessions/conversation-design-rework-plan/running.md` — Children: back-link added.

## Files to read first (next agent)

1. `docs/sessions/conversation-design-workflow/running.md` — full State block.
2. `docs/sessions/conversation-design-workflow/handoff.md` — this file.
3. `docs/sessions/conversation-design-rework-plan/handoff.md` — parent thread context (concrete symptom that triggered this).
4. `docs/design/project/CLAUDE.md` — current §2 canonical pointer list (target of one proposed mechanism).
5. `docs/workflow.md` — possible home for the rule.

## Key locked conventions / decisions

_(none — convo wrapped before any locks)_

## Out of scope (queued separate)

_(parent `conversation-design-rework-plan` is sibling; not in scope here)_

## Affected-files verification (Pillar 3)

_(no ADRs touched this thread — nothing to audit)_

## Drift flags surfaced

- `docs/workflow.md` — likely home for handoff hygiene rule, but rule not yet locked. Not editing.
- `docs/design/project/CLAUDE.md` — already refreshed in parent thread (commit `8b06a47`); future rule may add "Writers/promotion" block here.
- Claude Design handoff prompt template — location not identified this session; will need locating when rule lands.

## Suggested startup prompt for new chat

> Resume `conversation-design-workflow` (side-quest of design-rework-plan). Walk the 5 open questions in running doc `## State`. Pick mechanism + enforcement layer, draft the rule text, decide where it lives (`docs/workflow.md` vs Claude Design handoff template vs both). Lightweight pick recommended in State block is the starting point.
