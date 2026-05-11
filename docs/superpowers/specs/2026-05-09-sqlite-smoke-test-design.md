# SQLite smoke-test design (2026-05-09)

> **Writers:** none (one-off design doc per `superpowers:brainstorming` skill). Forked 2026-05-09 from [`2026-05-08-snowflake-smoke-test-design.md`](2026-05-08-snowflake-smoke-test-design.md) after `snow` CLI proved non-functional in the Claude Code shell sandbox. Iteration sandbox swapped from Snowflake to SQLite. Production target is SQLite anyway, so the port-back step disappears — canonical migrations land directly.

## Goal

Smoke-test the post-S6.5 TilesApp data model in SQLite before committing to it as production-canonical migrations. Use a one-`.db`-file-per-use-case sandbox to surface model friction — at insert time and at query time — against actual user-story scenarios. Friction surfaced here costs a SQL edit; surfaced after Phase-1 mobile build begins costs a migration + DAO rewrite + dev-client rebuild.

The test is **iteration-driven, not coverage-driven**. Each parallel agent walks its use case's scenarios in narrative order, inserting data step by step and asking — at each step — whether the model can answer the question that scenario raises. Pass/awkward/blocked is recorded. At the end, all agents' final schemas and scenario logs are compared; shared deltas become canonical SQLite migrations.

## Why now

