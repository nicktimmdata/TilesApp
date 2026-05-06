# Conversation handoff: workflow-refactor

Wrapped: temp (last touched 2026-05-06 — pass 2 in progress)
Earlier checkpoints: 2026-05-05 (pass 1 — original 9-step refactor checkpoint)
Running doc: `docs/sessions/conversation-workflow-refactor.md`
Side-quest of: `docs/sessions/M1-deepdive-arc-handoff.md`
Original plan: `docs/sessions/workflow-refactor-handoff.md` (see "Refinement complete (2026-05-05)" section for final plan)

---

## What's done

- Refinement walkthrough complete; all conventions locked.
- 17 PM skills defined under `/pm-{domain}-{verb}` convention.
- All 9 execution steps complete (2026-05-05).

1. ✅ Step 1 — `docs/workflow.md`
2. ✅ Step 2 — 6 skill folders renamed to `/pm-` prefix; frontmatter + bodies + live-doc refs updated
3. ✅ Step 3 — 11 new SKILL.md files scaffolded
4. ✅ Step 4 — existing skills updated (idea/brainstorm split, decision README index + supersedes + deprecated, sprint-wrap full workflow check Step 3.6, slug refs swept)
5. ✅ Step 5 — `docs/in-flight.md` slimmed to 5-section pointer index
6. ✅ Step 6 — `Needs triage` section added to `docs/backlog.md`
7. ✅ Step 7 — `docs/dogfooding-log.md` seeded
8. ✅ Step 8 — parked discussions migrated (5/6/7 → brainstorm idea, 9 → M1-S7 forward-plan, others left parked under explicit disposition header)
9. ✅ Step 9 — `CLAUDE.md` rewritten with Workflow conventions section (B1–B4), workflow.md pointer, three-way precedence, bloat discipline; Critical Rules 11/12/13 updated.

## What's next

Working tree has all the output. Commit + ship.

- User to invoke `/pm-sprint-wrap` (now uses new full workflow check) — OR manual commit if wrap is overkill for a tooling-only refactor.
- After commit, the new conventions are live. Next sprint kickoff will exercise `/pm-sprint-start` against the locked workflow.

## Files touched

- `docs/workflow.md` (created)
- `docs/sessions/workflow-refactor-handoff.md` (added "Refinement complete" section)
- `docs/sessions/conversation-workflow-refactor.md` (running doc — Drafts has full locked-conventions snapshot, file↔skill matrix, deferred items)
- `~/.claude/.../memory/feedback_text_block_discipline.md` (saved + tightened)

## Files to read first (next agent)

In this order:

1. **This file** — handoff summary.
2. `docs/sessions/conversation-workflow-refactor.md` — running synthesis. Drafts area has all locked conventions, skill matrix, deferred items. **Most important.**
3. `docs/sessions/workflow-refactor-handoff.md` "Refinement complete" section — final plan + 9-step execution order.
4. `docs/workflow.md` — Step 1 output. Authoritative for naming + routing + conventions.
5. `CLAUDE.md` — current rules (will be rewritten last).
6. Existing skills under `.claude/skills/` — to inform rename + scaffold work.

## Key locked conventions (one-line each)

- All PM skills prefixed `/pm-`. Verb glossary: `-start` `-wrap` `-resume` `-add` `-explore` `-triage`.
- Conversation docs: `conversation-{slug}.md` (running) + `-{YYYYMMDD_HHMMSS}.md` (children) + `-handoff.md` (terse re-entry).
- Sprint prep accumulates before sprint via /pm-sprint-plan-add; /pm-sprint-start locks it; read-only after.
- /pm-sprint-wrap runs full workflow check (cross-references commits + drift-flags downstream docs).
- /pm-conversation-wrap runs same drift check on proposed changes.
- in-flight.md = 5 sections, dated entries, skills-only writers.
- Backlog 5 sections (Needs triage NEW). /pm-decision-explore back-links resolved Open design decisions.
- Drafts mechanism: optional, write to file, CLI diff renders. Remote diff via link click.
- Three-way split: CLAUDE.md (invariants) + workflow.md (operational) + memory (per-user).

## Out of scope (queued separate)

- User-story format extension (Maturity tag, LOE, plausibility).
- M1-user-stories-backlog.md → user-stories.md migration.
- /pm-dogfood-triage internals (refine when first capture chat happens).
- Maturity-label tagging on user-stories.md (user handles).

## Suggested startup prompt for new chat

> Continue the TilesApp workflow refactor execution.
>
> Read `docs/sessions/conversation-workflow-refactor-handoff.md` first, then the running synthesis at `docs/sessions/conversation-workflow-refactor.md` (Drafts area), then the final plan in `docs/sessions/workflow-refactor-handoff.md` ("Refinement complete (2026-05-05)" section).
>
> Step 1 (`docs/workflow.md`) is complete. Resume at Step 2 — rename existing 6 skill folders to `/pm-` prefix. Then Step 3 (scaffold 11 new SKILLs). Work through the 9-step execution order; CLAUDE.md rewrite is last.
>
> Caveman lite mode active. Auto mode active. Text-block discipline (chunk responses, ≤25 lines per turn when iterating) is saved as memory.
