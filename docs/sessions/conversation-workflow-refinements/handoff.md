# Conversation handoff: workflow-refinements

Wrapped: 2026-05-14 (permanent)
Running doc: `docs/sessions/conversation-workflow-refinements/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

- **Scope 1 — User stories per-file.** Split `docs/user-stories.md` (32 stories) into per-file `docs/user-stories/NNN-{slug}.md` + `README.md` index. Frontmatter status vocab `new / shaped / planned / held / resolved` + optional `related_to: [dec-NNNN, M{X}-S{N}, US-NNN]`. Retargeted 10 skills (`pm-user-story-{add,explore}`, `pm-sprint-{wrap,start}`, `pm-in-flight`, `pm-help`, `pm-brainstorm-{add,explore}`, `pm-dogfood-triage`). Updated path refs in CLAUDE.md, workflow.md, brainstorm-queue.md, backlog.md, dec-0016, M1-S6.5-prep.md. Monolith deleted.
- **Scope 3 — Invariant gate.** Wrote `docs/invariants.md` w/ 3 v1 entries (inv-001 logs-as-source-of-truth, inv-002 no items-variant tables, inv-003 user-language-in-UI-strings) + 8 Candidates section. CLAUDE.md "Invariants gate" workflow rule added.
- **Scope 2 — Workflow rules as hooks.** New `.claude/hooks/workflow-rules.ps1` registered in `.claude/settings.json` (UserPromptSubmit) injects 5 drift-prone rules every turn: INVARIANTS / WRITERS / CONVO DOC / TRIAGE / ANNOUNCE. Pattern matches existing chunk-discipline.ps1.
- **Commit:** `223dca2` — `convo-state: workflow-refinements — 3 scopes shipped`. 53 files changed.

## What's next

- **No outstanding work on this thread.** Permanent wrap.
- Future invariant additions surface naturally via `/pm-sprint-wrap` Pass C drift sweep or when over/under-rejection patterns appear in chat.
- Sprint assignments for US-001 through US-007 (`M1-S1` through `M1-S5`) are best-guesses; user can correct via `/pm-user-story-explore` if exact history matters.

## Files touched

- `docs/user-stories/` — new dir, 32 per-story files + `README.md` index
- `docs/user-stories.md` — DELETED
- `docs/invariants.md` — NEW (3 v1 entries + Candidates)
- `.claude/hooks/workflow-rules.ps1` — NEW (UserPromptSubmit hook)
- `.claude/settings.json` — registered new hook
- 10 skill files (see commit body)
- `CLAUDE.md` — invariants gate rule + path refs
- `docs/workflow.md` — catalog + routing + Pin section + sprint-lifecycle + skill catalog updates
- `docs/brainstorm-queue.md`, `docs/backlog.md`, `docs/decisions/0016-item-lineage-architecture.md`, `docs/sessions/M1-S6.5-prep.md` — path refs

## Files to read first (next agent)

1. `docs/invariants.md` — auto-load gate; scan before surfacing any proposal.
2. `docs/user-stories/README.md` — new per-file corpus index.
3. `.claude/hooks/workflow-rules.ps1` — the every-turn reminders driving WORKFLOW RULES system message.
4. `CLAUDE.md` — invariants-gate rule (Workflow conventions section).
5. `docs/sessions/conversation-workflow-refinements/running.md` — this thread's full state if context needed.

## Key locked conventions / decisions

- **User stories = per-file w/ frontmatter status.** `docs/user-stories/NNN-{slug}.md`. Status vocab: `new` (drafted) → `shaped` (reviewed) → `planned` (sprinted) → `held` (paused w/ `held_for:`) → `resolved` (terminal w/ `resolution: shipped|dropped|superseded`).
- **Story IDs use `US-NNN` prefix.** Citations elsewhere should use this form.
- **Invariants gate mechanism.** `docs/invariants.md` = derived index of locked rules (cite back to CLAUDE.md CR-N / NS-N / dec-NNNN). v1 lean (3 entries); Candidates section is the growth path. Auto-loaded at session-start; scanned before every proposal.
- **Workflow-rules hook.** 5 rules injected every turn via UserPromptSubmit (parallel to chunk-discipline). Growable by editing `workflow-rules.ps1`.
- **Sprint readers use frontmatter, not title markers.** `/pm-sprint-{wrap,start}` scan `sprint:` frontmatter on per-story files; no more inline `*(planned — M1-S{N})*` title-tag drift.

## Out of scope (queued separate)

- **Sprint cleanup for US-001-007.** Best-guess sprint assignments (`M1-S1` through `M1-S5`); user corrects via `/pm-user-story-explore` if needed.
- **Handoff-drafts `(SN)` annotation drift.** `docs/design/handoff-drafts/01-05` reference stories by old numbering (`(S5)`, `(S7)`, `(S29)`). Cosmetic; left as historical snapshots.
- **Invariant entry growth.** 8 Candidates in `docs/invariants.md`; graduate when drift observed. Engineering-domain entries (CR5 migrations, NS-5 DB constraints) deferred because PM-user isn't the audience.
- **Conversation-doc reactive open hook.** Topic-detection too fuzzy for reliable hook. Stays as prose reminder, not enforcement.

## Drift flags surfaced

- `docs/decisions/` — arguably `docs/invariants.md` mechanism warrants an ADR locking the gate convention. **Lean: no.** Mechanism is in CLAUDE.md workflow rule + skill writers; ADR would duplicate without adding lock value. Surface if a future challenger questions the mechanism.
- Pre-existing working-tree state at session start (decisions 0001-0018 sweep, conversation-adr-status-accepted-principles, conversation-claude-design-executions, dec-0019, design/handoff-drafts 04-05, data-model.md) — NOT my work. Belongs to parallel threads. No action.

## Suggested startup prompt for new chat

> Workflow refinements landed (commit `223dca2`). Three things now live:
> (1) `docs/user-stories/` — 32 per-file stories w/ frontmatter status vocab; `README.md` indexes.
> (2) `docs/invariants.md` — auto-gate scanned before every proposal (v1: 3 entries).
> (3) `.claude/hooks/workflow-rules.ps1` — 5 drift-prone rules injected every turn (you'll see "WORKFLOW RULES ACTIVE" in system messages).
>
> Read `docs/invariants.md` first. Next sprint per `docs/milestone-plan.md`: M1-S7 (Goals). Don't start implementing until I confirm open decisions.
