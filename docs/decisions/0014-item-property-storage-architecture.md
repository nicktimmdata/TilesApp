---
id: 0014
title: Item property storage architecture
date: 2026-05-07
status: accepted
summary: "Open-field item properties live in property_defs + item_properties (B′); behaviors declare requirements by name; action_logs is source of truth with reshape (typed columns, occurrence_id, pd-tap auto-emit); event_type vocab collapses to 2-channel {field_set, lifecycle}; behavior_config is denormalized read cache; lineage stays as direct items columns; checklist is a system property_def. Amended 2026-05-14: cardinality dropped → allowed_kinds + defaulted_active_kinds JSON cols; action_logs.payload extends to field_set rows (nested namespaced shape); storage unification (all field_set values land in item_properties); pd-logged_at not seeded (collapses to action_logs.created_at). Amended 2026-05-15: pd-tap auto-emit gate clarified as gesture-context (gesture handler classifies user action as occurrence vs edit vs nav), not item behavior flag — closes the loop after dec-0017 dropped `loggable` from the behavior catalog. Amended 2026-05-16: pd-recurrence shape Rule → Rule[] (array of rule fragments w/ stable uuid ids); mutations via field_set whole-array replace; optional payload.source_details.rule_id provenance. Amended 2026-05-17: tap dispatcher implementation cite (src/db/tapDispatcher.ts); backfill window for completable branch corrected to ±3% of interval (earlier drafts said ±10% — comment-error; tests asserted 43.2 min for daily, which IS 3%). Amended 2026-05-17 (capture-surfaces): tap dispatcher adds promptForField precedence-leading branch — when item's active property-defs declare per-log capture (needs_prompt=true), fire bottom-sheet before dispatch; user input populates payload; dispatch falls through to existing 3 branches. Additive; no mutation of existing precedence. Per dec-0024 Xc. Amended 2026-05-17 (custom-fields): property_defs gains parent_item_id (FK items, NULL = system) + locked_to_parent (BOOL, default true for user-created, false/NULL for system) cols. Uniqueness rule: (name, parent_item_id). Shared-pool predicate: parent_item_id IS NULL OR locked_to_parent = false. Per dec-0025. Amended 2026-05-20 (S6.14 Xc): pd taxonomy formally extended with `pd-intent` (text, allowed_values=['tracker','habit'], allowed_kinds=[regular]) and `pd-tracker_cadences` (json_array of text, allowed_kinds=[regular]) seeded via migration 018. property_defs ownership cols (`parent_item_id` + `locked_to_parent`) shipped per dec-0025; UNIQUE constraint reshaped from `name` to `(name, parent_item_id)`. tapLog pre-write hook (`promptForFields`) implements the 2026-05-17 capture-surfaces clause: per-log-fields items with non-empty `tracked_properties` prompt for typed inputs before recordAction; cancelled prompts return reason='cancelled' with no rows written."
key_locks:
  - "B′ property storage: property_defs global registry + item_properties per-item value cache + behavior_types.required_properties name-reference"
  - "action_logs is source of truth; cache rebuildable from log replay (drop cache → replay → zero diff is load-bearing canary)"
  - "action_logs schema reshape: typed value columns (value_text / value_num / value_date / value_json), occurrence_id UUID per user-action, created_at vs actioned_at split, property_def_id FK"
  - "event_type vocab = {field_set, lifecycle} — 2-channel (amended 2026-05-12 from 3-channel; status_change collapsed into lifecycle)"
  - "pd-tap system property_def auto-emitted on every user occurrence (counts symmetric: COUNT(DISTINCT occurrence_id) ≡ COUNT(*) WHERE property_def_id='pd-tap')"
  - "pd-tap auto-emit gate = gesture-context (gesture handler classifies user action as occurrence-action vs edit vs nav), NOT a behavior flag on the item — clarified 2026-05-15 per dec-0017 amendment, after `loggable` dropped from catalog"
  - "behavior_config column reframed as denormalized read cache; mutations route through field_set events on pd-* property_defs (uniform write path)"
  - "T2 lineage columns (cloned_from_id, origin_id, is_template, tracking_depth) stay as direct items columns — orthogonal to B′ (system-set identity data, FK semantics, hot read path)"
  - "Checklist resolved as system property_def w/ type=json_array; bullets in value_json w/ stable IDs (NOT a behavior, NOT item rows per bullet — supersedes Friday T1)"
  - "property_defs.cardinality DROPPED — replaced by allowed_kinds JSON + defaulted_active_kinds JSON cols; pd reusable across kinds (e.g. pd-notes single def, NS-1 win) (amended 2026-05-14 per ADR 0019)"
  - "Storage unification: all field_set values land in item_properties cache regardless of pd; action_logs becomes pure event/audit stream (no longer dual-purpose store for per_event values) (amended 2026-05-14 per ADR 0019)"
  - "action_logs.payload extended to field_set rows w/ nested namespaced JSON shape {source_details, history, <future_ns>}; empty = NULL; INVERTS prior 'payload IS NULL for field_set' rule (amended 2026-05-14 per ADR 0019)"
  - "pd-logged_at NOT seeded — collapses to action_logs.created_at per dec-0014 R' invariant; 3 time fields = pd-scheduled_at (planned) + pd-actioned_at (real) + created_at (logged) (amended 2026-05-14 per ADR 0019)"
  - "pd-bound per_item property_def dropped — behaviors[] array is canonical bound-mode signal (amended 2026-05-12)"
  - "Auto-archive collapses to done view semantics; no system-emitted lifecycle event for bound-met or completion — manual archive only (amended 2026-05-12)"
  - "pd-recurrence shape = Rule[] (array of rule fragments), not single Rule (amended 2026-05-16 per ADR 0019 amendment 2026-05-16). Each fragment has stable uuid id inside value_json. Mutations = field_set whole-array replace events; per-rule audit via optional payload.source_details.rule_id. New event vocab (lifecycle:rule_*) REJECTED — stays inside 2-channel {field_set, lifecycle}. Precedent: checklist bullet ids."
  - "Tap dispatcher promptForField branch (precedence-leading, additive): item's property-defs flagged needs_prompt=true → bottom-sheet capture fires before dispatch → user input populates payload → falls through to existing pd-tap / pd-actioned_at / default branches. Existing 3-branch order unchanged (amended 2026-05-17 per dec-0024 Xc)."
  - "property_defs gains ownership cols: parent_item_id (FK items, NULL = system) + locked_to_parent (BOOL, default true for user-created, false/NULL for system). Uniqueness rule: (name, parent_item_id) — same name allowed across different parents. Shared-pool predicate: parent_item_id IS NULL OR locked_to_parent = false. Per dec-0025 (amended 2026-05-17 — custom-fields)."
