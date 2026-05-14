# Conversation: workflow-refinements

Started: 2026-05-12 (renamed 2026-05-12 from `conversation-user-story-format-adr-style` — scope broadened from single doc-format question to umbrella covering three workflow refinements surfaced during the type-behavior-from-stories review)
Parent: ../conversation-type-behavior-from-stories/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Umbrella conversation for workflow refinements that surfaced during the `type-behavior-from-stories` per-story review. Three independent sub-scopes — each could spin to its own decision walk, but they share a root motivation: *make the workflow self-applying so the user doesn't have to dig and waste time on questions/structure that existing north-stars + decisions already answer.*

Sub-scopes below in surfacing order.

### Scope 1 — User-stories doc → ADR-style per-file format

Triggered by accreted state in `docs/user-stories.md` (31 stories w/ title markers like `*(planned — M1-S7)*`, inline `*(TBD)*` flags, gaps inventories, cross-references) — file is doing ADR-shaped work without ADR-shaped structure.

**Purpose.** Explore whether user stories should adopt the same per-file + frontmatter + status + README-index pattern as `docs/decisions/`. Not obviously the right call; tradeoffs both ways (queryability vs. single-file scan; per-story git log vs. 31-file migration cost). Goal: weigh benefits, sketch migration shape if positive, decide go/no-go.

**Initial state hints to seed.**
- **Current:** single file `docs/user-stories.md`, H2 per story, 31 stories. Title-tagged for sprint, inline TBD flags, gaps inventories at story end.
- **Proposed:** per-file `docs/user-stories/NNNN-{slug}.md` w/ frontmatter (`id`, `title`, `date`, `status ∈ {idea, drafted, accepted, shipped, dropped}`, `sprint`, `north_stars`), README index auto-maintained, writer skill `/pm-user-story-add` + status-transition skill (parallel to `/pm-decision-explore` for ADRs).
- **Comparable precedent:** `docs/decisions/` migration (skill-managed corpus, README auto-index, status field driving `/pm-in-flight` Pending decisions section). Same shape would let stories surface in a Pending-stories section driven by `status: idea` or `status: drafted`.

**Open Qs (not yet walked).**
1. Migration cost vs. benefit — 31 stories split into 31 files, all references in canonical docs updated.
2. Single-file readability vs. per-file granularity — `user-stories.md` is currently read top-to-bottom; per-file fragments that flow.
3. Status vocab — `idea / drafted / accepted / shipped / dropped` vs. simpler.
4. Sprint mapping — frontmatter `sprint:` field vs. inline title markers (which `/pm-sprint-wrap` uses today).
5. North-star tagging — currently absent from stories; would mirror ADR `north_stars: [1, 3]` array.
6. Skill surface — `/pm-user-story-add` (already exists) updates; new skill for status transition? Or fold into add?

**Not in scope (within Scope 1).** The `pd-ui-*` convention or any user-stories.md content edits. This is meta about structure, not stories themselves.

### Scope 2 — Workflow rules → hooks (auto-trigger drift-prone rules)

**Surfaced 2026-05-12 at convo open** by user: *"explore how much workflow rules should be hooks so it's picked up on more... or how to not forget this in future (nice to have, not must have)."*

**Question.** How much of `CLAUDE.md` + `docs/workflow.md` workflow rules should be aggressively converted into hooks / automated triggers so they're picked up reliably rather than relying on the model to remember them mid-conversation?

**Examples of rules that drift.**
- "Triage proactively" — when a thought / friction / idea surfaces, decide where it goes + write it without asking. Drifts to "ask first."
- "Drafts to files, not chat" — proposed edits go directly to the target file, not pasted in chat. Drifts to "show in chat first then write."
- "Conversation doc on non-trivial threads" — open `/pm-conversation-start` reactively at the 2nd doc edit / 2nd skill invocation / >1 chat session threshold. Drifts to "user has to ask."
- "Read the doc header before writing" — canonical docs name their writer skill in a `**Writers:**` block; should route through it. Drifts to direct Edit/Write.

**Hook candidates.**
- **prompt-submit hooks** that detect patterns (e.g., user describing an idea but no skill fired in the last N turns → nudge "consider triage proactively").
- **pre-write hooks** that route writes through the right skill (e.g., write to `docs/decisions/*.md` directly → block + suggest `/pm-decision-explore`).
- **session-start hooks** that re-load high-drift rules into reminder context (currently lots of system reminders pile up from caveman / chunk discipline — could add workflow nudges).

