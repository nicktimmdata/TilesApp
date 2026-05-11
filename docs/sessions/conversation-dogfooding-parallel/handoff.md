# Conversation handoff: dogfooding-parallel

Wrapped: 2026-05-07 (temp)
Running doc: `docs/sessions/conversation-dogfooding-parallel/running.md`
Side-quest of: `type-behavior-from-stories` (dogfood failure surfaced there)

---

## What's done

- Conversation doc scaffolded for two related items: folder-convention plan + parallel-window dogfood lessons.
- **Plan written** for Option B (formal conversations as folders, not flat `.md` files): target shape, skill-update list, 4-phase migration plan, cost estimate, 5 open questions, suggested execution path.
- **Dogfood lessons captured** (6 fixes) from the parallel-windows attempt earlier in the day on `type-behavior-from-stories`. Same content lives in parent State block; duplicated here for visibility.
- Side-quest linkage to parent conversation **NOT yet written** — user directive earlier was "stop writing to original conversation markdown." If the linkage is wanted, parent's State block needs a `Children:` line added manually or via a follow-up.

## What's next

- **Decide routing** for the folder-convention plan: ADR via `/pm-decision-explore` (decision 0014) **OR** lighter-touch backlog item via `/pm-backlog-add`. Plan recommends backlog-item-no-ADR since the change is reversible (`git mv` undo).
- **Audit pass** of all PM skill prompts for hardcoded `conversation-*.md` path references. Skills named in the plan section 2 are the obvious ones; spot-check brainstorm/backlog/decision/sprint-* skills for stragglers.
- **Phase-1 execution** is low-risk (skills coexist with both flat + folder forms). Can be done as one PR. Migration of existing 7-10 flat-form conversation files = Phase 2-3.
- **Handle parent linkage:** add `Children: dogfooding-parallel (started 2026-05-07)` line to `conversation-type-behavior-from-stories/running.md` State block when the user is OK touching it.

## Files touched

- `docs/sessions/conversation-dogfooding-parallel/running.md` — scaffolded with full plan + dogfood lessons in `## Drafts`.
- `docs/sessions/conversation-dogfooding-parallel-handoff.md` — this file.
- *(Not touched but planned)* parent conversation State block — Children link pending user direction.

## Files to read first (next agent)

1. `docs/sessions/conversation-dogfooding-parallel/running.md` — running doc + plan + dogfood lessons.
2. `docs/sessions/conversation-type-behavior-from-stories/running.md` — parent context where dogfood failure happened (State block §"Dogfood lessons").
3. `docs/sessions/conversation-type-behavior-from-stories/walk-windowA.md` / `walk-windowB.md` / `walk-windowC.md` — concrete examples of the naming-collision problem the folder convention solves.

## Key locked conventions / decisions

- _(none locked yet)_ — plan is in `## Drafts`, awaiting routing.

## Out of scope (queued separate)

- **Type-behavior-from-stories thread itself** — separate ongoing work; this side-quest is purely about workflow plumbing, not content.
- **Sub-doc auto-indexing inside folders** — open question §5.4. Lean: don't auto-index; let thread author choose.
- **Timestamped handoff archive** (multiple wraps over time) — open question §5.5. Lean: defer; current overwrite behavior is fine.

## Drift flags surfaced

- `CLAUDE.md` — Critical Rule 11 names `docs/sessions/conversation-*-handoff.md` glob; folder migration would update this path. **Surface only — no auto-edit.**
- `docs/workflow.md` — likely names session-doc paths in skill-catalog / "Rules of engagement" sections; needs audit pass at execution time.
- `docs/decisions/` — candidate ADR 0014 ("formal conversations are folders") if user routes the plan via `/pm-decision-explore`. Currently no ADR exists for this convention.
- `docs/backlog.md` — alternative landing place if user prefers lighter routing (no ADR).
- All PM skills under `.claude/skills/pm-*` — see plan §2 for the explicit list of skill files needing path-reference updates.

## Suggested startup prompt for new chat

> Pick up the `dogfooding-parallel` conversation. Plan for folder-based conversations (Option B from chat) is fully drafted in `docs/sessions/conversation-dogfooding-parallel/running.md` `## Drafts`. Decide routing first — ADR via `/pm-decision-explore` or lighter via `/pm-backlog-add`; plan recommends backlog (no ADR). Then sequence Phase 1 (skill updates with flat-form fallback) → Phase 2-3 (migrate existing files) → Phase 4 (drop fallback). Audit all PM skills for path references before Phase 1 ships.
