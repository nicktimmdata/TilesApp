# Conversation handoff: workflow-refactor

Wrapped: 2026-05-06 (permanent)
Earlier checkpoints: 2026-05-05 (pass 1 — original 9-step refactor checkpoint)
Running doc: `docs/sessions/conversation-workflow-refactor/running.md`
Side-quest of: `docs/sessions/M1-deepdive-arc-handoff.md`
Original plan: `docs/sessions/workflow-refactor-handoff.md` (see "Refinement complete (2026-05-05)" section for original plan)

---

## What's done

PM workflow refactor landed across 11 commits (b3b9b8f → ecfb7b1).

**Skills (17 total under `/pm-{domain}-{verb}` convention):**
- Renamed: `/pm-decision-explore` · `/pm-sprint-start` · `/pm-sprint-wrap` · `/pm-user-story-add` · `/pm-brainstorm-add` · `/pm-brainstorm-explore`.
- New: `/pm-sprint-plan-add` · `/pm-conversation-start` · `/pm-conversation-resume` · `/pm-conversation-wrap` · `/pm-backlog-add` · `/pm-dogfood-add` · `/pm` (router) · `/pm-help` · `/pm-hold-this` · `/pm-in-flight` · barebones `/pm-backlog-explore` · `/pm-user-story-explore` · `/pm-dogfood-triage`.

**Docs:**
- `docs/workflow.md` (new — 7 sections: where rules live · structural docs · conversation docs · rules of engagement · skill naming · "if you want X" lookup · skill matrix · drafts mechanism · maintenance).
- `docs/in-flight.md` deleted; `/pm-in-flight` derives the active-state index live from canonical sources.
- `docs/backlog.md` slimmed to 4 sections (Needs triage · Build-when · Edge cases · Tunables); "Open design decisions" section removed — significant decisions live in `decisions/` as status:open ADRs, mushy framings in `brainstorm-queue.md`.
- `docs/decisions/` got 5 new status:open ADRs (0007 Archive UX · 0008 NFC binding cardinality · 0009 picker BottomSheet · 0010 route stack · 0011 capture-surface parity) + auto-maintained `README.md` index.
- `docs/dogfooding-log.md` seeded.
- `docs/data-model.md` got "Proposed schema changes" section.
- `CLAUDE.md` adds Workflow conventions section (4 named rules: Triage proactively · Drafts to files · Conversation doc on non-trivial threads · Read the doc header before writing) + Interaction style + bloat discipline + three-way precedence (CLAUDE.md > workflow.md > memory). Critical Rules updated.
- `docs/coding-guidelines.md` deleted (was a misfile from earlier — generic guidelines stay above-divider in CLAUDE.md per user direction).
- `docs/design/README.md` got TilesApp file inventory + locked decisions (moved out of CLAUDE.md).

**Locked behaviors:**
- B-rules renamed to mnemonic: Triage / Drafts / Conversation / Header.
- `/pm-conversation-start` reactive (retro-open) trigger replaces predictive.
- `/pm-conversation-wrap` defaults to temp; permanent only on explicit user instruction.
- `/pm-sprint-wrap` Steps 3 + 3.5 + 3.6 collapsed into single Step 3 with Passes A-D + walk-or-batch framing (no wall of text).
- Multi-output `/pm-brainstorm-explore` (one walk → 0+ decisions / 0+ backlog / 0+ stories).
- Canonical docs name their writer skill in a `**Writers:**` block at top.
- 5 mushy entries migrated to `brainstorm-queue.md` as `idea` type.

## What's next

Workflow live. First exercise will be the next sprint kickoff (M1-S7 — Goals).

- `/pm-sprint-start` for M1-S7. Sprint prep at `docs/sessions/M1-S7-prep.md` already has forward-plan note for NS-9 candidate (progressive disclosure) when EditItem behavior-management UI lands.
- Watch for friction on first invocation of barebones skills (`/pm-backlog-explore`, `/pm-user-story-explore`, `/pm-dogfood-triage`); refine each after first real use.
- User-story format extension (Maturity tag · LOE · plausibility) is queued separate; pairs with `/pm-user-story-explore` refinement.
- `decisions/` status:open ADRs (0007-0011) carry `revisit_at` triggers — `/pm-sprint-wrap` Pass D surfaces them when triggered.

## Files touched

11 commits across the arc; see `git log b3b9b8f..ecfb7b1 --oneline` for full list. Major surfaces:

- `.claude/skills/pm-*` (17 skills)
- `CLAUDE.md` · `CONTEXT.md` (footer ref) · `docs/workflow.md` · `docs/backlog.md` · `docs/brainstorm-queue.md` · `docs/data-model.md` · `docs/decisions/0007-0011*.md` + `README.md` · `docs/dogfooding-log.md` · `docs/design/README.md` · `docs/milestone-plan.md` · `docs/sessions/M1-S7-prep.md` · `docs/sessions/M1-deepdive-types.md`
- `docs/in-flight.md` deleted

## Files to read first (next agent)

If continuing workflow refinement, in this order:

1. `CLAUDE.md` — current invariants + Workflow conventions section.
2. `docs/workflow.md` — full operational rules + skill catalog.
3. `docs/sessions/conversation-workflow-refactor/running.md` — running doc with full pass-1 + pass-2 + pass-3 history (this conversation).
4. Specific skill body for any skill you're touching: `.claude/skills/pm-{name}/SKILL.md`.

## Key locked conventions / decisions

- All PM workflow skills follow `/pm-{domain}-{verb}`. Verb glossary: `-start` `-wrap` `-resume` `-add` `-explore` `-triage`.
- Three-way precedence: CLAUDE.md (invariants) > workflow.md (operational) > memory (per-user). No content duplication.
- Conversation docs: `conversation-{slug}.md` (running) + `conversation-{slug}-handoff.md` (re-entry).
- Sprint prep accumulates pre-sprint via `/pm-sprint-plan-add`; read-locked at `/pm-sprint-start`.
- `/pm-in-flight` derives state from canonical sources; no mirror file.
- Significant design decisions live in `docs/decisions/` (with `status: open` if deferred). Mushy framings live in `brainstorm-queue.md`. Backlog holds deliverables + symptoms + tunables.

## Out of scope (queued separate)

- User-story format extension (Maturity tag · LOE · plausibility fields).
- M1-user-stories-backlog.md → user-stories.md final consolidation (user owns; partial walk done in commit `c5047fd`).
- `/pm-backlog-explore` · `/pm-user-story-explore` · `/pm-dogfood-triage` barebones — refine each after first real invocation.

## Drift flags surfaced

All drift caught and applied in-arc — no outstanding flags. Final sweep (commit `ecfb7b1`) caught 3 stragglers (workflow.md duplicate row · /pm meta-router missing rows · /pm-conversation-resume Held buffer check).

## Suggested startup prompt for new chat

> Workflow refactor permanent-wrapped 2026-05-06 (arc handoff `docs/sessions/conversation-workflow-refactor/handoff.md`). PM skills are live under `/pm-{domain}-{verb}`. Start the next sprint with `/pm-sprint-start` — it'll detect M1-S7 (Goals) is next per `docs/milestone-plan.md` and walk the prep doc. Run `/pm-help` for the full skill list, or `/pm-in-flight` to see what's active across the project.