**Priority.** Nice-to-have per user, not must-have. Worth a walk after Scope 1 + Scope 3 settle, since hook design depends partly on which rules end up encoded as data (e.g., invariants.md from Scope 3).

### Scope 3 — Invariant gate for proposals (auto-apply existing decisions)

**Surfaced 2026-05-12** by user: *"there are a lot of decisions that I think should be easy enough for you to answer from 'root cause' north star principles and prior decisions... but they are being raised and stored as open questions when there really is a straightforward answer."*

**Problem.** Questions/options/proposals get filed as open (in backlog, brainstorm queue, ADRs, or just surfaced in chat) when the answer is already determined by existing CLAUDE.md Critical Rules, NORTHSTAR values, or locked decisions. User has to dig + cite the relevant rule themselves to kill the question. Wastes their time + bloats corpus with non-decisions.

**Two granularity layers identified.**
- **Skill-time** (narrow) — gate inside each triage skill (`/pm-decision-explore`, `/pm-backlog-add`, `/pm-brainstorm-add`) before file write.
- **Response-time** (broader, correct) — gate fires on every proposal/option/question Claude surfaces, not just at skill boundary. *Theoretical every-turn application; subject to context-window degradation (see separate open thread on that).*

**Recommended shape — `docs/invariants.md`.**
- Derived index (not source) — entries cite back to CLAUDE.md rule N / dec-NNNN / NS-N.
- ~8-12 entries total (Critical Rules 2-6, NS 1-6, top locked decisions). One screen, structured.
- Auto-loaded at session start alongside CLAUDE.md/CONTEXT.md so it's in head every turn.

**Entry format (decided).** Three parts — agent matches on trigger, follows cite when edge case:
```
- Trigger: <concrete pattern the proposal contains>
  Verdict: reject | resolve-with-cite | surface
  Cite: <source doc + section>
  Example kill: <concrete proposal this rule would auto-reject>
```

**Concrete example (decided).**
```
- Trigger: proposal stores derived state (computed from logs) as a column
  Verdict: reject
  Cite: CLAUDE.md Critical Rule 4, NS-4
  Example kill: "cache current_streak on items row"
```

**Why trigger+example pair matters.** Disambiguates the rule. Short prose alone risks misinterpretation (over-reject or under-reject); short prose + concrete example pins the rule to its actual surface.

**Behavioral rule (proposed addition to CLAUDE.md Interaction style).** *"Before surfacing any question, option, or proposal, scan against docs/invariants.md. Contradicts → kill silently with cite. Resolved → answer inline with cite. Genuinely new → surface."*

**Open Qs (not yet walked).**
1. Drift management — `invariants.md` is a derived index; how to keep in sync with source docs (CLAUDE.md Critical Rules, decisions/, NORTHSTAR) without manual maintenance burden. Auto-derive script? Pre-write hook on source doc changes? Manual w/ revisit cadence?
2. Context-window degradation — gate theoretically applies every turn, but breaks down at large context. See [separate open thread on context budget — TBD link]. Acceptable tradeoff or blocker?
3. Escape hatch shape — user says "file anyway" / "this probes invariant X" should skip gate. Inline phrase, frontmatter flag, or both?
4. Initial seed list — which Critical Rules + decisions + NS principles graduate to `invariants.md` v1? Concern: short descriptions risk misinterpretation by agent (acknowledged; mitigated by trigger+example pair, but still warrants user review of seed list before lock).
5. Failure mode tracking — when the gate over-rejects or under-rejects, where does that feedback land? Logged friction? Brainstorm-queue entry? Auto-revisit of the offending invariant entry?

**Not in scope (within Scope 3).** Building the hook layer that auto-loads `invariants.md` — that's Scope 2's surface. This scope owns the *content + format* of the gate; Scope 2 owns the *enforcement mechanism*.

### Cross-scope dependencies

- Scope 3 deliverable (`docs/invariants.md`) feeds Scope 2 (hook design needs to know what data it's enforcing).
- Scope 1 (user-stories ADR-ify) is independent — could resolve first.
- Likely walk order: Scope 1 first (closest to ready), Scope 3 next (highest user-pain leverage), Scope 2 last (depends on output of Scope 3).

---

## Parked

_(none — all currently-surfaced scopes are in State)_

---

## Drafts

_(none)_

---

## Held

_(none)_
