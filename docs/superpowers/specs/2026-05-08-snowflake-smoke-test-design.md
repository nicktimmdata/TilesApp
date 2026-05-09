# Snowflake smoke-test design (2026-05-08)

> **Superseded 2026-05-09 by:** [`docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md`](2026-05-09-sqlite-smoke-test-design.md). Snow CLI hung in Claude Code shell sandbox; pivoted to SQLite (production target anyway). Snowflake-specific rationale (VARIANT-native, cloud warehouse, DCM via Cortex Code) preserved here for historical reference.
>
> **Writers:** none (one-off design doc per `superpowers:brainstorming` skill). Reviewed by user before writing-plans skill produces an implementation plan.

## Goal

Smoke-test the post-S6.5 TilesApp data model in Snowflake before committing to it in SQLite. Use Snowflake as a fast SQL iteration sandbox to surface model friction — at insert time and at query time — against actual user-story scenarios. Friction surfaced here costs a SQL edit; surfaced after Phase-1 mobile build costs a migration + dev-client rebuild.

The test is **iteration-driven, not coverage-driven**. Each parallel agent walks its use case's scenarios in narrative order, inserting data step by step and asking — at each step — whether the model can answer the question that scenario raises. Pass/awkward/blocked is recorded. At the end, all agents' final schemas and scenario logs are compared; shared deltas become canonical SQLite migrations.

## Why now

