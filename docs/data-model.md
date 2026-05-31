# Data Model

Single source of truth for the SQLite schema: at-a-glance Mermaid diagram + paste-ready DBML + plain-English purpose per table. The Mermaid renders inline in any markdown previewer; the DBML pastes into [dbdiagram.io](https://dbdiagram.io/d) for an interactive ER render.

> **Maintenance contract:** update the Mermaid diagram, the DBML block, and the entity blurb in the same commit when a table is added/altered. Drift between the DBML block and `migrations/sqlite/` means this file is wrong. **Status-note convention:** `S6.5 NEW` = shipped in M1-S6.5 (migrations 004/005); `S6.6 SHIPPED` = shipped in M1-S6.6 (migrations 006/007/008); plain notes = original `migration_001..003` baseline. For the production-current shape, treat all S6.5/S6.6 notes as live. `S6.5 SCOPE NARROWED` / `S6.5 RESHAPED` etc. are historical breadcrumbs from prior planning windows.

## Diagram

```mermaid
erDiagram
    items ||--o{ item_memberships : "parent_id"
    items ||--o{ item_memberships : "child_id"
    items ||--o{ goals : "item_id"
    items ||--o{ action_logs : "item_id"
    items |o--o{ nfc_tags : "binds"
    items ||--o{ item_properties : "item_id"
    items |o--o| templates : "promoted_to_template (S6.5 NEW, ADR 0019)"
    items ||--o{ items : "origin_id / cloned_from_id (clone-of AND occurrence-of, kind disambiguates, ADR 0019)"
    property_defs ||--o{ item_properties : "property_def_id"
    property_defs ||--o{ action_logs : "property_def_id (field_set events; payload allowed per dec-0014 Amendment 2026-05-14)"
    label_types ||--o{ labels : "type → instances"
    labels ||--o{ label_assignments : "assigns"
    items ||..o{ behavior_types : "items.behaviors[] / items.behavior_config{} (by name)"
    behavior_types ||..o{ property_defs : "required_properties[] / optional_properties[] (by name)"
    action_logs ||..o{ behavior_types : "action_logs.behavior (by name)"
    items ||..o{ label_assignments : "entity_type='item'"
    goals ||..o{ label_assignments : "entity_type='goal'"
    app_views ||..o{ label_assignments : "entity_type='view'"
    app_views }o..|| items : "scope_id when scope_type='list'"
    app_views }o..|| label_types : "scope_id when scope_type='label'"
    objects ||--o{ object_settings : "object_id (nullable, S6.5 NEW dec-0020)"
    items |o..o{ object_settings : "item_id (nullable, S6.5 NEW dec-0020)"
    items ||--o{ item_people : "item_id (S6.9 NEW dec-0022)"
    people ||--o{ item_people : "person_id (S6.9 NEW dec-0022)"
```

**Reading the diagram:**
- **Solid lines** (`--`) = real foreign key in the schema.
- **Dashed lines** (`..`) = logical link enforced in code, not by an FK. Used for: name-based JSON refs (`items.behaviors[]`, `behavior_types.required_properties[]`, `action_logs.behavior`), polymorphic refs (`label_assignments.entity_id` → one of items/goals/app_views; `app_views.scope_id` → varies by `scope_type`).
- The two `items → item_memberships` edges are the same table used as both `parent_id` and `child_id` — the membership graph.
- The `items → action_logs` edge is `item_id` — *the entity acted on* (required). The prior `source_list_id` column was DROPPED in S6.6 migration 007; analytics-lens lives in `payload.source_details` JSON instead.
- The `property_defs → action_logs` edge is S6.6 SHIPPED (migration 007): required for `event_type='field_set'` rows, NULL for lifecycle events (per dec-0014 Amendment 2026-05-12 + Resolved refinements). `payload` allowed on field_set rows w/ nested namespaced shape per dec-0014 Amendment 2026-05-14.
- The `items → templates` edge is S6.5 NEW (ADR 0019 Path B+C hybrid): zero-or-one templates row per item. Template promotion = explicit user action; auto-promote deferred to dogfood. Replaces dropped `is_template` flag.
- The recursive `items → items` edge (`origin_id` + `cloned_from_id`) carries BOTH clone-of AND occurrence-of relations per ADR 0019; `items.kind` enum (`regular | occurrence`) disambiguates at query.

**Walked example (item → behavior → property):**

1. `items.behaviors = '["per-log-fields"]'` → name lookup in `behavior_types`.
2. `behavior_types(name="per-log-fields").required_properties = '["effort"]'` → name lookup in `property_defs`.
3. `property_defs(name="effort")` → typed value lives in `item_properties(item_id="migraine", property_def_id="pd-effort", value_num=4)`.

Three name-based lookups (dashed), one FK lookup (solid).

## Schema (DBML)

Column-level truth. Paste into [dbdiagram.io](https://dbdiagram.io/d) for the rendered interactive ER. Status notes inline distinguish locked-current production from S6.5 proposed shape.

**Status-note convention:**
- no note → original locked production (per `migrations/sqlite/migration_001..003`)
- `S6.5 NEW` → shipped via M1-S6.5 (migrations 004/005)
- `S6.6 SHIPPED` → shipped via M1-S6.6 (migrations 006/007/008)
- `S6.5 RESHAPED` / `S6.5 +col` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` → historical labels from S6.5 planning window; treat as shipped
- `PROPOSAL` → speculative, not committed to any sprint

```dbml
// TilesApp schema — DBML source of truth.
// Source decisions: dec-0001, dec-0002 (labels) · dec-0012 (pause/resume = lifecycle events) · dec-0013 (derivations) · dec-0014 (item property storage architecture — B′ + write-path invariant; Amendment 2026-05-14: cardinality drop + payload extension + storage unification + pd-logged_at collapse) · dec-0016 (lineage architecture; Amendment 2026-05-14: kind enum + templates side table + materialize_occurrence + lineage dual-purpose + original_slot) · dec-0017 (8-behavior catalog; loggable DROPPED post-lock) · dec-0019 (occurrence-as-item — lazy materialization + uniform DAO)

Project tilesapp {
  database_type: 'SQLite'
  Note: '''
    Recurring-event tracker. Phase 1 is local-only (expo-sqlite).
    Every state change is event-sourced through `action_logs` (dec-0014 write-path invariant).
    Items are universal; behaviors[] drives logic; labels drive display.
  '''
}

// ─────────────────────────────────────────────────────────────────────────────
// Core item graph
// ─────────────────────────────────────────────────────────────────────────────

Table items {
  id text [pk]
  user_id text [not null]
  name text [not null]
  notes text
  behaviors text [not null, default: '[]', note: 'JSON array of behavior_types.name strings']
  behavior_config text [not null, default: '{}', note: 'S6.5 SCOPE NARROWED: denormalized read cache only. Canonical mutable behavior params live in property_defs (pd-recurrence, pd-count_target, pd-recurs_with_parent, ...) + action_logs field_set events. Drop the cache, replay log, rebuild.']
  is_archived integer [not null, default: 0]
  cloned_from_id text [ref: > items.id, note: 'T2 lineage: immediate source clone. System-set at clone time; user never edits. Direct column not property — FK semantics + hot read path per dec-0014. DUAL-PURPOSE per ADR 0019: also references parent on materialized occurrence rows (kind disambiguates).']
  origin_id text [ref: > items.id, note: 'T2 lineage: root of lineage chain. Used for "WHERE id=X OR origin_id=X" single-pass aggregates. DUAL-PURPOSE per ADR 0019: also references parent definition on materialized occurrence rows; aggregate-by-origin query unchanged.']
  kind text [not null, default: 'regular', note: 'ADR 0019 (replaces is_template INTEGER): regular | occurrence. Path B+C hybrid — template enum value DROPPED (template intent lives in templates side table). CHECK(kind IN (regular, occurrence)). Dashboard: WHERE kind=regular. Calendar children of parent: WHERE kind=occurrence AND origin_id=parent.']
  original_slot text [note: 'ADR 0019: ISO 8601 datetime, frozen rule-slot at materialization time. CHECK constraint: NULL for kind=regular, NOT NULL for kind=occurrence. Independent from pd-scheduled_at (user-shiftable per-occurrence override). Enables (a) ~~race-safe materialization via UNIQUE partial index~~ DROPPED 2026-05-16 — race-safety moved to app-level materialization handler keyed by (origin_id, rule_id, slot) per ADR 0019 Amendment 2026-05-16 (fragment grammar); (b) off-rule child detection when rule shrinks below; (c) stable identity after user time-shifts pd-scheduled_at.']
  tracking_depth integer [note: 'T2 lineage: 1=basic, 2=detailed, etc.; null = default.']
  created_at text [not null]

  Note: 'Universal item row: routines, trackers, habits, tasks, lists, goal-containers, materialized occurrences. User-facing primitive (routine / tracker / habit) determined by behaviors[] + `intent` property — see CONTEXT.md §4. T2 lineage cols (cloned_from_id, origin_id, kind, original_slot, tracking_depth) are direct columns per dec-0014/0016/0019 — system-set identity data, hot read paths. **ADR 0019 reframe (2026-05-14):** is_template INTEGER DROPPED → kind TEXT enum {regular, occurrence} (Path B+C); template intent migrates to templates side table. Materialized occurrence = kind=occurrence + origin_id=parent_definition + cloned_from_id=parent_definition + original_slot=frozen_rule_slot. DAO-identical to single-event item. Lazy materialization on first occurrence-bound write at create. CHECK constraint: (kind=regular AND original_slot IS NULL) OR (kind=occurrence AND original_slot IS NOT NULL). **ADR 0019 Amendment 2026-05-16 (fragment grammar):** UNIQUE partial index (origin_id, original_slot) WHERE kind=occurrence DROPPED — race-safety moved to app-level materialization handler keyed by (origin_id, rule_id, slot). Two stacked recurrence rules firing same slot can legitimately produce two child rows (overlap lock).'

  Indexes {
    user_id
    is_archived
    kind [name: 'idx_items_kind', note: 'ADR 0019: dashboard hot read WHERE kind=regular']
    (kind, origin_id) [name: 'idx_items_kind_origin', note: 'ADR 0019: calendar hot read WHERE kind=occurrence AND origin_id=parent']
    origin_id [name: 'idx_items_origin_id', note: 'ADR 0019: lineage aggregate WHERE id=X OR origin_id=X']
  }
}

Table behavior_types {
  id text [pk]
  name text [not null, unique]
  description text
  default_config text [not null, default: '{}']
  schema_json text [note: 'JSON Schema for behavior_config validation. Column renamed from `schema` in migration 004 to dodge Snowflake reserved-word collision in the cloud port.']
  ui_schema text
  required_properties text [not null, default: '[]', note: 'S6.6 SHIPPED (migration 006): JSON array of property_def names this behavior requires. Resolver looks up by name and reuses existing item_properties row if present.']
  optional_properties text [not null, default: '[]', note: 'S6.6 SHIPPED (migration 006): JSON array of property_def names this behavior may use but does not require.']
  created_at text [not null]

  Note: '''Canonical metadata per behavior. Per-item overrides merge from items.behavior_config at read time.
**S6.6 SHIPPED via migration 006:** retired seeds `recurring_habit` + `checklist` DROPPED; `list` also DROPPED (BLOCKED on brainstorm-queue "List behavior — full management surface"). Final catalog = 7 rows:
  - `scheduled` (required: pd-recurrence; optional: pd-cadence, pd-start_datetime, pd-end_datetime, pd-recurs_with_parent)
  - `completable` (no pds)
  - `alertable` (optional: pd-late_threshold_min, pd-early_threshold_min)
  - `countable` (no pds)
  - `date-bounded` (required: pd-start_datetime, pd-end_datetime)
  - `count-bounded` (required: pd-count_target)
  - `per-log-fields` (optional: pd-tracked_properties, pd-is_adhoc, pd-auto_extension_rule, pd-tracker_color)
`list` will be re-seeded by a future migration once the management-surface design lands. Per dec-0017 lock #5.'''
}

Table item_memberships {
  id text [pk]
  parent_id text [not null, ref: > items.id]
  child_id text [not null, ref: > items.id]
  sort_order integer [not null, default: 0]
  display_config text [note: 'JSON: list-context overrides for the rendered child']
  added_at text [not null]

  Note: 'Directed graph edges. parent_id must reference an item with `list` behavior. Cycle detection enforced in DAO, not DB (CONTEXT.md §3 principle 6).'

  Indexes {
    (parent_id, sort_order)
    child_id
  }
}

Table goals {
  id text [pk]
  item_id text [not null, ref: > items.id]
  user_id text [not null]
  name text
  period text [not null, note: 'day | week | month | quarter | year | custom']
  target real [not null]
  direction text [not null, note: 'at_least | at_most | exactly']
  starts_at text
  ends_at text
  is_default integer [not null, default: 0]
  excused_mode_enabled integer [not null, default: 0, note: 'S7 migration 019 — gates per-occurrence Excused quick-action per dec-0013 §Q4 lock 2026-05-20']
  created_at text [not null]

  Note: 'Success criteria attached to one item. Active-goal resolution at read time per CONTEXT.md §4. S7: lifecycle event-sourced via action_logs.payload.action ∈ {goal_created, goal_updated, goal_archived} (Pattern B per dec-0013 §Q1 lock 2026-05-20); this table is a cache rebuildable from log.'

  Indexes {
    (item_id, period)
  }
}

Table templates {
  id text [pk, note: 'S6.7 SHIPPED (migration 010): surrogate UUID PK. One row per item iff user explicitly promoted to template.']
  item_id text [unique, not null, ref: > items.id, note: 'S6.7 SHIPPED: ON DELETE CASCADE. UNIQUE — at most one templates row per item.']
  clone_count integer [not null, default: 0, note: 'S6.7 SHIPPED: incremented ONLY on user-initiated use-template + duplicate clones; NOT on materialize_occurrence (recurrence is not templating). Hybrid C+D auto-promote threshold may key off this in dogfood.']
  last_cloned_at text [note: 'S6.7 SHIPPED: most-recent clone timestamp; powers template-picker ORDER BY recently-used']
  created_at text [not null, note: 'S6.7 SHIPPED: row insert timestamp']

  Note: 'S6.7 SHIPPED (migration 010, ADR 0016 Path B+C hybrid). Thin side table for template intent — REPLACES items.is_template flag (Path A foreclosed: kind=template enum value dropped). Promotion = explicit user action at M1 (promoteToTemplate is idempotent); demotion = demoteFromTemplate (no-op if absent). Auto-promote-on-Nth-clone deferred to dogfood. Picker UX: SELECT items.* FROM items JOIN templates ON items.id=templates.item_id ORDER BY templates.last_cloned_at DESC. Drop-table = drop template UX, no item data lost (pure UX-state cache). **NS-4 carve-out (dec-0016):** direct mutation, NOT event-sourced through action_logs. Lineage of cloned children still event-sourced via lifecycle:cloned events on action_logs (cache-vs-source split parallel to dec-0020 objects/object_settings).'

  Indexes {
    last_cloned_at [name: 'idx_templates_last_cloned', note: 'S6.7 SHIPPED: DESC ordering for picker']
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Property storage (dec-0014 B′)
// ─────────────────────────────────────────────────────────────────────────────

Table property_defs {
  id text [pk, note: 'stable system ids like pd-tap, pd-recurrence, pd-count_target']
  name text [not null, note: 'lookup key referenced by behavior_types.required_properties / optional_properties; uniqueness scoped to parent_item_id per mig 018']
  type text [not null, note: 'text | number | date | json_array']
  validation text [note: 'type-specific rule (e.g. "1..5" for number, JSON shape spec for json_array)']
  allowed_values text [note: 'optional enum constraint (JSON array); null = unbounded. Column name `allowed_values` per migration 004 (data-model.md previously called this `allowed_values_json` — fixed S6.6 doc refresh).']
  allowed_kinds text [not null, default: '[]', note: 'ADR 0019 (REPLACES cardinality): JSON array of items.kind values where pd CAN be set (constraint). e.g. pd-notes = [regular, occurrence] (cross-kind reusable, NS-1 win); pd-aura = [occurrence]; pd-recurrence = [regular].']
  defaulted_active_kinds text [not null, default: '[]', note: 'ADR 0019: subset of allowed_kinds; pd auto-appears in default UI for that kind. e.g. pd-occurrence_color allowed_kinds=[occurrence] defaulted_active_kinds=[] (allowed, user opt-in only).']
  is_system integer [not null, default: 0, note: '1 for seeded defs (pd-tap, pd-checklist, ...) — protects from user delete']
  created_at text [not null]
  parent_item_id text [ref: > items.id, note: 'mig 018 (dec-0025 Amendment 2026-05-19): NULL = system/shared pool; populated for user-created scoped pds. Owning item creator binds the pd to its parent item.']
  locked_to_parent integer [not null, default: 0, note: 'mig 018: 1 = scoped owner-only; 0 = shared pool. Xc creates locked_to_parent=1 only; flip-to-share Settings UI deferred post-Xc per dec-0025.']

  Note: '''Global property registry. RI surface for typed values. **S6.6 SHIPPED via migration 008:** 14 regular-kind system pds seeded:
  - `pd-notes` (text, allowed_kinds=[regular, occurrence])
  - `pd-checklist` (json_array, allowed_kinds=[regular, occurrence])
  - `pd-recurs_with_parent` (number 0/1, allowed_kinds=[regular])
  - `pd-recurrence` (json_array `array<RuleObj>` per ADR 0019 Amendment 2026-05-16, allowed_kinds=[regular])
  - `pd-cadence` (text, allowed_kinds=[regular])
  - `pd-start_datetime` (json_object, allowed_kinds=[regular])
  - `pd-end_datetime` (json_object, allowed_kinds=[regular])
  - `pd-due_datetime` (json_object, allowed_kinds=[regular])
  - `pd-late_threshold_min` (number, allowed_kinds=[regular])
  - `pd-early_threshold_min` (number, allowed_kinds=[regular])
  - `pd-count_target` (number, allowed_kinds=[regular])
  - `pd-tracked_properties` (json_array, allowed_kinds=[regular])
  - `pd-is_adhoc` (number 0/1, allowed_kinds=[regular])
  - `pd-auto_extension_rule` (text, allowed_values=[strict, user_confirm, fixed], default=strict, allowed_kinds=[regular])
  - `pd-tracker_color` (text, allowed_kinds=[regular])
  - `pd-intent` (text, `allowed_values=['tracker','habit']`, `allowed_kinds=[regular]`) — Tracker/Habit distinguisher per dec-0015 + dec-0024 Amendments 2026-05-19. Seeded migration 018.
  - `pd-tracker_cadences` (json_array of text, `allowed_kinds=[regular]`) — multi-cadence Tracker per Xc light decision 2026-05-20. Seeded migration 018.
**S6.7 SHIPPED via migration 008b:** 6 occurrence-only system pds seeded (4 still pure-occurrence post-S6.10).
**S6.10 mig_015 widening:** `pd-tap` + `pd-actioned_at` widened to `allowed_kinds=[regular, occurrence]` + `defaulted_active_kinds=[regular, occurrence]`. Reason: tapDispatcher writes pd-tap on parent regular items in 3 branches (non-recurring completable, per-log-fields, countable) where no occurrence model exists; pre-mig_015 the `effectiveProperty` allowed_kinds gate silently dropped those rows. Path (b) — widen kinds — chosen over materialize-on-tap (a) per dec-0019 lazy-materialization principle. Semantic: "pd-tap = item was actioned regardless of kind." NS-1 (one pd reusable across kinds).
  - `pd-tap` (text, allowed_kinds=[regular, occurrence] — post-mig_015; is_system=1 — source of tap classification: "manual" | "nfc" | "widget" | ...)
  - `pd-scheduled_at` (date, allowed_kinds=[occurrence] — original slot datetime; mirrors items.original_slot)
  - `pd-actioned_at` (date, allowed_kinds=[regular, occurrence] — post-mig_015; when user actually did it; backfill-friendly)
  - `pd-aura` (text, allowed_kinds=[occurrence] — free-text mood/context tag)
  - `pd-severity` (number 0..5, allowed_kinds=[occurrence] — validation `{"min":0,"max":5}`)
  - `pd-occurrence_color` (text, allowed_kinds=[occurrence] — per-occurrence color override)
Filename note: drafted as `011_seed_pd_occurrence.sql` pre-sprint; renamed to `008b` at dispatch (sibling pairing w/ S6.6's `008_seed_pd_regular.sql`; `011` reserved for S6.9 people primitive). **ADR 0019 reframe (2026-05-14):** `cardinality` col DROPPED entirely. Per_event/per_item storage routing collapsed to single path — all field_set values land in item_properties cache regardless of pd (storage unification). `allowed_kinds` + `defaulted_active_kinds` JSON cols replace cardinality as kind-level constraint (which items.kind can carry the pd) + UI-default control. Same pd reusable across kinds (NS-1: pd-notes single def, not 2x pds). Behavior-context filtering (e.g. aura surfaces only on items whose parent has migraine-tracker behavior) is separate layer above allowed_kinds — behavior catalog declares which pds it surfaces per item-context. Seeded defs include pd-tap (allowed_kinds=[occurrence], number, value_num=1 — auto-emitted on user occurrence-action), pd-checklist (allowed_kinds=[regular, occurrence], json_array — supersedes "checklist" behavior), pd-notes (allowed_kinds=[regular, occurrence], text — cross-kind), per-occurrence pds (pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color — allowed_kinds=[occurrence]). DROPPED 2026-05-14: pd-occurrence_skip, pd-occurrence_note, pd-occurrence_actioned_at (W-B trio replaced by per-item pds on materialized child), pd-bound (behaviors[] is canonical bound-mode signal), pd-logged_at (collapses to action_logs.created_at per dec-0014 R invariant).'''

  indexes {
    (name, parent_item_id) [unique, name: 'idx_property_defs_name_parent']
  }
}

Table item_properties {
  item_id text [not null, ref: > items.id]
  property_def_id text [not null, ref: > property_defs.id]
  value_text text
  value_num real
  value_date text
  value_json text [note: 'used by type=json_array (e.g. checklist bullets array)']
  updated_at text [not null]

  Note: 'Per-item value cache for ALL field_set values regardless of pd (storage unification per ADR 0019, 2026-05-14). Derived from action_logs field_set events; rebuildable by replaying the log. **ADR 0019 reframe:** previously held per_item values only; per_event values stayed in action_logs as primary read path. Now collapsed — all field_set values land here. Per-occurrence values (e.g. migraine severity, aura type) live on the materialized occurrence-items row (kind=occurrence) like any per-item value. action_logs is pure event/audit stream (no longer dual-purpose store).'

  Indexes {
    (item_id, property_def_id) [pk]
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Event log (dec-0014 write-path invariant)
// ─────────────────────────────────────────────────────────────────────────────

Table action_logs {
  id text [pk]
  item_id text [not null, ref: > items.id, note: 'ON DELETE CASCADE per migration 007']
  user_id text [not null]
  actioned_at text [not null, note: 'when in user life — backdate-friendly']
  created_at text [not null, note: 'S6.6 SHIPPED: when DB recorded the row. Diff vs actioned_at = backfill detection.']
  event_type text [not null, note: 'S6.6 SHIPPED: CHECK(event_type IN (field_set, lifecycle)). (Prior `tap` value dropped at smoke-test lock 2026-05-09; `status_change` collapsed into `lifecycle` per dec-0014 Amendment 2026-05-12.)']
  behavior text [note: 'S6.6 SHIPPED nullable. Behavior name driving this event (e.g. per-log-fields) when applicable. NULL for lifecycle events with no behavior context (e.g. clone, label_assigned).']
  source text [not null, note: 'tap | nfc | manual | system | scheduler']
  occurrence_id text [not null, note: 'S6.6 SHIPPED: uuid minted per recordAction() call. Shared by every row of one user action (multi-field write or single-field). dec-0018 canonical event-correlation field. COUNT(DISTINCT occurrence_id) WHERE item_id=X = total user actions on X.']
  property_def_id text [ref: > property_defs.id, note: 'S6.6 SHIPPED: ON DELETE RESTRICT. NOT NULL when event_type=field_set; NULL otherwise (lifecycle rows).']
  value_text text [note: 'S6.6 SHIPPED: typed value column for field_set events (parallels item_properties); exactly one of value_text/num/date/json populated per field_set row; all NULL on lifecycle.']
  value_num real [note: 'S6.6 SHIPPED']
  value_date text [note: 'S6.6 SHIPPED']
  value_json text [note: 'S6.6 SHIPPED']
  payload text [note: 'S6.6 SHIPPED (renamed from `metadata` in 004). **dec-0014 Amendment 2026-05-14:** allowed on BOTH event_type=lifecycle AND event_type=field_set rows. Field_set payload uses nested namespaced shape `{source_details: {...}, history: {...}, <future_ns>: {...}}`; empty = NULL (most field_set rows still NULL). Lifecycle payload carries `action` verb + verb-specific shape. `source_list_id` moved into `payload.source_details` to keep the main row narrow.']

  Note: 'Immutable domain events. State derives from this stream — every items column flip, item_properties update, label_assignments insert MUST have a corresponding action_logs row written transactionally. Drop the caches, replay this log, rebuild the world. (dec-0014 write-path invariant + Resolved refinements; Amendment 2026-05-14: payload extended to field_set rows w/ namespaced shape + storage unification via item_properties cache — action_logs now pure event/audit stream. dec-0012 lock 2026-05-14: pause/resume = event_type=lifecycle w/ payload.action ∈ {pause_start, pause_end}. ADR 0019 Amendment 2026-05-16: pd-recurrence stored here via value_json as `array<RuleObj>`; per-rule audit via optional payload.source_details.rule_id. Materialized occurrence-children logged on own id; lineage cols dual-purpose.) **S6.6 SHIPPED via migration 007 (DROP+CREATE, pre-launch — no data preservation).** Prior columns DROPPED: `source_list_id` (moved into payload.source_details), `note` (free-text annotation; redo via property_defs if needed).'

  Indexes {
    (item_id, property_def_id, actioned_at) [name: 'idx_action_logs_item_pd_actioned', note: 'S6.6 SHIPPED: hot read for "current value of property X on item Y as of T"']
    (occurrence_id, property_def_id) [name: 'idx_action_logs_occurrence_pd', note: 'S6.6 SHIPPED: hot read for "all fields set in this single user action"']
    (item_id, actioned_at) [name: 'idx_action_logs_item_actioned']
    "event_type, json_extract(payload, '$.mode'), json_extract(payload, '$.rule_id'), json_extract(payload, '$.original_slot')" [name: 'idx_action_logs_materialize_idem', note: 'S6.7 SHIPPED (migration 011): composite expression index for materializationHandler idempotency scan. Keeps the scan O(log n). SQLite 3.40+ supports json_extract in CREATE INDEX (both better-sqlite3 11.x + expo-sqlite 16.x ship sufficient SQLite). Expression-index path chosen over generated-column equivalent: fewer columns to maintain, scan predicate maps directly to index keys. Per dec-0023.']
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Labels (dec-0001, dec-0002)
// ─────────────────────────────────────────────────────────────────────────────

Table label_types {
  id text [pk]
  user_id text [not null]
  name text [not null]
  allows_multiple integer [not null, default: 1]
  applies_to text [not null, default: '[]', note: 'JSON array of entity types: item | goal | view']
  display_context text [not null, default: '[]', note: 'JSON array: card | filter_bar | ...']
  is_system integer [not null, default: 0]
  created_at text [not null]

  Note: 'Top of the three-layer label pattern. Seeded: lt-tag, lt-priority, lt-status (migration_003).'
}

Table labels {
  id text [pk]
  user_id text [not null]
  label_type_id text [not null, ref: > label_types.id]
  name text [not null]
  color text
  icon text
  sort_order integer [not null, default: 0]
  created_at text [not null]

  Note: 'Instances of a label type. Seeded: priority {Low, Medium, High}, status {Open, Done}. Tags intentionally empty (user vocabulary).'
}

Table label_assignments {
  label_id text [not null, ref: > labels.id]
  entity_id text [not null, note: 'NOT FK-constrained — entity_type varies; validated in DAO']
  entity_type text [not null, note: 'item | goal | view']
  assigned_at text [not null]

  Note: 'Many-to-many via (label_id, entity_id, entity_type). DAO writes a corresponding action_logs lifecycle event on assign/unassign (dec-0014 invariant).'

  Indexes {
    (label_id, entity_id, entity_type) [pk]
    (entity_id, entity_type) [name: 'idx_label_assignments_entity']
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Hardware + saved views
// ─────────────────────────────────────────────────────────────────────────────

Table nfc_tags {
  id text [pk]
  tag_uid text [not null, unique]
  item_id text [ref: > items.id, note: 'nullable on item delete']
  user_id text [not null]
  label text
  created_at text [not null]

  Note: 'NFC tag UID → item mapping for scan-to-log.'
}

Table app_views {
  id text [pk]
  user_id text [not null]
  name text [not null]
  scope_type text [not null, note: 'global | list | label | ...']
  scope_id text [note: 'intentionally not FK-constrained — target depends on scope_type']
  filter_config text [not null, default: '{}', note: 'JSON: filter tree']
  display_config text [not null, default: '{}', note: 'JSON: rendering config']
  is_system integer [not null, default: 0]
  is_pinned integer [not null, default: 0]
  sort_order integer [not null, default: 0]
  created_at text [not null]

  Note: 'Saved filter trees + display configs (smart lists).'
}

// ─────────────────────────────────────────────────────────────────────────────
// UI object graph (S6.5 NEW — dec-0020)
// ─────────────────────────────────────────────────────────────────────────────

Table objects {
  id text [pk, not null]
  type text [not null, note: 'free-text: dashboard | mode | scheme | widget | ... (convention only, no catalog table per dec-0020)']
  name text [not null]
  user_id text [note: 'nullable in M1 (no auth yet)']
  created_at text [not null]

  Note: 'S6.9 SHIPPED (migration 012, dec-0020). UI artifacts — surfaces, modes, arrangements assembled by the user. NOT items (items = things in user life; objects = app arrangements of things). Direct-mutation, NOT event-sourced (dec-0020 NS-4 carve-out; see invariants.md inv-001 carve-out). **S6.10 dogfood seed (migration_016):** 1 widget row `obj-practice-widget` (type=`widget`, name=`Practice Widget`) — the canonical resolver test surface for the Practice Organizer list. See Cascade APIs §"WidgetStubScreen" + F5 lock in M1-S6.10-prep.md. Widget exercises `accent_color` (per-(member × widget) override) + `hide_completed_on_surface` (per-(list × widget) override).'
}

Table object_settings {
  id text [pk, not null]
  key text [not null, note: 'dev-controlled setting name; per-key PRECEDENCE chain lives in resolver code (src/lib/uiSettingsResolver.ts, dec-0020 lock #3)']
  value_text text
  value_num real
  value_json text
  item_id text [ref: > items.id, note: 'nullable. ON DELETE CASCADE — overrides die on item hard-delete; soft-delete (is_archived=1) preserves overrides (re-unarchive restores them).']
  object_id text [ref: > objects.id, note: 'nullable. ON DELETE CASCADE on objects hard-delete.']
  created_at text [not null]

  Indexes {
    (key, item_id, object_id) [name: 'idx_object_settings_key_item_object']
    item_id [name: 'idx_object_settings_item']
    object_id [name: 'idx_object_settings_object']
  }

  Note: 'S6.9 SHIPPED (migration 012, dec-0020). Per-(object × item) UI setting overrides. NULLable object_id + item_id carry scope: row w/ object_id NULL = item-wide; row w/ item_id NULL = surface-wide; both set = (surface × item) layer. Resolver walks per-key precedence chain (src/lib/uiSettingsResolver.ts PRECEDENCE const + default chain item_object > item > object > default). Direct-mutation, NOT event-sourced. Exactly one of value_text/value_num/value_json populated per row (DAO-enforced, NOT a DB CHECK — NS-5). **S6.10 dogfood seed (migration_016):** 10 rows for Practice Organizer — 1 `hide_completed_on_surface` (list × widget), 7 `accent_color` (per member × widget), 2 `completable_within_list` (external items, object_id NULL — future list-context keying when consumer needs it).'
}

// ─────────────────────────────────────────────────────────────────────────────
// People (S6.9 SHIPPED — dec-0022)
// ─────────────────────────────────────────────────────────────────────────────

Table people {
  id text [pk, not null]
  display_name text [not null]
  color text
  user_id text [note: 'nullable: person may not be an app user (pre-auth in M1, NULL for the seeded person-self)']
  is_self integer [not null, default: 0, note: 'S6.9 SHIPPED (migration 013): 1 = the seeded local self identity ("person-self"); 0 = anyone else']
  created_at text [not null]

  Note: 'S6.9 SHIPPED (migration 013, dec-0022) — first-class identity primitive for humans referenced by items (subject of tracking, actor, owner, etc.). NOT a label_type (label = display/grouping; people = identity). NOT an items-variant per inv-002 (no behaviors, no logs, no recurrence). Peer entity referenced by items via item_people (same pattern as nfc_tags, goals). Seed: one row (id="person-self", display_name="Me", is_self=1, user_id=NULL). M1 ships identity + role declaration only; permissions enforcement, UI, smart-defaults, backfill = M2 family-mode.'
}

Table item_people {
  item_id text [not null, ref: > items.id, note: 'ON DELETE CASCADE — orphaned role rows die when their item is hard-deleted']
  person_id text [not null, ref: > people.id, note: 'ON DELETE CASCADE — orphaned role rows die when the person is hard-deleted']
  role text [not null, note: 'CHECK(role IN (owner, editor, logger, viewer, subject, actor)) — 6-value enum on 2 axes: permission {owner > editor > logger > viewer} + semantic {subject (item is ABOUT this person), actor (this person performs the activity)}. NS-5 carve-out per dec-0016 items.kind precedent: foreign-key-style enum guard, not business rule.']
  created_at text [not null]

  Note: 'Junction. PK = (item_id, person_id, role). Multi-role per (item, person) encoded as multi-row. Idempotent assign via INSERT OR IGNORE in src/db/itemPeopleDao.ts (DAO follows up with a SELECT to surface CHECK violations the OR IGNORE swallows). M1: role rows = capability declarations; no enforcement yet.'

  Indexes {
    (item_id, person_id, role) [pk]
    (person_id, role) [name: 'idx_item_people_person', note: 'hot read: all items where person P plays role R']
  }
}
```

## Entities

### User-facing creation picker (8 entries)

Eight distinct entries appear in the "+ New" picker. Each maps to a backend behavior composition; user picks intent + composition extensions at creation, editable later. Locked per [dec-0017](decisions/0017-user-facing-creation-taxonomy.md) (accepted 2026-05-15) — supersedes the prior 3-entry framing (Routine / Tracker / Habit), which scope-cleans as the recurring-event intent split within this broader picker (per [dec-0015 Amendment 2026-05-15](decisions/0015-intent-routine-tracker-habit-split.md)).

| Picker entry | Backend default behaviors | Intent | Composition extensions | User mental model |
|---|---|---|---|---|
| **Note** | _(text only; no behaviors needed for v1)_ | — | + `alertable` (reminder attached); + `per-log-fields` if user later wants tap-to-log read events (rare) | "I want to write something down." |
| **To-Do** | `completable` | — | + `scheduled` (deadline); + `alertable`; + `pd-checklist` property; + `pd-count_target` (soft target); + `countable` (tap-to-count surface) | "I want to do this thing once and mark it done." |
| **Calendar Event** | `scheduled` (single occurrence) + `alertable` | — | + `completable` (mark attended); + `scheduled.recurrence` (recurring via sub-form toggle); + `pd-count_target` (e.g. ship orders Sun 1-3) | "I want this on a specific date/time." |
| **List** | `list` | — | + `scheduled + completable` (list-as-routine, e.g. Friday-logoff bundle) | "I want to group several items." |
| **Reminder** | _(UX route only — creates Note (default) + `alertable`; voice-intent may route to To-Do / Event / Routine, M2+)_ | — | Always lives as child of host item | "I want to be reminded of something." |
| **Routine** | `scheduled + completable` | — (schedule is the differentiator) | + `countable` (count daily reps); + recurrence config | "I want to do this on a schedule and not miss." |
| **Tracker** | `per-log-fields` | `pd-intent=tracker` | + `countable`; + `scheduled.recurrence` (periodic reset); + per-event `property_defs` (severity, dose, mood, etc.) | "I want to record what happened." |
| **Habit** | `per-log-fields` | `pd-intent=habit` (user-picked) | + `countable` (tap-to-count habit); + `scheduled.recurrence` (daily/weekly window); + `pd-count_target` | "I want to change my future behavior — streaks, accountability." |

**Composition-only (NOT picker entries):**
- **Checklist** — `pd-checklist` (json_array) on a To-Do, OR formal nested To-Dos under a List. Never own creation entry per dec-0017 lock #8.

Routine / Tracker / Habit share carriers and differ by intent + schedule:
- Trackers and Habits share `per-log-fields` behavior; `pd-intent` property (single value, `tracker XOR habit`, user-picked, lives in `item_properties` w/ `allowed_kinds=[regular]`) is the distinguisher. Goal-presence does NOT make a Tracker into a Habit (per [dec-0015](decisions/0015-intent-routine-tracker-habit-split.md)).
- Routine differentiator = `scheduled + completable` composition — schedule presence is the signal, no intent flag needed.
- To get both Tracker + Habit surfaces on one concept, create two items and nest via `item_memberships`.

**`loggable` behavior DROPPED** (dec-0017 lock #5, accepted 2026-05-15): tap-to-log mechanic = pass-through dispatch over composed behaviors (`completable` / `countable` / `per-log-fields`), gated by gesture-context (right-half tap, NFC, log button) per [dec-0014 Amendment 2026-05-15](decisions/0014-item-property-storage-architecture.md). Not a behavior in its own right.

### Core domain

**`items`** — The universal entity. Every routine, tracker, habit, task, list, container, alert source, OR materialized occurrence is one row. What an item *acts like* is determined by its `behaviors[]` array (e.g., `["scheduled", "completable", "alertable"]`) plus the `intent` property (when applicable). A single item can play multiple roles, and a tap from any context fires an event on the same row — no duplication when an item appears in multiple lists. **S6.5 reframe:** `behavior_config` is now a denormalized read cache only — canonical mutable behavior params (recurrence, count_target, etc.) live in `property_defs` + `action_logs` `field_set` events. Drop the cache, replay log, rebuild ([dec-0014](decisions/0014-item-property-storage-architecture.md) write-path invariant). **ADR 0019 reframe (2026-05-14):** `is_template INTEGER` DROPPED → `kind TEXT` enum `{regular, occurrence}` (Path B+C hybrid; template intent migrates to `templates` side table). New `original_slot TEXT` column (NULL for regular, NOT NULL for occurrence — frozen rule-slot at materialization). Each occurrence of a recurring item = its own `items` row (kind=occurrence, origin_id=parent_definition, cloned_from_id=parent_definition), DAO-identical to single-event item. Lazy materialization on first occurrence-bound write at create. Race-safety lives in the app-level materialization handler keyed by `(origin_id, rule_id, slot)` per [ADR 0019 Amendment 2026-05-16](decisions/0019-occurrence-as-item.md) (fragment grammar lock) — UNIQUE partial index on `(origin_id, original_slot) WHERE kind='occurrence'` was DROPPED so two stacked recurrence rules firing the same slot can legitimately produce two child rows. **Handler architecture locked per [dec-0023](decisions/0023-materialization-handler-arch.md) (2026-05-17):** single global Promise-chain serializer + stateless event-log idempotency scan against `action_logs` (no in-memory map, no per-origin queue); handler is sole race-safety guard. Composite index on `action_logs (event_type, payload→mode, payload→rule_id, payload→original_slot)` required to keep idempotency scan O(log n). Cascade-on-delete default = delete-forward (past preserved, future stops; see ADR 0019).

**`behavior_types`** — Catalog of canonical behaviors with their default config, JSON Schema validators, and UI hints. **dec-0017 lock #5 (2026-05-11):** 8-row catalog locked: `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. (Old "six rows" framing stale; `recurring_habit` + `checklist` DROPPED; `loggable` also DROPPED post-lock — tap-to-log is pass-through dispatch, not a behavior.) Items reference these by name via `items.behaviors[]` JSON — there's no foreign key, but the names must match for behavior merging to resolve. **S6.6 SHIPPED via migration 006:** `required_properties` + `optional_properties` JSON-array TEXT cols added (default `'[]'`); 7-row catalog seeded (`list` DROPPED in 006 as well — BLOCKED on brainstorm-queue "List behavior — full management surface"; will be re-seeded by a future migration once the management-surface design lands). Resolver looks up required/optional pds by name and reuses existing `item_properties` row if present (B′ promotion semantics).

**`item_memberships`** — Directed graph edges between items. A row says "child item C appears inside parent list P." Self-referential because lists are themselves items. The DAO walks ancestry before each write to reject cycles (a list can't transitively contain itself). `display_config` lets a child item render differently in different parent lists.

**`action_logs`** — Append-only event stream. One row per "thing happened." The single source of truth for current state — every `items` column flip, `item_properties` update, `label_assignments` insert MUST have a corresponding row written transactionally. Drop the caches, replay this log, rebuild the world. **S6.6 SHIPPED via migration 007 (DROP+CREATE, pre-launch — no data preservation):** typed value columns (`value_text` / `value_num` / `value_date` / `value_json`) replace nested-payload field storage; new `event_type` ∈ `{field_set, lifecycle}` (prior `tap` value dropped — bare taps now write `field_set` on `pd-tap` once that pd seeds in S6.7; `status_change` collapsed into `lifecycle` per dec-0014 Amendment 2026-05-12); new `occurrence_id NOT NULL` (uuid minted per `recordAction()` call, dec-0018 canonical event-correlation field); new `created_at` (DB record time, distinct from `actioned_at` user time, diff = backfill); `metadata` renamed to `payload`. DROPPED columns vs 001: `source_list_id` (moved into `payload.source_details`), `note` (free-text — re-add via property_def if needed). **dec-0014 Resolved refinements + Amendment 2026-05-14:** `payload` allowed on BOTH field_set AND lifecycle rows w/ nested namespaced JSON shape `{source_details, history, <future_ns>}`; empty = NULL. Most field_set writes still have NULL payload; use cases (e.g. cross-item batch provenance via `payload.source_details.batch_op_id`) earn keys from dogfood. **dec-0012 lock (2026-05-14):** pause/resume = `event_type=lifecycle` with `payload.action ∈ {pause_start, pause_end}`; zero schema impact. **Storage unification (ADR 0019):** action_logs is PURE event/audit stream — no longer dual-purpose store for per_event values; all field_set values land in item_properties cache regardless of pd. **ADR 0019 Amendment 2026-05-16 (pd-recurrence json_array):** recurrence rule fragments stored here via `value_json` as `array<RuleObj>`; mutations land as field_set whole-array replace events; optional `payload.source_details.rule_id` carries per-rule provenance. **[dec-0023](decisions/0023-materialization-handler-arch.md) idempotency-scan dependency (2026-05-17):** materialization handler queries this table on every materialize to enforce exactly-once semantics keyed `(origin_id, rule_id, original_slot)` — requires composite index covering `(event_type, payload→mode, payload→rule_id, payload→original_slot)` to keep scan O(log n). Exact index shape (expression-index vs generated-col) decided at S6.7 code time per expo-sqlite capability.

**`goals`** — Success criteria attached to a single item. An item can have multiple goals (daily, weekly, date-bounded override) — the DAO picks the active one for a given period at read time, based on `direction` and date window. Each goal is owned by exactly one item, so there's no junction table. **Migration 019 (S7) SHIPPED:** added `excused_mode_enabled INTEGER NOT NULL DEFAULT 0` col (per dec-0013 §Q4 lock 2026-05-20 — gates per-occurrence 'Excused' quick-action visibility; default OFF, user opts in per goal via Goal Editor sheet). **Lifecycle event-sourced per Pattern B (dec-0013 §Q1 lock 2026-05-20):** every CRUD op (create / update / archive) writes one `action_logs` lifecycle row via `writePath.recordAction` with `payload.action ∈ {goal_created, goal_updated, goal_archived}` AND mutates this table inside the same `withTransactionAsync`. Falls under [inv-001](invariants.md) — NOT a carve-out. Goals cache rebuildable from log replay (rebuild canary phase 3.5 in `src/db/__tests__/rebuildCanary.test.ts`). DAO surface: `src/db/goalsDao.ts` (`createGoal` / `updateGoal` / `archiveGoal` / `listGoalsForItem` / `getActiveGoal`); skipTx-composable per S6.14 convention.

**`templates`** — **S6.5 NEW (ADR 0019, migration 010, Path B+C hybrid).** Thin side table for template intent. Replaces `items.is_template` flag (Path A foreclosed: `kind='template'` enum value dropped from `items.kind`). PK = `item_id` (FK to `items.id`). One row per item iff user explicitly promoted it to template via "Save as Template" UI gesture. Promotion = explicit user action at M1; auto-promote-on-Nth-clone deferred to dogfood. `clone_count` incremented on user-initiated `use-template` + `duplicate` clones only — NOT on `materialize_occurrence` (recurrence is not templating; otherwise a daily habit logged 365 times = template w/ 365 clones, nonsense). Picker UX: `SELECT items.* FROM items JOIN templates ON items.id=templates.item_id ORDER BY templates.last_cloned_at DESC`. Volume <100 rows/user (templates are rare); trivial. Drop-table = drop template UX, no item data lost.

### Properties (dec-0014 B′; ADR 0019 reframe 2026-05-14)

**`property_defs`** — Global registry of typed properties. One row per "kind of value an item can carry" (e.g. `pd-effort`, `pd-severity`, `pd-recurrence`, `pd-tap`, `pd-notes`). Carries `type` (text / number / date / json_array), `validation`, optional enum (`allowed_values`, JSON array column per migration 004). **S6.6 SHIPPED via migration 008:** 14 regular-kind system pds seeded (`pd-notes`, `pd-checklist`, `pd-recurs_with_parent`, `pd-recurrence`, `pd-cadence`, `pd-start_date`, `pd-end_date`, `pd-late_threshold_min`, `pd-early_threshold_min`, `pd-count_target`, `pd-tracked_properties`, `pd-is_adhoc`, `pd-auto_extension_rule`, `pd-tracker_color`). Occurrence-only pds (`pd-tap`, `pd-scheduled_at`, `pd-actioned_at`, `pd-aura`, `pd-severity`, `pd-occurrence_color`) seed in S6.7's `migration_011_seed_pd_occurrence.sql` (split-convention: separate file numbered 011 to keep 008 single-purpose for regular kind). Per dec-0014 Resolved refinements. **ADR 0019 reframe (2026-05-14):** `cardinality` col DROPPED. Replaced by `allowed_kinds` (JSON array of `items.kind` values where pd CAN be set; constraint) + `defaulted_active_kinds` (subset; auto-appears in default UI). Same pd reusable across kinds (NS-1 win: `pd-notes` single def w/ `allowed_kinds=[regular, occurrence]` rather than two parallel pds). Seeded defs include `pd-tap` (`allowed_kinds=[occurrence]`, auto-emitted on user occurrence-action), `pd-checklist` (`allowed_kinds=[regular, occurrence]`, supersedes prior "checklist" behavior), `pd-notes` (cross-kind text), per-occurrence pds (`pd-scheduled_at`, `pd-actioned_at`, `pd-aura`, `pd-severity`, `pd-occurrence_color` — `allowed_kinds=[occurrence]`). **DROPPED 2026-05-14:** W-B's 3 per_event pds (`pd-occurrence_skip`, `pd-occurrence_note`, `pd-occurrence_actioned_at`) — replaced by per-item pds on materialized occurrence-child; `pd-bound` (`behaviors[]` is canonical bound-mode signal); `pd-logged_at` (collapses to `action_logs.created_at`). **ADR 0019 Amendment 2026-05-16 (fragment grammar):** `pd-recurrence` shape changes from single `RuleObj` to `array<RuleObj>` — one origin item can hold multiple stacked recurrence rules (e.g. daily 7am + Tue/Thu extra). Each rule fragment carries stable internal uuid `id` inside `value_json` for edit/delete event targeting. Mutations land as `field_set` whole-array replace events; optional `payload.source_details.rule_id` provenance for per-rule audit. Validation in `property_defs.validation` reshapes accordingly. Per dec-0014 Amendment 2026-05-16. **Migration 018 (S6.14 Xc):** added `parent_item_id` + `locked_to_parent` cols per dec-0025 Amendment 2026-05-19; UNIQUE constraint shifts from `name` to `(name, parent_item_id)`. Seeded +2 system pds: `pd-intent` (text, `allowed_values=['tracker','habit']`) and `pd-tracker_cadences` (`json_array` of text). Tracker/Habit `pd-intent` distinction per dec-0015 + dec-0024 Amendments 2026-05-19. Custom user-created scoped pds (locked_to_parent=1) authored via `LogFieldsBuilder` UI (Xc); flip-to-share Settings UI deferred post-Xc per dec-0025. **Migration 019 (S7 Goals):** seeded +1 system pd: `pd-skip_reason` (text, `allowed_kinds=['occurrence']`, `allowed_values=['wont_do','excused']`). Drives `currentStreak` skip-semantic branch per dec-0013 §Q4 lock 2026-05-20 ('Won't do' breaks streak always; 'Excused' preserves streak when paired w/ `goals.excused_mode_enabled=1`).

**`item_properties`** — Per-item value cache for ALL `field_set` values regardless of pd (storage unification per ADR 0019, 2026-05-14). PK = `(item_id, property_def_id)`. Typed value columns parallel to `action_logs`. Derived from `field_set` events; rebuildable by replay. **ADR 0019 reframe:** previously held per_item values only (per_event lived in action_logs as primary read). Now collapsed — all field_set values land here. Per-occurrence values (e.g. migraine severity, aura type) live on the materialized occurrence-item's row (`kind='occurrence'`) like any per-item value. `action_logs` is pure event/audit stream.

### NFC

**`nfc_tags`** — Maps physical NFC tag UIDs to items. One row per registered sticker. `item_id` is `ON DELETE SET NULL` so deleting an item leaves the tag re-bindable. Today the model is 1:1 (one tag → one item); a future split into `nfc_tags` + `nfc_tag_bindings` is documented in [docs/backlog.md](backlog.md) for when multi-binding is wanted. **Open decision: [dec-0008](decisions/0008-nfc-tag-binding-cardinality.md) (status=open, revisit at M1-S4.7)** — 1:1 vs N:M+history split. Current shape stays until trigger.

### Labels (the three-layer pattern)

**`label_types`** — Categories of labels: `tag`, `priority`, `status`, etc. Carries cross-cutting policy: `allows_multiple` (can an entity have more than one of this type?), `applies_to` (which entity types this can label), `display_context` (where it surfaces in the UI — card, sidebar, widget, filter bar). Seeded at M1-S6 per [dec-0002](decisions/0002-labels-default-types-and-seeds.md): `lt-tag` (allows_multiple), `lt-priority` (Low/Medium/High), `lt-status` (Open/Done). **S6.9 SHIPPED via migration_009 (per [dec-0016](decisions/0016-item-lineage-architecture.md) labels-as-filter mechanism, T4 walk 2026-05-11):** new `lt-scope` (`internal` / `external`) for list-member visibility filtering. `behavior_config.list.child_visibility` on the list item drives default-Scope-label assignment at member-add time; views filter via `label_assignments` JOIN on the Scope axis rather than scanning items.

**`labels`** — Concrete label instances under a type — "Health" tag, "Critical" priority. This middle layer earns its existence because renaming one row updates everywhere it's assigned, instead of touching dozens of assignment rows.

**`label_assignments`** — Many-to-many join between `labels` and any taggable entity. `entity_type` ∈ `{'item', 'goal', 'view'}` (lists are items, so no separate value). `entity_id` is *not* a foreign key because the target table varies; the DAO validates the entity exists and enforces `allows_multiple = false` rules. DAO writes a corresponding `action_logs` `lifecycle` event on assign/unassign (dec-0014 invariant).

### Views

**`app_views`** (renamed from `views` in migration 004 to dodge Snowflake reserved-word collision in the cloud port) — Saved filter + display configurations (smart lists). `filter_config` is a recursive AND/OR condition tree compiled to SQL at read time. `display_config` controls layout, grouping, sort, density. `scope_type` decides whether the view is global, scoped to a list, or scoped to a label; `scope_id` is intentionally not FK'd because the target table depends on `scope_type`. **dec-0020 note (2026-05-16):** `app_views.display_config` may absorb dashboard composition meta (panel list, grid model) via `scope_type='dashboard'`. The per-(view × item) override layer lives in `object_settings`, NOT `app_views.display_config`.

### People (S6.9 SHIPPED — [dec-0022](decisions/0022-people-primitive.md))

**`people`** — First-class identity primitive for humans referenced by items. One row per person; `is_self=1` flag marks the local self ("person-self" seed, `display_name="Me"`). Seeded once by migration_013. `user_id` is nullable (a person may not be an app user — pre-auth in M1; "person-self" seeds w/ user_id NULL). `color` is nullable for the M1 default-color-from-design-token render path. People is NOT a label_type (labels = display/grouping; people = identity — distinction load-bearing per dec-0022 NS-3 reasoning) and NOT an items-variant per [inv-002](invariants.md#inv-002) (no behaviors, no logs, no recurrence). Peer entity referenced by items via `item_people` — same pattern as `nfc_tags`, `goals`. M1 ships identity + role declaration only; permissions enforcement, UI, smart-defaults, backfill from US-010/US-011 label-string workarounds = M2 family-mode (dec-0022 leaves open).

**`item_people`** — Junction. PK = `(item_id, person_id, role)` so multi-role per (item, person) = multi-row. Role enum: 6 values across 2 axes: **permission** `{owner, editor, logger, viewer}` + **semantic** `{subject (item is ABOUT this person), actor (this person performs the activity)}`. CHECK constraint at DB layer (NS-5 carve-out per dec-0016 `items.kind` precedent — foreign-key-style enum guard, not business rule). Both FKs ON DELETE CASCADE. DAO surface (`src/db/itemPeopleDao.ts`): `assign` (idempotent INSERT OR IGNORE + verifying SELECT to surface CHECK violations), `unassign`, `queryByItem`, `queryByPerson`, `queryByRole`. Index `idx_item_people_person(person_id, role)` covers the hot read "all items where person P plays role R."

### UI Objects (S6.9 SHIPPED — [dec-0020](decisions/0020-ui-object-storage.md))

**`objects`** — UI artifacts (dashboards, modes, schemes, widgets) the user assembles. NOT items — items are "things in user's life," objects are "the app's arrangements of things." `objects.type` is free-text by convention (no catalog table per dec-0020 lock #2), mirroring how `items.behaviors[]` is name-based w/o a foreign key. Direct-mutation, NOT event-sourced through `action_logs` (NS-4 carve-out per dec-0020 lock #4; see [invariants.md inv-001](invariants.md) carve-out).

**`object_settings`** — Per-(object × item) UI setting overrides. NULLable `object_id` + `item_id` carry scope: row w/ object_id NULL = item-wide override regardless of surface; row w/ item_id NULL = surface-wide override regardless of item; both set = the (surface × item) override layer (the homeless case dec-0020 earns rent on). Setting keys are dev-controlled and registered in a code-side `PRECEDENCE` const that declares per-key scope walk (e.g. `cascade_on_tap: ['item', 'mode', 'dashboard', 'default']`; `color_theme: ['mode', 'item', 'default']`). Resolver fn walks most-specific-first; first hit wins. No catalog tables in Phase 1 — `object_setting_defs` deferred to M2+ if user-extensible setting *keys* land (user-defined *instances* like custom dashboards/modes work today via `objects` rows w/o key-catalog).

### Templates (S6.7 SHIPPED — [dec-0016](decisions/0016-item-lineage-architecture.md))

**`templates`** — Side table for promote-to-template intent. One row per item iff user explicitly promoted. Surrogate `id` PK; `item_id` UNIQUE NOT NULL FK → items.id with `ON DELETE CASCADE`. Powers the template picker (`SELECT items.* FROM items JOIN templates ON items.id=templates.item_id ORDER BY templates.last_cloned_at DESC`). `clone_count` + `last_cloned_at` are aggregate cache fields rebuildable from `action_logs.lifecycle:cloned` events at any time. **NS-4 carve-out:** direct mutation, NOT event-sourced — promote/demote/bump are simple UPDATE/DELETE on this row. Lineage of cloned children stays event-sourced via `lifecycle:cloned` writes (dec-0016 Path B+C hybrid). DAO: `src/db/templatesDao.ts` exports `promoteToTemplate` (idempotent), `demoteFromTemplate`, `bumpCloneCount`, `getTemplateByItemId`. `bumpCloneCount` throws if item is not a template; callers MUST promote first (or skip the bump entirely for materialize_occurrence clones, which never bump). Compare with `objects`/`object_settings` (dec-0020) — parallel NS-4 carve-out for direct-mutation UX-state caches.

### materialization handler + tap dispatcher (S6.7 built — NOT wired to prod tap path)

> ⚠️ **Built but unreachable in production (foundation audit 2026-05-31).** The recurring branch of `tapDispatcher` reads `behavior_config.scheduled.{interval_ms, rule_id, slots}`, which **no production writer seeds** — `CreateItem.tsx:234` writes `pd-recurrence` (the RuleObj); `regenBehaviorConfig` projects only `scheduled.recurrence`. So `isRecurring` is always false in prod, recurring taps fall through to log-on-parent, and nothing described below fires on a real tap (the dispatcher/materialization tests hand-seed the keys). Wiring tracked in `docs/backlog.md` Build-when "Wire recurrence materialization to the production tap path."

**`materializationHandler`** (`src/db/materializationHandler.ts`, [dec-0023](decisions/0023-materialization-handler-arch.md)) is the sole race-safety guard for `(origin_id, rule_id, original_slot)`-keyed materialization. Architecture LOCKED: single global Promise-chain serializer + stateless event-log scan against `action_logs`. The `UNIQUE` partial index on `items(origin_id, original_slot) WHERE kind='occurrence'` was dropped per ADR 0019 Amendment 2026-05-16 (multi-rule stacking — vitamin 7am daily + Tue/Thu extra dose at the same slot = 2 legitimate children, not collision). Sole API: `materializeIfNeeded({user_id, origin_id, rule_id, original_slot}) → Promise<ID>` returns the child item_id (existing if a prior `lifecycle:cloned` event for the same key is present, newly created via `itemsDao.clone(..., 'materialize_occurrence', ...)` otherwise). Idempotency-scan query filters on `(rule_id, original_slot)` — `origin_id` omitted because rule_ids are UUID v4 fragment ids (collision probability ~1 in 10^36); strict-triplet enforcement deferred to backlog. Race-safety verified via 2-call + 10-call concurrent storm tests in `materializationHandler.test.ts`.

**`tapDispatcher`** (`src/db/tapDispatcher.ts`, S6.7) is the canonical behavior-composition router for tap intents. Implements the principle locked in [dec-0014 Amendment 2026-05-15](decisions/0014-item-property-storage-architecture.md) + [dec-0017 lock #5](decisions/0017-user-facing-creation-taxonomy.md): tap-to-log = pass-through dispatch over composed behaviors. Branches by behavior composition with precedence: `completable > per-log-fields > countable`. Lives at the DAO layer (NOT the UI layer) so NFC + widget + future integrations all funnel through the same path (CONTEXT.md §2 NFC-as-integration-simulator + NS-8 single write path). Sole API: `dispatchTap({item_id, tap_timestamp, gesture, user_id?, source?}) → Promise<TapDispatchResult>` returning `{target_item_id, fields[], lifecycle_payload?, behavior?, reject_reason?}`. Caller composes a `RecordActionInput` from the result and invokes `writePath.recordAction`. Dispatcher is PURE — never writes. Reject reasons: `item_not_found`, `no_behavior_handler`, `out_of_range`, `not_implemented`. **Completable branch ±3% window:** for recurring completable (has scheduled + rule_id + interval_ms + slots[]), taps within ±3% of interval around the nearest slot AND that slot isn't already completed → materialize that slot; else → materialize next future slot. The ±3% (≈43 min on a daily interval) is wide enough to absorb realistic pre/post-slot taps, narrow enough to disambiguate adjacent same-day slots like 7am vs 12pm. Earlier drafts said ±10% — comment-error per S6.7 amendment to dec-0014.

### Cascade APIs (S6.7 SHIPPED — [dec-0016 Amendment 2026-05-17](decisions/0016-item-lineage-architecture.md))

**`itemsDao.deleteItem(id, {past, stats, now?})`** — Cascade-on-delete. Soft-delete = parent archived (never hard DELETE). Future materialized occurrences archived unconditionally. Past occurrences archived only if `past='drop'`. Action_logs of past occurrences hard-deleted only if `past='drop' AND stats='drop'`. Invalid combo (`past='keep' AND stats='drop'`) rejected with `/past=keep.*stats=preserve/`. Defaults: `past='keep'`, `stats='preserve'` (delete-forward calendar-event pattern). `now` injectable for test determinism. Atomic via `withTransactionAsync`.

**`itemsDao.archiveItem(id, options?)`** (S6.10 F1 SHIPPED — [dec-0016 Amendment 2026-05-17](decisions/0016-item-lineage-architecture.md)) — Archive cascade. Options shape: `{ also_archive?: ID[] }`. Bare `archiveItem(id)` archives parent only (backward-compatible). With `also_archive`, UPDATE `is_archived = 1` on parent + every listed id in one `withTransactionAsync` block — partial archives don't survive a crash. DAO surface is intentionally flat (just an ID list); UI carries all cascade policy: Scope-label walk (lt-scope=internal → include; external → skip), recursion through nested lists, per-nested-list user re-prompt. Diverges from `deleteItem`'s `{past, stats}` shape because archive ranges across more scenarios than recurrence-edit; UI gathers per-case and computes the flat list. Existing 2 callsites (`ListDetail.tsx`, `Dashboard.tsx`) pass single-arg → no behavior change.

**`itemsDao.editAncestor(id, change, {cascade, cutoff?})`** — Cascade-at-write. Always updates the ancestor itself. `cascade='none'` skips descendants. `cascade='forward'` (default per delete-forward parallel) updates descendants whose `original_slot > cutoff`. `cascade='all'` updates all descendants regardless of slot. Descendants identified by `origin_id = ancestor.id AND kind = 'occurrence'`. `change` is a partial Item shape (`name`, `notes`, `behaviors`, `behavior_config`); empty change short-circuits before transaction opens. Atomic via `withTransactionAsync`.

### System

**`_migrations`** — Created and managed by `src/db/migrate.ts`. Tracks which migration files have run on this device so reapplies are idempotent. Not a domain entity; ignore in app-layer reasoning.

### Planned

**`attachments`** — Files / photos / audio hung off any entity (polymorphic in the same shape as `label_assignments`). Not in current migrations; add when first needed.

**`audit_log`** — System events (item created, goal target changed, list renamed). Distinct from `action_logs`, which is *domain* events. Add only when "why did this item end up like this?" becomes a real question — until then, mixing the streams costs more than it saves.

---

*Mermaid + DBML + blurbs all live here. Update all three in the same commit when a table changes.*
