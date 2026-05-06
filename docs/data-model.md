# Data Model

At-a-glance view of the SQLite schema. **For SQL DDL, JSON shapes, and design rationale, see [CONTEXT.md §4](../CONTEXT.md#4-the-data-schema).** This file is the diagram + plain-English purpose per table; CONTEXT.md is the source of truth for column-level details.

> **Maintenance contract:** update the diagram and entity blurbs in the same commit that adds or alters a table. Drift between this file and the migrations means the diagram is wrong.

## Diagram

```mermaid
erDiagram
    items ||--o{ item_memberships : "parent_id"
    items ||--o{ item_memberships : "child_id"
    items ||--o{ goals : "owns"
    items ||--o{ action_logs : "item_id"
    items |o--o{ action_logs : "source_list_id"
    items |o--o{ nfc_tags : "binds"
    label_types ||--o{ labels : "type → instances"
    labels ||--o{ label_assignments : "assigns"
    behavior_types ||..o{ items : "behaviors[] (JSON, no FK)"
    items ||..o{ label_assignments : "entity_type='item'"
    goals ||..o{ label_assignments : "entity_type='goal'"
    views ||..o{ label_assignments : "entity_type='view'"
```

**Reading the diagram:**
- **Solid lines** = real foreign key in the schema.
- **Dashed lines** = logical link enforced in code, not by an FK. Used for two cases: `behavior_types` (linked by name through the `items.behaviors[]` JSON array) and `label_assignments.entity_id` (polymorphic — points to one of `items`, `goals`, `views` depending on `entity_type`).
- The two `items → item_memberships` edges are the same table used as both `parent_id` and `child_id` — that's the membership graph.
- The two `items → action_logs` edges: `item_id` is *the entity acted on* (required); `source_list_id` is *the lens it was viewed through* (optional, analytics only).

## Entities

### Core domain

**`items`** — The universal entity. Every habit, task, list, container, or alert source is one row here. What an item *acts like* is determined by its `behaviors[]` array (e.g., `["recurring_habit", "alertable"]`). A single item can play multiple roles, and a tap from any context fires an event on the same row — no duplication when an item appears in multiple lists.

**`behavior_types`** — Catalog of canonical behaviors with their default config, JSON Schema validators, and UI hints. Designed to hold six rows: `list`, `recurring_habit`, `checklist`, `alertable`, `scheduled`, `countable`. Items reference these by name via `items.behaviors[]` JSON — there's no foreign key, but the names must match for behavior merging to resolve.

**`item_memberships`** — Directed graph edges between items. A row says "child item C appears inside parent list P." Self-referential because lists are themselves items. The DAO walks ancestry before each write to reject cycles (a list can't transitively contain itself). `display_config` lets a child item render differently in different parent lists.

**`action_logs`** — Append-only event stream. One row per "thing happened" — a tap, a scan, a webhook fire. The single source of truth for current state: "last actioned" and "period count" are *queried* from this table, never stored on items. `source` records *how* it was logged (`manual`, `nfc`, `widget`, ...); `source_list_id` records *which list lens was open* at the time (analytics only, never affects correctness).

**`goals`** — Success criteria attached to a single item. An item can have multiple goals (daily, weekly, date-bounded override) — the DAO picks the active one for a given period at read time, based on `direction` and date window. Each goal is owned by exactly one item, so there's no junction table.

### NFC

**`nfc_tags`** — Maps physical NFC tag UIDs to items. One row per registered sticker. `item_id` is `ON DELETE SET NULL` so deleting an item leaves the tag re-bindable. Today the model is 1:1 (one tag → one item); a future split into `nfc_tags` + `nfc_tag_bindings` is documented in [docs/backlog.md](backlog.md) for when multi-binding is wanted.

### Labels (the three-layer pattern)

**`label_types`** — Categories of labels: `folder`, `tag`, `priority`, `status`, etc. Carries cross-cutting policy: `allows_multiple` (can an entity have more than one of this type?), `applies_to` (which entity types this can label), `display_context` (where it surfaces in the UI — card, sidebar, widget, filter bar).

**`labels`** — Concrete label instances under a type — "Health" tag, "Critical" priority, "Inbox" folder. This middle layer earns its existence because renaming one row updates everywhere it's assigned, instead of touching dozens of assignment rows.

**`label_assignments`** — Many-to-many join between `labels` and any taggable entity. `entity_type` ∈ `{'item', 'goal', 'view'}` (lists are items, so no separate value). `entity_id` is *not* a foreign key because the target table varies; the DAO validates the entity exists and enforces `allows_multiple = false` rules.

### Views

**`views`** — Saved filter + display configurations (smart lists). `filter_config` is a recursive AND/OR condition tree compiled to SQL at read time. `display_config` controls layout, grouping, sort, density. `scope_type` decides whether the view is global, scoped to a list, or scoped to a label; `scope_id` is intentionally not FK'd because the target table depends on `scope_type`.

### System

**`_migrations`** — Created and managed by `src/db/migrate.ts`. Tracks which migration files have run on this device so reapplies are idempotent. Not a domain entity; ignore in app-layer reasoning.

### Planned

**`attachments`** — Files / photos / audio hung off any entity (polymorphic in the same shape as `label_assignments`). Not in `migration_001`; add when first needed.

**`audit_log`** — System events (item created, goal target changed, list renamed). Distinct from `action_logs`, which is *domain* events. Add only when "why did this item end up like this?" becomes a real question — until then, mixing the streams costs more than it saves.

---

## Proposed schema changes

Schema-shaped concepts surfaced from brainstorm walks, decision drafts, or sprint planning that haven't been formalized into a migration yet. Each entry: short name + one-paragraph description of the proposed shape + source pointer. When a proposal lands as a real migration, remove the entry here and update the diagram + entity blurbs above.

_(none currently)_

---

*Update when migrations land. The Mermaid block renders directly in GitHub and most Markdown previewers.*
