# Schema implicit references

Companion to [`docs/schema.dbml`](schema.dbml). dbdiagram only renders FK arrows. This file maps the **string-keyed** couplings that exist in real code but are invisible on the ER render — JSON-array contents, name-based lookups, polymorphic refs.

Validation lives in the DAO (CONTEXT.md §3 principle 6), not the DB.

```mermaid
erDiagram
    items ||..o{ behavior_types : "items.behaviors[] / items.behavior_config{} → behavior_types.name"
    behavior_types ||..o{ property_defs : "required_properties[] / optional_properties[] → property_defs.name"
    action_logs ||..o{ behavior_types : "action_logs.behavior → behavior_types.name"
    label_assignments }o..|| items : "entity_id when entity_type='item'"
    label_assignments }o..|| goals : "entity_id when entity_type='goal'"
    label_assignments }o..|| views : "entity_id when entity_type='view'"
    views }o..|| items : "scope_id when scope_type='list'"
    views }o..|| label_types : "scope_id when scope_type='label'"
```

Dashed lines (`..`) = soft / non-identifying refs.

## Walk: item → behavior → property

Concrete chain for "migraine item with logged effort":

1. `items.behaviors = '["loggable"]'` → name lookup in `behavior_types`.
2. `behavior_types(name="loggable").required_properties = '["effort"]'` → name lookup in `property_defs`.
3. `property_defs(name="effort")` → typed value lives in `item_properties(item_id="migraine", property_def_id="pd-effort", value_num=4)`.

Three name-based lookups, zero DB-level FKs.

## Why string-keyed not FK

- **Late binding.** `property_defs` rows can be auto-created at promotion time. FK would force seed-order dependency.
- **Polymorphic targets.** `label_assignments.entity_id` and `views.scope_id` point at different tables depending on a sibling type column. SQLite FKs can only target one table.
- **Schema flexibility.** Adding a new entity type later = insert a new string vs run a migration to add a column.

Cost: RI enforcement moves from DB to DAO. Drift bugs become app-layer bugs, not constraint violations.
