# Data Model (proposed rewrite)

> **Status:** parallel draft. Not yet replacing `data-model.md`. Review and merge once accepted.
>
> **Changes from current:**
> 1. Mermaid expanded to cover full S6.5 shape (adds `property_defs` + `item_properties` + their relationships; updates `action_logs` couplings).
> 2. Mermaid restricted to **tables + relationships only** (no columns) — minimal drift surface. Column-level truth lives in [`docs/schema.dbml`](schema.dbml).
> 3. Adds entity blurbs for `property_defs` and `item_properties` (S6.5 NEW per [dec-0014](decisions/0014-item-property-storage-architecture.md)).
> 4. Updates `items` / `behavior_types` / `action_logs` blurbs for the dec-0014 reshape.
> 5. Drops the "Proposed schema changes" section — proposals now live inline as `[note: 'PROPOSAL']` in `schema.dbml`.

Two surfaces, different fidelity:
- **This file (Mermaid + blurbs)** — at-a-glance: every table, every relationship, plain-English purpose. Renders inline in any markdown previewer (GitHub, IDE).
- **[`docs/schema.dbml`](schema.dbml)** — column-level truth: types, defaults, indexes, status notes (current vs S6.5 proposed). Paste into [dbdiagram.io](https://dbdiagram.io/d) for the rendered ER.

> **Maintenance contract:** `docs/schema.dbml` updates in the same commit as any migration that adds or alters a table. Mermaid + entity blurbs in this file update in the same commit when a table is added/removed or an entity's purpose changes (column-level changes don't touch this file).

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
- The `property_defs → action_logs` edge is S6.5 NEW: required for `event_type='field_set'` rows, NULL for lifecycle/status_change.

**Walked example (item → behavior → property):**

1. `items.behaviors = '["loggable"]'` → name lookup in `behavior_types`.
2. `behavior_types(name="loggable").required_properties = '["effort"]'` → name lookup in `property_defs`.
3. `property_defs(name="effort")` → typed value lives in `item_properties(item_id="migraine", property_def_id="pd-effort", value_num=4)`.

Three name-based lookups (dashed), one FK lookup (solid).

## Entities

### Core domain

**`items`** — The universal entity. Every habit, task, list, container, or alert source is one row. What an item *acts like* is determined by its `behaviors[]` array (e.g., `["recurring_habit", "alertable"]`). A single item can play multiple roles, and a tap from any context fires an event on the same row — no duplication when an item appears in multiple lists. **S6.5 reframe:** `behavior_config` is now a denormalized read cache only — canonical mutable behavior params (recurrence, count_target, etc.) live in `property_defs` + `action_logs` `field_set` events. Drop the cache, replay log, rebuild ([dec-0014](decisions/0014-item-property-storage-architecture.md) write-path invariant).

**`behavior_types`** — Catalog of canonical behaviors with their default config, JSON Schema validators, and UI hints. Designed to hold six rows: `list`, `recurring_habit`, `checklist`, `alertable`, `scheduled`, `countable`. Items reference these by name via `items.behaviors[]` JSON — there's no foreign key, but the names must match for behavior merging to resolve. **S6.5 NEW cols:** `required_properties` + `optional_properties` JSON arrays of `property_defs.name` strings. Resolver looks up by name and reuses existing `item_properties` row if present (B′ promotion semantics).

**`item_memberships`** — Directed graph edges between items. A row says "child item C appears inside parent list P." Self-referential because lists are themselves items. The DAO walks ancestry before each write to reject cycles (a list can't transitively contain itself). `display_config` lets a child item render differently in different parent lists.

**`action_logs`** — Append-only event stream. One row per "thing happened." The single source of truth for current state — every `items` column flip, `item_properties` update, `label_assignments` insert MUST have a corresponding row written transactionally. Drop the caches, replay this log, rebuild the world. **S6.5 reshape:** typed value columns (`value_text` / `value_num` / `value_date` / `value_json`) replace nested-payload field storage; new `event_type` ∈ `{field_set, lifecycle, status_change}` (prior `tap` value dropped — bare taps now write `field_set` on `pd-tap`); new `occurrence_id` (uuid shared by every row of one user action); new `created_at` (DB record time, distinct from `actioned_at` user time, diff = backfill); `metadata` renamed to `payload` and scope-narrowed to lifecycle/status_change.

**`goals`** — Success criteria attached to a single item. An item can have multiple goals (daily, weekly, date-bounded override) — the DAO picks the active one for a given period at read time, based on `direction` and date window. Each goal is owned by exactly one item, so there's no junction table.

### Properties (S6.5 NEW — dec-0014 B′)

**`property_defs`** — Global registry of typed properties. One row per "kind of value an item can carry" (e.g. `pd-effort`, `pd-severity`, `pd-recurrence`, `pd-tap`). Carries `type` (text / number / date / json_array), `validation`, optional enum (`allowed_values_json`), and `cardinality` (`per_item` caches in `item_properties`; `per_event` lives only in `action_logs`). Seeded defs include `pd-tap` (auto-emitted on every user action) and `pd-checklist` (supersedes prior "checklist" behavior).

**`item_properties`** — Per-item value cache for `cardinality=per_item` properties. PK = `(item_id, property_def_id)`. Typed value columns parallel to `action_logs`. Derived from `field_set` events; rebuildable by replay. Per-event values (e.g. severity-of-this-attack) skip this cache entirely — query `action_logs` directly.

### NFC

**`nfc_tags`** — Maps physical NFC tag UIDs to items. One row per registered sticker. `item_id` is `ON DELETE SET NULL` so deleting an item leaves the tag re-bindable. Today the model is 1:1 (one tag → one item); a future split into `nfc_tags` + `nfc_tag_bindings` is documented in [docs/backlog.md](backlog.md) for when multi-binding is wanted.

### Labels (the three-layer pattern)

**`label_types`** — Categories of labels: `tag`, `priority`, `status`, etc. Carries cross-cutting policy: `allows_multiple` (can an entity have more than one of this type?), `applies_to` (which entity types this can label), `display_context` (where it surfaces in the UI — card, sidebar, widget, filter bar).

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

*Schema lives in `schema.dbml`. Entity blurbs live here. Update both in the same commit when a migration lands.*