M1-S6.5 is queued to land:
- Behaviors reshape (`recurring_habit` → `loggable`; add `completable`; drop `checklist` as behavior — it's a `property_def` per dec-0014 T1 supersede).
- B′ property storage (per [dec-0014](../../decisions/0014-item-property-storage-architecture.md)): `property_defs` global registry + `item_properties` per-item value + `behavior_types.required_properties` referencing by name.
- T2 lineage columns on `items` (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`).
- `action_logs.event_type` generic vocab (`tap`, `field_set`, `status_change`, `lifecycle`).
- Write-path invariant locked (every state change → action_logs event; cache rebuilds from log).

These are load-bearing decisions. Validating them against real scenarios *before* writing the SQLite migration + DAO layer is cheaper than refactoring after Phase-1 mobile work begins. Snowflake is the iteration sandbox because:
- VARIANT JSON queries faster than rebuilding SQLite test harness per change.
- DCM (via Cortex Code) handles schema-as-code uniformly across N parallel DBs.
- Recursive CTEs + analytics-grade query speed make derivation views trivial to prototype.

## Approach

**A — Single canonical schema port (selected).** Translate the post-S6.5 SQLite schema to Snowflake DDL once. Each parallel agent starts from the same baseline. Agents append migrations in their own DB as friction demands; convergence step at end identifies shared deltas vs divergences.

Rejected: B (four schemas pre-materializing dec-0014 options A/B/C/D side-by-side) — 4× setup cost; B′ already lean-locked. C (workload-first, schema reactive) — misses whole-model fit on parts no scenario hits today.

## Architecture

### Snowflake setup

Repo subfolder parallel to `migrations/sqlite/`:

```
snowflake/
  migrations/        Numbered SQL files, append-only (per CR5).
                     001_init.sql, 002_seed_behavior_types.sql,
                     003_lineage_fields.sql, 004_b_prime_tables.sql,
                     005_event_type_column.sql, ...
  seed/              Per-use-case seed scripts (one file per use case agent).
                     migraine.sql, amoxicillin.sql, weekend_tracker.sql, ...
  queries/           Derivation views + workload queries.
                     v_last_logged.sql, v_done.sql, v_period_count.sql,
                     v_goal_met.sql, v_cycle_window.sql, v_aged_out.sql,
                     v_soft_due_hint.sql, rebuild_from_logs.sql
  README.md          How to apply, port-back path, gotchas.
```

**Per-agent DB naming:** `TILES_<USECASE>` (e.g. `TILES_MIGRAINE`, `TILES_AMOX`, `TILES_WEEKEND`). One DB per agent, isolated.

**Tooling split:**
- **Cortex Code** — DCM for schema work only. Baseline setup, agent-specific migration append, schema diff at compare phase.
- **Direct SQL** — `COPY INTO`, `INSERT`, view creation, ad-hoc queries. No Cortex overhead for the easy stuff.

### Schema port deltas (SQLite migration_001 → Snowflake baseline)

**Behaviors catalog (S6.5 reshape):**
- `behavior_types` seed: rename `recurring_habit` → `loggable`; ADD `completable`; DROP `checklist` (per dec-0014 T1 supersede 2026-05-08); `countable` may collapse (TBD walk).
- `behavior_types` adds `required_properties VARIANT` + `optional_properties VARIANT` (B′ name refs).

**B′ tables (new):**
- `property_defs(id STRING, name STRING UNIQUE, type STRING, validation VARIANT, allowed_values VARIANT)` — global registry. `type ∈ {text, number, date, json_array}`.
- `item_properties(item_id STRING FK, property_def_id STRING FK, value_text STRING, value_num NUMBER, value_date TIMESTAMP_NTZ, value_json VARIANT)` — per-item value cache.

**Lineage columns on `items` (T2 lock):**
- `cloned_from_id STRING` (FK → items.id)
- `origin_id STRING` (FK → items.id)
- `is_template BOOLEAN`
- `tracking_depth INTEGER`

**`action_logs` deltas:**
- ADD `event_type STRING NOT NULL` (vocab: `tap` · `field_set` · `status_change` · `lifecycle`).
- RENAME `metadata` → `payload VARIANT`.
- `behavior` → nullable (lifecycle events have no behavior).

**Snowflake-native swaps (everywhere):**
- TEXT-JSON → `VARIANT`
- TEXT timestamps → `TIMESTAMP_NTZ`
- INTEGER booleans → `BOOLEAN`
- FK declarations stay (Snowflake doesn't enforce — informational; cycle detection is app-layer per CR3 anyway).

**System property_defs (seeded in `002_seed_behavior_types.sql` or sibling):**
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

**Derivation views** (one per dec-0013 registry function + Friday additions). All implemented as Snowflake `CREATE VIEW` over `action_logs` + B′ cache:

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

-- 2. Truncate cache; null lineage on items.
TRUNCATE item_properties; TRUNCATE label_assignments;
UPDATE items SET cloned_from_id=NULL, origin_id=NULL, is_template=FALSE, tracking_depth=NULL;

-- 3. Replay action_logs ordered by actioned_at; rebuild cache.
CALL rebuild_from_logs();

-- 4. Diff snapshots — zero rows = invariant holds.
SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties
UNION ALL SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties;
-- (repeat for label_assignments, items lineage)
```

Non-zero diff = a write skipped logging an event. Bug. The canary that distinguishes event-sourcing-as-aesthetic from event-sourcing-as-load-bearing.

`rebuild_from_logs()` is a Snowflake stored procedure that walks `action_logs` ordered by `actioned_at` and applies each event's effect to the cache (per the universal write-path invariant). Implementation lands as part of `snowflake/queries/rebuild_from_logs.sql`.

## Iteration loop

**Parallel from start.** N agents, one per use case, each in own Snowflake DB. All start identical baseline (`snowflake/migrations/001_init.sql` through last shared migration). Pure isolation during run — no cross-agent coordination.

**Inputs per use case (user-authored, upfront):**
- Plain-language story narrative (what's happening for this user).
- Plain-language scenario list w/ insert intent ("at this step, log a tap and set severity to 7").
- Lives in `snowflake/use-cases/<usecase>.md` — markdown, human-readable. User writes; agent reads.

**Per agent, per scenario:**
1. Read user's plain-language guidance for this scenario.
2. Translate to SQL inserts (items / property_defs / item_properties / action_logs row by row, in DAO write order). Append insert plan to run log.
3. Execute inserts.
4. Ask: **what question does this scenario raise?** Drawn from user's narrative + `docs/user-stories.md` row tagged to this use case where one exists; agent infers when not stated.
5. Query for the answer.
6. Record outcome:
   - **Pass** — answer is clean, model held up.
   - **Awkward** — answer obtainable but query gymnastics required. Note shape; consider model bend.
   - **Blocked** — model can't answer; bend needed.
7. If bend needed: append migration in this DB only, retry, continue.
8. Next scenario.

**Give-up threshold per scenario:** **3 schema bends.** If a scenario requires a 4th migration to insert/query cleanly, agent abandons the scenario and flags `Abandoned (3-bend limit)` in run log w/ a description of the third bend's shape. Signal: scenario reveals deep mismatch, not just a missing column. Compare phase walks abandoned scenarios as priority items.

**Run log per agent:** running file recording each scenario, the user's guidance, the agent's insert plan, the question, the query, the outcome (Pass/Awkward/Blocked/Abandoned), and any schema deltas appended. Filename: `snowflake/runs/<usecase>-run.md`.

**Compare phase — brainstorm session, coordinator-prepared.**
- Coordinator agent does the mechanical work upfront: diff each agent's final migration set vs baseline; list shared deltas vs divergent deltas; aggregate friction patterns from run logs (Awkward/Blocked/Abandoned); surface every divergence.
- User + Claude then brainstorm the output, scenario by scenario:
  - Shared deltas → adopt as canonical (default; flag for review only if surprising).
  - Divergent deltas → discuss whether the difference is use-case-specific (keep separate) or a real architectural disagreement (resolve, becomes ADR addendum or note on dec-0014).
  - Abandoned scenarios → walk each one; decide whether the model needs a deeper bend, the scenario is out-of-scope for M1, or the use case as framed is wrong.
- Output: canonical migration set + scenario-resolution notes. Ports to SQLite next.

## Port-back path

**Trigger:** compare phase complete + shared deltas identified + user approves coordinator's canonical migration set.

**Mechanical swaps (Snowflake → SQLite):**
- `VARIANT` → `TEXT` (JSON stringified per CR6).
- `TIMESTAMP_NTZ` → `TEXT` (ISO 8601 UTC strings).
- `BOOLEAN` → `INTEGER` (0/1).
- `payload:field::int` → `json_extract(payload, '$.field')`.
- Recursive CTEs port unchanged.

**Migration naming:** S6.5 actual cleanup migrations (`loggable` rename, `completable` add, B′ tables, lineage cols, `event_type` col, `payload` rename, system property_defs seed) all derive directly from the stabilized Snowflake DDL — no re-design at port time.

**DAO layer:** write-path invariant from dec-0014 enforced in TS DAO functions, not the database. Each DAO mutation = transactional `action_logs` event + cache update.

## Implementation decisions (locked 2026-05-08)

1. **Convergence step.** Coordinator agent prepares mechanical diff + aggregated friction patterns; user + Claude brainstorm the output (not fully automated). Output: canonical migration set + scenario-resolution notes.
2. **Story-question source.** Hybrid — user writes plain-language story narrative + scenario list + insert intent in `snowflake/use-cases/<usecase>.md` upfront. Agent translates to SQL, runs, records outcomes. `docs/user-stories.md` row tagged to use case used as supplementary reference.
3. **Cross-agent friction sync.** Independent runs during execution (cleaner signal; repeat patterns across agents = real signal at compare phase). Dedup at compare.
4. **Give-up threshold.** 3 schema bends per scenario, then `Abandoned` w/ description of third bend's shape. Compare phase prioritizes abandoned scenarios.

## Exit criterion

- All chosen use cases run cleanly through their scenario lists in their own DB (no Blocked outcomes).
- Rebuild-from-log diff is zero in every DB.
- Compare phase produces a canonical migration set with all divergences either resolved or annotated.
- Then S6.5 lands in SQLite from a model that's already been beat-up by real scenarios.

## North-star fit

- **NS-1 (reusable & modular):** B′ + property_defs unify open-field storage; checklist as `property_def` (not behavior) keeps `behavior_types` focused on action mechanics.
- **NS-2 (earn complexity):** Iteration-driven seed (story-shaped scenarios, not bulk-generated days) earns each schema delta from real friction.
- **NS-3 (user mental model wins):** Story-question framing per scenario keeps the test rooted in what the user wants to know, not what the schema can answer.
- **NS-4 (state from events):** Rebuild-from-log smoke test validates event-sourcing as load-bearing, not aesthetic.
- **NS-5 (constraints in code):** App-layer constraints (cycle detection, allows_multiple, write-path invariant) tested at insert time per agent.
- **NS-8 (local-first / dogfood-first):** Smoke-testing in Snowflake *before* mobile build means M1 dogfooding starts on a model that's already been challenged.

## Notes

- Source brainstorm: this conversation, 2026-05-08.
- Reverses Friday T1 lock (checklist as behavior) — recorded in dec-0014 Notes + handoff drift flags.
- B′ refinement (decouple property storage from behavior ownership) and event_type generic vocab and T2 lineage orthogonality all surfaced during this brainstorm and locked in dec-0014.
- data-model.md catalog update deferred to S6.5 walk per existing drift-flag pattern — Snowflake sandbox findings will inform the catalog update.
