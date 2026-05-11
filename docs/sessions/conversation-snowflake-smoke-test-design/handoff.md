# Conversation handoff: snowflake-smoke-test-design

Wrapped: 2026-05-11 (permanent; supersedes temp wraps of 2026-05-09 and 2026-05-10)
Running doc: `docs/sessions/conversation-snowflake-smoke-test-design/running.md`

---

## What's done

- **SQLite smoke-test harness scaffolded** (`sqlite-smoke/`). Plan T1-T9 executed (T6 SKIPPED — better-sqlite3 not installed; used `sqlite3` CLI for rebuild). Git tag `sqlite-smoke-harness-v1`.
- **3 parallel agents (migraine, amoxicillin, weekend-tracker) ran 48 scenarios** — 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned. Run logs in `sqlite-smoke/runs/<slug>-run.md`.
- **Coordinator produced** `sqlite-smoke/runs/_compare-phase.md` (277 lines) — diff matrix + friction aggregation + recommended canonical set.
- **Brainstorm walked all 5 priority items**; 6 architectural refinements locked (Shape E, R′, D recurs_with_parent, T2 lineage orthogonality, ghost-row spawn, template propagation).
- **dec-0014 updated:** status `open` → `accepted`. Decision / Consequences / Notes rewritten with 2026-05-09 addendum and resolved-refinements section. Link insertions into items 1-4 of "Resolved refinements" landed via schema-dbml side-quest (2026-05-11).
- **M1-S6.5 prep doc** augmented with full post-smoke-test scope: 5-migration sketch, DAO rewires, derivation-view additions, locked conventions, open Qs.
- **Backlog entry:** Build-when *Event-log compaction strategy* (trigger: 100k rows or 200ms p95 query latency).
- **Child side-quest spawned + completed: `schema-dbml-adoption`** (2026-05-10 → wrapped permanent 2026-05-11). `docs/data-model.md` now the canonical schema source-of-truth (Mermaid + DBML + entity blurbs, status notes inline). `CONTEXT.md §4` collapsed to pointer. Both prior drift flags cleared.
- **sqlite-smoke/.gitignore** extended for agent-run artifacts (scratch, tmp, bent migrations 005+).

## What's next

Three tracks; sequence per priority. None block the wrap — all forward-planned into M1-S6.5 prep doc.

**Track A — Finish M1-S6.5 user-story walk (~2-4 hr).** Re-read each of the 25 stories in `docs/user-stories.md`. For each:
- Does post-smoke-test architecture handle it? Tag explicit mappings to smoke-test use cases (likely 8-12 of 25).
- Any new property_defs / behaviors / derivations / conventions surface that aren't yet in dec-0014 or seed?
- Output: extend `M1-S6.5-prep.md` with a story-coverage matrix; flag gaps.

**Track B — Write S6.5 implementation plan.** Use `superpowers:writing-plans` skill. Phase sequence:
- **Phase 1 (migrations):** 004 b_prime_tables, 005 t2_lineage, 006 behaviors_reshape, 007 action_logs DROP+CREATE, 008 seed_property_defs. Test apply against fresh dev-client DB. Promote sqlite-smoke sketches to canonical migration files.
- **Phase 2 (DAO rewires):** `dao/items.ts`, `dao/action_logs.ts`, new `dao/properties.ts`. Mint `occurrence_id`, auto-emit `pd-tap`, cardinality routing (per_item → cache; per_event → event log only).
- **Phase 3 (derivation views):** TS files in `src/derivations/` per dec-0013 scaffold; SQL views applied via new migration. `v_period_count` Monday-fix included. New views: `v_effective_config`, `v_effective_property`, `v_property_in_scope`. Rewrite `v_done` to read via `v_effective_property`. Parameterize `v_aged_out`.
- **Phase 4 (behavior catalog):** rename `recurring_habit` → `loggable`; add `completable`; `checklist` refs route through `pd-checklist`.
- **Phase 5 (tests):** rebuild canary as Jest test (better-sqlite3 dep lands here if chosen) OR PowerShell harness invocation; pure-logic derivation tests (CR9).
- **Phase 6 (doc updates):** `data-model.md` already reflects S6.5-proposed shape inline (via schema-dbml side-quest); update status notes (`S6.5 NEW` → no-note) as each migration lands.
- **Deferred to S7+:** UI custom-fields surface — schema-ready in S6.5; visibility decision at S6.5 dispatch.

