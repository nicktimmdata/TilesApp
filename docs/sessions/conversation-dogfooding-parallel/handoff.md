# Conversation handoff: dogfooding-parallel

Wrapped: 2026-05-11 (permanent)
Running doc: `docs/sessions/conversation-dogfooding-parallel/running.md`
Side-quest of: `type-behavior-from-stories` (dogfood failure surfaced there)

---

## What's done

Both items in this thread shipped via plan `docs/superpowers/plans/2026-05-11-conversation-folders.md` (subagent-driven execution, 16 tasks, 7 phases).

### Item 1 — Folder convention (Phases 1-5)

- **Phase 1.** All 5 PM skills updated to support folder form with flat-form fallback: `pm-conversation-start`, `pm-conversation-resume`, `pm-conversation-wrap`, `pm-in-flight`, `pm-hold-this`. Plus `docs/workflow.md` path tables + `CLAUDE.md` CR11 globs.
- **Phase 2.** 4 permanent-wrapped conversations migrated: `workflow-refactor`, `in-flight-refinement`, `hold-this-hook`, `user-stories`.
- **Phase 3.** 4 temp-wrapped conversations migrated: `deepdive-item-types`, `dogfooding-parallel` (this thread), `friday-logoff-deepdive`, `snowflake-smoke-test-design`. Plus `type-behavior-from-stories` w/ its 6 sub-docs renamed (drop parent-slug prefix → `walk-windowA.md`, `walk-windowB.md`, `walk-windowC.md`, `synthesis.md`, `synthesis-windowB.md`, `synthesis-paired.md`). `## Sub-docs` index added to parent running.md.
- **Phase 4.** 2 active conversations migrated: `schema-dbml-adoption` (still active), `habit-routine-tracker` (permanent-wrapped — state drift caught mid-execution; handled inline).
- **Phase 5.** Flat-form fallback dropped from 4 skills. Skills now folder-form only.

### Item 2 — Parallel-walk protocol (Phase 6)

- New `## Parallel-walk protocol` section added to `docs/workflow.md:130`. 6 rules formalized from the 2026-05-07 dogfood failure:
  1. One sub-doc per window from turn 1 (folder convention is the structural enabler).
  2. State block append-only during parallel work; tagged author + timestamp.
  3. Never delete parallel-walk evidence — redundancy IS the signal.
  4. Synthesis only valid with 2 truly independent walks.
  5. No "leans" without parallel data — output is TBD or data points on each side.
  6. Start each window via `/pm-conversation-start` at turn 1; no mid-thread branching.

### State after migration

- **11 conversation folders** under `docs/sessions/`. Glob `ls docs/sessions/conversation-*.md` = empty (no flat orphans).
- **5 open questions** from plan resolved with the recommended leans (filename `running.md`, slug-only resume arg, fallback dropped at Phase 5, sub-doc auto-index = no, timestamped handoffs = no).
- **No ADR opened** for folder convention — plan recommended backlog over ADR; in practice no doc was needed (skills + workflow.md capture the convention).

---

## What's next

Nothing for this thread. Permanently wrapped.

Follow-on work (NOT in this thread's scope):

- **Stale cross-refs in dirty user files** — Tasks 9 and 10 SKIPPED cross-ref updates in files with uncommitted user changes (CONTEXT.md, docs/backlog.md, docs/data-model.md, docs/decisions/README.md, docs/design/README.md, docs/sessions/M1-S7-prep.md, docs/ui-map.md, docs/user-stories.md). These files still contain stale `conversation-{slug}.md` or `-handoff.md` references. Sweep manually when user commits the pending work.
- **Orphan handoff files** — `docs/sessions/workflow-refactor-handoff.md` and `docs/sessions/M1-deepdive-arc-handoff.md` exist without `conversation-` prefix (pre-existing oddballs). Not migrated. Decide whether to delete, rename, or leave.

---

## Files touched

### Plan + skills
- `docs/superpowers/plans/2026-05-11-conversation-folders.md` — full implementation plan.
- `.claude/skills/pm-conversation-start/SKILL.md` — folder scaffold.
- `.claude/skills/pm-conversation-resume/SKILL.md` — folder-only lookup (post-fallback drop).
- `.claude/skills/pm-conversation-wrap/SKILL.md` — folder-only write.
- `.claude/skills/pm-in-flight/SKILL.md` — folder-only glob + sub-doc dedup rule.
- `.claude/skills/pm-hold-this/SKILL.md` — folder-only target resolution.

### Docs
- `docs/workflow.md` — path tables + parallel-walk protocol section.
- `CLAUDE.md` — CR11 + read-doc-header glob.

### Migrations (11 folders, ~25 files moved)
- `docs/sessions/conversation-{workflow-refactor,in-flight-refinement,hold-this-hook,user-stories,deepdive-item-types,dogfooding-parallel,friday-logoff-deepdive,snowflake-smoke-test-design,type-behavior-from-stories,schema-dbml-adoption,habit-routine-tracker}/` — each contains `running.md` + (optional) `handoff.md` + (type-behavior only) 6 sub-docs.

---

## Key locked conventions / decisions

- **Conversation = folder.** Canonical doc = `conversation-{slug}/running.md`. Handoff = `conversation-{slug}/handoff.md`. Sub-docs free-form inside the folder.
- **Sub-docs in `running.md` `## Sub-docs` index** (optional, thread-author maintained).
- **Parallel-walk protocol** locked at `docs/workflow.md:130`.
- **Folder convention NOT an ADR** — captured in skills + workflow.md; no `decisions/` entry. Decision was "reversible enough."

---

## Out of scope

Nothing carried forward.

---

## Drift flags surfaced

None outstanding. (Pre-execution drift flags resolved by execution.)

Stale references in user's currently-uncommitted files will need a sweep once user commits pending work — see "Follow-on work" above.

---

## Suggested startup prompt for new chat

> The `dogfooding-parallel` conversation is permanently wrapped. Folder convention + parallel-walk protocol both shipped. If new parallel-walk friction surfaces, capture as a fresh conversation or update `docs/workflow.md:130 ## Parallel-walk protocol` directly.
