# Conversation handoff: deepdive-item-types

Wrapped: 2026-05-06 (temp)
Running doc: `docs/sessions/conversation-deepdive-item-types/running.md`

---

## What's done

- **Re-grounded the type/behavior model** against architecture (CONTEXT.md §3-§4). Confirmed: `items.behaviors[]` + `items.behavior_config{}` + `behavior_types` catalog drive everything; "type" is a derivation, not a column.
- **9 user-types → ~5 user-facing creation surfaces** (`+ Note` · `+ To-Do` · `+ Event` · `+ Tracked Item` · `+ Habit`). Reminder TBD.
- **3 backend behavior anchors confirmed:** `loggable` (rename of `recurring_habit`), `scheduled`, `completable` (NEW). Plus supporting: `list`, `alertable`. `countable` may collapse.
- **`completable` semantics locked:** manual mark-done mechanic only. Date-bounded / count-bounded completion are derived states, not separate behaviors. `done` is a derivation, never a stored field.
- **Decision 0013 written** — derivations registry pattern. Part 1 (registry) accepted in principle. Part 2 (materialization strategy) open. Pinned 2026-05-06. Sprint: M1-S7 (will resolve at S6.5 walk).
- **M1-S6.5 cleanup sprint inserted** between S6 and S7 — owns the type/behavior re-shape, derivations scaffold, schema migrations, canonical doc updates. S7 (Goals) gated on S6.5 landing.
- **Side-quest spawned:** `conversation-type-behavior-from-stories` — walks all 25 user-stories to populate 4 output catalogs (types / behaviors / properties / derivations). Drives S6.5 planning phase.
- **Workflow extensions landed:**
  - Pin schema extended to cover `docs/decisions/*` (status:open).
  - `/pm-in-flight` skill updated: decisions/* added as 4th pin source; Pending decisions section excludes pinned decisions (avoid dup, mirrors backlog count-only treatment).
  - New project-level `UserPromptSubmit` hook: chunk-discipline reminder injected on every prompt (≤25 lines, "how to approach" header on long blocks).

## What's next

- **Resume in the child convo** (`conversation-type-behavior-from-stories/running.md`) — that's where the walk happens.
- **Walk `docs/user-stories.md` story-by-story.** Burn fast through closed ones; depth-pass on the ~18 with `Gaps surfaced`. Capture into the matrix in child convo's `## Drafts`.
- **After matrix complete:** split into the 4 canonical homes per the placement table in S6.5-prep + child convo State.
- **At S6.5 entry:** transition decision 0013 status `open → accepted` once registry shape locks.
- **This convo (deepdive-item-types) stays paused** — re-enter only if synthesis questions need parent-level reframing.

## Files touched

- `docs/sessions/conversation-deepdive-item-types/running.md` — running doc, State + Drafts + Children populated.
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — new child convo, walk happens here.
- `docs/decisions/0013-derivations-registry.md` — new ADR, status:open, pinned 2026-05-06.
- `docs/decisions/README.md` — index row added for 0013.
- `docs/milestone-plan.md` — M1-S6.5 inserted; S7 line updated.
- `docs/sessions/M1-S6.5-prep.md` — new sprint prep doc with scope, output placement, walk plan, gating events, CR reminders.
- `docs/sessions/M1-S7-prep.md` — "Before this sprint" updated to depend on S6.5 instead of deepdive directly. Forward-plan note added for derivations registry.
- `docs/workflow.md` — pin schema extended to include `docs/decisions/*` (status:open).
- `.claude/skills/pm-in-flight/SKILL.md` — decisions/* as 4th pin source; Pending decisions excludes pinned (dedup exception).
- `.claude/settings.json` — created. UserPromptSubmit hook → chunk-discipline.ps1.
- `.claude/hooks/chunk-discipline.ps1` — created. Emits hook JSON with chunk-discipline reminder.

## Files to read first (next agent)

1. `docs/sessions/conversation-deepdive-item-types/running.md` — this convo's State + Children pointer.
2. `docs/sessions/conversation-type-behavior-from-stories/running.md` — child convo where work continues; resume here via `/pm-conversation-resume type-behavior-from-stories`.
3. `docs/sessions/M1-S6.5-prep.md` — sprint home; output placement table.
4. `docs/decisions/0013-derivations-registry.md` — the major output of this convo; read before walking stories so registry shape is loaded.
5. `docs/user-stories.md` — the corpus the child convo walks through.

## Key locked conventions / decisions

- "Type" = derivation from `behaviors[]` + config presence. Never a stored column.
- 5 user-facing creation surfaces (Note / To-Do / Event / Tracked Item / Habit). Reminder TBD.
- 3 backend anchors: `loggable`, `scheduled`, `completable`. Supporting: `list`, `alertable`.
- `done` = derivation, not stored. Three contributors: manual `completable` log · date-bounded `scheduled.ends_at` · count-bounded config.
- Derivations registry: Option A (pure functions) default; Option D (hybrid promotion) when pressure shows up. Per decision 0013.
- Pin schema covers 4 doc-families now (added decisions/* status:open).
- M1-S6.5 cleanup sprint owns the re-shape; S7 (Goals) builds on revised foundation.

## Out of scope (queued separate)

- The actual story walk → child convo `type-behavior-from-stories`.
- Per-log metadata primitive (Cluster D from parent walk) → flagged in child convo open questions; will land in matrix during walk.
- Bound-completion config (Cluster A) → flagged in child convo open questions; lean is config on `completable`.
- NS-9 candidate (Progressive disclosure) → forward-plan note in M1-S7-prep already; resolves at EditItem behavior-management UI work.
- Pause/resume primitive shape → decision 0012 already open; orthogonal to this thread.

## Drift flags surfaced

- `docs/data-model.md` — schema/entity changes upcoming (behaviors rename, `completable` add, `checklist` kill, behavior_types schema entries). Lands in S6.5; not editing now.
- `docs/ui-map.md` — new section needed for user-facing creation surfaces (or new `docs/design/item-types.md` — final placement decided during walk). Lands in S6.5.
- `.claude/skills/pm-in-flight/SKILL.md` — already updated for decisions pin source. Verify on next `/pm-in-flight` run that pinned decision 0013 surfaces correctly.

## Suggested startup prompt for new chat

> Resume `type-behavior-from-stories` via `/pm-conversation-resume type-behavior-from-stories`. That child convo drives the walk through `docs/user-stories.md` to populate the 4 catalogs (types / behaviors / properties / derivations) feeding M1-S6.5 planning. Read the child convo's State block first for resume entry (child folder: `docs/sessions/conversation-type-behavior-from-stories/running.md`). Parent deepdive (`deepdive-item-types`) is temp-wrapped — re-enter only if synthesis-level questions surface.