**Track C — flip dec-0013 → accepted.** Once S6.5 plan locks the derivation-view list, transition dec-0013 status via `/pm-decision-explore`.

**Other suggestions:**
- **Audit `src/dao/`** before writing the plan — find every `action_logs` write site to size refactor scope.
- **Audit `src/derivations/`** — does scaffolding exist, or still pending from original S6.5 plan?
- **Schedule a mid-S6.5 dogfood week** after Phase 2 (DAO rewires) lands but before Phase 3 (views) locks — surfaces write-path bugs early.
- **Decide UI scope at S6.5 dispatch** — custom-fields surface visible in M1 (dogfood path) vs schema-ready-only (defer visibility to M2).

## Locked architecture state — reference content

### Schema (post-S6.5 target, locked by dec-0014)

Canonical schema source: **`docs/data-model.md`** (Mermaid + DBML + entity blurbs, status notes inline). The detail below preserved for resume-grep; treat `data-model.md` as the truth surface.

**`action_logs` (RESHAPED — DROP+CREATE in S6.5 migration 007):**

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT PRIMARY KEY | |
| `item_id` | TEXT NOT NULL FK items.id | |
| `user_id` | TEXT | |
| `actioned_at` | TEXT NOT NULL | when in user's life this happened (ISO 8601 UTC) |
| `created_at` | TEXT NOT NULL | when DB recorded — backfill detection via diff |
| `event_type` | TEXT NOT NULL | vocab: `field_set` / `lifecycle` / `status_change`. **`'tap'` DROPPED** |
| `behavior` | TEXT | nullable (lifecycle has no behavior) |
| `source` | TEXT | manual / nfc / etc. |
| `occurrence_id` | TEXT NOT NULL | uuid minted at DAO write; shared by every row of one user action |
| `property_def_id` | TEXT FK property_defs.id | NOT NULL for field_set, NULL otherwise |
| `value_text, value_num, value_date, value_json` | typed values | NOT NULL for at least one when `event_type='field_set'` |
| `payload` | TEXT (JSON) | used ONLY for lifecycle / status_change (irregular shapes channel) |

Indexes: `(item_id, property_def_id, actioned_at)`, `(occurrence_id, property_def_id)`, `(item_id, actioned_at)`.

**`property_defs` (NEW — migration 004):**

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT PRIMARY KEY | |
| `name` | TEXT UNIQUE NOT NULL | |
| `type` | TEXT NOT NULL | text / number / date / json_array |
| `cardinality` | TEXT NOT NULL | `per_item` (cached in item_properties) / `per_event` (event log only) |
| `validation` | TEXT (JSON) | range, regex, bullet-shape for checklist |
| `allowed_values` | TEXT (JSON array) | mostly empty; labels handle enums |

**`item_properties` (NEW — migration 004):**

| Column | Type | Notes |
|---|---|---|
| `item_id` | TEXT FK items.id | |
| `property_def_id` | TEXT FK property_defs.id | |
| `value_text, value_num, value_date, value_json` | typed values | |
| `updated_at` | TEXT NOT NULL | |
| `PRIMARY KEY (item_id, property_def_id)` | | |

Cache for `cardinality=per_item` values ONLY. Rebuilt from action_logs by replaying latest field_set per (item, property).

**`items` (T2 lineage cols added — migration 005):**

- Existing cols unchanged. `behavior_config TEXT (JSON)` STAYS as denormalized read cache (R′); mutations route through field_set events on `pd-*` property_defs, NOT direct column writes.
- `+ cloned_from_id TEXT FK items.id` — direct parent at clone time.
- `+ origin_id TEXT FK items.id` — root of lineage tree.
- `+ is_template INTEGER NOT NULL DEFAULT 0` — template flag.
- `+ tracking_depth INTEGER` — depth in lineage tree.

**`behavior_types` (reshaped — migration 006):**

- Rename `recurring_habit` → `loggable`.
- Add `completable`.
- Delete `checklist` (now `pd-checklist` system property_def).
- `+ required_properties TEXT (JSON array of property_def names)` per dec-0014 B′.
- `+ optional_properties TEXT (JSON array of property_def names)`.

### Seeded system property_defs (migration 008)

