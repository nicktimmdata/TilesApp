---
name: pm
description: Meta-router. Use when the user has a thought / friction / idea and isn't sure which workflow surface it belongs to. Trigger on "/pm <free-form question>", "where does this go", "I don't know if this is a story or a backlog item", "how do I capture X". Reads `docs/workflow.md`, examines the input, returns either a clear routing recommendation OR names ambiguity OR proposes a workflow addition. Read-only — does not write to any doc itself; defers writes to the recommended skill.
---

# /pm

Meta-router for the PM workflow. When user doesn't know where a thought goes, this answers.

## When to fire

- User invokes `/pm <free-form question or thought>`.
- User asks: "where does this belong?", "what skill should I use for X?", "I don't know if this is a story or a brainstorm".
- A surface comes up that doesn't match any obvious skill trigger and user wants a recommendation.

**Don't fire** when the home is obvious. If the user says "queue this for brainstorm," the route is `/pm-brainstorm-add` — just run that. `/pm` is for ambiguity.

## Inputs

- The thought / friction / idea / decision the user surfaced.
- Optional: any context about what they want to do with it.

## Flow

### 1. Read workflow.md

Load `docs/workflow.md` "Routing surfaced ideas" table + "If you want to do X, run Y" table. These are the canonical homes.

### 2. Classify

Match the input against the routing table:

| Surface shape | Goes to |
|---|---|
| Loose concept, "wouldn't it be cool if X" | `/pm-brainstorm-add` (idea) |
| Concept needing thought-partner walk | `/pm-brainstorm-add` (brainstorm) → walked via `/pm-brainstorm-explore` |
| Vetted-but-unrefined work item | `/pm-backlog-add` (Needs triage) |
| Vetted-and-refined deliverable with trigger | `/pm-backlog-add` (Build-when section, direct) |
| Symptom to watch passively | `/pm-backlog-add` (Edge cases section) |
| Param/threshold to revisit | `/pm-backlog-add` (Tunables section) |
| User scenario / problem-space narrative | `/pm-user-story-add` |
| Architectural fork-in-the-road with NS tension or cascading deps | `/pm-decision-explore` |
| "This lands in S{N}" | `/pm-sprint-plan-add` |
| Mid-dogfood friction (real-use) | `/pm-dogfood-add` |
| Already in scope of current sprint | CLAUDE.md Current Status or active conversation doc |
| "Pin this" / "make this surface in in-flight" / "this matters more" | Direct edit OR via `*-add` / `*-explore` of the relevant doc — add `**Pinned:** YYYY-MM-DD` line. See workflow.md "Pinning entries". |

### 3. Output one of three

- **Clear home:** "This is a {category}. Run `{skill}`. Want me to fire it now?"
- **Ambiguous:** "Two plausible homes — {A} or {B}. {A} if you want X-shape, {B} if Y-shape. Which fits?"
- **No fit / new shape:** "This doesn't match any current workflow surface. Closest is {nearest}, but it's a stretch because {reason}. Options: (a) force-fit into {nearest}; (b) add a new skill for {pattern}; (c) leave it in chat. Recommend?"

### 4. Don't auto-write

`/pm` is read-only meta. If user accepts the recommendation, fire the recommended skill — but as a separate step, not silently chained.

## What NOT to do

- Don't write to any doc — read-only.
- Don't refuse to recommend if input is fuzzy — give your best read with confidence-floor caveat.
- Don't propose adding a new skill on every borderline case — workflow surfaces are intentionally finite. Propose additions only when a recurring pattern has no fit.
- Don't bypass workflow.md — it's the canonical routing source. If workflow.md is silent on a case, that's the signal it might need adding.