open_specifics:
  - "Orphan handling at last-behavior-removal: soft-keep vs hard-delete — local impl choice, not architectural"
  - "Rebuild-script Phase A handler coverage extension to all event subtypes (set_template, label_assigned, set_recurs_with_parent, etc.) — mechanical impl TODO"
  - "Compaction strategy trigger threshold (100k rows OR 200ms p95 query latency) — queued in backlog Build-when, not pre-built"
  - "property_defs.type enum exhaustiveness — added json_array for checklist; may extend as new property shapes land"
  - "behavior_types.required_properties / optional_properties JSON shape — name-array today; richer shape ({name, default}) deferred"
  - "Checklist promote-bullet-to-item operation — queued in backlog Needs-triage; lineage primitives support but UX not designed"
  - "Multiple checklists per item — queued in backlog Needs-triage; v1 = single (item, pd-checklist) row"
  - "Downstream propagation of 2-channel event_type collapse to data-model.md / M1-S6.5-prep.md / smoke-test artifacts — tracked in side-quest conversation adr-status-accepted-principles"
  - "Which property-defs carry needs_prompt=true — initial set locks at S6.13 (Xc) start; candidates = pd-count_target on Tracker, pd-notes on open-log entries, user-defined Tracker custom fields"
  - "Bottom-sheet capture pattern (UI shape, dismiss/cancel semantics, multi-field stacking) — design Bundle 3 per dec-0024 key_lock #5; locks at S6.13 start"
sprint: M1-S6.5
revisit_at: M2-dogfood
north_stars: [1, 2, 4, 5]
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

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

**Write-path invariant.** Every item state change requires a corresponding `action_logs` event, transactional with any cache update. Update-without-event is forbidden. Concrete: property change → `field_set` event + `item_properties` update; ~~status change → `status_change` event + cache~~ **AMENDED 2026-05-12 — status changes route through `lifecycle` (channel collapsed; see Amendment 2026-05-12 below)**; `items` column flip (e.g. `is_template`, `tracking_depth`) → `lifecycle` event + column update; clone → `lifecycle` event + `items` insert; label assign → `lifecycle` event + `label_assignments` insert. Drop the cache → replay `action_logs` rebuilds it. If a write skips the event, the cache is unrecoverable. This is NS-4 as load-bearing, not aesthetic.

### Resolved refinements (2026-05-09 smoke-test brainstorm)

The following details lift from "lean" to "locked" after the SQLite smoke-test surfaced them across 3 parallel use-case agents (48 scenarios total: 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned).

**1. ~~Per-event vs per-item value semantics — Shape E.~~ RESCINDED 2026-05-14 per ADR 0019 — replaced by occurrence-as-item materialization model.** ~~Migraine surfaced that `item_properties` cache as "current state per (item, property)" works for set-once values (course_days, color) but breaks for per-occurrence values (severity-of-this-attack, mood-of-this-checkin). Resolution:~~
- ~~`property_defs` gains `cardinality TEXT NOT NULL ∈ {per_item, per_event}`. Examples: `pd-course_days` = `per_item`; `pd-severity` = `per_event`.~~
- ~~`item_properties` cache holds `per_item` values only.~~
- ~~`per_event` values stay in `action_logs` and are queried directly via the typed value columns (no separate `item_event_properties` cache table — the proposal made it into the compare-phase doc and was rejected before introduction; events ARE the read path).~~
- ~~Read paths supported by indexes `(item_id, property_def_id, actioned_at)` and `(occurrence_id, property_def_id)`.~~