- **`pd-tap`** — per_event, type=number, value_num=1. Auto-emitted on every user occurrence-action. Counts symmetric: `COUNT(DISTINCT occurrence_id)` ≡ `COUNT(*) WHERE property_def_id='pd-tap'`.
- **`pd-checklist`** — per_item, type=json_array, validation = bullet shape (`{id, text, checked, sort_order, parent_id}`). Replaces checklist behavior.
- **`pd-recurs_with_parent`** — per_item, type=number 0/1. Sub-list co-cloning flag (weekend-tracker locked).
- **R′ behavior-config keys promoted to per_item property_defs:** `pd-recurrence`, `pd-cadence`, `pd-start_date`, `pd-end_date`, `pd-late_threshold_min`, `pd-early_threshold_min`, `pd-count_target`, `pd-bound`, `pd-tracked_properties`, `pd-is_adhoc`.

### DAO write path (uniform)

For every user "this happened" action:
1. Mint `occurrence_id` uuid.
2. Always emit ONE `field_set` row on `pd-tap` (value_num=1) — serves as the occurrence anchor.
3. For each field the user is also setting in this action: emit additional `field_set` rows sharing the same `occurrence_id`, each with its own `property_def_id` + typed value.
4. For `cardinality=per_item` field_sets: ALSO upsert into `item_properties` cache (transactional with event write).
5. For `cardinality=per_event` field_sets: event row only (no cache write).
6. All rows share `actioned_at` (user-supplied "when") and `created_at` (now). Backfill = diff between them.

For state changes (clone, archive, label-assign, template-flip): emit `lifecycle` or `status_change` event with shaped `payload` JSON; DAO updates the corresponding column / table transactionally. `rebuild_from_logs` replays both events.

### Read path

- "What's the current X for item Y where X is per_item?" → `item_properties` lookup.
- "What's the current X for item Y where X is per_event?" → action_logs scan filtered by item + property_def_id, latest by `actioned_at`.
- "Show all occurrences of item Y" → `SELECT DISTINCT occurrence_id FROM action_logs WHERE item_id=Y`.
- "Show details of occurrence Z" → `WHERE occurrence_id=Z`.
- "What was the value of X on date D (historical)?" → action_logs `WHERE actioned_at ≤ D ORDER BY actioned_at DESC LIMIT 1`. Same query shape per_item AND per_event.

### Derivation views (locked additions to dec-0013 registry)

- `v_last_logged`, `v_done`, `v_period_count`, `v_goal_met` — already in dec-0013. **Bug fix needed:** `v_period_count` Monday-of-week off-by-one — replace `date(d, 'weekday 1', '-7 days')` with `date(d, '-' || ((cast(strftime('%w', d) as int) + 6) % 7) || ' days')`.
- `v_cycle_window`, `v_aged_out`, `v_soft_due_hint` — Friday additions. **`v_aged_out`** needs parameterization (per-item asof, not hardcoded prior-week).
- **NEW: `v_effective_config(item_id, behavior, key)`** — 1-hop `origin_id` fallback (`COALESCE(NULLIF(i.behavior_config,'{}'), tpl.behavior_config)`).
- **NEW: `v_effective_property(item_id, property_def_id)`** — membership-tree walk for inherited per_item properties (weekend deadline inheritance).
- **NEW: `v_property_in_scope(item_id, property_def_id)`** — timestamp-aware T2: descendant inherits ancestor's field_set IF `actioned_at ≤ descendant.created_at`.
- **`v_done` rewrite** to read via `v_effective_property` chain — closes silent-miss risk when behavior_config keys are promoted to properties.

Views that derive completion-rate / cadence / goal-progress MUST split at every rule change. Past values are reconstructible (events are append-only); the view query just needs `actioned_at ≤ asof` discipline.

### Use-case-locked conventions

- **Skip-a-weekend lifecycle event shape:** `event_type='lifecycle'`, `item_id=template_id` (cycle not materialized), `payload.action='cycle_skipped'`, `payload.reason_category ∈ {holiday, vacation, other}`.
- **Multi-kid lineage split via `origin_id`:** kid_name = display property, not partition key. Lineage-isolated history = `WHERE origin_id=<kid root>`.
- **Two clone modes via `payload.mode`:** `use-template` (`cloned_from_id=parent.id`, `origin_id=parent.origin_id`; chain stays) vs `duplicate` (`origin_id=self.id`; new lineage root). Both emit `lifecycle:cloned`.
- **`json_array` multi-value pattern:** `property_defs.type='json_array'` + `json_each(value_json)` for multi-value fields (migraine `trigger="stress + weather"`; checklist bullets).
- **Antibiotic ghost-row spawn:** each scheduled dose slot = ghost row inheriting from course instance; materializes on log/edit (impl choice deferred to coding).
- **Template field propagation:** 1-hop fallback through `origin_id` (T2). Most fields propagate to all descendants including past instances unless explicitly overridden.
- **Skipped cycle stats:** `lifecycle:cycle_skipped` excluded from numerator AND denominator of completion-rate stats. Surfaces in calendar / per-recurrence views.

