# Workflow Refactor — Handoff

Pick up implementing TilesApp's documentation + collaboration workflow refactor. Side-quest off the M1 R&D / deepdive conversation arc (see `docs/sessions/M1-deepdive-arc-handoff.md` for the bigger arc).

**State on handoff (2026-05-05):** plan finalized, signed off by user, **not yet executed**. Next agent should start at Step 1.

---

## Why this refactor

User self-described as "scattered" — running multiple parallel threads (M1 R&D, competitive research, sprint planning, brainstorm) with no consistent way to:

- Resume a conversation if a chat drops
- Rapidly iterate on proposed edits (chat back-and-forth is slow vs. file-diff)
- Capture loose ideas without forcing them through full brainstorm structure
- Triage where a surfaced thought belongs (sprint forward-plan? brainstorm? backlog? story?)
- Track helper docs + skills in one place

The fix: enforce conventions and add small skills so the routing happens automatically. User wants Claude to **proactively triage placement** — when user surfaces "we should do X," Claude says "this is most relevant to {Y} — adding there. Push back if wrong." Don't ask "where should this go?"

---

## Stated needs

| # | Need | Status today | Addressed by step |
|---|---|---|---|
| A | Per-conversation **handoff doc** — resume-where-we-left-off | Ad-hoc; sessions/* docs exist but no convention | Step 4 |
| B | Per-conversation **temp/draft file** — save suggestions to file, user marks up via diff vs "does this look good" chat loop | None today; entirely chat-driven | Step 4 + CLAUDE.md guideline |
| C | **Lite "idea"** capture — quicker than full brainstorm queue entry | Brainstorm queue is full-structure only | Step 2 |
| D | Add to **brainstorm queue** (full structure) | ✅ `/queue-brainstorm` already exists | (already shipped) |
| E | Forward-plan note **before / during / after sprint** | Critical Rule #12 + sprint prep docs (manual) | Step 3 (`/forward-plan` skill) |
| F | Single **index of helper docs + skills** | None today; CLAUDE.md scattered, in-flight.md partial | Step 1 |

---

## What's already been built (today, before this refactor)

Don't redo these. They exist and work:

- **`docs/brainstorm-queue.md`** — project-grade home for raw concepts. Status legend: `untouched` / `exploring` / `promoted-to-X` / `dropped`. Currently 4 entries seeded from competitive research walkthrough (per-person org / smart tags / person-role / quick-views-dashboards). All `untouched`.
- **`docs/in-flight.md`** — concept-grain index complementing milestone-plan. Active deep-dives, parked discussions, forward-plan notes by sprint, story queue pointer. **Step 5 will slim this down to pointer-only.**
- **`.claude/skills/queue-brainstorm/SKILL.md`** — workshops a brainstorm-queue entry in chat, writes once approved. Insert-at-top of `## Entries`.
- **`.claude/skills/brainstorm-feature/SKILL.md`** — walks one queue entry through structured thought-partnering (frame / probe / land). Routes to story / decision / backlog / forward-plan / drop.

---

## Final plan — 6 steps (signed off 2026-05-05)

### Step 1: `docs/workflow.md` — anchor index

Single doc listing every helper doc + every skill + when to use each. One screen. Updates as new docs/skills land.

**Sections:**
- **Structural docs** (long-lived): CLAUDE.md, CONTEXT.md, NORTHSTAR.md, milestone-plan.md, data-model.md, ui-map.md, decisions/, backlog.md, user-stories.md, brainstorm-queue.md, in-flight.md, workflow.md (self).
- **Conversation/scratch docs** (per-thread): sessions/* convention, conversation-handoff format, drafts pattern.
- **Skills** (catalog): `/start-sprint`, `/wrap-sprint`, `/decision`, `/user-stories`, `/queue-brainstorm`, `/brainstorm-feature`, `/forward-plan` (new), `/start-conversation` (new).
- **"If you want to do X, run Y"** lookup table — fast triage for the user.

### Step 2: Idea-type extension on brainstorm-queue + skill (lite path)

Extend `docs/brainstorm-queue.md` entry format:

- Add **`Type:`** field — `idea` | `brainstorm`
- **`idea`** = title + one-liner + source ONLY. Skip prompts and adjacent-docs sections. Status starts `untouched`.
- **`brainstorm`** = current full structure (one-liner + source + status + prompts + adjacent docs).

Update `.claude/skills/queue-brainstorm/SKILL.md`:

- Pick mode from user phrasing: "queue this idea" / "save as idea" → `idea`. "queue for brainstorm" / "make a brainstorm entry" → `brainstorm`. Ambiguous → ask.
- Workshops differ by mode: `idea` is one-shot (title + one-liner + source, write). `brainstorm` is current full workflow.
- Both insert at top of `## Entries`. Same file.

`/brainstorm-feature` skill should be updated to handle both types — for an `idea` entry, the first round of brainstorming should *also* generate prompts and adjacent-docs (effectively promoting it to `brainstorm` shape inline). Not a blocker for Step 2 — note as TODO.

### Step 3: `/forward-plan` skill

New skill: `.claude/skills/forward-plan/SKILL.md`.

Trigger: "forward-plan note for {sprint}", "this lands in M1-S{N}", "add to S{N} prep", "/forward-plan".

Behavior:
1. Take a note + target sprint identifier from user.
2. Open `docs/sessions/M{X}-S{Y}-prep.md`. Create with stub if missing (lazy creation per Critical Rule #12).
3. Append note under `## Forward-plan notes` section. Create section if missing.
4. Announce write.

**Important:** I should call this proactively when user surfaces "this is for later" — *I* triage which sprint, write, announce. User redirects if wrong placement. No "where should this go?" questions.

### Step 4: Conversation session doc convention + `/start-conversation` skill + drafts-to-files behavior

Conventions:

- Every non-trivial conversation gets `docs/sessions/conversation-{slug}.md` opened at the start.
- Three sections:
  - `## State` — what we're working on, decided, parked-but-resolved, next step. Keep current.
  - `## Parked` — mid-thread items waiting on a gating trigger ("resolve when X"). Subsumes the deepdive parked-discussions concept.
  - `## Drafts` — temp file area for proposed edits. I write proposed blocks here instead of pasting in chat. User marks up via diff.
- Slug names: short, kebab-case, topic-based. Examples: `workflow-refactor`, `m1-rd-deepdive`, `s7-goal-modeling`.

Skill: `.claude/skills/start-conversation/SKILL.md`.

- Trigger: "/start-conversation {slug}", "start conversation doc for X", "open a session doc for this thread".
- Scaffolds the file with three sections + initial `## State` block based on what's been said so far.
- Adds pointer to `in-flight.md` Active conversation handoffs.

CLAUDE.md guideline addition (drafts-to-files behavior):

- **When proposing edits to a doc:** write the draft directly to the target file (or to the conversation's `## Drafts` section if drafty), then announce the path + diff range. Don't paste prose blocks in chat asking "look good?"
- Exception: trivial 1-liners or proposals where the user explicitly wants to discuss before writing.
- The point: faster correction loop. User reads diff, replies "edit line 47 because xyz." I edit. Done.

### Step 5: `in-flight.md` slim-down

Rewrite `in-flight.md` as pointer-only index. No content duplicated from session/handoff docs.

**Sections:**
- **Active conversation handoffs** — pointers to `sessions/conversation-*.md` files currently in use.
- **Active brainstorm threads** — entries in `brainstorm-queue.md` with status `exploring`.
- **Active deep-dives** — sessions/* docs holding live work (e.g. M1-deepdive-types.md while parked items remain).
- **Pending decisions** — open `/decision` work-in-progress.
- **Open story queues** — pointers to story-backlog files (e.g. M1-user-stories-backlog.md).

**Writers:** only skills should write to in-flight.md. Update `/queue-brainstorm`, `/brainstorm-feature`, `/start-conversation`, `/decision`, etc. to maintain it. No manual edits.

### Step 6: Parked-discussions migration (one-time cleanup)

Walk `docs/sessions/M1-deepdive-types.md` "Parked discussions" section. Each item routes to:

- **Gated** ("resolve when X happens", X is a future event) → migrate to relevant conversation handoff doc's `## Parked` section. If the gating event is sprint-specific, may also or instead become a forward-plan note.
- **Raw idea** ("we should think about Y later", no clear framing yet) → `/queue-brainstorm` as `idea` type (lite).
- **Partial framing ready to brainstorm** (has prompts, just paused) → `/queue-brainstorm` as `brainstorm` type (full).

After migration, the deepdive's parked-discussions section can be deleted (or replaced with a pointer to its successors).

Current parked-discussions entries to triage (from `M1-deepdive-types.md`):

1. "Note" as composable layer — gated (resolve after calendar visibility UX). Migrate to a conversation doc's `## Parked`.
2. Calendar visibility (in-flight) — gated. Migrate.
3. Event/holiday lifecycle (in-flight) — gated. Migrate.
4. Schema debate: behaviors model vs nullable fields — gated (resolve after user-feel taxonomy settles). Migrate.
5. Item motivation framing (have/want/neutral) — gated (resolve when chore module / family-mode lands). Likely brainstorm queue (partial framing).
6. Full chore support readiness — primitives plan — gated, partial framing. Brainstorm queue.
7. Antibiotic two-layer + behavior-conflict cases — partial framing. Brainstorm queue.
8. Project = list of todos / mini sprint — partial framing, ready for user-stories. Likely → user-stories backlog.
9. Candidate NS-9: Progressive disclosure / cognitive load — gated (escalate via `/decision` when EditItem behavior-management UI lands). Migrate as forward-plan note for that sprint, OR leave parked as-is until trigger.
10. Circle back: explain user's original logic + how behaviors model works — meta-task. Keep in conversation handoff `## Parked`.

---

## Behavior changes I should adopt

These belong in CLAUDE.md as standing guidelines:

1. **Triage placement proactively.** Don't ask "where should this go?" Decide and announce. User redirects if wrong.
2. **Drafts go to files, not chat.** Write proposed edits directly to target file (or session-doc Drafts section). Announce path + diff range. User corrects via "edit line N because Z."
3. **Open a conversation handoff doc at the start of any non-trivial thread.** Updated as conversation evolves.
4. **Skills are the only writers to `in-flight.md`.** Don't hand-edit.

---

## Execution order (don't deviate without flagging)

1. Step 1 — `docs/workflow.md` (anchor doc). Foundation everyone else points at.
2. Step 2 — Idea-type extension. Small. Adds value immediately.
3. Step 3 — `/forward-plan` skill. Small.
4. Step 4 — Conversation handoff convention + `/start-conversation` skill + CLAUDE.md drafts-to-files guideline. Paired bundle.
5. Step 5 — `in-flight.md` slim-down. Update skills to be the writers.
6. Step 6 — Parked-discussions migration. Last, after homes exist.

After Step 6, update CLAUDE.md to reference `workflow.md` as the master index. Add the four behavior changes to CLAUDE.md.

---

## Files to read first (next agent)

In this order:

1. **This file** — full plan.
2. `CLAUDE.md` — project guidelines + Critical Rules + Current Status.
3. `docs/sessions/M1-deepdive-arc-handoff.md` — the bigger conversation arc this side-quest sits inside.
4. `docs/in-flight.md` — current state.
5. `docs/brainstorm-queue.md` — example of project-grade scratch doc with structured entries.
6. `.claude/skills/queue-brainstorm/SKILL.md` — example of a workshopping-then-writing skill (model `/start-conversation` and `/forward-plan` after this).
7. `.claude/skills/brainstorm-feature/SKILL.md` — example of a multi-round thought-partnering skill.
8. `.claude/skills/user-stories/SKILL.md` — fixed-format skill pattern for reference.
9. `docs/sessions/M1-deepdive-types.md` — esp. "Parked discussions" section. Step 6 input.

---

## Open questions / things to confirm before/during execution

- **Conversation handoff slug naming** — proposed kebab-case topic. Confirm with user when first conversation doc lands.
- **`docs/workflow.md` format** — proposed sections above. Show user a draft before finalizing layout.
- **`idea` → `brainstorm` promotion path** — when `/brainstorm-feature` walks an `idea` entry, does it auto-upgrade to `brainstorm` shape during the session, or stay `idea` until promoted to story/decision/dropped? Decide during Step 2.
- **CLAUDE.md edit scope** — adding 4 behavior changes is significant. Show user the exact text before editing CLAUDE.md.

---

## Refinement first, then execute (added 2026-05-05)

User flagged at session end: **"I want to really refine workflow and rules of engagement before I pick things back up."**

Translation: the 6-step plan is signed off in shape but user wants a discussion pass on:

1. **Rules of engagement** — the four behavior changes proposed below ("Triage placement proactively," "Drafts go to files not chat," "Open conversation handoff at start of any non-trivial thread," "Skills are sole writers to in-flight.md") are draft. Pressure-test them before they land in CLAUDE.md.
2. **Step shapes** — each step has implementation choices that aren't locked. Examples: how `idea` vs `brainstorm` types differentiate during workshop; what `/start-conversation` should auto-detect vs ask; whether drafts-to-files behavior should be unconditional or scoped.
3. **Missing pieces** — user said "potentially other workflow things im missing?" — the next chat should explicitly invite that audit.

**Don't start at Step 1 implementation.** Start by walking the plan with the user, refining behavior rules, and only after sign-off-on-the-refined-plan begin Step 1.

## Suggested startup prompt for new chat

> Pick up the TilesApp workflow refactor — refinement pass before execution.
>
> Read `docs/sessions/workflow-refactor-handoff.md` first. The 6-step plan is signed off in shape but I want to refine workflow + rules of engagement before any code/file lands.
>
> Walk me through:
>
> 1. The four proposed behavior changes ("Behavior changes I should adopt" section). Pressure-test each — is this the right rule, is the scope right, are there edge cases?
> 2. Each of the 6 steps — surface the implementation choices that aren't locked yet (e.g. how `idea` vs `brainstorm` differ in workshop, what `/start-conversation` auto-detects, whether drafts-to-files is unconditional or scoped).
> 3. What I might be missing — explicitly invite gaps. Other workflow patterns I should formalize? Other doc types? Other skill triggers?
>
> Only after the refined plan is re-signed-off, start Step 1 (`docs/workflow.md`). Show the workflow.md structure draft before writing the file. Continue through steps in order, checking in at each step that requires a CLAUDE.md edit or layout-format approval.
