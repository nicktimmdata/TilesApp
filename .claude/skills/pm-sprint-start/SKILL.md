---
name: pm-sprint-start
description: Sprint kickoff. Triggers: "/pm-sprint-start", "start sprint", "begin S{N}", OR fresh chat with sprint as natural next step. Skip when mid-implementation, wrapping, or specific-file help.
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
  `docs/user-stories/*.md` (grep for `**Pinned:**` body line). Surface any pinned
  entries relevant to this sprint's scope as candidate inputs to the plan.
- `docs/design/README.md` (design-bundle inventory + locked layout/nav
  direction). Don't read individual design HTML/chat files yet — Step 3.5
  pulls the relevant ones once the sketch names UI surfaces.

Output a one-screen summary:

```
Loaded: CLAUDE.md, CONTEXT.md, NORTHSTAR (6 principles).
Sprint prep: <path or "none yet">.
Open decisions: N (will triage in Step 2).
Resolved decisions tagged for this sprint: M.
Pinned entries (sprint-relevant): K — <one-line list or "none">.
Design bundle: <count> design files indexed; primary = <path from README>.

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

### Step 3.5 — Map plan to design files

Plan sketch is in hand. Reconcile against the `docs/design/` bundle so UI
work isn't built blind to mocks the user already iterated on. Skip with
one sentence if the sprint has zero UI surface area (pure logic, migration,
infra) — but still scan the design README's inventory section once.

**Note on `/pm-render-companion` availability:** Step 3.5 is the
primary scheduled trigger for rendering missing design artifacts, but
the render skill is callable at **any** step of this skill (or any
other PM skill) when a visual would aid comprehension. Examples:
mid-decision in Step 2, mid-sketch in Step 3, mid-resolution of a
plan-spawned fork in Step 4. The consent gate fires once per
conversation; after acceptance, fire freely per the per-Q decision test.

1. Pull file inventory from `docs/design/README.md` (already read in
   Step 1). Note any chat transcripts referenced (`docs/design/chats/*.md`)
   and the primary project file flagged in the README's "READ THIS FIRST"
   block.

2. For each item in Step 3's "Files to add" / "Files to edit" that carries
   UI surface area (screens, components, widgets, dashboards, modals),
   map it to a specific design artifact. Render as a compact table:

   ```
   Plan → design map:
     src/screens/Foo.tsx          → docs/design/project/foo-screen.html
     src/components/BarRow.tsx    → covered by tiles-components.jsx (dense-rows)
     src/components/NewWidget.tsx → NO DESIGN — clarifying Q below
   ```

3. **For UI files mapped to a design artifact, read that artifact** (HTML
   prototype and any chat transcript that drove it) before drafting
   clarifying Qs. Don't ask questions the design already answers.

4. **Surface clarifying questions to the user** in one batch. Typical
   shapes:
   - "Plan touches X — which design file covers it?" (when ambiguous)
   - "Design shows behavior Y — in scope this sprint, or deferred?"
   - "No design for Z — render mock via `/pm-render-companion`, escalate
     to Claude Design, or wireframe inline before implementing?"
   - "Design conflicts with locked decision/invariant N — which wins?"
   - "Design assumes data shape D — does the schema currently expose it?"

   Pause for user answers. Unresolved design Qs that change plan structure
   become plan-spawned decisions — route them through Step 4.

5. **For any UI surface flagged "NO DESIGN" in substep 2** (or any
   substep-4 answer that picks "render mock via `/pm-render-companion`"),
   invoke `/pm-render-companion` BEFORE the plan locks. The render skill
   handles its own consent gate, scale-based dispatch (inline / 1
   subagent / N-parallel), and per-mock confirm gate. Each rendered mock
   lands in `docs/design/handoff-drafts/{datetime}_{convo_slug}_{doc_slug}.html`
   and (if Drive Desktop is synced) at
   `G:\My Drive\Claude\TilesApp\handoff-drafts\` for phone viewing.

   Rendering before plan-lock gives the user visual scaffolding to
   support the decisions made later in Step 4 + the go gate in Step 5.
   See `docs/visuals-lifecycle.md` for lifecycle + promotion targets at
   wrap.

6. Record the final map + resolved Qs + paths to any rendered mocks in
   `docs/sessions/M{X}-S{Y}-prep.md` under a `## Design mapping` block so
   implementation can reference it without re-deriving. Announce the
   prep-doc edit per workflow.md.

### Step 4 — Resolve plan-spawned decisions

The "Unknowns" section makes plan-spawned choices explicit. For each:

1. If it's a fork (north star tension, multiple defensible answers), invoke
   `/pm-decision-explore` (heavy or light per its weight detection). If
   the fork is between visual options (layout A vs B, data flow X vs Y),
   `/pm-decision-explore` may in turn invoke `/pm-render-companion` to
   render a side-by-side decision aid before the user picks.
2. If it's an "agent should know this" item, just read/grep existing code
   and announce what was found.

If a resolution materially changes the plan structure (new file added,
behavior altered), re-render the plan once and confirm the user is still
on board. **Don't loop indefinitely** — judgement call, re-render at most
twice.

Stop when no open unknowns remain.

### Step 4.5 — Choose plan format

Decisions resolved, sketch stable. Pick output format before the go-gate.

**If the `superpowers:writing-plans` skill is available in the current
session, surface the fork to the user — do not pick silently:**

```
Plan format options:
  A. superpowers:writing-plans (heavy)
     - Bite-sized TDD doc w/ exact code per step
     - Saved to docs/superpowers/plans/YYYY-MM-DD-M{X}-S{Y}-<feature>.md
     - Exits to subagent-driven-development or executing-plans

  B. Lightweight (current default)
     - TodoWrite task list, implement in this chat
     - No versioned plan artifact

Sprint weight: <one-line gut check — file count, new subsystem y/n,
TDD-friendly y/n>.
Recommend: <A or B w/ one-line reason>.

Pick [A / B]:
```

If the skill is **not** available (no superpowers plugin loaded), skip
this step silently and continue to Step 5 (Path B is the only option).

#### Path A — superpowers:writing-plans

Invoke `superpowers:writing-plans` passing as the spec input:

- The Step 3 sketch (goal in product-owner language, files to add/edit,
  data structures, key functions, won't-do, NS check).
- `docs/sessions/M{X}-S{Y}-prep.md` (resolved decisions, forward-plan
  notes, pinned entries surfaced in Step 1).
- Any `docs/decisions/*.md` files resolved during Step 2 for this sprint.

Plan save target: `docs/superpowers/plans/YYYY-MM-DD-M{X}-S{Y}-<feature>.md`.

`writing-plans` owns the rest of the flow from here: self-review,
execution-handoff choice (subagent-driven vs inline executing-plans),
and any implementation gating. `pm-sprint-start` exits on plan save.
**Skip Steps 5 and 6** — writing-plans' own handoff replaces them.

Project Critical Rule #9 ("tests for critical logic only") is **not**
suppressed by writing-plans' TDD framing. Writing-plans may emit
test-first steps for tasks that have no real bug class to test —
that's acceptable extra cost; the bite-sized structure is the win.

#### Path B — Lightweight (current default)

Continue to Step 5 unchanged.

### Step 5 — Final plan + go gate (Path B only)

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

### Step 6 — Hand off (Path B only)

Print a one-line marker:

```
Plan locked. Implementation begins.
```

Skill exits. (On Path A, `writing-plans` already handed off — this step
does not run.) Normal implementation rules apply (Critical Rules in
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

- Never start implementation before the literal "go" gate (Path B) or
  before `writing-plans`' execution-handoff choice (Path A).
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
