---
id: 0014
title: Item property storage architecture
date: 2026-05-07
status: accepted
sprint: M1-S6.5
revisit_at: M1-S6.5
north_stars: [1, 2, 4, 5]
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter, status transitions, and the README index. Direct edits drift the corpus.

## What's being decided

Where item-level *open-field* properties (free-text, numeric, date, user-defined custom fields) live in the data layer. Enumerated properties already routed to labels (dec-0001/0002). Open fields = undecided.

## Why now

Friday-logoff deepdive (T3 walk: per-occurrence data home) surfaced ambiguity. Effort (CSV 2.4), abandoned-reason free-text, provenance, and custom fields all need a home. Current scheme is scattered across `behavior_config` JSON, `action_logs.payload`, labels, and direct `items` columns — no agreed primitive. Touches NS-1 (one reusable primitive vs four scattered homes), NS-2 (don't earn structure until query demands), NS-4 (event-sourced state vs cached state), NS-5 (referential integrity vs JSON freedom). Must resolve before M1-S6.5 ships behavior catalog + property specs.

## Options considered

### A — Status quo (scattered, JSON-first)
- **App:** invisible to user. Custom fields = ad-hoc only.
- **Data:** behavior-scoped properties → `behavior_config.{behavior}.{key}` JSON on `items`. State changes → `action_logs.payload.field_set` events. Enumerated → labels.
  - Example: `behavior_config.loggable.log_fields = [{name: "effort", type: "scale_1_5"}]`; abandoned-reason → `action_logs.payload.notes`.
- **North star fit:** NS-2 ✓ (no new tables). NS-1 ✗ (four storage homes per property). NS-5 ✗ (no RI on JSON values).
- **Tradeoff:** cheap now, scattered later. No clean custom-fields surface; user-defined fields require behavior_config sprawl.

### B — Dedicated `item_properties` + `property_defs` lookup
- **App:** invisible by default; "Custom fields" UX falls out for free.
- **Data:** new tables.
  - `property_defs(id, name, type, validation, allowed_values_json)` — lookup w/ RI; types = enum / text / number / date.
  - `item_properties(item_id FK, property_def_id FK, value_text, value_num, value_date)` — current-state row per (item, property).
  - Existing `action_logs` retains write history.
  - Example: effort → property_def `{name: "effort", type: "number", validation: "1..5"}`; instance → `item_properties(item_id=42, property_def_id=7, value_num=4)`.
- **North star fit:** NS-1 ✓ (one home for properties). NS-5 ✓ (RI). NS-2 ✗ (two new tables before query demand). NS-4 partial (cache layer; still derives from action_logs).
- **Tradeoff:** structural cost upfront. Per-write = log + cache update. Custom fields surface clean.

### C — Generalized labels (open-axis variants)
- **App:** labels become unified primitive — `priority:high` (enum), `effort:4` (numeric), `notes:"kids sick"` (text), `due:2026-05-08` (date) all show in same UX surface.
- **Data:** extend label axes w/ `value_type: enum|number|text|date` column. One value column per type, or polymorphic value field.
  - Example: existing `label_axes(name="priority", value_type="enum", allowed_values=["high","med","low"])`; new `label_axes(name="effort", value_type="number", allowed_values=null)`.
- **North star fit:** NS-1 ✓✓ (one primitive — labels absorb properties). NS-2 partial (extends existing table, not net-new). NS-4 ✓ (label assignment already event-logged).
- **Tradeoff:** stretches "label" mental model. NS-3 risk: user may expect labels = enumerated tags, not "any property." Free-text "labels" feels weird.

### D — Action_log only (pure event-sourced, no cache)
- **App:** invisible.
- **Data:** no item-level property storage. Read = scan latest `field_set` events per (item, field). Optional `property_defs` lookup for type/validation.
  - Example: `action_logs(item_id=42, event_type="field_set", payload={field: "effort", value: 4, source: "user-explicit"})`. Current value of effort on item 42 = max(timestamp) row's payload.value.
- **North star fit:** NS-4 ✓✓✓ (purest event-sourced — no derived state stored). NS-2 ✓ (no new state tables). NS-1 partial (one log, but no property-level primitive). NS-5 partial (validation at write, no value-level RI).
- **Tradeoff:** every read = log scan or materialized view. Likely need denormalized cache as scale grows — kicks the can to perf-driven retrofit.

### B′ — Decoupled: properties are item-scoped, behaviors *reference* them by name
- **App:** invisible by default; "Custom fields" UX falls out for free; properties belong to the item, not to a behavior. Promoting an item (adding a behavior) discovers/reuses existing properties by name rather than introducing a parallel storage home.
- **Data:** same two new tables as B, plus a behavior-side declaration list.
  - `property_defs(id, name, type, validation, allowed_values_json)` — global registry, RI surface, types = text / number / date / json_array.
  - `item_properties(item_id FK, property_def_id FK, value_text, value_num, value_date)` — per-item value row.
  - `behavior_types.required_properties` JSON — names not IDs (e.g. `["effort", "duration"]`); resolver looks up by name and reuses if present.
  - `behavior_types.optional_properties` JSON — same shape (e.g. `["abandoned_reason"]`).
  - Existing `action_logs` retains write history. Enumerated values stay in labels (per dec-0001/0002).
  - **Promotion flow example.** Item starts as `+ Tracked Item` → `loggable` added → `loggable.required_properties = ["effort"]` → resolver: lookup `property_defs` by name "effort". Not found → create `property_defs(name="effort", type="num", validation="1..5")` + `item_properties(item_id, property_def_id, value_num=null)`. User promotes to `+ Habit` → `completable` added → `completable.required_properties = ["effort", "abandoned_reason"]` → "effort" already exists, **reuse**; "abandoned_reason" not found → create. No duplication, no behavior-scoped JSON sprawl.
  - **Orphan handling.** When the last behavior requiring a property drops, the property's `item_properties` row becomes orphaned. Not a blocker — soft-keep is fine (preserves history; user can still see prior values), or hard-delete (clean slate). Decide at implementation time; both are local choices, not architectural.
- **North star fit:** NS-1 ✓ (one open-field home; behaviors don't own storage). NS-3 ✓ (user mental model: "fields belong to the item; behaviors decide if they're required"). NS-5 ✓ (RI on types + values). NS-2 partial (two new tables, but eliminates per-behavior duplication that A would create as more behaviors land).
- **Tradeoff:** same structural cost as B upfront. Adds a name-resolution step at promotion time (cheap, but app-layer logic to maintain). Decouples the *requirement* (behavior_types) from the *storage* (property_defs) — a small extra concept the developer holds, in exchange for clean reuse semantics when items gain/lose behaviors.

## Decision

**Locked 2026-05-09 (post-SQLite-smoke-test):** B′ w/ `action_logs` as source of truth — `property_defs` global registry + `item_properties` per-item value cache + `behavior_types.required_properties` referencing by name; `action_logs` IS the state (cache derived from log); enumerated values stay in labels.

**Write-path invariant.** Every item state change requires a corresponding `action_logs` event, transactional with any cache update. Update-without-event is forbidden. Concrete: property change → `field_set` event + `item_properties` update; status change → `status_change` event + cache; `items` column flip (e.g. `is_template`, `tracking_depth`) → `lifecycle` or `status_change` event + column update; clone → `lifecycle` event + `items` insert; label assign → `lifecycle` event + `label_assignments` insert. Drop the cache → replay `action_logs` rebuilds it. If a write skips the event, the cache is unrecoverable. This is NS-4 as load-bearing, not aesthetic.

### Resolved refinements (2026-05-09 smoke-test brainstorm)

The following details lift from "lean" to "locked" after the SQLite smoke-test surfaced them across 3 parallel use-case agents (48 scenarios total: 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned).

**1. Per-event vs per-item value semantics — Shape E.** Migraine surfaced that `item_properties` cache as "current state per (item, property)" works for set-once values (course_days, color) but breaks for per-occurrence values (severity-of-this-attack, mood-of-this-checkin). Resolution:
- `property_defs` gains `cardinality TEXT NOT NULL ∈ {per_item, per_event}`. Examples: `pd-course_days` = `per_item`; `pd-severity` = `per_event`.
- `item_properties` cache holds `per_item` values only.
- `per_event` values stay in `action_logs` and are queried directly via the typed value columns (no separate `item_event_properties` cache table — the proposal made it into the compare-phase doc and was rejected before introduction; events ARE the read path).
- Read paths supported by indexes `(item_id, property_def_id, actioned_at)` and `(occurrence_id, property_def_id)`.

Canonical schema shapes (`property_defs.cardinality`, `item_properties` typed cols) in [`docs/data-model.md`](../data-model.md) §Properties + §Core domain.

**2. `action_logs` schema reshape.** `event_type` vocab loses `'tap'` — drops to `{field_set, lifecycle, status_change}`. Field_set values promote out of nested JSON `payload` into typed columns on `action_logs`:
- Drop nested `payload.{field, value_text, value_num, ...}` for the field_set case.
- Add `property_def_id TEXT` (NOT NULL for `event_type='field_set'`; NULL otherwise) FK → `property_defs.id`.
- Add `value_text`, `value_num REAL`, `value_date TEXT`, `value_json TEXT` (typed value columns parallel to `item_properties`).
- Add `occurrence_id TEXT NOT NULL` (uuid minted at DAO write time; shared by every row of one user action — multi-field write or single-field, doesn't matter).
- Add `created_at TEXT NOT NULL` (separate from `actioned_at`; backfill detection works on the diff). `actioned_at = when in user's life`; `created_at = when DB recorded`.
- `payload TEXT` (JSON) column STAYS but is now used only for `lifecycle` and `status_change` events (the irregular-shapes channel). field_set events have `payload IS NULL`.
- System property seeded: `pd-tap` (`cardinality=per_event`, `type=number`, `value_num=1`). DAO auto-emits one `field_set` row on `pd-tap` for every user occurrence-action, whether bare ("I had one, no details") or with fields. Counts symmetric: `COUNT(DISTINCT occurrence_id) WHERE item_id=X` ≡ `COUNT(*) WHERE item_id=X AND property_def_id='pd-tap'`.

Shape (canonical): for each user action, DAO mints one `occurrence_id` uuid, writes one `field_set` row per property being set (always including `pd-tap`), all sharing the `occurrence_id`. Bare tap = 1 row (`pd-tap`). Tap + 3 fields = 4 rows.

Canonical column list for reshaped `action_logs` in [`docs/data-model.md`](../data-model.md) §Core domain (entity blurb) + DBML block.

**3. `behavior_config` write-path invariant — R′.** Resolves the prior "Leaves open: which behaviors retain `behavior_config` JSON vs migrate to `item_properties`":
- `behavior_config` column STAYS on `items` as a denormalized read cache (rule shape lookup at app boot or per-render, no scan).
- Every changeable behavior key (recurrence, count_target, late_threshold, is_adhoc, tracked_properties, etc.) becomes a `pd-*` property_def with `cardinality=per_item`. Mutations write via `field_set` events — uniform write path with all other property writes; no new event vocabulary.
- Past values reconstructible via the same query shape that drives all timestamp-aware reads: `SELECT value_* FROM action_logs WHERE item_id=X AND property_def_id='pd-recurrence' AND actioned_at <= asof ORDER BY actioned_at DESC LIMIT 1`.
- Derivation views become timestamp-aware where rules-over-time matter (e.g. `v_period_count` denominator splits at every recurrence change). Listed in dec-0013 as additions to the registry.
- amoxicillin's `count_target → pd-count_target` promotion (during smoke test) is the canonical precedent: any mutable behavior parameter routes through property_defs the same way.

Canonical framing of `behavior_config` as denormalized read cache in [`docs/data-model.md`](../data-model.md) §Core domain (`items` blurb); `property_defs` registry in §Properties.

**4. `recurs_with_parent` — D.** Weekend-tracker bent a column `items.recurs_with_parent INTEGER` during smoke test. Locked at compare phase as `pd-recurs_with_parent` (cardinality=per_item, type=number 0/1) — NOT a column. Consistent with R′ (changeable per-item value = property_def). Hot-read materialization path uses `(item_id, property_def_id)` index. Re-promote to column only if benchmarks prove join cost matters.

`pd-recurs_with_parent` listed among seeded system property_defs in [`docs/data-model.md`](../data-model.md) §Properties (S6.5 NEW).

**5. Volume — bounded, accepted.** Row-per-field event log: ~30 rows/day = ~11k rows/year per active user; ~2MB/year storage; SQLite-trivial. Compaction strategy queued in `docs/backlog.md` Build-when ("Event-log compaction strategy") as future watch-item. Trigger: 100k rows OR 200ms p95 query latency on hot derivation views. Do not pre-build (CR2 + CR9).

**6. T2 lineage columns** (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) — **stay as direct columns on `items`.** Orthogonal to B′; affirmed (not changed) by smoke test. Reasons unchanged from the lean lock (system-set identity data, FK semantics, hot read path). The smoke test's lineage-walk friction (Shape B in compare-phase) is solved by derivation views (`v_effective_config`, `v_effective_property`), not by routing T2 through properties.

### Status

Locked. Implementation lands in M1-S6.5 migrations. Behavior catalog + property specs unblocked.

## Reasoning

NS-1 + NS-5 push toward B (one primitive, RI on types/values). NS-2 pushes toward A or D (don't earn structure until query demands). The B→B′ refinement surfaced when the user pressed on a real tension: if `effort` is required by `loggable` *and* `completable`, where does it live? A duplicates it across `behavior_config` keys; B has the table but doesn't say *which behavior needs it*. B′ resolves both — properties belong to the item (not the behavior), and behaviors declare requirements via `required_properties` name lookup. Promotion (adding a behavior) reuses existing rows; no duplication. NS-3 is the deciding refinement: "fields belong to the item, behaviors decide if they're required" matches the user's mental model better than "fields are scoped to the behavior that introduced them."

C is still tempting (NS-1 ✓✓) but stretches user's "label" mental model — labels remain the *enumerated + filterable* primitive (per dec-0001/0002), and that role earns its keep without absorbing open fields. Open-field text/numeric/date values don't share labels' filtering UX naturally, so C's appeal weakens once enum stays in labels and open fields go to B′.

**Write-path invariant strengthens NS-4 across all options.** B′'s `item_properties` is not "cache + log on the side" — it's a derivation of `action_logs`. Same for direct `items` columns (`is_template`, lineage, archive flags) and `label_assignments`. The rule "every change writes an event" is what makes the cache trustworthy: drop the cache, replay the log, get the same state. This is the difference between event-sourcing-as-aesthetic and event-sourcing-as-load-bearing. The invariant lives in the DAO layer (CR per CONTEXT.md §3 principle 4 + principle 6 — constraints in code), not the database.

## Consequences

- **Forecloses:** ad-hoc property scatter as long-term pattern; behavior-scoped duplication of shared fields (e.g. `effort`); per-event values living in two places (cache + log) with rebuild ambiguity; `event_type='tap'` as a separate vocabulary entry; nested-JSON storage for `field_set` values.
- **Commits to:** two new tables (`property_defs`, `item_properties`); reshape of `action_logs` (typed value columns + `occurrence_id` + `created_at` + `property_def_id` FK; `payload` retained for `lifecycle`/`status_change` only); seeded system property `pd-tap`; `property_defs.cardinality` field; `behavior_config` column reframed as denormalized read cache (canonical state lives in property_defs + event log); `behavior_types` schema gains `required_properties` + `optional_properties` JSON columns; DAO uniformity (every write mints `occurrence_id`, emits at least one `field_set` on `pd-tap`); rebuild-from-log canary as a load-bearing test (drop cache → replay log → zero diff).
- **Leaves open:** orphan handling at last-behavior-removal (soft-keep vs hard-delete — local choice, not architectural); rebuild-script Phase A handler coverage extension to all event subtypes (`set_template`, `label_assigned`, `set_recurs_with_parent`, etc.) — mechanical implementation TODO, not a model question.

## Notes

- Surfaced in `docs/sessions/conversation-friday-logoff-deepdive/running.md` T3 walk (2026-05-07).
- B′ refinement surfaced 2026-05-08 during Snowflake smoke-test brainstorm — user pressed on the "behaviors own fields feels messy when items get promoted" tension. Decouple-storage-from-requirement was the unlock.
- **Checklist resolved as system-defined `property_def` (reverses Friday T1 lock from 2026-05-07).** Not a behavior — too thin to earn `behavior_types` row + required_properties. Shape: `property_defs(name="checklist", type="json_array", validation={shape:[{id, text, checked, sort_order, parent_id}]})`. Bullets are array entries inside `item_properties.value_json`, never their own item rows (NS-2: don't earn item-rows-per-bullet). Bullet IDs stable so `field_set` events can reference bullets across reorders/edits/deletes. Per-bullet check/uncheck/add/edit/reorder = `field_set` event w/ `payload.bullet_id`. Cache rebuild = replay events ordered by `actioned_at`, materialize the array. Required `property_defs.type` extension: add `json_array`. Cascades: Friday T1 superseded, S6.5-prep "kill checklist" line restored, data-model.md reflects at S6.5 walk.
- Related: dec-0001 (labels are developer-only concept), dec-0002 (label default types and seeds), dec-0013 (derivations registry).
- Adjacent decision (lean-locked 2026-05-08): `action_logs.event_type` vocabulary is **generic** — small fixed set `tap` · `field_set` · `status_change` · `lifecycle`. Payload carries specifics. Same decoupling logic as B′ (vocab decouples from properties). New property/state = new payload field, never a new event_type. Typed alternative considered (`abandoned`, `completed`, `effort_set`, etc.) and rejected: pre-creates types (NS-2 ✗), grows w/ every property added (NS-1 ✗), only wins when external tools read event_type canonically (Postgres RLS, audit infra) — not applicable pre-cloud. Locks at S6.5 alongside parent decision.
- Adjacent decision (lean-locked 2026-05-08): T2 lineage fields (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) **stay as direct columns on `items`** — orthogonal to B′. Reasons: (1) identity/structural data, not user-facing — system writes `origin_id` at clone time, user never sets it; B′ is for user-facing open fields (effort, abandoned_reason, notes). (2) FK semantics — `cloned_from_id` / `origin_id` reference `items.id`; `item_properties.value_text` would lose RI. (3) Hot read path — `is_template` filtered on every render, `origin_id` joined on every aggregate stat (per Friday handoff: "WHERE id = X OR origin_id = X single-pass query"); routing through `item_properties` adds a join per read for zero gain. NS-2 (earn complexity): direct columns earn keep on hot paths, properties earn theirs on user-defined extensibility — different jobs, different homes.
- **2026-05-09 — locked from SQLite smoke-test brainstorm.** 3 parallel agents walked 48 scenarios across migraine, amoxicillin, weekend-tracker use cases. 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned. Convergence findings in `sqlite-smoke/runs/_compare-phase.md` (277 lines). Brainstorm walk recorded in `docs/sessions/conversation-snowflake-smoke-test-design.md` State block. Lifted six refinements from "lean" to "locked" — see Decision section §"Resolved refinements" above. The smoke-test confirmed the dec-0014 write-path invariant holds structurally: every column flip across all 3 runs traceable to a logged event. Rebuild canary's non-zero diffs were either agent-simulation artifacts (migraine wrote events but skipped synchronous cache during scenarios) or `rebuild_from_logs.sql` Phase-A handler-coverage gaps (amoxicillin + weekend-tracker) — not invariant violations.
- Source brainstorm for the 2026-05-09 locks: `docs/sessions/conversation-snowflake-smoke-test-design/running.md`. Source spec: `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md`. Coordinator output: `sqlite-smoke/runs/_compare-phase.md`.