M1-S6.5 is queued to land:
- Behaviors reshape (`recurring_habit` → `loggable`; add `completable`; drop `checklist` as behavior — it's a `property_def` per dec-0014 T1 supersede).
- B′ property storage (per [dec-0014](../../decisions/0014-item-property-storage-architecture.md)): `property_defs` global registry + `item_properties` per-item value + `behavior_types.required_properties` referencing by name.
- T2 lineage columns on `items` (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`).
- `action_logs.event_type` generic vocab (`tap`, `field_set`, `status_change`, `lifecycle`).
- Write-path invariant locked (every state change → action_logs event; cache rebuilds from log).

These are load-bearing decisions. Validating them against real scenarios *before* writing the production SQLite migration + DAO layer is cheaper than refactoring after Phase-1 mobile work begins. SQLite is the iteration sandbox because:

- Production target — no port-back step. Canonical migrations from compare phase drop straight into `migrations/sqlite/`.
- File-per-use-case (`tiles_migraine.db`, `tiles_amoxicillin.db`, `tiles_weekend_tracker.db`) gives trivial isolation; no DB-creation ceremony.
- `better-sqlite3` already installed for unit tests — programmatic insert/query path works out of the box.
- DB Browser for SQLite ([sqlitebrowser.org](https://sqlitebrowser.org)) gives a free local UI for ad-hoc inspection — no cloud account, no warehouse provisioning.
- `sqlite3` CLI ships everywhere; pipeline is reproducible on any host.
- No shell-sandbox blocker (the snow CLI failure that killed the Snowflake path).

## Approach

**A — Single canonical SQLite schema (selected).** Translate the post-S6.5 SQLite-target schema (already partly drafted in `migrations/sqlite/`) into a sandbox baseline under `sqlite-smoke/migrations/`. Each parallel agent starts from the same baseline applied to its own `.db` file. Agents append migrations in their own DB as friction demands; convergence step at end identifies shared deltas vs divergences.

Rejected: B (four schemas pre-materializing dec-0014 options A/B/C/D side-by-side) — 4× setup cost; B′ already lean-locked. C (workload-first, schema reactive) — misses whole-model fit on parts no scenario hits today.

## Architecture

### SQLite setup

Repo subfolder, parallel to production `migrations/sqlite/` (sandbox stays separate until compare-phase canonicalization):

```
sqlite-smoke/
  migrations/        Numbered SQL files, append-only (per CR5).
                     001_init.sql, 002_seed_behavior_types.sql,
                     003_seed_label_types.sql, 004_seed_property_defs.sql, ...
  queries/           Derivation views + workload queries + rebuild script.
                     v_last_logged.sql, v_done.sql, v_period_count.sql,
                     v_goal_met.sql, v_cycle_window.sql, v_aged_out.sql,
                     v_soft_due_hint.sql, rebuild_from_logs.sql,
                     smoke_test_rebuild.sql
  scripts/           PowerShell wrappers around sqlite3 CLI / better-sqlite3.
                     setup_db.ps1, apply_migrations.ps1, apply_views.ps1
  agent-instructions/  run-loop.md, coordinator.md (ported verbatim from snowflake/).
  use-cases/         Per-use-case input files (re-used from snowflake/use-cases/
                     via copy or symlink — content is sandbox-independent).
  runs/              Per-agent run logs (gitignored content; .gitkeep tracked).
  dbs/               Per-use-case .db files (gitignored).
                     tiles_migraine.db, tiles_amoxicillin.db, tiles_weekend_tracker.db
  README.md          How to apply, sandbox vs production, gotchas.
```

**Per-agent DB naming:** `dbs/tiles_<usecase>.db` (e.g. `dbs/tiles_migraine.db`). One `.db` file per agent, isolated. File deletion = full reset.

**Tooling split:**
- **`sqlite3` CLI** — schema apply, ad-hoc queries, view creation. Wrapped by `scripts/apply_migrations.ps1` and `scripts/apply_views.ps1`.
- **`better-sqlite3` (Node)** — programmatic execution of the rebuild-from-log script (which in SQLite has to be a sequence of statements rather than a stored procedure).
- **DB Browser for SQLite (DB4S)** — UI for live inspection during agent runs and for the user during compare-phase brainstorm.

### Schema port deltas (production SQLite migration_001 → sandbox baseline)

**Behaviors catalog (S6.5 reshape):**
- `behavior_types` seed: rename `recurring_habit` → `loggable`; ADD `completable`; DROP `checklist` (per dec-0014 T1 supersede 2026-05-08); `countable` may collapse (TBD walk).
- `behavior_types` adds `required_properties TEXT` + `optional_properties TEXT` (B′ name refs; JSON-stringified arrays).

**B′ tables (new):**
- `property_defs(id TEXT PRIMARY KEY, name TEXT UNIQUE, type TEXT, validation TEXT, allowed_values TEXT)` — global registry. `type ∈ {text, number, date, json_array}`. `validation` and `allowed_values` are JSON-stringified per CR6.
- `item_properties(item_id TEXT FK, property_def_id TEXT FK, value_text TEXT, value_num REAL, value_date TEXT, value_json TEXT)` — per-item value cache. ISO 8601 strings in `value_date`. JSON-stringified in `value_json`.

**Lineage columns on `items` (T2 lock):**
- `cloned_from_id TEXT` (FK → items.id)
- `origin_id TEXT` (FK → items.id)
- `is_template INTEGER` (0 or 1)
- `tracking_depth INTEGER`

**`action_logs` deltas:**
- ADD `event_type TEXT NOT NULL` (vocab: `tap` · `field_set` · `status_change` · `lifecycle`).
- RENAME `metadata` → `payload TEXT` (JSON-stringified per CR6).
- `behavior` → nullable (lifecycle events have no behavior).

**SQLite-native type rules (everywhere — no swaps needed at port-back time, since this IS the target):**
- JSON columns → `TEXT` (JSON-stringified at DAO boundary, parsed on read; per CR6).
- Timestamps → `TEXT` (ISO 8601 UTC strings).
- Booleans → `INTEGER` (0 or 1).
- FKs declared; enforced at runtime via `PRAGMA foreign_keys=ON` (cycle detection still app-layer per CR3).

**System property_defs (seeded in `004_seed_property_defs.sql`):**
- `checklist` (type=`json_array`, validation = bullet shape per dec-0014 Notes).
- Other system properties surfaced during agent runs land here as migrations.

### Seed data plan — iteration-driven, story-driven

**Three first use cases (user-chosen as "difficult" — exercise the trickiest model parts):**

1. **Migraine tracker.** Single `loggable` item. Properties: `severity` (number 1-10), `trigger` (text), `duration_min` (number), `meds_taken` (text). Each migraine = one `tap` + multiple `field_set` events. Tests B′ hardest — multiple property types on one item, all event-sourced.
2. **Kids amoxicillin.** `loggable` + `scheduled` + `alertable` + bound `completable` (10-day course = done at count or end_date). Properties: `dose_mg`, `taken_at_meal`. Multi-kid handling surfaces during build (separate items vs sub-items vs property-distinguished). Tests `completable` derivation, alertable thresholds.
3. **Weekend tracker.** `list` w/ `scheduled.recurrence`=weekly, clone-per-cycle (T2). Children = checklist property OR list children (decision surfaces during build). Tests T2 lineage, template-vs-instance UX, lazy materialization, checklist as property.

User adds more use cases as gaps surface. Each new use case = potential new agent at Phase B (parallel run).

**Scenarios per use case** (story-shaped, model-surface-touching) — examples:

*Migraine:*
- Log now (tap + properties).
- Log retro (yesterday's, captured today).
- Edit past entry (severity correction).
- Multiple values one property (trigger = "stress + weather").
- Property absent (just `tap`, no severity).
- Custom property added mid-life (user invents `barometric_pressure`; tests B′ retroactive applicability).

*Amoxicillin:*
- Start course (item created w/ scheduled bounds).
- Log dose taken.
- Missed dose (alertable fires; no log row).
- Retro-log (forgot this morning).
- Multi-kid (decision surfaces).
- Auto-done at count or end_date.
- Abandoned early (`status_change` w/ abandoned_reason).
- Refill / extended (T2 clone).

*Weekend tracker:*
- Create template w/ checklist.
- Ghost cycle (next weekend renders from template, no row).
- Materialize on touch.
- Override one cycle's content.
- Edit template → propagates to ghost cycles.
- Skip a weekend (lifecycle event TBD).

**Per-scenario events:** 1-3 action_logs each. Total per use case: ~15-25 events. Coverage = scenarios, not days.

### Query workload

**Derivation views** (one per dec-0013 registry function + Friday additions). All implemented as SQLite `CREATE VIEW` over `action_logs` + B′ cache. Each file uses `DROP VIEW IF EXISTS x; CREATE VIEW x AS ...` (SQLite has no `CREATE OR REPLACE`).

| View | Function | Source |
|---|---|---|
| `v_last_logged` | `lastLogged(item_id)` | dec-0013 |
| `v_done` | `done(item_id, asof)` — 3 contributors | dec-0013 |
| `v_period_count` | `currentPeriodCount(item_id, period, asof)` | dec-0013 |
| `v_goal_met` | `goalMet(item_id, period, asof)` | dec-0013 |
| `v_cycle_window` | `cycle_window(item_id, asof)` | Friday handoff |
| `v_aged_out` | `list_aged_out(item_id)` | Friday handoff |
| `v_soft_due_hint` | `soft_due_hint(item_id)` | Friday handoff |

**Workload queries** are scenario-driven — each scenario raises a question (per the iteration loop below), and the query that answers it lives in the agent's run log.

### Rebuild-from-log smoke test

Validates the write-path invariant from dec-0014: every state change writes an action_logs event; cache rebuilds from log.

```sql
-- 1. Snapshot cache.
CREATE TABLE _snap_item_properties AS SELECT * FROM item_properties;
CREATE TABLE _snap_label_assignments AS SELECT * FROM label_assignments;
CREATE TABLE _snap_items_lineage AS
  SELECT id, cloned_from_id, origin_id, is_template, tracking_depth FROM items;

-- 2. Wipe cache; null lineage on items.
DELETE FROM item_properties; DELETE FROM label_assignments;
UPDATE items SET cloned_from_id=NULL, origin_id=NULL, is_template=0, tracking_depth=NULL;

-- 3. Replay action_logs ordered by actioned_at; rebuild cache.
--    SQLite has no stored procedures — replay logic lives in
--    sqlite-smoke/queries/rebuild_from_logs.sql as a sequence of statements,
--    or in a better-sqlite3 wrapper if control flow demands it.

-- 4. Diff snapshots — zero rows = invariant holds.
SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties
UNION ALL SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties;
-- (repeat for label_assignments, items lineage)
```

Non-zero diff = a write skipped logging an event. Bug. The canary that distinguishes event-sourcing-as-aesthetic from event-sourcing-as-load-bearing.

`rebuild_from_logs.sql` walks `action_logs` ordered by `actioned_at` and applies each event's effect to the cache (per the universal write-path invariant). Where SQLite SQL is sufficient, statements live in the .sql file directly; where control flow is needed, a thin `better-sqlite3` wrapper invokes the SQL in the right order.

## Iteration loop

**Parallel from start.** N agents, one per use case, each in own `.db` file. All start identical baseline (`sqlite-smoke/migrations/001_init.sql` through last shared migration applied to a fresh `tiles_<usecase>.db`). Pure isolation during run — no cross-agent coordination.

**Inputs per use case (user-authored, upfront):**
- Plain-language story narrative (what's happening for this user).
- Plain-language scenario list w/ insert intent ("at this step, log a tap and set severity to 7").
- Lives in `snowflake/use-cases/<usecase>.md` (re-used in place — content is sandbox-independent; new file location only if user explicitly migrates). Markdown, human-readable. User writes; agent reads.

**Per agent, per scenario:**
1. Read user's plain-language guidance for this scenario.
2. Translate to SQL inserts (items / property_defs / item_properties / action_logs row by row, in DAO write order). Append insert plan to run log.
3. Execute inserts via `sqlite3` CLI or `better-sqlite3`.
4. Ask: **what question does this scenario raise?** Drawn from user's narrative + `docs/user-stories.md` row tagged to this use case where one exists; agent infers when not stated.
5. Query for the answer.
6. Record outcome:
   - **Pass** — answer is clean, model held up.
   - **Awkward** — answer obtainable but query gymnastics required. Note shape; consider model bend.
   - **Blocked** — model can't answer; bend needed.
7. If bend needed: append migration in this DB only, retry, continue.
8. Next scenario.

**Give-up threshold per scenario:** **3 schema bends.** If a scenario requires a 4th migration to insert/query cleanly, agent abandons the scenario and flags `Abandoned (3-bend limit)` in run log w/ a description of the third bend's shape. Signal: scenario reveals deep mismatch, not just a missing column. Compare phase walks abandoned scenarios as priority items.

**Run log per agent:** running file recording each scenario, the user's guidance, the agent's insert plan, the question, the query, the outcome (Pass/Awkward/Blocked/Abandoned), and any schema deltas appended. Filename: `sqlite-smoke/runs/<usecase>-run.md`.

**Compare phase — brainstorm session, coordinator-prepared.**
- Coordinator agent does the mechanical work upfront: diff each agent's final migration set vs baseline; list shared deltas vs divergent deltas; aggregate friction patterns from run logs (Awkward/Blocked/Abandoned); surface every divergence.
- User + Claude then brainstorm the output, scenario by scenario:
  - Shared deltas → adopt as canonical (default; flag for review only if surprising).
  - Divergent deltas → discuss whether the difference is use-case-specific (keep separate) or a real architectural disagreement (resolve, becomes ADR addendum or note on dec-0014).
  - Abandoned scenarios → walk each one; decide whether the model needs a deeper bend, the scenario is out-of-scope for M1, or the use case as framed is wrong.
- Output: canonical migration set + scenario-resolution notes. Lands in `migrations/sqlite/` next.

## Canonicalization path

**Trigger:** compare phase complete + shared deltas identified + user approves coordinator's canonical migration set.

**No translation step.** Sandbox SQL is already SQLite; canonical migrations from the compare phase land directly in `migrations/sqlite/` continuing from the last existing migration number. The Snowflake spec's "port-back path" section disappears — production target was always SQLite.

**S6.5 actual cleanup migrations** (`loggable` rename, `completable` add, B′ tables, lineage cols, `event_type` col, `payload` rename, system property_defs seed) all derive directly from the stabilized sandbox DDL — no re-design at port time.

**DAO layer:** write-path invariant from dec-0014 enforced in TS DAO functions, not the database. Each DAO mutation = transactional `action_logs` event + cache update.

## Implementation decisions (locked 2026-05-08, carried 2026-05-09)

1. **Convergence step.** Coordinator agent prepares mechanical diff + aggregated friction patterns; user + Claude brainstorm the output (not fully automated). Output: canonical migration set + scenario-resolution notes.
2. **Story-question source.** Hybrid — user writes plain-language story narrative + scenario list + insert intent in `snowflake/use-cases/<usecase>.md` upfront. Agent translates to SQL, runs, records outcomes. `docs/user-stories.md` row tagged to use case used as supplementary reference.
3. **Cross-agent friction sync.** Independent runs during execution (cleaner signal; repeat patterns across agents = real signal at compare phase). Dedup at compare.
4. **Give-up threshold.** 3 schema bends per scenario, then `Abandoned` w/ description of third bend's shape. Compare phase prioritizes abandoned scenarios.

## Exit criterion

- All chosen use cases run cleanly through their scenario lists in their own `.db` (no Blocked outcomes).
- Rebuild-from-log diff is zero in every DB.
- Compare phase produces a canonical migration set with all divergences either resolved or annotated.
- Then S6.5 lands in production `migrations/sqlite/` from a model that's already been beat-up by real scenarios.

## North-star fit

- **NS-1 (reusable & modular):** B′ + property_defs unify open-field storage; checklist as `property_def` (not behavior) keeps `behavior_types` focused on action mechanics.
- **NS-2 (earn complexity):** Iteration-driven seed (story-shaped scenarios, not bulk-generated days) earns each schema delta from real friction.
- **NS-3 (user mental model wins):** Story-question framing per scenario keeps the test rooted in what the user wants to know, not what the schema can answer.
- **NS-4 (state from events):** Rebuild-from-log smoke test validates event-sourcing as load-bearing, not aesthetic.
- **NS-5 (constraints in code):** App-layer constraints (cycle detection, allows_multiple, write-path invariant) tested at insert time per agent.
- **NS-8 (local-first / dogfood-first):** Smoke-testing in SQLite (the production target) *before* mobile build means M1 dogfooding starts on a model that's already been challenged — and the canonical migrations port nowhere; they ARE production.

## Notes

- Forked 2026-05-09 from [`2026-05-08-snowflake-smoke-test-design.md`](2026-05-08-snowflake-smoke-test-design.md) after `snow` CLI proved non-functional in the Claude Code shell sandbox (logging crash inside `secure_path.py` post-PEM-load; `cortex sql_execute` hard-blocked by auto-mode classifier).
- Snowflake artifacts (`snowflake/`, `TilesAppSnowflake/TilesApp/`) preserved as historical reference. Port-back map in `snowflake/README.md` was used to mechanically translate the 13 SQL files into `sqlite-smoke/`.
- Source brainstorm: `docs/sessions/conversation-snowflake-smoke-test-design/running.md` (2026-05-08).
- Reverses Friday T1 lock (checklist as behavior) — recorded in dec-0014 Notes + handoff drift flags.
- B′ refinement (decouple property storage from behavior ownership) and event_type generic vocab and T2 lineage orthogonality all surfaced during the prior brainstorm and locked in dec-0014.
- data-model.md catalog update deferred to S6.5 walk per existing drift-flag pattern — sandbox findings will inform the catalog update.
