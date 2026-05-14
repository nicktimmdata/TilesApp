# Data Model — S6.5 Projected

**Projection, not canonical.** This doc shows what `docs/data-model.md` looks like assuming all M1-S6.5 work has landed (migrations 004-009, dec-0014 amendments through 2026-05-13, dec-0017 8-primitive picker, walk-output cross-cutting locks from `conversation-type-behavior-from-stories`). Status notes stripped — every column shown is the post-sprint shape. Compare against the canonical for current-vs-projected delta.

> **Source rollup:**
> - [M1-S6.5-prep.md](sessions/M1-S6.5-prep.md) — migrations 004-009 + post-smoke-test scope additions
> - [dec-0013](decisions/0013-derivations-registry.md) — derivations registry
> - [dec-0014](decisions/0014-item-property-storage-architecture.md) — B′ + write-path invariant (incl. 2026-05-12 + 2026-05-13 amendments)
> - [dec-0016](decisions/0016-item-lineage-architecture.md) — T2 lineage cols + Scope label
> - [dec-0017](decisions/0017-user-facing-creation-taxonomy.md) — 8-entry picker, `loggable` dropped, `per-log-fields` added
> - [conversation-type-behavior-from-stories](sessions/conversation-type-behavior-from-stories/handoff-2026-05-13.md) — walk synthesis

## Diagram

```mermaid
erDiagram
    items ||--o{ item_memberships : "parent_id"
    items ||--o{ item_memberships : "child_id"
    items ||--o{ goals : "item_id"
    items ||--o{ action_logs : "item_id"
    items |o--o{ action_logs : "source_list_id"
    items |o--o{ nfc_tags : "binds"
    items ||--o{ item_properties : "item_id"
    items |o--o{ items : "cloned_from_id"
    items |o--o{ items : "origin_id"
    property_defs ||--o{ item_properties : "property_def_id"
    property_defs ||--o{ action_logs : "property_def_id (field_set events)"
    label_types ||--o{ labels : "type → instances"
    labels ||--o{ label_assignments : "assigns"
    items ||..o{ behavior_types : "items.behaviors[] / items.behavior_config{} (by name)"
    behavior_types ||..o{ property_defs : "required_properties[] / optional_properties[] (by name)"
    action_logs ||..o{ behavior_types : "action_logs.behavior (by name, nullable)"
    items ||..o{ label_assignments : "entity_type='item'"
    goals ||..o{ label_assignments : "entity_type='goal'"
    views ||..o{ label_assignments : "entity_type='view'"
    views }o..|| items : "scope_id when scope_type='list'"
    views }o..|| label_types : "scope_id when scope_type='label'"
```

**Reading the diagram:**
- **Solid lines** (`--`) = real foreign key.
- **Dashed lines** (`..`) = logical link enforced in code (name-based JSON refs, polymorphic refs).
- Two `items → item_memberships` edges = membership graph (parent + child).
- `items → items` self-edges via `cloned_from_id` (immediate clone source) and `origin_id` (lineage root).
- Two `items → action_logs` edges: `item_id` = entity acted on (required); `source_list_id` = lens it was viewed through (optional, analytics only).
- `property_defs → action_logs`: required for `event_type='field_set'`, NULL for `lifecycle`.

**Walked example (item → behavior → property):**

1. `items.behaviors = '["per-log-fields"]'` → name lookup in `behavior_types`.
2. `behavior_types(name="per-log-fields").optional_properties = '["severity","aura"]'` → name lookup in `property_defs`.
3. `property_defs(name="severity")` → typed event row in `action_logs` (per_event cardinality) — no cache.

Three name-based lookups (dashed), one event-table read (solid).

## Schema (DBML)