### Volume bookkeeping

Row-per-field event log: ~30 rows/day = ~11k rows/year per active user; ~2MB/year storage; SQLite-trivial. Compaction queued in backlog Build-when. Trigger: 100k rows OR 200ms p95 query latency.

## Open Qs to resolve at sprint dispatch

1. Final ordering + bundling of migrations 004-008.
2. DAO refactor strategy: in-place rewrite vs side-by-side+cutover.
3. UI scope for custom-fields surface (M1 visible vs schema-ready-only).
4. Rebuild canary location: Jest (better-sqlite3 dep would land) vs PowerShell harness.
5. Cardinality assignment for each existing behavior_config key — confirm at migration 008 write time.

## Files touched

### docs/
- `docs/decisions/0014-item-property-storage-architecture.md` — status open → accepted; Decision / Consequences / Notes rewritten with resolved-refinements section + 2026-05-09 addendum; link insertions to data-model.md in items 1-4 (2026-05-11 via schema-dbml side-quest).
- `docs/decisions/README.md` — 0014 row updated to `accepted`.
- `docs/sessions/M1-S6.5-prep.md` — appended "Post-smoke-test scope additions" section.
- `docs/sessions/conversation-snowflake-smoke-test-design/running.md` — State block updated with 5 locked decisions; Last resumed 2026-05-09.
- `docs/sessions/conversation-snowflake-smoke-test-design/handoff.md` — this file (permanent wrap).
- `docs/backlog.md` — new Build-when entry: *Event-log compaction strategy*.
- `docs/superpowers/plans/2026-05-09-sqlite-smoke-test.md` — T6 marked SKIPPED; T7 + T9 invocations updated to use `sqlite3` CLI for rebuild instead of `.mjs` runner.
- `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md` — created at session start (SQLite spec fork from Snowflake).
- `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` + `plans/2026-05-08-snowflake-smoke-test.md` — supersede banners pointing at SQLite fork.
- `docs/data-model.md` + `CONTEXT.md §4` — rewritten / collapsed via schema-dbml-adoption side-quest (2026-05-11); both prior drift flags cleared.

### sqlite-smoke/
- `sqlite-smoke/README.md` — translation notes; updated to drop `.mjs` runner reference; SQLite-vs-Snowflake mapping table.
- `sqlite-smoke/.gitignore` — extended for scratch / tmp / bent migrations 005+.
- `sqlite-smoke/migrations/001..004*.sql` + `sqlite-smoke/queries/*.sql` — 13 mechanically-ported SQL files (read-only reference for canonical S6.5 ports).
- `sqlite-smoke/scripts/apply_migrations.ps1` + `apply_views.ps1` + `setup_db.ps1` — sandbox harness scripts.
- `sqlite-smoke/agent-instructions/run-loop.md` + `coordinator.md` — agent execution + compare-phase instructions.
- `sqlite-smoke/runs/_compare-phase.md` — coordinator output (277 lines; gitignored content but file present on disk).
- `sqlite-smoke/runs/migraine-run.md` + `amoxicillin-run.md` + `weekend-tracker-run.md` — per-agent run logs (gitignored content; gone if disk wiped).

### snowflake/ (historical reference; preserved)
- `snowflake/use-cases/{migraine,amoxicillin,weekend-tracker}.md` — DRAFT notice stripped.

## Files to read first (next agent)

1. **This handoff** (reading it now). Compressed lock summary also at top of running doc `docs/sessions/conversation-snowflake-smoke-test-design/running.md` `## State` block.
2. **`docs/data-model.md`** — canonical schema source-of-truth (Mermaid + DBML + entity blurbs, status notes inline). Replaces the prior drift flag.
3. **`docs/decisions/0014-item-property-storage-architecture.md`** — canonical ADR. Decision section §"Resolved refinements" has all six locks in expanded form, with inline links into `data-model.md`.
4. **`docs/decisions/0013-derivations-registry.md`** — derivation views; needs new entries per locked additions + flip to `accepted` post-S6.5 plan (Track C).
5. **`docs/sessions/M1-S6.5-prep.md`** — sprint scope with "Post-smoke-test scope additions" section (migration sketch + DAO + views + open Qs).
6. **`sqlite-smoke/runs/_compare-phase.md`** — coordinator's full friction aggregation (277 lines). Read if you need "why" behind any specific lock.
7. **`sqlite-smoke/runs/{migraine,amoxicillin,weekend-tracker}-run.md`** — per-agent execution detail, scenario-by-scenario.
8. **`sqlite-smoke/README.md`** — translation notes / known sandbox papercuts (MEDIAN→AVG, smoke_test_rebuild ordering).
9. **`docs/user-stories.md`** — for the upcoming Track-A walk.

