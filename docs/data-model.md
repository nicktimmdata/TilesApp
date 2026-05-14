# Data Model

Single source of truth for the SQLite schema: at-a-glance Mermaid diagram + paste-ready DBML + plain-English purpose per table. The Mermaid renders inline in any markdown previewer; the DBML pastes into [dbdiagram.io](https://dbdiagram.io/d) for an interactive ER render.

> **Maintenance contract:** update the Mermaid diagram, the DBML block, and the entity blurb in the same commit when a table is added/altered. Drift between the DBML block and `migrations/sqlite/` means this file is wrong. To see the production-current shape during S6.5 planning: read past status notes inline (`[note: 'S6.5 NEW']` etc. = not yet shipped) or `git show <sha>:docs/data-model.md` for any historical state.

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
    property_defs ||--o{ item_properties : "property_def_id"
    property_defs ||--o{ action_logs : "property_def_id (field_set events)"
    label_types ||--o{ labels : "type → instances"
    labels ||--o{ label_assignments : "assigns"
    items ||..o{ behavior_types : "items.behaviors[] / items.behavior_config{} (by name)"
    behavior_types ||..o{ property_defs : "required_properties[] / optional_properties[] (by name)"
    action_logs ||..o{ behavior_types : "action_logs.behavior (by name)"
    items ||..o{ label_assignments : "entity_type='item'"
    goals ||..o{ label_assignments : "entity_type='goal'"
    views ||..o{ label_assignments : "entity_type='view'"
    views }o..|| items : "scope_id when scope_type='list'"
    views }o..|| label_types : "scope_id when scope_type='label'"
```

**Reading the diagram:**
- **Solid lines** (`--`) = real foreign key in the schema.
- **Dashed lines** (`..`) = logical link enforced in code, not by an FK. Used for: name-based JSON refs (`items.behaviors[]`, `behavior_types.required_properties[]`, `action_logs.behavior`), polymorphic refs (`label_assignments.entity_id` → one of items/goals/views; `views.scope_id` → varies by `scope_type`).
- The two `items → item_memberships` edges are the same table used as both `parent_id` and `child_id` — the membership graph.
- The two `items → action_logs` edges: `item_id` is *the entity acted on* (required); `source_list_id` is *the lens it was viewed through* (optional, analytics only).
- The `property_defs → action_logs` edge is S6.5 NEW: required for `event_type='field_set'` rows, NULL for lifecycle events (per dec-0014 Amendment 2026-05-12).

**Walked example (item → behavior → property):**

1. `items.behaviors = '["loggable"]'` → name lookup in `behavior_types`.
2. `behavior_types(name="loggable").required_properties = '["effort"]'` → name lookup in `property_defs`.
3. `property_defs(name="effort")` → typed value lives in `item_properties(item_id="migraine", property_def_id="pd-effort", value_num=4)`.

Three name-based lookups (dashed), one FK lookup (solid).

## Schema (DBML)

Column-level truth. Paste into [dbdiagram.io](https://dbdiagram.io/d) for the rendered interactive ER. Status notes inline distinguish locked-current production from S6.5 proposed shape.

**Status-note convention:**
- no note → current locked production (per `migrations/sqlite/migration_001..003`)
- `S6.5 NEW` → new column or table landing in M1-S6.5
- `S6.5 RESHAPED` → exists today, structure or semantics change in M1-S6.5
- `S6.5 +col` → existing table gains a column in M1-S6.5
- `S6.5 RENAMED` → existing column renamed in M1-S6.5
- `S6.5 SCOPE NARROWED` → existing column retained but use-case restricted
- `PROPOSAL` → speculative, not committed to any sprint

```dbml
// TilesApp schema — DBML source of truth.
// Source decisions: dec-0001, dec-0002 (labels) · dec-0013 (derivations) · dec-0014 (item property storage architecture — B′ + write-path invariant)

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
  cloned_from_id text [ref: > items.id, note: 'S6.5 NEW (T2 lineage): immediate source clone. System-set at clone time; user never edits. Direct column not property — FK semantics + hot read path per dec-0014.']
  origin_id text [ref: > items.id, note: 'S6.5 NEW (T2 lineage): root of lineage chain. Used for "WHERE id=X OR origin_id=X" single-pass aggregates.']
  is_template integer [not null, default: 0, note: 'S6.5 NEW (T2 lineage): 1 = template item, filtered out of normal item lists.']
  tracking_depth integer [note: 'S6.5 NEW (T2 lineage): 1=basic, 2=detailed, etc.; null = default.']
  created_at text [not null]

  Note: 'Universal item row: routines, trackers, habits, tasks, lists, goal-containers. User-facing primitive (routine / tracker / habit) is determined by behaviors[] + `intent` property — see CONTEXT.md §4 "User-facing primitives". T2 lineage cols (cloned_from_id, origin_id, is_template, tracking_depth) are direct columns per dec-0014 — system-set identity data, not user-facing open fields. FK semantics on lineage refs; hot read path on is_template / origin_id.'

  Indexes {
    user_id
    is_archived
  }
}

Table behavior_types {
  id text [pk]
  name text [not null, unique]
  description text
  default_config text [not null, default: '{}']
  schema text [note: 'JSON Schema for behavior_config validation']
  ui_schema text
  required_properties text [note: 'S6.5 NEW: JSON array of property_def names this behavior requires (e.g. ["effort"]). Resolver looks up by name and reuses existing item_properties row if present.']
  optional_properties text [note: 'S6.5 NEW: JSON array of property_def names this behavior may use but does not require (e.g. ["abandoned_reason"]).']
  created_at text [not null]

  Note: 'Canonical metadata per behavior. Per-item overrides merge from items.behavior_config at read time.'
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
  created_at text [not null]

  Note: 'Success criteria attached to one item. Active-goal resolution at read time per CONTEXT.md §4.'

  Indexes {
    (item_id, period)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Property storage (dec-0014 B′)
// ─────────────────────────────────────────────────────────────────────────────

Table property_defs {
  id text [pk, note: 'S6.5 NEW: stable system ids like pd-tap, pd-recurrence, pd-count_target']
  name text [not null, unique, note: 'S6.5 NEW: lookup key referenced by behavior_types.required_properties / optional_properties']
  type text [not null, note: 'S6.5 NEW: text | number | date | json_array']
  validation text [note: 'S6.5 NEW: type-specific rule (e.g. "1..5" for number, JSON shape spec for json_array)']
  allowed_values_json text [note: 'S6.5 NEW: optional enum constraint; null = unbounded']
  cardinality text [not null, note: 'S6.5 NEW: per_item | per_event. per_item caches in item_properties. per_event lives only in action_logs (events ARE the read path).']
  is_system integer [not null, default: 0, note: 'S6.5 NEW: 1 for seeded defs (pd-tap, pd-checklist, ...) — protects from user delete']
  created_at text [not null]

  Note: 'S6.5 NEW. Global property registry. RI surface for typed values. Seeded defs include pd-tap (per_event, number, value_num=1 — auto-emitted on every user action) and pd-checklist (per_item, json_array — supersedes "checklist" behavior, see dec-0014 Notes).'
}

Table item_properties {
  item_id text [not null, ref: > items.id, note: 'S6.5 NEW']
  property_def_id text [not null, ref: > property_defs.id, note: 'S6.5 NEW']
  value_text text [note: 'S6.5 NEW']
  value_num real [note: 'S6.5 NEW']
  value_date text [note: 'S6.5 NEW']
  value_json text [note: 'S6.5 NEW: used by type=json_array (e.g. checklist bullets array)']
  updated_at text [not null, note: 'S6.5 NEW']

  Note: 'S6.5 NEW. Per-item value cache for property_defs where cardinality=per_item. Derived from action_logs field_set events; rebuildable by replaying the log. Per-event values do NOT cache here — query action_logs directly.'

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
  actioned_at text [not null, note: 'when in user life — backdate-friendly']
  created_at text [not null, note: 'S6.5 NEW: when DB recorded the row. Diff vs actioned_at = backfill detection.']
  occurrence_id text [not null, note: 'S6.5 NEW: uuid minted at DAO write time. Shared by every row of one user action (multi-field write or single-field). COUNT(DISTINCT occurrence_id) WHERE item_id=X = total user actions on X.']
  event_type text [not null, note: 'S6.5 NEW: field_set | lifecycle. (Prior `tap` value dropped at smoke-test lock 2026-05-09; `status_change` collapsed into `lifecycle` per dec-0014 Amendment 2026-05-12.)']
  property_def_id text [ref: > property_defs.id, note: 'S6.5 NEW: NOT NULL when event_type=field_set; NULL otherwise.']
  value_text text [note: 'S6.5 NEW: typed value column for field_set events (parallels item_properties)']
  value_num real [note: 'S6.5 NEW']
  value_date text [note: 'S6.5 NEW']
  value_json text [note: 'S6.5 NEW']
  payload text [note: 'S6.5 RENAMED from `metadata`. S6.5 SCOPE NARROWED: JSON used only for event_type = `lifecycle` (irregular-shapes channel). field_set events have payload IS NULL — values live in typed columns above. (per dec-0014 Amendment 2026-05-12)']
  behavior text [note: 'S6.5 RESHAPED: now nullable. Behavior name driving this event (e.g. recurring_habit) when applicable. NULL for lifecycle events with no behavior context (e.g. clone, label_assigned).']
  source text [not null, note: 'tap | nfc | manual | system | scheduler']
  source_list_id text [ref: > items.id, note: 'analytics-only; nullable on parent delete']
  note text [note: 'free-text annotation; orthogonal to property values']

  Note: 'Immutable domain events. State derives from this stream — every items column flip, item_properties update, label_assignments insert MUST have a corresponding action_logs row written transactionally. Drop the caches, replay this log, rebuild the world. (dec-0014 write-path invariant.)'

  Indexes {
    (item_id, actioned_at) [name: 'idx_action_logs_item_actioned']
    (item_id, property_def_id, actioned_at) [name: 'idx_action_logs_item_prop_actioned', note: 'S6.5 NEW: hot read for "current value of property X on item Y as of T"']
    (occurrence_id, property_def_id) [name: 'idx_action_logs_occurrence_prop', note: 'S6.5 NEW: hot read for "all fields set in this single user action"']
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

Table views {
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
```

## Entities

### User-facing primitives (routine / tracker / habit)

Three distinct primitives compose from the behavior catalog. Differentiated by behaviors + `intent`. Locked 2026-05-11 (see `docs/sessions/conversation-habit-routine-tracker/running.md`).

| Primitive | Behaviors | Differentiator | App role |
|---|---|---|---|
| **Routine** | `scheduled + completable` (+ `loggable` for archive) | has schedule + binary completion is the point | adherence — "did you do it on time?" |
| **Tracker** | `loggable + per-log fields` | `intent=tracker` | descriptive/diagnostic — "what happened?" |
| **Habit** | `loggable + per-log fields` | `intent=habit` (user-picked) | prescriptive — "change future behavior" (streaks, accountability) |

Trackers and habits share behaviors; `intent` (single value, tracker XOR habit, user-picked) is the distinguisher. Goal-presence does not make a tracker into a habit. To get both surfaces on one concept, create two items and nest via `item_memberships`.

### Core domain

**`items`** — The universal entity. Every routine, tracker, habit, task, list, container, or alert source is one row. What an item *acts like* is determined by its `behaviors[]` array (e.g., `["recurring_habit", "alertable"]`) plus the `intent` property (when applicable). A single item can play multiple roles, and a tap from any context fires an event on the same row — no duplication when an item appears in multiple lists. **S6.5 reframe:** `behavior_config` is now a denormalized read cache only — canonical mutable behavior params (recurrence, count_target, etc.) live in `property_defs` + `action_logs` `field_set` events. Drop the cache, replay log, rebuild ([dec-0014](decisions/0014-item-property-storage-architecture.md) write-path invariant).

**`behavior_types`** — Catalog of canonical behaviors with their default config, JSON Schema validators, and UI hints. Designed to hold six rows: `list`, `recurring_habit`, `checklist`, `alertable`, `scheduled`, `countable`. Items reference these by name via `items.behaviors[]` JSON — there's no foreign key, but the names must match for behavior merging to resolve. **S6.5 NEW cols:** `required_properties` + `optional_properties` JSON arrays of `property_defs.name` strings. Resolver looks up by name and reuses existing `item_properties` row if present (B′ promotion semantics).

**`item_memberships`** — Directed graph edges between items. A row says "child item C appears inside parent list P." Self-referential because lists are themselves items. The DAO walks ancestry before each write to reject cycles (a list can't transitively contain itself). `display_config` lets a child item render differently in different parent lists.

**`action_logs`** — Append-only event stream. One row per "thing happened." The single source of truth for current state — every `items` column flip, `item_properties` update, `label_assignments` insert MUST have a corresponding row written transactionally. Drop the caches, replay this log, rebuild the world. **S6.5 reshape:** typed value columns (`value_text` / `value_num` / `value_date` / `value_json`) replace nested-payload field storage; new `event_type` ∈ `{field_set, lifecycle}` (prior `tap` value dropped — bare taps now write `field_set` on `pd-tap`; `status_change` collapsed into `lifecycle` per dec-0014 Amendment 2026-05-12); new `occurrence_id` (uuid shared by every row of one user action); new `created_at` (DB record time, distinct from `actioned_at` user time, diff = backfill); `metadata` renamed to `payload` and scope-narrowed to lifecycle events.

**`goals`** — Success criteria attached to a single item. An item can have multiple goals (daily, weekly, date-bounded override) — the DAO picks the active one for a given period at read time, based on `direction` and date window. Each goal is owned by exactly one item, so there's no junction table.

### Properties (S6.5 NEW — dec-0014 B′)

**`property_defs`** — Global registry of typed properties. One row per "kind of value an item can carry" (e.g. `pd-effort`, `pd-severity`, `pd-recurrence`, `pd-tap`). Carries `type` (text / number / date / json_array), `validation`, optional enum (`allowed_values_json`), and `cardinality` (`per_item` caches in `item_properties`; `per_event` lives only in `action_logs`). Seeded defs include `pd-tap` (auto-emitted on every user action) and `pd-checklist` (supersedes prior "checklist" behavior).

**`item_properties`** — Per-item value cache for `cardinality=per_item` properties. PK = `(item_id, property_def_id)`. Typed value columns parallel to `action_logs`. Derived from `field_set` events; rebuildable by replay. Per-event values (e.g. severity-of-this-attack) skip this cache entirely — query `action_logs` directly.

### NFC

**`nfc_tags`** — Maps physical NFC tag UIDs to items. One row per registered sticker. `item_id` is `ON DELETE SET NULL` so deleting an item leaves the tag re-bindable. Today the model is 1:1 (one tag → one item); a future split into `nfc_tags` + `nfc_tag_bindings` is documented in [docs/backlog.md](backlog.md) for when multi-binding is wanted.

### Labels (the three-layer pattern)

**`label_types`** — Categories of labels: `tag`, `priority`, `status`, etc. Carries cross-cutting policy: `allows_multiple` (can an entity have more than one of this type?), `applies_to` (which entity types this can label), `display_context` (where it surfaces in the UI — card, sidebar, widget, filter bar). Seeded at M1-S6 per [dec-0002](decisions/0002-labels-default-types-and-seeds.md): `lt-tag` (allows_multiple), `lt-priority` (Low/Medium/High), `lt-status` (Open/Done). **S6.5 addition (per [dec-0016](decisions/0016-item-lineage-architecture.md) labels-as-filter mechanism, T4 walk 2026-05-11):** new `lt-scope` (`internal` / `external`) for list-member visibility filtering. `behavior_config.list.child_visibility` on the list item drives default-Scope-label assignment at member-add time; views filter via `label_assignments` JOIN on the Scope axis rather than scanning items.

**`labels`** — Concrete label instances under a type — "Health" tag, "Critical" priority. This middle layer earns its existence because renaming one row updates everywhere it's assigned, instead of touching dozens of assignment rows.

**`label_assignments`** — Many-to-many join between `labels` and any taggable entity. `entity_type` ∈ `{'item', 'goal', 'view'}` (lists are items, so no separate value). `entity_id` is *not* a foreign key because the target table varies; the DAO validates the entity exists and enforces `allows_multiple = false` rules. DAO writes a corresponding `action_logs` `lifecycle` event on assign/unassign (dec-0014 invariant).

### Views

**`views`** — Saved filter + display configurations (smart lists). `filter_config` is a recursive AND/OR condition tree compiled to SQL at read time. `display_config` controls layout, grouping, sort, density. `scope_type` decides whether the view is global, scoped to a list, or scoped to a label; `scope_id` is intentionally not FK'd because the target table depends on `scope_type`.

### System

**`_migrations`** — Created and managed by `src/db/migrate.ts`. Tracks which migration files have run on this device so reapplies are idempotent. Not a domain entity; ignore in app-layer reasoning.

### Planned

**`attachments`** — Files / photos / audio hung off any entity (polymorphic in the same shape as `label_assignments`). Not in current migrations; add when first needed.

**`audit_log`** — System events (item created, goal target changed, list renamed). Distinct from `action_logs`, which is *domain* events. Add only when "why did this item end up like this?" becomes a real question — until then, mixing the streams costs more than it saves.

---

*Mermaid + DBML + blurbs all live here. Update all three in the same commit when a table changes.*
