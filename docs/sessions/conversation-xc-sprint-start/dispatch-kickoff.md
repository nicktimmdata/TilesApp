# Xc dispatch kickoff (paste into new chat)

**Use this prompt to start the execution session in a fresh Claude Code window.** Project: TilesApp (`C:\Users\NickWork\Code\TilesApp`). Branch: `dev`.

---

## Paste-ready prompt

> Execute the M1-S6.14 Xc Quantity/Intent implementation plan at `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md`.
>
> Required sub-skill: `superpowers:subagent-driven-development` (the plan's header names it).
>
> **CRITICAL — read the `## Resolutions 2026-05-20 (OVERRIDES — read FIRST)` block at the top of the plan before any other section.** It binds four decisions (R1-R4) that override later sections of the same plan. R3 supersedes Task 12 Steps 2-3 (CreateItem builder is a bottom sheet w/ atomic-commit transaction, NOT a force-save + route push). R4 introduces a NEW Task 0 (chokepoint `regenBehaviorConfig` consolidation into `itemsDao` + `recordAction`) that must run BEFORE Task 1.
>
> Execution order: Task 0 (R4) → Task 1 → Task 2 → ... → Task 17. Use TDD per CR9 (write failing test, then implement, then verify). Commit per task per the plan's "Commit" sub-step.
>
> Sprint context (from `CLAUDE.md` Current Status as of 2026-05-20):
> - Just shipped: M1-S6.13 Xb Scheduling
> - This sprint: Xc Quantity/Intent — `pd-intent` 2-radio in EditItem, `count_target` num, `pd-checklist`, per-log-fields bottom-sheet (`PerLogFieldsSheet`), `threshold_hours` per dec-0024 Amendment, custom-field UI on Tracker/Habit per dec-0025
> - Migration 018 widens `property_defs` w/ `parent_item_id` + `locked_to_parent` cols via SQLite copy-and-swap
> - Disney 12x rides as e2e dogfood case (Task 15)
>
> Standing rules: CLAUDE.md Critical Rules apply (especially CR1 read CONTEXT.md, CR4 event-sourced through `action_logs`, CR5 migrations append-only, CR9 TDD for critical logic). Honor `docs/invariants.md` before surfacing any new proposal.
>
> Phone smoke at end (Task 15 → Task 16) before sprint wrap. Final commit + sprint label per Task 17.
>
> Start by reading the Resolutions block, then Task 0, then proceed.

---

## Notes for user (do NOT paste above)

- **Plan file path** is absolute clear: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md`. The non-`_fresh` variant was deleted as part of this dispatch (2026-05-20).
- **Resolutions block** is at lines ~13-65 of the fresh plan. Spans R1 (logFieldsResolve async — no change), R2 (locked_to_parent=0 hardcode — no change), R3 (sheet+atomic supersedes Task 12 Steps 2-3), R4 (NEW Task 0 chokepoint regen).
- **Convo doc** for this thread = `docs/sessions/conversation-xc-sprint-start/`. Resume via `/pm-conversation-resume xc-sprint-start` in a new session if context is needed beyond the kickoff above.
- **Backlog entry to file when dispatch starts**: `audit_regen_coverage` (Needs-triage) — see R4 last line.
- **Sprint wrap** uses `/pm-sprint-wrap` per Task 16.