## Key locked conventions / decisions

(See "Locked architecture state" section above for full detail; conventions named here for resume-grep.)

- B′ + write-path invariant; events ARE state, cache derived from log.
- Shape E (per-event vs per-item) — `property_defs.cardinality`; per_event values stay in event log, no separate cache table.
- R′ behavior_config — column stays as denormalized cache; mutable keys → property_defs.
- D recurs_with_parent — `pd-recurs_with_parent`, not column.
- `event_type='tap'` DROPPED; `pd-tap` system property carries the same semantics.
- T2 lineage columns stay direct on `items` (orthogonal to B′).
- Skip-a-weekend lifecycle event shape, multi-kid via `origin_id`, two clone modes via `payload.mode`, `json_array` multi-value pattern, antibiotic ghost-row spawn, template field propagation, skipped-cycle stats — all use-case-locked.
- Volume bounded (~11k rows/year typical); compaction queued, not pre-built.

## Out of scope (queued separate)

- **UI custom-fields surface** — schema-ready in S6.5; visibility decision deferred to S6.5 dispatch.
- **Compaction implementation** — backlog Build-when; trigger 100k rows or 200ms p95 query latency.
- **`countable` behavior collapse decision** — surfaces during S6.5 code walk; may consolidate with `loggable`.
- **Rebuild canary location decision** — Jest (better-sqlite3 dep would land) vs PowerShell harness; decide at S6.5 plan write.
- **Naming drift sandbox vs production** — sqlite-smoke baseline uses Snowflake-aligned names (`schema_json`, `app_views`, `allowed_values`); production uses minimal (`schema`, `views`, `allowed_values_json`). Decision needed before Phase 3 cloud port. Inherited from schema-dbml-adoption side-quest wrap; route via `/pm-decision-explore` when cloud port surfaces.

## Drift flags surfaced

- `docs/decisions/0013-derivations-registry.md` — status `open`; needs new derivation-view entries (`v_effective_config`, `v_effective_property`, `v_property_in_scope`, `v_aged_out` parameterization, `v_done` rewrite) and flip to `accepted` once S6.5 plan locks the list (Track C).
- `sqlite-smoke/queries/v_period_count.sql` — Monday off-by-one bug confirmed in migraine S13. Fix lands as part of S6.5 derivation-view migration; sandbox version stays as historical reference.
- `sqlite-smoke/queries/v_soft_due_hint.sql` — MEDIAN→AVG drift, untriggered in smoke test. Carry forward; revisit if scenarios surface drift.
- `sqlite-smoke/migrations/005..007*.sql` — weekend-tracker's agent-bent migrations on disk but gitignored. Content captured in dec-0014 + `_compare-phase.md`. Safe to delete on sandbox cleanup.
- `migrations/sqlite/` — pre-S6.5 baseline; production not updated yet. S6.5 sprint promotes sandbox sketches to canonical numbered files.

**Cleared (since 2026-05-10 temp wrap):**
- `docs/data-model.md` drift — CLEARED by schema-dbml side-quest (rewritten 2026-05-11 with S6.5 shape inline + status notes).
- `CONTEXT.md §4` drift — CLEARED by schema-dbml side-quest (collapsed to pointer 2026-05-11).

## Suggested startup prompt for new chat

> snowflake-smoke-test-design is permanent-wrapped (2026-05-11). Brainstorm complete; dec-0014 locked (status `accepted`); S6.5 prep doc loaded with full scope; `docs/data-model.md` reflects post-S6.5 schema inline. Next: (A) finish M1-S6.5 user-story walk against `docs/user-stories.md` and extend `M1-S6.5-prep.md` with story-coverage matrix, OR (B) write S6.5 implementation plan via `superpowers:writing-plans`, OR (C) flip dec-0013 → accepted post-Track-B. Read this handoff + `docs/decisions/0014-item-property-storage-architecture.md` §"Resolved refinements" + `docs/data-model.md` first.
