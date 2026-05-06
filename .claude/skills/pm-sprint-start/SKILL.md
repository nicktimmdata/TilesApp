---
name: pm-sprint-start
description: Use when the user is starting a new development sprint and either says some variant of "start sprint", "begin S{N}", "kick off the next session", "/pm-sprint-start", OR is starting a fresh chat where the natural next step (per `docs/milestone-plan.md`) is the next sprint and they want to walk through it before any code lands. Walks the user through detecting the sprint, loading context (incl. NORTHSTAR.md), reading + locking the prep-doc (creating a stub if needed), resolving open decisions (with triage — confirm / discuss / defer), sketching a code plan, resolving plan-spawned decisions, then exits with a final plan and a literal "go" gate before implementation begins. Do NOT trigger when the user is mid-implementation, asks for help with a specific file, is wrapping a sprint, or explicitly wants implementation without planning.
---

# /pm-sprint-start

Outer driver for the start of a sprint. Walks from "what's next" through
resolved decisions and a confirmed plan, then exits to implementation.

## Why this skill exists

Starting a sprint cold — re-loading docs, re-deriving open decisions,
sketching the plan in conversation — is high-overhead. This skill ensures:

- The right docs are read once, not partially across the chat.
- Open decisions are resolved (or formally deferred) before code lands.
- A plan exists in the user's view before any file is created.
- Plan-spawned decisions get caught (not missed and litigated mid-implementation).
- Implementation only starts after an explicit "go".

The skill is a **gate**, not a code generator. It exits before any
implementation file is touched.

## The flow

Six steps. Pause for user confirmation between each.

### Step 0 — Detect sprint

Read `git log --oneline -10`, `CLAUDE.md` (Current Status), and
`docs/milestone-plan.md`. Compute the next sprint.

Surface compactly:

```
Last shipped: M{X}-S{Y-1} (commit <sha>).
Next per milestone-plan.md: M{X}-S{Y} (<feature>).
Start M{X}-S{Y}? [or specify a different sprint]
```

If the user wants a different sprint (e.g. picking up an in-flight one),
accept it and proceed with that.

**Ensure prep doc exists.** If `docs/sessions/M{X}-S{Y}-prep.md` doesn't
exist for the chosen sprint, create a stub before Step 1:

```markdown
# M{X}-S{Y} ({feature}) — sprint prep

Sprint goal (from milestone-plan.md): {goal text}.

## Resolved decisions

(none yet — fill in via /pm-decision-explore triage in Step 2)

## Open decisions (resolve via /pm-decision-explore before implementing)

(to be surfaced during Step 2 / Step 3)

## Files expected to change

(to be filled in during Step 3 plan)

## Re-read at start of implementation chat

- Standard: `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md`
- This file
- Any decisions referenced above
```

Per Critical Rule #12, announce the file creation in chat so the user
can object.

### Step 1 — Load context

Read in parallel:

- `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md`
- `docs/sessions/M{X}-S{Y}-prep.md` (Step 0 ensured this file exists; may
  contain forward-plan notes from prior sprints, light decisions logged
  via /pm-decision-explore, working proposals, or just the stub).
- All files in `docs/pm-decision-explores/` with `status: open` (regardless of
  sprint — the triage step in Step 2 handles relevance).
- **Pinned entries** across `brainstorm-queue.md`, `backlog.md` Needs-triage,
  `user-stories.md` (grep for `**Pinned:**` body line). Surface any pinned
  entries relevant to this sprint's scope as candidate inputs to the plan.

Output a one-screen summary:

```
Loaded: CLAUDE.md, CONTEXT.md, NORTHSTAR (6 principles).
Sprint prep: <path or "none yet">.
Open decisions: N (will triage in Step 2).
Resolved decisions tagged for this sprint: M.
Pinned entries (sprint-relevant): K — <one-line list or "none">.

Critical rules in play: <list of rule numbers>.
```

Pause for "proceed" before the decision loop.

### Step 2 — Resolve open decisions (with triage)

For each `status: open` decision, in order:

1. Show the existing framing — the file's full content, or the prep doc's
   working proposal.
