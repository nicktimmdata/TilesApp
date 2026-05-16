# Conversation: ui-object-architecture

Started: 2026-05-15
Last resumed: 2026-05-15
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Question:** should UI-level config (display tuning, tap-cascade flags, sort modes, hide-completed, pin-to-top, view-mode preferences, etc.) live in a separate "UI Object" table w/ its own properties, distinct from item data properties?

**Surfaced from:** drift-audit walk of brainstorm #4 (right-tap on list — log-only vs cascade-children). User: "interesting architecture thought — does it make sense for these to spawn a new UI Object table and properties so these can be stored separate from item properties? This type of thing feels like something easier managed and belonging to the UI item, not the data item."

**3 paths currently available (status quo):**
1. **`behavior_config.<behavior>` JSON on items row** — current shape, denormalized cache. Mutable keys go through `field_set` events on `pd-*`.
2. **`pd-ui-*` property_def family** — existing convention (S6.5-prep:147). Default = in-memory React state; promote to seeded pd only when persistence needed.
3. **In-memory React state** — never persisted. Theme, hover, transient UI.

**Proposed NEW path:**
4. **Separate UI Object table** — every item (or every relevant subset) has paired UI row. Carries display tuning, presentation flags, view-mode prefs. Distinct lifecycle from data.

**Why this might pay rent:**
- Different lifecycle: UI prefs churn often (sort modes, cascade flags, pin-to-top); data changes rarely. Decouple → less event-log noise.
- Different sync semantics: cloud-sync arrival — UI prefs may be device-local (don't sync) while data syncs.
- Reset semantics: "clear all my UI prefs" without touching data.
- Composability: UI Object could wrap views / dashboards / multi-item arrangements (related to brainstorm #15 quick views / custom dashboards).
- Cleaner conceptual separation: `pd-ui-*` is borrowing the data primitive for presentation; new table treats UI as first-class.

**Tension to walk:**
- NS-1 (reusable): two paths for "item config" — earnable or violation?
- NS-2 (earn complexity): separate table is heavy abstraction before many UI configs exist.
- Conflicts/composes with existing `pd-ui-*` family convention (S6.5-prep:147).
- Lifecycle drift: when item deleted, UI row orphans — coupling problem.
- Event-sourcing question: do UI prefs go through `action_logs` event stream too, or are they direct-write key-val cache?

**Open Qs:**
- Scope: per-item rows? Per-item-per-user? Per-device? Per-(item, view-context)?
- Shape: key-value json blob vs typed columns vs separate `ui_object_properties` table mirroring `item_properties`?
- Foreign key: optional → can carry "orphan" UI prefs not tied to any item (e.g. dashboard arrangement)?
- M1 dogfood relevance: any current need forces this now, or pure architecture exploration?
- Catalog of configs that would land here: cascade_on_tap, default_sort, hide_completed, pin_to_top, show_in_dashboard, view_mode, color_override, ... — enumerate to feel the weight.

**Cross-refs:**
- `pd-ui-*` family convention: `M1-S6.5-prep.md:147`
- `behavior_config` denormalized cache: `M1-S6.5-prep.md:110`
- Brainstorm queue entries that may land here: #4 right-tap cascade, #11 multi-period goal display, #15 quick views / custom dashboards, #18 per-person org + color resolution
- Decision register: dec-0014 (property storage architecture) — may need amendment if new table lands

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
