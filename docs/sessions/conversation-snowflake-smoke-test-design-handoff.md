# Conversation handoff: snowflake-smoke-test-design

Wrapped: 2026-05-09 (temp)
Running doc: `docs/sessions/conversation-snowflake-smoke-test-design.md`

---

## What's done

- **Use-cases approved by user** (verbal: "drafts approved - looking to move to deploy"). DRAFT notice still present at top of `snowflake/use-cases/{migraine,amoxicillin,weekend-tracker}.md` — user has not explicitly stripped, defer until next chat.
- **Plan execution started.** 15 commits landed on `dev` branch (Tasks 1-12 + 16-17 of 18-task plan). All SQL files written byte-exact from plan, all agent-instruction Markdown written byte-exact:
  - `snowflake/migrations/001_init.sql` + `002_seed_behavior_types.sql` + `003_seed_label_types.sql` + `004_seed_property_defs.sql`
  - `snowflake/queries/v_last_logged.sql` + `v_done.sql` + `v_period_count.sql` + `v_goal_met.sql` + `v_cycle_window.sql` + `v_aged_out.sql` + `v_soft_due_hint.sql` + `rebuild_from_logs.sql` + `smoke_test_rebuild.sql`
  - `snowflake/agent-instructions/run-loop.md` + `coordinator.md`
  - `snowflake/README.md` + `.gitignore` + `runs/.gitkeep`
- **13 SQL files copied to parallel repo** `C:/Users/NickWork/Code/TilesAppSnowflake/TilesApp/` on branch `feature/tpch-staging-init`, commit `cbca94f`. Flat folder per user request. Intended for manual paste into Snowflake UI for the materialization gate.
- **Subagent-driven-development skill used** (superpowers:subagent-driven-development). Tasks 1, 2 ran full skill cycle (implementer + spec review + code quality review). Tasks 3-12 batched into one subagent (per-task review skipped — mechanical paste from spec). Tasks 16-17 batched similarly. **Deviation noted:** for verbatim-paste tasks, batch-without-per-task-review trade was made; surface for skill-feedback if revisited.
- **Snow CLI hang root-caused.** snow sql v3.16.0 from Claude Code shell sandbox: loads `user_inputs/snowflake_key/rsa_key.p8` PEM successfully, then logging crashes silently inside `secure_path.py` → `EXIT=0` with empty stdout. Log rotation `PermissionError` on `~/.snowflake/logs/snowflake-cli.log` was a symptom; persisted after log file deletion. Cortex Code agent's bash tool can run `cortex connections list` (reads local toml) but cannot execute SQL via the agent's `sql_execute` tool — that requires `--dangerously-allow-all-tool-calls`, which the Claude Code auto-mode classifier permanently denies even with `.claude/settings.local.json` allow rule (self-perm-modification of agent autonomy is hard-blocked). User confirmed snow CLI works in their other Claude chats (deployed dbt project there) — diff cause unknown.

## What's next

**Decision pending: pivot off Snowflake to SQLite.**

User raised this at end of session: *"none of this is going to work without the snow CLI working anyway. Probably faster to test locally on a different database method..."*

Recommendation (offered, not confirmed): **SQLite.**

- Production target anyway. Port-back map already documented in `snowflake/README.md` (`VARIANT→TEXT`, `TIMESTAMP_NTZ→TEXT ISO8601`, `BOOLEAN→INTEGER`, `payload:field::int→json_extract(payload, '$.field')`, recursive CTE unchanged).
- `migrations/sqlite/` dir already exists for production migrations.
- better-sqlite3 already installed for unit tests.
- File-per-use-case isolation works (`tiles_migraine.db`, `tiles_amoxicillin.db`, `tiles_weekend_tracker.db`).
- DB4S (`https://sqlitebrowser.org`) recommended as the UI.

If user confirms SQLite pivot: dispatch a translation subagent to mechanically port the 13 SQL files using the port-back map. Tasks 13-15 (PowerShell apply scripts) and Task 18 (validation gate) need rewrite to wrap sqlite3 CLI / better-sqlite3 instead of cortex/snow.

