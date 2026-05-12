---
id: 0016
title: Item lineage architecture (templates / cloning / recurrence)
date: 2026-05-11
status: accepted
sprint: M1-S6.5
revisit_at: post-M1-S6.5
north_stars: [1, 2, 4]
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter, status transitions, and the README index. Direct edits drift the corpus.

## What's being decided

How template-vs-instance, clone-from-original, and recurring-occurrence relationships are represented on items. Whether these are three primitives or one. Three forces converge here:

- "Use this list as a template next Friday" (story 9 — Friday logoff).
- "This is a copy of that, not the same item" (CSV 5.2 duplicate-vs-link prompt).
- "Each weekly cycle of a recurring list is its own thing the user can edit" (story 19 single-instance edits; story 24 project sprints).

## Why now

Friday-logoff deepdive (T2 walk, 2026-05-07) surfaced all three under one head. The pre-fork lean was a `list.reusable_template` boolean — a list-specific flag. Walking the cluster against story 24 (project), story 19 (per-instance overrides), and CSV 5.2 (duplicate prompt) showed the flag couldn't carry the load: cloning isn't list-specific, recurring containers want template-like reuse, and "duplicate vs use-template" is a per-clone decision not a per-item property. Touches NS-1 (one reusable primitive vs three parallel mechanisms), NS-2 (don't earn structure until query demands — lazy materialization vs eager row-per-cycle), NS-4 (state from events: no `recurrence_mode` flag — derive from `behaviors[]`). Must resolve before M1-S6.5 ships the behavior catalog + migration 005 (which sketches these columns).

## Options considered

### A — Three separate primitives (status quo as drawn pre-T2)
- **App:** "templates" surface, "clone" action, and "recurring item" each have their own model. Promoting an item to a template is a one-way flip; cloning copies the row; each recurring cycle is its own row generated at materialization time.
- **Data:** `list.reusable_template` boolean (or per-behavior template flag); a `clone_event` payload but no pointer back; recurrence generates cycle rows eagerly. No shared lineage column.
- **North star fit:** NS-1 ✗ (three mechanisms for what users feel as "same family of things"). NS-2 ✓ at first (no new columns), but ✗ later (eager cycle materialization).
- **Tradeoff:** matches user mental model loosely but blocks cross-clone aggregate queries ("all migraines I logged across antibiotic-course-1 and antibiotic-course-2") and forces per-behavior template surfaces.

### B — Universal pointer lineage (T2 lock)
- **App:** invisible plumbing. User sees "use this as a template," "duplicate," or "next week's cycle" but the system treats all three as clones of a parent. Edits to the clone don't touch the original; edits to the original propagate to clones that haven't overridden the field. Each recurring cycle materializes lazily (no row until user touches it).
- **Data:** four new columns on `items`:
  - `cloned_from_id` (FK to `items.id`, nullable) — immediate source clone.
  - `origin_id` (FK to `items.id`, nullable) — root of the lineage chain. **Carry-forward at clone time**: `origin_id = source.origin_id ?? source.id`. No recursive walk at read time.
  - `is_template` (boolean, default false) — soft promotion flag. Hides item from normal lists; surfaces in template picker. **Uncertain — see Notes.**
  - `tracking_depth` (integer, nullable) — basic / detailed, locked existence in CSV 1.4. Carried here because it rides the same identity-data shape (system-set, not a user-facing open field).
  - Read semantics: property lookups on a clone fall back through `origin_id` (1 hop) when the local field is null. Edits write to the clone's row, masking the origin going forward.
  - Two clone modes via the same fields:
    - **use-template** at clone time: copy nothing. All clone fields null → pure inheritance, origin edits propagate.
    - **duplicate** at clone time: copy origin's properties to clone's row. Independent, no propagation.
  - User picks mode at action time (CSV 5.2 dialog). Both modes write a `lifecycle:cloned` event with `payload.mode ∈ {use-template, duplicate}` per dec-0014 write-path invariant.
  - Lazy materialization: future cycles of recurring items are ghosts (no row) until first user action. Past cycles the user touched are real rows. Smooth gradient: ghost → empty materialized (all-null inherit) → overrides set → full duplicate.
  - Recurrence behavior is behavior-driven, not a separate flag:
    - `list + scheduled.recurrence` → clone-per-cycle (heavy container, each cycle gets its own row when touched).
    - `scheduled.recurrence` alone → log-per-occurrence (lightweight, no clones).
  - Aggregate queries use `WHERE id = X OR origin_id = X` — single-pass, no recursive CTE needed because `origin_id` is the direct root pointer.
- **North star fit:** NS-1 ✓✓ (one mechanism for templates + cloning + recurrence; one pointer column drives all three). NS-2 ✓ (lazy materialization defers row creation until query demand). NS-4 ✓ (recurrence behavior derived from `behaviors[]` composition, no explicit `recurrence_mode` enum). NS-5 ✓ (FK on lineage refs).
- **Tradeoff:** four new columns on `items` before a strong query proves all four are needed. Property-fallback at read time is a small new code path (one extra lookup per null field). `is_template` overlaps semantically with "has clones referencing me as origin" — see uncertainty in Notes.

### C — Generic `relationships` table
- **App:** same UX as B.
- **Data:** no new columns on `items`. New `item_relationships(parent_id, child_id, kind ENUM clone|template|cycle)` table; aggregates query through it.
- **North star fit:** NS-1 partial (one new entity for three relationships, but adds a join to every lineage query). NS-2 ✗ (new table earned for relationships before a query needs to span types).
- **Tradeoff:** generality not earned. Three-kind enum is one column away from saying "we should have just put pointers on items."

## Decision

**B (universal pointer lineage).** `cloned_from_id`, `origin_id` carry-forward, `is_template` (with uncertainty — see Notes), `tracking_depth` ride directly on the `items` table. Two clone modes via field population at clone time; lazy materialization for future cycles; recurrence behavior derived from `behaviors[]` composition.

## Reasoning

NS-1 is load-bearing here. The pre-fork lean ("list-specific template flag") would multiply per-behavior surfaces as future behaviors land — every behavior that wants reusable items would need its own flag, and cross-behavior cloning would have no shared identity column. One pointer + one carry-forward root collapses templates, duplicates, and recurring cycles to the same machinery. NS-2 holds because materialization is lazy: rows don't exist until the user touches a cycle, so the column cost doesn't multiply with recurrence. NS-4 holds because recurrence semantics fall out of `behaviors[]` composition rather than a stored enum.

## Consequences

**Commits to:**
- Four new columns on `items` (migration 005 per M1-S6.5-prep). Schema-DBML doc already reflects this; no doc drift.
- Read-path property fallback: clones read null fields from `origin_id` (one hop). Implementation lives in DAO read layer.
- `lifecycle:cloned` event with `payload.mode ∈ {use-template, duplicate}` on every clone write.
- Aggregate-by-origin query pattern: `WHERE id = X OR origin_id = X`. Indexes required on `origin_id`.
- No tree-depth cap and no lineage-depth cap. UX guides users away from deep nesting via rendering, not enforcement.
- Cross-clone aggregate stats are free (single-pass query). Migraine across antibiotic courses, completion rate across Friday-logoff weekend cycles — all use the same query shape.

**Forecloses:**
- `list.reusable_template` boolean and any per-behavior template flag pattern. Templates are not list-specific.
- `recurrence_mode` enum or any explicit "is this clone-per-cycle vs log-per-occurrence" flag. The composition of `behaviors[]` is the signal.
- Generic relationship-kind table — if some future need wants a different relationship type, we'd revisit, but for clones + recurrence pointers on items are enough.

**Leaves open:**
- `is_template` — see Notes.
- ~~Orphan cycle behavior: nested recurring sub-task inside a Friday-logoff list. Does the sub-task survive parent age-out? Locked direction is "independent if child has own `scheduled`," but the full lifecycle walk (T6) is still open.~~ **RESOLVED 2026-05-11** via T6 walk in `conversation-friday-logoff-deepdive`: nested item is bound within parent cycle window (overturns prior "independent" lean). Enforcement = direct-parent filter at read (`effectiveOccurrences` helper) + cascade-at-write for ancestor edits. Alternate "independent" mode deferred to backlog as opt-out from cascade.
- Property-fallback depth: locked at one hop for now. If a clone-of-a-clone case proves common in dogfood, may extend or flatten by writing computed values into the intermediate row at clone time. Don't pre-build.
- ~~`tracking_depth` semantics: column shape locked, but what values mean (basic / detailed / TBD) is a separate behavior-catalog call in M1-S6.5.~~ **RESOLVED 2026-05-11** via T8 walk in `conversation-friday-logoff-deepdive`: `tracking_depth` = form-richness control (basic = `pd-tap` only on log; detailed = surfaces behavior's `optional_properties` capture form). NOT a write-path bypass — dec-0014 invariant preserved. Data-storage optimization (prune unused property capture for basic-tracked items) deferred as future build-when.

**Labels-as-filter mechanism for `list.child_visibility` cascade (added 2026-05-11 via T4 walk):**

Per dec-0001 / dec-0002 labels architecture: `behavior_config.list.child_visibility` (this ADR's locked config key) drives the cascade-default behavior at member-add time. The app reads `child_visibility` and applies a default value of a new "Scope" label_axis (values: `internal` / `external`, v1) to each new member item via `label_assignments`. Views (dashboard, search, date-spine, sorted lists) filter via label_assignments JOIN on the Scope axis, NOT by reading `child_visibility` directly. Per-member override = label edit on the member item — no schema change required. Internal members remain full items w/ full write-path-invariant events; visibility is purely a display filter.

## Notes

### Uncertainty on `is_template`

The column is in the migration sketch but its load-bearingness is unclear. Two readings:

- **Treat as a soft promotion flag** (currently drafted). User explicitly marks an item "this is a template" → `is_template = true` → it hides from normal item lists and surfaces in template-picker UI. The flag is intent, set by the user, not derived.
- **Derive from "has children referencing me as origin"** — i.e. an item is a template iff `EXISTS (SELECT 1 FROM items WHERE origin_id = X AND id != X)`. No column needed; "promote to template" becomes "first clone of this item" implicitly, or a UX-level decision with no schema cost.

Pre-fork conversation leaned drafted shape (explicit flag) on the read that "user wants to declare a list reusable before cloning it" (story 9 phrasing). But the same UX can be served by always allowing clone, and "template-ness" being a label or display rule, not a schema bit.

**Verdict:** ship the column in migration 005 (cheap to add, costly to add later if needed), but flag the question. If dogfooding shows users never mark templates explicitly and the picker UI is fine with "items that have been cloned," drop the column in a later migration. Revisit at end of M1-S6.5 or first week of M2 dogfooding, whichever surfaces first.

### Pointers

- T2 lock conversation: `docs/sessions/conversation-friday-logoff-deepdive/running.md` §"T2 lock — Templates / cloning / recurrence."
- Migration: `docs/sessions/M1-S6.5-prep.md` migration 005 row.
- Data-model rendering: `docs/data-model.md` items table notes (already current — schema-dbml-adoption sweep landed these columns).
- Related: dec-0014 (item property storage) for the property-fallback read pattern and `lifecycle:cloned` event shape per write-path invariant.
- Story sources: user-stories.md story 9 (Friday logoff, weekend goals); CSV 5.2 (templates / soft templates); CSV 2.5 (items as templates); CSV 2.6 (promote item to regular).