2. Triage with the user. They pick one:
   - **Confirm** — the working proposal is accepted as-is. Update the
     file: `status: accepted`, fill in the Decision section with the
     proposal.
   - **Discuss** — invoke the `/pm-decision-explore` protocol inline (frame, options,
     recommend, wait, record). Use this when the proposal needs scrutiny
     or alternatives weren't considered.
   - **Defer** — keep `status: open`. Optionally set `revisit_at` (e.g.
     `M{X}-S{Y+1}`, `post-M{X}-S{Y}`, `dogfood-week-1`) so `/pm-sprint-wrap`
     resurfaces it later.

Loop ends when no `status: open` decision is blocking implementation of
this sprint.

### Step 3 — Sketch code plan

Not pseudocode. A structured outline that surfaces missing pieces. Use
product-owner language for the goal; precise file paths for the work.

Format:

```
PLAN — M{X}-S{Y} (<feature>)

Goal (product-owner language):
  <1–2 sentences. Speaks the user's language; no code jargon.>

Files to add:
  <list with one-line purpose each>

Files to edit:
  <list with one-line purpose each>

Key data structures: <brief>
Key functions: <brief — names + 1-line each>

Won't do this sprint:
  - <explicit list of things scope might creep into but won't>

North star check:
  <NS-N (name): aligns / tension / neutral, one-line each>

Unknowns I should confirm or grep before starting:
  <list — places the agent will read existing code instead of assuming>
```

The "Won't do this sprint" and "Unknowns" sections are doing real work —
they catch scope creep and assumption errors before code lands. Don't
shrink them to nothing; surface real items.

Pause for user review. Accept edits.

### Step 4 — Resolve plan-spawned decisions

The "Unknowns" section makes plan-spawned choices explicit. For each:

1. If it's a fork (north star tension, multiple defensible answers), invoke
   `/pm-decision-explore` (heavy or light per its weight detection).
2. If it's an "agent should know this" item, just read/grep existing code
   and announce what was found.

If a resolution materially changes the plan structure (new file added,
behavior altered), re-render the plan once and confirm the user is still
on board. **Don't loop indefinitely** — judgement call, re-render at most
twice.

Stop when no open unknowns remain.

### Step 5 — Final plan + go gate

Convert the final plan into a `TodoWrite` task list. Show the user the
plan in compact form (numbered items, one line each):

```
Implementation plan (N tasks):
1. <task>
2. <task>
...
N. Typecheck, run tests, manual smoke on phone.

Type 'go' to start implementing, or anything else to revise.
```

If the user types anything other than "go" (case-insensitive), treat as
revision and loop back to the relevant step. Don't pre-emptively start.

### Step 6 — Hand off

Print a one-line marker:

```
Plan locked. Implementation begins.
```

Skill exits. Normal implementation rules apply (Critical Rules in
CLAUDE.md, north stars on suggestions). The TodoWrite list is the source
of truth for what's left.

**After implementation, before `/pm-sprint-wrap`:** the workflow gate is
on-device testing — Critical Rule #8 ("one working feature *on the
phone*"). `tsc` and Jest cover types and pure logic; user-facing
behavior is verified manually on the dev-client APK. `/pm-sprint-wrap`
enforces this gate as its first step: it generates a focused test
checklist from the diff, pauses for the user to run it, and only
proceeds to commit once testing is confirmed. Failures during testing
loop back through fix-or-`/pm-decision-explore` before re-invoking `/pm-sprint-wrap`.

## Hard constraints

- Never start implementation before the literal "go" gate.
- Never write a decision file without user confirmation.
- Never auto-resolve an open decision in triage without user "confirm".
- Never skip Step 1 (load context) — uninformed decisions are the failure
  mode this skill is built to prevent.
- Never modify migrations once they've been committed (project Critical
  Rule #5).

## When this skill should NOT fire

- The user is mid-implementation and asking for help with a specific file.
- The user is wrapping a sprint (use `/pm-sprint-wrap`).
- The user is asking a question about existing code (just answer).
- The user wants implementation without planning ("just write X for me") —
  answer directly; this skill is for sprint-shaped work.