Column-level truth. Paste into [dbdiagram.io](https://dbdiagram.io/d) for rendered interactive ER. All columns shown are post-S6.5.

```dbml
// TilesApp schema — S6.5 projected (post migrations 004-009).
// Source: dec-0013 · dec-0014 (+ amendments through 2026-05-13) · dec-0016 · dec-0017

Project tilesapp {
  database_type: 'SQLite'
  Note: '''
    Recurring-event tracker. Phase 1 is local-only (expo-sqlite).
    Every state change is event-sourced through `action_logs` (dec-0014 write-path invariant).
    Items are universal; behaviors[] drives logic; labels drive display.
    behavior_config = denormalized read cache; canonical mutable params live in property_defs + field_set events.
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
  behaviors text [not null, default: '[]', note: 'JSON array of behavior_types.name strings (8-behavior catalog)']
  behavior_config text [not null, default: '{}', note: 'Denormalized read cache only. Canonical mutable behavior params live in property_defs + action_logs field_set events. Drop cache, replay log, rebuild.']
  is_archived integer [not null, default: 0]
  cloned_from_id text [ref: > items.id, note: 'T2 lineage: immediate source clone. System-set at clone time; user never edits.']
  origin_id text [ref: > items.id, note: 'T2 lineage: root of lineage chain. Used for "WHERE id=X OR origin_id=X" single-pass aggregates.']
  is_template integer [not null, default: 0, note: '1 = template item, filtered out of normal item lists.']
  tracking_depth integer [note: '1=basic, 2=detailed, etc.; null = default.']
  created_at text [not null]

  Note: 'Universal item row. User-facing primitive (Note / To-Do / Event / List / Reminder / Routine / Tracker / Habit) is determined by behaviors[] + intent property — see dec-0017.'

  Indexes {
    user_id
    is_archived
    is_template
    origin_id
  }
}

Table behavior_types {
  id text [pk]
  name text [not null, unique]
  description text
  default_config text [not null, default: '{}']
  schema_json text [note: 'JSON Schema for behavior_config validation (renamed from `schema` for Snowflake-keyword compatibility)']
  ui_schema text
  required_properties text [note: 'JSON array of property_def names this behavior requires']
  optional_properties text [note: 'JSON array of property_def names this behavior may use']
  created_at text [not null]

  Note: 'Canonical metadata per behavior. 8 seeded rows: scheduled, completable, list, alertable, countable, date-bounded, count-bounded, per-log-fields. (loggable dropped per dec-0017; checklist + recurring_habit dropped per S6.5 reshape.)'
}

Table item_memberships {
  id text [pk]
  parent_id text [not null, ref: > items.id]
  child_id text [not null, ref: > items.id]
  sort_order integer [not null, default: 0]
  display_config text [note: 'JSON: list-context overrides for the rendered child']
  added_at text [not null]

  Note: 'Directed graph edges. parent_id must reference an item with `list` behavior. Cycle detection enforced in DAO.'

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
  created_at text [not null]

  Note: 'Success criteria attached to one item. Active-goal resolution at read time.'

  Indexes {
    (item_id, period)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Property storage (dec-0014 B′)
// ─────────────────────────────────────────────────────────────────────────────

Table property_defs {
  id text [pk, note: 'Stable system ids like pd-tap, pd-recurrence, pd-count_target']
  name text [not null, unique, note: 'Lookup key referenced by behavior_types.required_properties / optional_properties']
  type text [not null, note: 'text | number | date | json_array']
  validation text [note: 'Type-specific rule (e.g. "1..5" for number, JSON shape spec for json_array)']
  allowed_values text [note: 'Optional enum constraint; null = unbounded. Renamed from allowed_values_json.']
  cardinality text [not null, note: 'per_item | per_event. per_item caches in item_properties. per_event lives only in action_logs.']
  is_system integer [not null, default: 0, note: '1 for seeded defs — protects from user delete']
  created_at text [not null]

  Note: 'Global property registry. Seeded defs include pd-tap (per_event, number, value_num=1 — auto-emitted on every user occurrence-action by gesture handler), pd-checklist (per_item, json_array — supersedes prior "checklist" behavior), pd-recurs_with_parent, behavior-config-key pds (pd-recurrence, pd-cadence, pd-start_date, pd-end_date, pd-late_threshold_min, pd-early_threshold_min, pd-count_target, pd-tracked_properties, pd-is_adhoc, pd-auto_extension_rule), per_event occurrence-override pds (pd-occurrence_actioned_at, pd-occurrence_skip, pd-occurrence_note). NO pd-bound (presence of date-bounded/count-bounded in behaviors[] is canonical signal).'
}

Table item_properties {
  item_id text [not null, ref: > items.id]
  property_def_id text [not null, ref: > property_defs.id]
  value_text text
  value_num real
  value_date text
  value_json text [note: 'Used by type=json_array (e.g. checklist bullets array)']
  updated_at text [not null]

  Note: 'Per-item value cache for property_defs where cardinality=per_item. Derived from action_logs field_set events; rebuildable by replay. Per-event values do NOT cache here.'

  Indexes {
    (item_id, property_def_id) [pk]
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Event log (dec-0014 write-path invariant)
// ─────────────────────────────────────────────────────────────────────────────

Table action_logs {
  id text [pk]
  item_id text [not null, ref: > items.id]
  user_id text [not null]
  actioned_at text [not null, note: 'When in user life — backdate-friendly']
  created_at text [not null, note: 'When DB recorded the row. Diff vs actioned_at = backfill detection.']
  occurrence_id text [not null, note: 'uuid minted at DAO write time. Shared by every row of one user action. COUNT(DISTINCT occurrence_id) WHERE item_id=X = total user actions on X.']
  event_type text [not null, note: 'field_set | lifecycle. Vocab collapsed from 3 channels (dec-0014 Amendment 2026-05-12 dropped status_change).']
  property_def_id text [ref: > property_defs.id, note: 'NOT NULL when event_type=field_set; NULL for lifecycle.']
  value_text text [note: 'Typed value column for field_set events (parallels item_properties)']
  value_num real
  value_date text
  value_json text
  payload text [note: 'JSON. Used only for event_type=lifecycle (irregular-shapes channel: cloned, set_template, label_assigned, archived, cycle_skipped). field_set events have payload IS NULL — values live in typed columns.']
  behavior text [note: 'Nullable. Behavior name driving this event when applicable. NULL for lifecycle events with no behavior context (e.g. clone, label_assigned).']
  source text [not null, note: 'tap | nfc | manual | system | scheduler']
  source_list_id text [ref: > items.id, note: 'analytics-only; nullable on parent delete']
  note text [note: 'free-text annotation; orthogonal to property values']

  Note: 'Immutable domain events. State derives from this stream — every items column flip, item_properties update, label_assignments insert MUST have a corresponding action_logs row written transactionally. Drop caches, replay log, rebuild world. Lifecycle event vocab includes: cloned, set_template, label_assigned (+ unassigned), archived (manual only — no auto-archive on bound-met per dec-0014 Amendment 2026-05-12), cycle_skipped (skip-weekend), occurrence_skipped (per-occurrence skip — pending brainstorm resolution).'

  Indexes {
    (item_id, actioned_at) [name: 'idx_action_logs_item_actioned']
    (item_id, property_def_id, actioned_at) [name: 'idx_action_logs_item_prop_actioned', note: 'Hot read for "current value of property X on item Y as of T"']
    (occurrence_id, property_def_id) [name: 'idx_action_logs_occurrence_prop', note: 'Hot read for "all fields set in this single user action"']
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

  Note: 'Top of the three-layer label pattern. Seeded: lt-tag, lt-priority, lt-status, lt-scope (internal/external per dec-0016 T4 walk — drives behavior_config.list.child_visibility cascade).'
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

  Note: 'Instances of a label type. Seeded: priority {Low, Medium, High}, status {Open, Done}, scope {internal, external}. Tags intentionally empty (user vocabulary).'
}

Table label_assignments {
  label_id text [not null, ref: > labels.id]
  entity_id text [not null, note: 'NOT FK-constrained — entity_type varies; validated in DAO']
  entity_type text [not null, note: 'item | goal | view']
  assigned_at text [not null]

  Note: 'Many-to-many. DAO writes corresponding action_logs lifecycle event on assign/unassign (dec-0014 invariant).'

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

  Note: 'NFC tag UID → item mapping for scan-to-log. NFC binding is not a behavior — separate entity (walk: story 5).'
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

  Note: 'Saved filter trees + display configs (smart lists). Renamed from `views` for Snowflake-keyword compatibility.'
}
```

## Entities

### User-facing primitives (8 entries per dec-0017)

Eight picker entries. Differentiated by `behaviors[]` + `intent` property where applicable.

| Primitive | Default behaviors | Differentiator | App role |
|---|---|---|---|
| **Note** | (none — text only) | content-only | capture / reminder anchor |
| **To-Do** | `completable` | binary done | one-off task |
| **Calendar Event** | `scheduled + alertable` | single occurrence with time | event |
| **List** | `list` | container w/ members | grouping / project / bundle |
| **Reminder** | UX picker only → Note + `alertable` | host-bound | notification surface (always child of host) |
| **Routine** | `scheduled + completable` | schedule + binary completion | adherence ("did you do it on time?") |
| **Tracker** | `per-log-fields` + `intent=tracker` | descriptive logging | "what happened?" |
| **Habit** | `per-log-fields` + `intent=habit` | prescriptive logging | "change future behavior" (streaks) |

**Composition extensions:** any primitive can layer additional behaviors — e.g., Routine + `countable` (count reps), To-Do + `pd-checklist`, List + `scheduled + completable` (list-as-routine like Friday-logoff). See dec-0017 Composition extensions table.

**Composition-only (not picker entries):** Checklist = `pd-checklist` (json_array) on a To-Do, OR formal nested To-Dos under a List.

### Behavior catalog (8 entries)

| Behavior | Role |
|---|---|
| `scheduled` | Time-anchor (schedule + recurrence + windows) |
| `completable` | Manual mark-done mechanic + bound-completion semantic |
| `list` | Container; nests members; tap = navigate |
| `alertable` | Notification trigger surface |
| `countable` | Count is meaningful — UI/reporting/tap-to-count surfaces |
| `date-bounded` | Auto-archive (view semantics) when end_date reached |
| `count-bounded` | Auto-archive (view semantics) when count_target reached |
| `per-log-fields` | Advertises per-event capture form + optional_properties for tracker/habit |

`loggable` DROPPED — tap-to-log mechanic = gesture-context dispatch (gesture handler classifies action as occurrence; DAO writes `pd-tap` field_set row when so classified), pass-through over composed behaviors. Not a catalog row. (dec-0017 Decision)

### Core domain

**`items`** — Universal entity. Every Note / To-Do / Event / List / Reminder / Routine / Tracker / Habit is one row. What it *acts like* = `behaviors[]` array + `intent` property where applicable. Single item can play multiple roles; a tap from any context fires an event on the same row. `behavior_config` is a denormalized read cache only — canonical mutable params live in `property_defs` + `action_logs field_set` events (dec-0014 write-path invariant). T2 lineage cols (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) are direct columns per dec-0014 — system-set identity data, FK semantics, hot read paths.

**`behavior_types`** — Catalog of canonical behaviors with default config, JSON Schema validators (`schema_json`), UI hints. Items reference by name via `items.behaviors[]` JSON — no FK, names must match. `required_properties` + `optional_properties` JSON arrays of `property_defs.name` strings; resolver looks up by name and reuses existing `item_properties` row if present (B′ promotion semantics).

**`item_memberships`** — Directed graph edges. Row says "child item C appears inside parent list P." Self-referential (lists are items). DAO walks ancestry before each write to reject cycles. `display_config` lets a child render differently in different parent lists.

**`action_logs`** — Append-only event stream. One row per "thing happened." Single source of truth for current state — every items column flip, item_properties update, label_assignments insert MUST have a corresponding row written transactionally. Two-channel `event_type ∈ {field_set, lifecycle}`. `field_set` rows have typed value columns (`value_text` / `value_num` / `value_date` / `value_json`) parallel to `item_properties`. `lifecycle` rows use `payload` JSON (irregular shapes: cloned, set_template, label_assigned, archived, cycle_skipped). `occurrence_id` uuid is shared by every row of one user action (bare tap = 1 row on `pd-tap`; tap + 3 fields = 4 rows). `created_at` (DB time) vs `actioned_at` (user time) diff = backfill detection.

**`goals`** — Success criteria attached to a single item. An item can have multiple goals (daily, weekly, date-bounded override); DAO picks active one at read time. Each goal owned by exactly one item — no junction table.

### Properties (dec-0014 B′)

**`property_defs`** — Global registry of typed properties. One row per kind of value an item can carry. Carries `type` (text / number / date / json_array), `validation`, optional enum (`allowed_values`), and `cardinality` (`per_item` caches in `item_properties`; `per_event` lives only in `action_logs`). Seeded defs: `pd-tap` (auto-emitted on every user occurrence-action), `pd-checklist` (supersedes prior "checklist" behavior), `pd-recurs_with_parent`, behavior-config-key pds (`pd-recurrence`, `pd-cadence`, `pd-start_date`, `pd-end_date`, `pd-late_threshold_min`, `pd-early_threshold_min`, `pd-count_target`, `pd-tracked_properties`, `pd-is_adhoc`, `pd-auto_extension_rule`), and per-event occurrence-override pds (`pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`). NO `pd-bound` — presence of `date-bounded` / `count-bounded` in `behaviors[]` is canonical signal per NS-4.

**`item_properties`** — Per-item value cache for `cardinality=per_item` properties. PK = `(item_id, property_def_id)`. Typed value columns parallel to `action_logs`. Derived from `field_set` events; rebuildable by replay. Per-event values (severity-of-this-attack, mood-this-log) skip cache — query `action_logs` directly.

### NFC

**`nfc_tags`** — Maps physical NFC tag UIDs to items. One row per registered sticker. `item_id` is `ON DELETE SET NULL` (tag re-bindable after item delete). Today 1:1; future multi-binding split documented in `docs/backlog.md`. NFC is NOT a behavior (walk: story 5).

### Labels (the three-layer pattern)

**`label_types`** — Categories. Carries cross-cutting policy: `allows_multiple`, `applies_to`, `display_context`. Seeded: `lt-tag` (allows_multiple), `lt-priority` (Low/Medium/High), `lt-status` (Open/Done), `lt-scope` (internal/external — per dec-0016 T4 walk; powers list-member visibility filtering via `label_assignments` JOIN, not direct `child_visibility` scan).

**`labels`** — Concrete instances under a type. Middle layer earns existence because renaming one row updates everywhere it's assigned, instead of touching dozens of assignment rows.

**`label_assignments`** — Many-to-many join. `entity_type ∈ {'item', 'goal', 'view'}` (lists are items, so no separate value). `entity_id` is NOT FK — target table varies; DAO validates and enforces `allows_multiple = false`. DAO writes corresponding `action_logs lifecycle` event on assign/unassign (dec-0014 invariant).

### Views

**`app_views`** — Saved filter + display configurations (smart lists). `filter_config` = recursive AND/OR condition tree compiled to SQL at read time. `display_config` controls layout, grouping, sort, density. `scope_type` decides global / list-scoped / label-scoped; `scope_id` intentionally not FK'd because target depends on `scope_type`. Renamed from `views` for Snowflake-keyword compatibility (S6.5 light decision 2026-05-11).

### Done semantics

Dashboard filter = `WHERE NOT done`. The `done` derivation flips on `complete OR windowClosed OR targetReached` per dec-0013 (amended 2026-05-13). Three end-states are mutually exclusive: `complete` (manual mark-done on `completable`), `archived` (manual archive — emits `lifecycle:archived`), `windowClosed` / `targetReached` (view semantics via `date-bounded` / `count-bounded` presence). No auto-archive lifecycle event on bound-met (dec-0014 Amendment 2026-05-12).

### System

**`_migrations`** — Managed by `src/db/migrate.ts`. Tracks which migration files have run on this device. Not a domain entity.

### Planned (not in S6.5 scope)

**`attachments`** — Files / photos / audio hung off any entity (polymorphic in same shape as `label_assignments`). Add when first needed.

**`audit_log`** — System events distinct from domain events. Add only when "why did this item end up like this?" becomes a real question.

**People primitive** (M2 backlog) — own table + role-based item association (story 11 cooking-for-people pattern).

**Interruption Event primitive** (M2 backlog) — unifies pause / EXDATE / excused.

**Occurrence-level scheduling exceptions** (brainstorm-queue pinned 2026-05-13) — unified primitive for skip / time-shift / note / forward-edit. Current S6.5 lock = 3 per_event pds (`pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`), subject to revision by walk.

---

*Projection of `docs/data-model.md` with S6.5 fully applied. Regenerate after sprint close.*