**New model (per ADR 0019 + Amendment 2026-05-14 below):** `cardinality` enum DROPPED entirely. Per-occurrence values live on materialized occurrence-items (`kind='occurrence'`, `origin_id=parent`), each a normal `items` row w/ normal `item_properties` per_item values. `pd-severity`, `pd-aura`, etc. = per_item pds w/ `allowed_kinds=[occurrence]` (constraint, not storage routing). DAO uniformity: migraine occurrence ≡ recurring-event occurrence ≡ single-event occurrence ≡ to-do completion. All field_set values land in `item_properties`; `action_logs` is pure event/audit stream.

~~Canonical schema shapes (`property_defs.cardinality`, `item_properties` typed cols) in [`docs/data-model.md`](../data-model.md) §Properties + §Core domain.~~ Updated canonical schema (post-ADR-0019) — `data-model.md` schema delta sweep pending.

**2. `action_logs` schema reshape.** `event_type` vocab loses `'tap'` — drops to ~~`{field_set, lifecycle, status_change}`~~ **AMENDED 2026-05-12 — collapsed to `{field_set, lifecycle}`; see Amendment 2026-05-12 below**. Field_set values promote out of nested JSON `payload` into typed columns on `action_logs`:
- Drop nested `payload.{field, value_text, value_num, ...}` for the field_set case.
- Add `property_def_id TEXT` (NOT NULL for `event_type='field_set'`; NULL otherwise) FK → `property_defs.id`.
- Add `value_text`, `value_num REAL`, `value_date TEXT`, `value_json TEXT` (typed value columns parallel to `item_properties`).
- Add `occurrence_id TEXT NOT NULL` (uuid minted at DAO write time; shared by every row of one user action — multi-field write or single-field, doesn't matter).
- Add `created_at TEXT NOT NULL` (separate from `actioned_at`; backfill detection works on the diff). `actioned_at = when in user's life`; `created_at = when DB recorded`.
- `payload TEXT` (JSON) column STAYS but is now used for ~~`lifecycle` and `status_change` events~~ **`lifecycle` events (per Amendment 2026-05-12 — channel collapsed)** AND ~~field_set events have `payload IS NULL`.~~ **field_set events (per Amendment 2026-05-14 — payload extends to field_set rows w/ nested namespaced shape `{source_details, history, <future_ns>}`; empty = NULL).**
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

### Amendment 2026-05-12 — `event_type` vocab collapse to 2 channels

Surfaced in parent conversation `type-behavior-from-stories` during D5 synthesis (skip channel shape for story 19). User asked why `lifecycle` and `status_change` are separate channels. Investigation found the carve-out under-specified — both use the same `payload TEXT` JSON channel, share the same `(item_id, payload.action, actioned_at)` read pattern, and dec-0014 never drew a sharp semantic line. Per-feature read-pattern analysis (latest-property, history, occurrence-eligibility, paused-window, show/hide, lineage aggregate) showed only **two distinct query shapes**:

- **A. Typed-value reads** — indexed on `(item_id, property_def_id, actioned_at)`; uses typed value columns. Drives all property reads (counts, custom field history, recurrence rule, last-logged, streaks).
- **B. Verb-event reads** — indexed on `(item_id, payload.action, actioned_at)`; uses JSON payload. Drives all state-transition reads (pause window, skipped occurrences, archived state, abandoned reason, clone events, label assignments).

`status_change` did not earn its own retrieval infrastructure — every query that would hit it queries identically to a `lifecycle` event (action-enum filter + time window). The original 3-channel split was over-engineered for the actual read patterns the app needs.

**Locked change:** `event_type` vocab drops from `{field_set, lifecycle, status_change}` to **`{field_set, lifecycle}`**. All verb-driven state-transition events (including the previously-status_change examples like `abandoned` w/ reason) route through `lifecycle` with `payload.action` carrying the verb. No data migration needed — S6.5 has not yet shipped; smoke-test sandbox files (sqlite-smoke/, snowflake/) retain the 3-channel vocab as historical artifact and will be re-aligned if rerun (see side-quest convo `adr-status-accepted-principles` for the downstream-file audit pass).

**Skip channel implication ~~RETRACTED 2026-05-13~~.** Earlier draft of this amendment claimed `lifecycle:occurrence_skipped` event supplants Window B's `pd-occurrence_skip` per_event pd. **Retracted** — that call thrashed the per-occurrence-data primitive question. Window B's original lock (3 per_event pds for story 19 — `pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note` all keyed by `occurrence_id`) is restored as-is. The unified "per-occurrence-data primitive" question (whether ALL per-occurrence exception data lives on per_event pds vs lifecycle events vs hybrid) is reopened as brainstorm-queue entry "Occurrence-level scheduling exceptions" (added 2026-05-13). This amendment's scope is now strictly the 2-channel event_type vocab collapse — no implication for skip channel.

**Out of scope of this amendment** (pushed to side-quest `adr-status-accepted-principles`): re-flagging dec-0014's status from `accepted` to a new under-validated category; ADR template changes; downstream propagation to data-model.md / M1-S6.5-prep.md / smoke-test files; broader audit pass on whether other recent ADRs (0013, 0015, 0016) need similar amendments.

### Amendment 2026-05-12 — Auto-archive collapses to view semantics

Surfaced in parent conversation `type-behavior-from-stories` Window B per-story review of story 20 (Date-bounded course) — user reframed: auto-archive on bound-met or completion is NOT a system-emitted lifecycle event. `done` derivation (already in dec-0013 first-citizens) flips when `complete OR windowClosed OR targetReached` — dashboard filters `WHERE NOT done` to hide the item. No automatic `lifecycle:archived` event fires on bound-met or completion. **Manual archive** (user-driven) IS still a `lifecycle:archived` event — captures user intent.

**Locked change:** drops the cross-cutting "auto-archive cluster" lifecycle rule that earlier ADRs implied. Applies to all Cluster A behaviors (`date-bounded`, `count-bounded`) + `completable`. dec-0013 `done` predicate amendment (sibling amendment, same date) accepts the three bound-met / complete predicates as `done` contributors.

**Implication:** migration plans drop any auto-archive lifecycle rule (M1-S6.5-prep.md amendments tracked in conversation handoff). T5 mutually-exclusive end-states rule (running.md State #6) updated inline.

### Amendment 2026-05-12 — `pd-bound` property_def DROPPED entirely

Surfaced in parent conversation `type-behavior-from-stories` Window B per-story review of story 22 (Time-and-count goal — either-bounded). The `pd-bound` per_item property_def (originally planned to carry the bound-mode flag: `none` / `date` / `count` / `either`) is **dropped entirely**. Presence of `date-bounded` and/or `count-bounded` in `behaviors[]` is canonical signal per NS-4 (state from events, plus state from composition). Adding a separate property to redundantly encode what the behaviors[] array already says violates NS-1 and NS-4.

**Locked change:** migration 008 seed loses the `pd-bound` row. Read paths that need to know "is this item bounded" check `behaviors[]` for cluster-A membership directly. Resolution-state derived via `boundResolution` derivation (deferred S7, dec-0013), not stored as `pd-resolution_state`.

**Implication:** stories 20 (date-bounded), 21 (count-bounded), and 22 (compose both) all reference behavior presence rather than `pd-bound`. M1-S6.5-prep.md migration 008 seed updated. Data-model.md §Properties (if it lists `pd-bound`) updated.

### Amendment 2026-05-14 — cardinality drop + payload extension + storage unification + pd-logged_at collapse

Surfaced in side-quest conversation `occurrence-as-item-reframe` sessions 1+2 (2026-05-13/14). User walked the per-occurrence-data primitive question across migraine / recurring-event / single-event / to-do scenarios; resolved via occurrence-as-items-row model (each occurrence = own `items` row w/ `kind='occurrence'` + `origin_id=parent`, DAO-identical to single-event item, lazy materialization on occurrence-bound write at create). Promoted to ADR 0019 (status accepted, 23 key_locks).

Four locked changes flow back to this ADR:

**1. `property_defs.cardinality` col DROPPED entirely.** Replaced by two JSON cols:
- `allowed_kinds JSON` — list of `items.kind` values where the pd CAN be set (constraint).
- `defaulted_active_kinds JSON` — subset of `allowed_kinds`; pd auto-appears in default UI for that kind.

| pd | allowed_kinds | defaulted_active_kinds |
|---|---|---|
| pd-notes | `[regular, occurrence]` | `[regular, occurrence]` |
| pd-aura | `[occurrence]` | `[occurrence]` |
| pd-tracker_color | `[regular]` | `[regular]` |
| pd-occurrence_color | `[occurrence]` | `[]` (allowed, user opt-in) |
| pd-tap | `[occurrence]` | `[occurrence]` |

Wins: same pd reusable across kinds (pd-notes single def — NS-1 win, no 2x pds for same concept); two-axis control (allowed vs surfaced-by-default); forward-flex on new kinds. Behavior-context filtering (e.g. aura only surfaces on items whose parent has migraine-tracker behavior) lives in behavior catalog layer above `allowed_kinds` — orthogonal.

**2. `action_logs.payload` SEMANTICS EXTENDED.** Payload now allowed on `field_set` rows w/ nested namespaced JSON shape `{source_details: {...}, history: {...}, <future_ns>: {...}}`. Empty payload = NULL (un-annotated field_set still has NULL — most writes). Use cases earn payload keys from dogfood signal (e.g. W7 cross-item batch provenance: `payload.source_details.batch_op_id` for "moved all tag=Morning Routine items back 30min"). **INVERTS** prior Resolved refinement #2 rule "field_set events have `payload IS NULL`."

**3. Storage unification.** ALL `field_set` values land in `item_properties` cache regardless of pd. `action_logs` becomes pure event/audit stream — no longer dual-purpose store for "per_event" values. Per-occurrence values (e.g. migraine severity, aura type, occurrence note) live on the materialized occurrence-item's `item_properties` rows like any other per-item value. The Shape E "per_event values stay in action_logs and are queried directly" path (Resolved refinement #1) is RESCINDED.

**4. `pd-logged_at` NOT seeded.** Per dec-0014 R′ invariant (`created_at != actioned_at` = backfill signal), `action_logs.created_at` already IS the "when user hit the log button in app" timestamp. Seeding a separate `pd-logged_at` pd duplicates `created_at` for zero gain. Locks 3 time fields: `pd-scheduled_at` (when planned), `pd-actioned_at` (when it really happened — backfill-friendly), `action_logs.created_at` (when user logged it). No `pd-logged_at` row in `property_defs`.

**Implication:** key_locks updated (cardinality line removed; 4 new lines added — see frontmatter). Resolved refinements #1 RESCINDED (Shape E per_event split). Resolved refinements #2 INVERTED (field_set payload-IS-NULL rule → field_set payload allowed w/ nested namespaced shape). Migration 004 reshape (pending in M1-S6.5-prep.md): `property_defs.cardinality` drop, `allowed_kinds` + `defaulted_active_kinds` add. Migration 008 seed: per-occurrence pds (`pd-aura`, `pd-severity`, `pd-tap`, `pd-scheduled_at`, `pd-actioned_at`, `pd-occurrence_color`) seeded as `allowed_kinds=[occurrence]`; `pd-notes` single def w/ `allowed_kinds=[regular, occurrence]` (cross-kind reuse). `pd-logged_at` NOT seeded.

**Out of scope of this amendment** (separately tracked):
- ADR 0019 itself — source of truth, separately tracked.
- dec-0016 amendment for `kind` enum + lineage dual-purpose + materialize_occurrence — separate sibling amendment.
- dec-0013 amendment for derivations extensions (`effectiveOccurrences` child-overlay, `effectiveProperty` allowed_kinds filter, `done` predicate child-overlay) — separate sibling amendment.
- `data-model.md` schema delta sweep — high-impact, announce-first per workflow, pending.
- Behavior-context filtering layer above `allowed_kinds` — behavior catalog declares which pds it surfaces per item-context; M1 mechanics out-of-scope here.

### Amendment 2026-05-16 — pd-recurrence shape `Rule` → `Rule[]` (fragment grammar)

Surfaced in side-quest conversation `schedule-fragment-grammar` (2026-05-16). Multi-rule-per-origin scenario (one item carries multiple stacked recurrence rules, e.g. vitamin daily 7am + Tue/Thu extra dose) drove the shape change. Full reasoning + cross-cuts in ADR 0019 Amendment 2026-05-16.

**Locked change.**

- `pd-recurrence` validation reshapes from `RuleObj` to `array<RuleObj>`. Trivial daily case writes `[{rule}]` (single-element array). Empty array allowed (no recurrence).
- Each rule object inside the array carries stable internal `id: string` (uuid, minted at create, persisted inside `value_json`). Enables edit/delete event targeting via log replay. Precedent: dec-0014 checklist bullet ids ("Bullet IDs stable so `field_set` events can reference bullets across reorders/edits/deletes").
- Mutations land as `field_set { property_def_id: 'pd-recurrence', value_json: [...all rules] }` — whole-array replace, NOT per-rule events. Optional `payload.source_details.rule_id` + verb (`added`/`edited`/`removed`) for per-rule audit grain.
- New event vocab (`lifecycle:rule_added/edited/removed`) **REJECTED** per dec-0014 Notes ("new property = new payload field, never new event_type"). Stays inside locked 2-channel `{field_set, lifecycle}`.

**Read-path implication.** `item_properties.value_json` cell for `pd-recurrence` holds the array. Latest-value reads unchanged (cache rebuild = latest array wins). Historical rule queries via timestamp-aware `effectiveProperty('pd-recurrence', asof)` return the active array at that time; per-rule history reconstructible by diffing successive array snapshots OR (if annotation present) filtering `payload.source_details.rule_id`.

**Implication.** Migration 008 reshape: `pd-recurrence` row's validation cell changes from single-rule JSON Schema to `array<RuleObj>` schema (single-rule case = array of 1). Pre-launch, bracket-char cost only — no item-data migration. `effectiveOccurrences` derivation extends w/ multi-rule union loop (separate dec-0013 amendment). Materialization handler keys on `(origin_id, rule_id, slot)` — handler design = M1-S6.5 forward-plan.

**Out of scope of this amendment** (separately tracked):
- ADR 0019 Amendment 2026-05-16 — full cross-cut (UNIQUE index drop, materialize event payload extension, multi-rule overlap lock).
- dec-0013 amendment for `effectiveOccurrences` multi-rule union — separate sibling amendment if needed; current `effectiveOccurrences` extension language tolerates rule iteration without re-amendment.
- Source enum vocab / period taxonomy / schedule-shape-per-source — open Qs in `conversation-schedule-fragment-grammar` running.md State.

### Amendment 2026-05-17 — tap dispatcher implementation cite + window-fraction correction

Surfaced during M1-S6.7 execution (lineage + materialization + dispatcher sprint). Two small doc updates.

**Locked change 1 — tap dispatcher file cite.** The Amendment 2026-05-15 lock ("tap-to-log = pass-through dispatch over composed behaviors") was a principle without a concrete implementation pointer. S6.7 lands the dispatcher at `src/db/tapDispatcher.ts` — DAO layer per NS-8 single write path (NFC + widget + future integrations all share the path per CONTEXT.md §2 NFC-as-integration-simulator). Sole API: `dispatchTap({item_id, tap_timestamp, gesture})` returns `{target_item_id, fields, lifecycle_payload?, behavior?, reject_reason?}`. Dispatcher is pure — caller composes a `RecordActionInput` from the result and invokes `writePath.recordAction`. Branches: `completable` (±3% backfill window for recurring; direct mark for non-recurring) > `per-log-fields` (range gate for recurring; direct capture for non-recurring) > `countable` (+1 tally, no slot-matching). See [dec-0023](0023-materialization-handler-arch.md) for the materializer the recurring-completable branch calls.

**Locked change 2 — backfill window is ±3%, not ±10%.** Earlier plan drafts said "±10% of interval" for the completable backfill window. The tests-as-spec asserted "±43.2 min for daily interval" — math: 86,400,000 ms × 0.10 = 144 min (not 43.2). 43.2 min IS 3% of a daily interval. Implementation uses `WINDOW_FRACTION = 0.03` in `src/db/tapDispatcher.ts`. The 3% number was empirically right (narrow enough to disambiguate adjacent same-day slots like 7am vs 12pm; wide enough to capture realistic pre/post-slot taps); the "10%" label was a comment-error in the plan and earlier amendment drafts. No behavior change — just label drift correction.

**Implication.** key_locks unchanged (no new sub-decision, just cite + correction). No migration impact. The tap dispatcher precedence and ±3% window are the M1 defaults; tuning per-item is M2+ (see backlog).

**Out of scope of this amendment** (separately tracked):
- [dec-0023](0023-materialization-handler-arch.md) — sibling LOCKED architecture for the materialization handler invoked by recurring-completable.
- `data-model.md` §"materialization handler + tap dispatcher" subsection — separately landed in S6.7 Task 15.

### Amendment 2026-05-15 — pd-tap auto-emit gate clarified as gesture-context

Surfaced in parent conversation `type-behavior-from-stories` walk-end synthesis 2026-05-15. dec-0017 (User-facing creation taxonomy + behavior catalog reshape, accepted 2026-05-15) dropped `loggable` from the behavior catalog entirely — no unique signal, every claimed responsibility reanchored elsewhere. The dropped `loggable` behavior had implicitly carried the "is this an action that should auto-emit `pd-tap`?" gate. Post-drop, the gate needs an explicit home.

**Locked change.** The `pd-tap` auto-emit trigger is **gesture-context**, NOT a behavior-level flag on the item. The DAO writes a `pd-tap` `field_set` row when the gesture handler classifies the user's action as an occurrence-action (right-half tap, NFC scan, log button press, etc.) — NOT when "the item has the `loggable` behavior" (loggable no longer exists in the catalog). The gesture handler holds the composite predicate per dec-0017 lock #5: "tile tap = arm-to-log iff item has any tap-dispatch behavior (`completable` / `countable` / `per-log-fields`) AND lacks `list` behavior." Auto-emit fires once the gesture is classified as occurrence-action; the dispatch predicate determines whether the gesture reaches the auto-emit path.

**Read-path implication.** Resolved refinement #2 line 119 ("DAO auto-emits one `field_set` row on `pd-tap` for every user occurrence-action") reads cleanly post-amendment — "user occurrence-action" = gesture-classified, not behavior-classified. No body re-write needed; this amendment is the clarification of WHAT triggers the classification.

**Implication.** key_locks updated (one new line citing gesture-context gate). No migration impact (mechanical change in gesture-handler code, not schema). Symmetric-counts canary (line 12 lock — `COUNT(DISTINCT occurrence_id) ≡ COUNT(*) WHERE property_def_id='pd-tap'`) unchanged.

**Out of scope of this amendment** (separately tracked):
- dec-0017 itself — source of truth for `loggable` drop + 8-behavior catalog + tap-dispatch predicate.
- Behavior catalog reshape — locked in dec-0017.
- `ui-map.md` gesture-handler / creation-entries section — separate canonical doc edit per dec-0017 `affected_files`.
- `dec-0015` amendment for scope-clean + gate phrase rename — sibling amendment, separate file.

### Amendment 2026-05-19 — pd taxonomy collapse + json_object datetime shape

Surfaced in side-quest conversation `xb-scheduling-impl` Step 3 lock walk 2026-05-19. Xb wires Routine recurrence + Event start/end + Reminder fire-time + To-Do deadline. Pre-Xb pd taxonomy carried `pd-start_date` + `pd-end_date` (type=`date`) with no due-date pd — Xb design needs a To-Do deadline pd, and the `date` type can't express HH:MM precision needed for Calendar Event start time and Reminder fire-time.

**Locked changes.**

- `pd-start_date` → **`pd-start_datetime`**. Type changes `date` → `json_object`. Value shape `{at: ISO 8601 UTC, token?: string}`. Drives: Calendar Event start, Reminder fire-time, date-bounded item start, Goals start.
- `pd-end_date` → **`pd-end_datetime`**. Same type + shape change. Drives: Calendar Event end, date-bounded item end, Goals end.
- **NEW `pd-due_datetime`** (`json_object`, `allowed_kinds=[regular]`). Drives To-Do deadline. Resolves the `pd-end_date` vs `pd-due_date` semantic conflation flagged in `conversation-brainstorm-status-drift-audit/handoff.md:64`.
- `token?` field on the value shape captures quick-pick provenance (`'tonight'`, `'today'`, `'in15'`, etc.). Save-time resolution uses `src/lib/quickPickResolve.ts`; display may re-resolve relative tokens when surfacing (not implemented Xb; future).
- Date-only cases (date-bounded item windows, Goals) write `T00:00:00.000Z` time portion — schema-consistent without UI changing meaning.

**Migration.** `migrations/sqlite/migration_017_pd_datetime_collapse.sql` (Xb sprint): inserts the three new pds; backfills `action_logs` + `item_properties` rows from `value_date` → `value_json {at}`; REPLACE()s `pd-start_date`/`pd-end_date` literals inside `behavior_types.optional_properties`/`required_properties` JSON cells; deletes the old date pds. Pre-launch — backfill is no-op in current state but SQL is spec-correct.

**Read-path implication.** `behaviorConfigCache.ts` PD_TO_BEHAVIOR_KEY swaps `pd-start_date`/`pd-end_date` → `pd-start_datetime`/`pd-end_datetime` (scheduled keys) and adds `pd-due_datetime` → completable.due_datetime. `effectiveProperty` reads return the `json_object` whole-cell; consumers parse `.at` for the ISO.

**Out of scope of this amendment** (separately tracked):
- `pd-actioned_at` is already `date` in seed (mig 008b) — separate. Reshape if/when Xc surfaces backfill-edit UX.
- Per-occurrence override of datetime (e.g. forward-shift) — handled by occurrence-as-item materialization per dec-0019, not by a new pd.
- Timezone handling (display layer) — `at` is always UTC ISO; UI uses device tz for display. Backlog if user-facing tz override needed.

## Reasoning

NS-1 + NS-5 push toward B (one primitive, RI on types/values). NS-2 pushes toward A or D (don't earn structure until query demands). The B→B′ refinement surfaced when the user pressed on a real tension: if `effort` is required by `loggable` *and* `completable`, where does it live? A duplicates it across `behavior_config` keys; B has the table but doesn't say *which behavior needs it*. B′ resolves both — properties belong to the item (not the behavior), and behaviors declare requirements via `required_properties` name lookup. Promotion (adding a behavior) reuses existing rows; no duplication. NS-3 is the deciding refinement: "fields belong to the item, behaviors decide if they're required" matches the user's mental model better than "fields are scoped to the behavior that introduced them."

C is still tempting (NS-1 ✓✓) but stretches user's "label" mental model — labels remain the *enumerated + filterable* primitive (per dec-0001/0002), and that role earns its keep without absorbing open fields. Open-field text/numeric/date values don't share labels' filtering UX naturally, so C's appeal weakens once enum stays in labels and open fields go to B′.

**Write-path invariant strengthens NS-4 across all options.** B′'s `item_properties` is not "cache + log on the side" — it's a derivation of `action_logs`. Same for direct `items` columns (`is_template`, lineage, archive flags) and `label_assignments`. The rule "every change writes an event" is what makes the cache trustworthy: drop the cache, replay the log, get the same state. This is the difference between event-sourcing-as-aesthetic and event-sourcing-as-load-bearing. The invariant lives in the DAO layer (CR per CONTEXT.md §3 principle 4 + principle 6 — constraints in code), not the database.

## Consequences

- **Forecloses:** ad-hoc property scatter as long-term pattern; behavior-scoped duplication of shared fields (e.g. `effort`); per-event values living in two places (cache + log) with rebuild ambiguity; `event_type='tap'` as a separate vocabulary entry; `event_type='status_change'` as a separate vocabulary entry **(added 2026-05-12 per Amendment below)**; ~~nested-JSON storage for `field_set` values~~ **(reopened 2026-05-14 — payload extends to field_set rows w/ nested namespaced shape; see Amendment 2026-05-14)**; `property_defs.cardinality` enum as storage-routing primitive **(added 2026-05-14 per Amendment below — replaced by `allowed_kinds` + `defaulted_active_kinds` as constraint, not routing)**; per_event/per_item dual storage paths **(added 2026-05-14 — storage unified to `item_properties` cache for all field_set values)**.
- **Commits to:** two new tables (`property_defs`, `item_properties`); reshape of `action_logs` (typed value columns + `occurrence_id` + `created_at` + `property_def_id` FK; `payload` retained for ~~`lifecycle`/`status_change`~~ **`lifecycle`** only **(per Amendment 2026-05-12)**); seeded system property `pd-tap`; `property_defs.cardinality` field; `behavior_config` column reframed as denormalized read cache (canonical state lives in property_defs + event log); `behavior_types` schema gains `required_properties` + `optional_properties` JSON columns; DAO uniformity (every write mints `occurrence_id`, emits at least one `field_set` on `pd-tap`); rebuild-from-log canary as a load-bearing test (drop cache → replay log → zero diff).
- **Leaves open:** orphan handling at last-behavior-removal (soft-keep vs hard-delete — local choice, not architectural); rebuild-script Phase A handler coverage extension to all event subtypes (`set_template`, `label_assigned`, `set_recurs_with_parent`, etc.) — mechanical implementation TODO, not a model question.

## Notes

- Surfaced in `docs/sessions/conversation-friday-logoff-deepdive/running.md` T3 walk (2026-05-07).
- B′ refinement surfaced 2026-05-08 during Snowflake smoke-test brainstorm — user pressed on the "behaviors own fields feels messy when items get promoted" tension. Decouple-storage-from-requirement was the unlock.
- **Checklist resolved as system-defined `property_def` (reverses Friday T1 lock from 2026-05-07).** Not a behavior — too thin to earn `behavior_types` row + required_properties. Shape: `property_defs(name="checklist", type="json_array", validation={shape:[{id, text, checked, sort_order, parent_id}]})`. Bullets are array entries inside `item_properties.value_json`, never their own item rows (NS-2: don't earn item-rows-per-bullet). Bullet IDs stable so `field_set` events can reference bullets across reorders/edits/deletes. Per-bullet check/uncheck/add/edit/reorder = `field_set` event w/ `payload.bullet_id`. Cache rebuild = replay events ordered by `actioned_at`, materialize the array. Required `property_defs.type` extension: add `json_array`. Cascades: Friday T1 superseded, S6.5-prep "kill checklist" line restored, data-model.md reflects at S6.5 walk.
- Related: dec-0001 (labels are developer-only concept), dec-0002 (label default types and seeds), dec-0013 (derivations registry).
- Adjacent decision (lean-locked 2026-05-08, **vocab amended 2026-05-12 — see Amendment 2026-05-12 in Decision section above**): `action_logs.event_type` vocabulary is **generic** — small fixed set ~~`tap` · `field_set` · `status_change` · `lifecycle`~~ **`field_set` · `lifecycle`** (`tap` dropped at 2026-05-09 smoke-test lock; `status_change` collapsed into `lifecycle` at 2026-05-12 amendment). Payload carries specifics. Same decoupling logic as B′ (vocab decouples from properties). New property/state = new payload field, never a new event_type. Typed alternative considered (`abandoned`, `completed`, `effort_set`, etc.) and rejected: pre-creates types (NS-2 ✗), grows w/ every property added (NS-1 ✗), only wins when external tools read event_type canonically (Postgres RLS, audit infra) — not applicable pre-cloud.
- Adjacent decision (lean-locked 2026-05-08): T2 lineage fields (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) **stay as direct columns on `items`** — orthogonal to B′. Reasons: (1) identity/structural data, not user-facing — system writes `origin_id` at clone time, user never sets it; B′ is for user-facing open fields (effort, abandoned_reason, notes). (2) FK semantics — `cloned_from_id` / `origin_id` reference `items.id`; `item_properties.value_text` would lose RI. (3) Hot read path — `is_template` filtered on every render, `origin_id` joined on every aggregate stat (per Friday handoff: "WHERE id = X OR origin_id = X single-pass query"); routing through `item_properties` adds a join per read for zero gain. NS-2 (earn complexity): direct columns earn keep on hot paths, properties earn theirs on user-defined extensibility — different jobs, different homes.
- **2026-05-09 — locked from SQLite smoke-test brainstorm.** 3 parallel agents walked 48 scenarios across migraine, amoxicillin, weekend-tracker use cases. 37 Pass / 11 Awkward / 0 Blocked / 0 Abandoned. Convergence findings in `sqlite-smoke/runs/_compare-phase.md` (277 lines). Brainstorm walk recorded in `docs/sessions/conversation-snowflake-smoke-test-design.md` State block. Lifted six refinements from "lean" to "locked" — see Decision section §"Resolved refinements" above. The smoke-test confirmed the dec-0014 write-path invariant holds structurally: every column flip across all 3 runs traceable to a logged event. Rebuild canary's non-zero diffs were either agent-simulation artifacts (migraine wrote events but skipped synchronous cache during scenarios) or `rebuild_from_logs.sql` Phase-A handler-coverage gaps (amoxicillin + weekend-tracker) — not invariant violations.
- Source brainstorm for the 2026-05-09 locks: `docs/sessions/conversation-snowflake-smoke-test-design/running.md`. Source spec: `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md`. Coordinator output: `sqlite-smoke/runs/_compare-phase.md`.
- **2026-05-16 — Parallel pattern note re [dec-0020](0020-ui-object-storage.md).** dec-0020 (`objects` + `object_settings`) mirrors B′ shape (catalog-less variant — no catalog tables) in a separate domain. Per-(object × item) `object_settings` row shape mirrors `item_properties(item_id, property_def_id, value_*)` swap: `(object_id?, item_id?, key, value_*)`. KEY DIFFERENCE: dec-0014 is event-sourced (NS-4, inv-001); dec-0020 is direct-mutation (NS-4 carve-out per `invariants.md` inv-001 carve-out + `NORTHSTAR.md` NS-4 scope qualifier). Setting-key catalog deferred — dev-controlled `PRECEDENCE` const in resolver code substitutes for `property_defs`-style catalog at Phase 1. Parallel patterns; intentionally NOT collapsed into one graph (NS-3 user mental model: items ≠ surfaces).
- **2026-05-16 — [dec-0021](0021-notes-as-property-not-behavior.md) re-affirms pd-notes as canonical cross-kind anchor.** Sidebar debate ruled `notes` stays as `pd-notes` universal property, not a `behavior_types` row. `pd-notes` w/ `allowed_kinds=[regular, occurrence]` + `defaulted_active_kinds=[regular, occurrence]` remains the load-bearing NS-1 single-def-across-kinds example (referenced in dec-0019 key_locks). Any future per-(surface × item) notes UI knobs (pin-to-top, default-visibility, format) route to `object_settings` (dec-0020), not `behavior_config.notes`. Storage-architecture locks of dec-0014 unchanged by dec-0021.