If user wants to keep Snowflake path: blocker is whatever's wrong with snow CLI in Claude Code shell sandbox specifically. Worth a separate debug session — they got it working elsewhere, so something is environmental to this Claude session.

**Lower-priority side cleanup:**
- Strip `DRAFT — review before agent dispatch` notice from `snowflake/use-cases/{migraine,amoxicillin,weekend-tracker}.md`.
- Decide fate of `TilesAppSnowflake/TilesApp/` flat-copy — keep as Snowflake-target artifacts, or delete if SQLite pivot chosen.

## Files touched

### Main repo (`TilesApp`, branch `dev`)
- `snowflake/README.md` — created (Task 1).
- `snowflake/.gitignore` — created (Task 1).
- `snowflake/runs/.gitkeep` — created (Task 1).
- `snowflake/migrations/001_init.sql` — created (Task 2; 226 lines, 12-table baseline).
- `snowflake/migrations/002_seed_behavior_types.sql` — created (Task 3).
- `snowflake/migrations/003_seed_label_types.sql` — created (Task 4).
- `snowflake/migrations/004_seed_property_defs.sql` — created (Task 5).
- `snowflake/queries/v_last_logged.sql` + `v_done.sql` + `v_period_count.sql` + `v_goal_met.sql` + `v_cycle_window.sql` + `v_aged_out.sql` + `v_soft_due_hint.sql` — created (Tasks 6-10).
- `snowflake/queries/rebuild_from_logs.sql` — created (Task 11).
- `snowflake/queries/smoke_test_rebuild.sql` — created (Task 12).
- `snowflake/agent-instructions/run-loop.md` — created (Task 16).
- `snowflake/agent-instructions/coordinator.md` — created (Task 17).
- `.claude/settings.local.json` — user added `Bash(cortex *--dangerously-allow-all-tool-calls*)` allow rule (auto-mode classifier still denies; rule is moot but left in place).

### Parallel repo (`TilesAppSnowflake`, branch `feature/tpch-staging-init`)
- `TilesApp/{13 SQL files}` — copied flat from main repo, commit `cbca94f`.

## Files to read first (next agent)

