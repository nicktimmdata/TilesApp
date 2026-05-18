# Conversation handoff: design-workflow

Wrapped: 2026-05-18 (temp)
Running doc: `docs/sessions/conversation-design-workflow/running.md`
Side-quest of: design-rework-plan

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
