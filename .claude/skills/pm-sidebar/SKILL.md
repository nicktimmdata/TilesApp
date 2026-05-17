---
name: pm-sidebar
description: "By-the-way" side-thread — offload a self-contained question/decision/lookup/review to a subagent during PM work. Returns a structured verdict; preserves main-thread context. Triggers "/pm-sidebar", "sidebar this", "side-thread it", "btw spawn a verdict on X", "offload this", "ask a subagent about X". Routes to decision-skill (single/debate/consensus), investigator (lookups), or reviewer (diffs) based on offload shape.
---

# /pm-sidebar

Side-thread a bounded task into a subagent so the main PM conversation keeps its context. Subagent gets only the slice you brief it on, returns a structured response, you cite it in main thread.

## When to fire

All of these:

1. **Bounded inputs** — brief fits in <2k tokens without losing fidelity.
2. **Self-contained** — answer doesn't depend on conversation tone or mid-thread negotiation history.
3. **Main thread is heavy** — long convo doc, many docs open, sprint mid-flight. Worth protecting.
4. **Output slots in** — you'll cite the result and move on, not re-think it inline.

Two "no"s → handle inline.

## Don't fire when

- The work IS the conversation (mid-thread design negotiation, value debate, requirement shaping).
- It's execution, not investigation/decision (use code-edit agents directly).
- Trivial — briefing > inline cost.
- It's a workflow placement question — that's `/pm`, not a sidebar.
- It's a fork-in-the-road needing an ADR — that's `/pm-decision-explore`, not a sidebar.

## Route by offload shape

| Shape | Route | Subagent |
|---|---|---|
| Pick between options / evaluate tradeoff / audit a slice | **decision** | `general-purpose` w/ `delegating-isolated-decisions` skill templates |
| "Where is X defined / what calls Y / map this dir" | **lookup** | `cavecrew-investigator` |
| "Review this diff / file / branch for issues" | **review** | `cavecrew-reviewer` |
| Open-ended "find anything about X across the repo" | **research** | `general-purpose` (or `Explore` agent) |

If shape is ambiguous, default to **decision** — the verdict contract (recommendation + reasoning + confidence + dissent + escalation) is the most useful return for PM work.

## Decision route (most common)

Mechanics live in `~/.claude/skills/delegating-isolated-decisions/SKILL.md` — the personal skill. Follow its templates for:

- Single mode (default, self-escalates)
- Debate mode (Advocate / Skeptic / Judge for contested decisions)
- Consensus mode (N parallel agents for narrow well-scoped questions)
- Output contract (recommendation / reasoning / confidence / dissent / escalation_needed)
- Merge-back rules

## Lookup / review / research routes

These don't need elaborate briefs — spawn the agent w/ a one-paragraph question + relevant file paths. Output is informational, not a verdict. Cite the result back to the running doc.

## PM defaults

- **Default subagent model:** inherit parent. User explicitly requests `model: sonnet` / `model: haiku` per call if they want a cheaper or different model.
- **Always cite TilesApp source files by path** in the brief: handoff docs, ADRs, NORTHSTAR, invariants, brainstorm-queue entries, data-model. Subagent reads them itself — don't pre-summarize.
- **Cite results back** under `## Sidebar verdicts` in the active conversation doc (`docs/sessions/conversation-*/running.md`). Future sessions need the trail.

## Merge-back

- High-confidence verdict / clear lookup answer → cite + move on.
- Medium-confidence verdict → surface to user w/ dissent. User decides.
- Escalation flag from decision route (`debate` / `consensus` / `investigate-first`) → run the named follow-up before reporting.
- Low-confidence anything → treat as research input, not a decision; surface to user.

Never re-derive the subagent's reasoning in main thread — defeats the purpose. Cite by reference.

## Anti-patterns

- **Briefing the whole conversation doc.** Slice ruthlessly to what the task actually needs.
- **Routing ADR-worthy forks through sidebar.** `/pm-decision-explore` writes the ADR + walks the user. Sidebar offloads.
- **Forcing the wrong route.** Lookups don't need verdict contracts; decisions need more than a one-paragraph question.
- **Skipping the cite-back step.** If the result isn't cited in running.md, future sessions lose it.
- **Sidebar-ing the conversation itself.** If the user is mid-negotiation, finish in main thread.