1. **This handoff** (you're reading it).
2. **Running doc** `docs/sessions/conversation-snowflake-smoke-test-design.md` — full prior-session State + locked conventions.
3. **Pivot decision context:** `snowflake/README.md` — port-back map (mechanical translation table for SQLite pivot).
4. **Plan** `docs/superpowers/plans/2026-05-08-snowflake-smoke-test.md` — 18-task plan; Tasks 13-15 + 18 need rewrite if pivoting.
5. **Spec** `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` — design rationale; check whether Approach A (Snowflake) assumption needs revision.
6. **Use-case files** `snowflake/use-cases/migraine.md` + `amoxicillin.md` + `weekend-tracker.md` — agent input scenarios; DRAFT notice still present.
7. **Decision 0014** `docs/decisions/0014-item-property-storage-architecture.md` — B′ + write-path invariant + checklist note (status: open).

## Key locked conventions / decisions

Carry forward from prior wraps + this session:

- **Antibiotic ghost-row spawn** (smoke-test scope, S6.5 input).
- **Template field propagation (lean):** most fields propagate to all descendants via `origin_id` 1-hop fallback.
- **Sub-list shape:** list-typed CHILD item w/ `recurs_with_parent`=TRUE flag + inherited schedule. NOT a separate template.
- **Skipped cycle stats:** `lifecycle:cycle_skipped` excluded from numerator + denominator.
- **Course extension mechanism (amox S4):** log missed slot, append +1 dose at next 7AM/7PM after `course_end_date`, link via `lifecycle:course_extended`.
- **Use-template vs duplicate at clone time (amox S2/6/8/10):** kid 1 = use-template; kid 2 = duplicate-as-fresh-root.

**New this session:**
- **DB name `TILES_HARNESS_VALIDATION`** picked for the harness validation gate (matches plan Task 18 throwaway DB convention). Reserve if Snowflake path resumes.
- **Snow CLI is non-functional in Claude Code shell sandbox.** Don't waste time retrying without diagnosing the env diff first.

## Out of scope (queued separate)

- **Plan Tasks 13-15** — PS apply scripts; halted because SQL-exec primitive depends on pivot decision.
- **Plan Task 18** — validation gate; halted (no live DB).
- **Coordinator brainstorm + canonical migrations** — downstream of agent runs that haven't started.
- **`docs/data-model.md` catalog update** — still deferred to S6.5 walk (drift-flagged from prior wraps).
- **`docs/decisions/0013-derivations-registry.md` Friday additions** — still pending S6.5 reconcile.
- **`countable` behavior collapse decision** — surfaces during agent runs or S6.5 walk.
- **Multi-kid amoxicillin handling** — locked via use-case file; ADR addendum at S6.5.
- **Skip-a-weekend lifecycle event shape** — locked via use-case file; ADR addendum at S6.5.
- **SQLite port-back migrations** — held; if SQLite pivot chosen this session promotes from "queued" to "active".

## Drift flags surfaced

- **`docs/superpowers/plans/2026-05-08-snowflake-smoke-test.md`** — Tasks 13-15 wrap `cortex sql` (which doesn't exist as a subcommand) and `snow sql -f` (hangs in our shell). Task 18 validation also hits this. If pivoting to SQLite, these tasks need full rewrite, not just dialect swap.
- **`docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md`** — Approach A (Snowflake one-DB-per-use-case) was the chosen architecture. Pivoting to SQLite preserves file-per-use-case but loses the cloud-warehouse + VARIANT-native rationale; spec may need a §Pivot note or fork to a sister SQLite spec.
- **`snowflake/use-cases/{migraine,amoxicillin,weekend-tracker}.md`** — DRAFT notice still present despite verbal approval; strip on next session unless user defers further.
- **`TilesAppSnowflake/TilesApp/`** — new flat-copy artifact lives in parallel repo on `feature/tpch-staging-init`. If SQLite pivot, decide whether to delete or keep as historical Snowflake-target reference.
- **`.claude/settings.local.json`** — `Bash(cortex *--dangerously-allow-all-tool-calls*)` rule added but ineffective due to auto-mode classifier hard-block. Keep, remove, or replace with a more-specific rule if Snowflake path resumes.
- **`docs/data-model.md`** — still drift-flagged from prior wraps (sub-list semantics, ghost-row spine). Reaffirmed.
- **`docs/decisions/0014-item-property-storage-architecture.md`** — Notes still need the four lean-locks (ghost-row spawn, template propagation, sub-list `recurs_with_parent`, skipped-cycle stats) at S6.5 reconcile. Reaffirmed.
- **`docs/CONTEXT.md` §4** — schema deltas held until canonical migrations finalize (whichever DB).
- **`migrations/sqlite/`** — if SQLite pivot, this dir gets the canonical migration files written directly (no port-back step needed).
- **`docs/ui-map.md`** — calendar / per-recurrence view surface still pending S6.5 UI walk.
- **`docs/backlog.md`** — no new entries this session.

## Suggested startup prompt for new chat

> Resume `snowflake-smoke-test-design` via `/pm-conversation-resume snowflake-smoke-test-design`. Last session: Snow CLI hangs in Claude Code shell sandbox, blocking the harness validation gate (and downstream agent runs). 13 SQL files written byte-exact from plan and committed to `dev` (15 commits, Tasks 1-12 + 16-17 of 18). Same 13 files copied flat to `TilesAppSnowflake/TilesApp/` on `feature/tpch-staging-init` for manual Snowflake-UI paste if needed. **Decision needed first:** pivot to SQLite (recommended — production target anyway, port-back map in `snowflake/README.md` is mechanical, DB4S as UI), or keep Snowflake path and debug what's environmental about this Claude session vs your working chat. Pivot reshapes Tasks 13-15 + 18 to wrap sqlite3 CLI / better-sqlite3 instead of cortex/snow.
