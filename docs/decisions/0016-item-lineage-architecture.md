---
id: 0016
title: Item lineage architecture (templates / cloning / recurrence)
date: 2026-05-11
status: accepted
summary: "Templates / cloning / recurrence collapse to one universal pointer-lineage mechanism on items (cloned_from_id, origin_id carry-forward, tracking_depth); two clone modes (use-template / duplicate) via field population at clone time; lazy materialization for recurring cycles; recurrence behavior derived from behaviors[] composition; nested-item lifecycle bound to direct-parent cycle window; tracking_depth = form-richness control; Scope-label cascade drives child_visibility filtering. Amended 2026-05-14: items.is_template REPLACED by items.kind TEXT enum {regular, occurrence} (Path B+C hybrid); templates intent migrates to thin side table; lifecycle:cloned.mode gains 3rd value materialize_occurrence; cloned_from_id + origin_id dual-purpose (clone-of AND occurrence-of, kind disambiguates); materialize_occurrence inheritance via 1-hop fallback; tap-matching ±10% window; UNIQUE (origin_id, original_slot) WHERE kind='occurrence'; cascade-on-delete = delete-forward default. Amended 2026-05-17: deleteItem(id, {past, stats, now?}) cascade-on-delete API pinned (past default 'keep', stats default 'preserve', invalid combo past=keep+stats=drop rejected, all in withTransactionAsync); editAncestor(id, change, {cascade, cutoff?}) cascade-at-write API pinned (cascade enum forward/all/none, descendants identified by origin_id AND kind='occurrence')."
key_locks:
  - "B (universal pointer lineage) chosen over three-primitive (A) and generic relationships table (C)"
  - "items lineage cols: cloned_from_id (FK, nullable), origin_id (FK to lineage root, carry-forward at clone time), tracking_depth (integer, nullable). is_template REPLACED 2026-05-14 by kind TEXT enum (see below)"
  - "items.kind TEXT NOT NULL DEFAULT 'regular' CHECK(kind IN ('regular','occurrence')) — Path B+C hybrid; template value DROPPED; template intent migrates to thin side table (amended 2026-05-14 per ADR 0019)"
  - "items.original_slot TEXT (ISO 8601 datetime) — frozen rule-slot at materialization time. CHECK constraint: NULL for kind='regular', NOT NULL for kind='occurrence'. Independent from pd-scheduled_at (user-shiftable override). Enables race-safe materialization (UNIQUE partial index), off-rule child detection, stable identity after time-shift (amended 2026-05-14 per ADR 0019)"
  - "Templates side table: templates(item_id PK, promoted_at, promoted_by, clone_count, last_cloned_at). Promotion = explicit user action at M1; auto-promote-on-Nth-clone deferred to dogfood. Migration 010 NEW (amended 2026-05-14)"
  - "cloned_from_id + origin_id lineage cols DUAL-PURPOSE: serve clone-of AND occurrence-of relations; kind enum disambiguates at query (WHERE kind='occurrence' AND origin_id=X for all occurrences of definition X). NO new FK col (amended 2026-05-14)"
  - "lifecycle:cloned.mode enum = {use-template, duplicate, materialize_occurrence} — 3rd value added 2026-05-14. Payload carries original_slot datetime for materialized occurrences"
  - "Materialize_occurrence inheritance = use-template-style via 1-hop origin_id fallback. Identity fields stored on parent (read via fallback); occurrence-only pds start fresh; cross-kind pds start fresh w/ 1-hop fallback (pd-notes 'standing note' UX) (amended 2026-05-14)"
  - "Lazy materialization SHARPENED: row created iff occurrence-bound property must be written at create. Scheduled event w/ start_time → materializes at create. Bare loggable upgrade → no occurrence until first log (amended 2026-05-14 per ADR 0019 session-2 lock A)"
  - "UNIQUE constraint on (origin_id, original_slot) WHERE kind='occurrence' — race-safe concurrent materialization; second write upserts onto first's row (amended 2026-05-14)"
  - "Tap-matching ±10% recurrence-interval window: match closest rule output in window OR target NEXT future occurrence; UX shows matched occurrence via toast/snackbar (amended 2026-05-14; non-architectural)"
  - "Cascade-on-delete default = delete-forward (calendar-event pattern); past occurrences preserved (history, stats); hard-delete UI prompts 'delete past too?' + 'preserve stats?' (amended 2026-05-14)"
  - "templates.clone_count incremented ONLY on user-initiated clones (use-template, duplicate); NOT on materialize_occurrence (recurrence ≠ templating) (amended 2026-05-14)"
  - "New indexes required: idx_items_kind, composite (kind, origin_id), idx_items_origin_id (hot-read paths) (amended 2026-05-14)"
  - "deleteItem(id, {past, stats, now?}) API LOCKED 2026-05-17: past default 'keep' + stats default 'preserve' (delete-forward); soft-delete = parent archived; future occurrences archived unconditionally; past archived only on past='drop'; action_logs hard-deleted only on past='drop' AND stats='drop'; past='keep'+stats='drop' rejected; atomic via withTransactionAsync"
  - "editAncestor(id, change, {cascade, cutoff?}) API LOCKED 2026-05-17: cascade enum forward/all/none; descendants identified by origin_id AND kind='occurrence'; forward filters original_slot > cutoff; empty change short-circuits before tx; atomic via withTransactionAsync"
  - "origin_id semantics: carry-forward = source.origin_id ?? source.id; no recursive walk at read time; aggregate query = WHERE id = X OR origin_id = X"
  - "Two clone modes via same fields: use-template (copy nothing, pure inheritance) vs duplicate (copy origin's properties to clone row, independent). User picks at action time (CSV 5.2 dialog)"
  - "Every clone writes lifecycle:cloned event w/ payload.mode per dec-0014 write-path invariant"
  - "Property-fallback read: clones read null fields from origin_id (one hop); edits write to clone row, masking origin going forward"
  - "Recurrence derived from behaviors[] composition (NOT a stored enum): list + scheduled.recurrence → clone-per-cycle; scheduled.recurrence alone → log-per-occurrence"
  - "No tree-depth cap and no lineage-depth cap; UX (not enforcement) guides users away from deep nesting"
  - "Forecloses: list.reusable_template boolean, per-behavior template flags, recurrence_mode enum, generic relationship-kind table, is_template INTEGER as primary template signal, kind='template' enum value (amended 2026-05-14)"
  - "Nested item lifecycle (T6 resolved 2026-05-11): bound within parent cycle window via direct-parent filter (effectiveOccurrences helper) + cascade-at-write for ancestor edits — overturns prior 'independent' lean"
  - "tracking_depth semantics (T8 resolved 2026-05-11): form-richness control (basic = pd-tap only on log; detailed = surfaces behavior's optional_properties capture form). NOT a write-path bypass — dec-0014 invariant preserved"
  - "Labels-as-filter cascade (T4 added 2026-05-11): behavior_config.list.child_visibility drives a Scope label_axis (internal / external) default at member-add; views filter via label_assignments JOIN, not by reading child_visibility directly; per-member override = label edit"
open_specifics:
  - "Property-fallback depth locked at one hop; clone-of-a-clone may extend or flatten-at-clone-time if dogfood shows common; don't pre-build"
  - "Alternate 'independent nested item' mode (opt-out from cascade) deferred to backlog"
  - "Data-storage optimization to prune unused property capture for basic-tracked items deferred as future build-when"
  - "Auto-promote-on-Nth-clone for templates side table — defer to dogfood; M1 = explicit user promotion only (added 2026-05-14)"
  - "Type-specific cascade-on-delete overrides (lists may want different cascade than recurring items) — defer to behavior catalog walk (added 2026-05-14)"
  - "Tap-matching ±10% threshold tuning per behavior — non-architectural; refine in dogfood (added 2026-05-14)"
  - "Off-rule materialized child render UX (rule shrank below them) — locked direction (render distinctly); specifics defer to UI sprint (added 2026-05-14)"
  - "pd-promoted_to_template lifecycle event — lean pure cache-table writes (no event); revisit if event-sourcing of promotion intent becomes valuable (added 2026-05-14)"
sprint: M1-S6.5
revisit_at: post-M1-S7
north_stars: [1, 2, 4]
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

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

## Amendment 2026-05-14 — kind enum + Path B+C templates + materialize_occurrence + lineage dual-purpose

Surfaced in side-quest conversation `occurrence-as-item-reframe` sessions 1+2+3 (2026-05-13/14). User walked the per-occurrence-data primitive question across migraine / recurring-event / single-event / to-do scenarios; resolved via occurrence-as-items-row model. Promoted to ADR 0019 (status accepted, 23 key_locks). Resolves dec-0016 Notes §"Uncertainty on `is_template`" — surfacing the "drop later" outcome earlier than dogfood.

Eight locked changes flow back to this ADR:

**1. `items.is_template INTEGER` REPLACED by `items.kind TEXT NOT NULL DEFAULT 'regular' CHECK(kind IN ('regular','occurrence'))`.** Enum value list LOCKED 2026-05-14: `{regular, occurrence}` (Path B+C hybrid; template value DROPPED). Indexable. Mutually exclusive at schema level. Hot read path:

```sql
-- Dashboard: top-level items only
WHERE kind='regular'

-- Calendar render of parent's occurrences
WHERE origin_id=<parent_id> AND kind='occurrence'

-- All occurrences across lineage of definition X
WHERE kind='occurrence' AND origin_id=X
```

**1b. `items.original_slot TEXT` NEW column.** ISO 8601 datetime, populated at materialization time from matched rule output. CHECK constraint: `(kind='regular' AND original_slot IS NULL) OR (kind='occurrence' AND original_slot IS NOT NULL)`. Independent from `pd-scheduled_at` (which is user-shiftable per-occurrence override). Frozen at materialization — rule mutations don't invalidate the column. Enables:

- **Race-safe materialization:** UNIQUE partial index `(origin_id, original_slot) WHERE kind='occurrence'` enforces single occurrence per parent+slot. Without a real column, partial unique index can't bind (SQLite limitation).
- **Off-rule child detection:** if user mutates `pd-recurrence` such that the rule no longer emits this slot, child stays as orphan w/ `original_slot` intact; renders distinctly in calendar (don't drop user data per ADR 0019 §key_locks).
- **Stable identity after time-shift:** user shifts `pd-scheduled_at` from "Monday 9am" → "Tuesday 10am"; child's `original_slot` still says "Monday 9am" (this is the materialized Monday occurrence, time-shifted). Identity persists.

**2. Templates side table: `templates(item_id PK FK, promoted_at, promoted_by, clone_count INTEGER DEFAULT 0, last_cloned_at)`.** Migration 010 NEW. Promotion = explicit user action ("Save as Template" UI gesture). Picker UX: `SELECT items.* FROM items JOIN templates ON items.id = templates.item_id`. Auto-promote-on-Nth-clone deferred to dogfood (added to open_specifics). `templates.clone_count` incremented ONLY on user-initiated clones (`use-template`, `duplicate`); NOT on `materialize_occurrence` (recurrence ≠ templating — daily habit logged 365 times would otherwise = template w/ 365 clones, nonsense).

**3. `lifecycle:cloned.mode` enum gains 3rd value: `materialize_occurrence`** (alongside `use-template`, `duplicate`). Payload shape:

```json
{
  "action": "cloned",
  "mode": "materialize_occurrence",
  "original_slot": "2026-05-14T09:00:00Z",
  "source_details": {"trigger": "<gesture>"}
}
```

**4. `cloned_from_id` + `origin_id` lineage cols are now DUAL-PURPOSE.** Serve clone-of relation AND occurrence-of relation. `kind` enum disambiguates at query time. NO new FK col added.

| Query | SQL pattern |
|---|---|
| All migraines across tracker clones | `WHERE kind='occurrence' AND origin_id=T1` |
| Course 2 logs only (immediate parent) | `WHERE kind='occurrence' AND cloned_from_id=T2` |
| All clones of definition X (not occurrences) | `WHERE kind='regular' AND origin_id=X AND id!=X` |

**5. Lazy materialization SHARPENED.** Old: "future cycles are ghosts until first user action." New (session 2 lock A): row created iff occurrence-bound property must be written at create. Scheduled event w/ start_time → materializes at create (DAO-symmetric N=1/N=2). Bare loggable upgrade → no occurrence row until first log. Untouched future/past stays virtual; derivation infers state from rule + absence-of-log.

**6. Materialize_occurrence inheritance = use-template-style via 1-hop origin_id fallback:**
- **Identity fields** (name, behaviors[], pd-recurrence, etc.) — stored on parent only; occurrence reads via fallback.
- **Occurrence-only pds** (`allowed_kinds=[occurrence]`: pd-scheduled_at, pd-aura, pd-severity, pd-occurrence_color, pd-actioned_at) — start fresh; no parent value to fall back to.
- **Cross-kind pds** (e.g. pd-notes, `allowed_kinds=[regular, occurrence]`) — start fresh on occurrence; 1-hop fallback to parent if occurrence has none. Parent's pd-notes = "standing note" surfaced on every occurrence by default; occurrence's pd-notes masks.
- **Implied defaults:** pd-scheduled_at on materialized child defaults to matched rule slot (derived, not stored unless user shifts).

**7. Concurrent materialization race:** UNIQUE constraint on `(origin_id, original_slot) WHERE kind='occurrence'`. Second concurrent write sees first's row, upserts onto it. No double-materialization.

**8. Tap-matching ±10% recurrence-interval window:** when user taps parent recurring item w/ no occurrence selected, find rule outputs within ±10% of recurrence interval (24h recurrence → 2.4h window). Match closest if any in window; else target NEXT future occurrence. UX shows matched occurrence (toast/snackbar w/ date+time) so user knows which got logged. Tweakable per behavior; non-architectural.

**9. Cascade-on-delete default = delete-forward (calendar-event pattern):**
- Past materialized occurrences preserved (history, stats).
- Future materialized + virtual occurrences stop.
- Hard-delete UI prompts: "delete past too?" (Y/N), "preserve stats?" (Y/N if stats tracking enabled).
- Soft-delete default = parent archived; past untouched; future virtual occurrences stop generating.
- Type-specific overrides possible (deferred to behavior catalog walk, in open_specifics).

**10. New indexes required:** `idx_items_kind`, composite `(kind, origin_id)`, `idx_items_origin_id` (hot-read paths per session 2 grenade #5).

**Implication:** key_locks updated (is_template line replaced; 10 new lines added — see frontmatter). Notes §"Uncertainty on is_template" RESOLVED. Migration 005 reshape (pending in M1-S6.5-prep.md): drop `is_template INTEGER`, add `kind TEXT`. Migration 010 NEW (templates side table). Migration 005 also adds new indexes.

**Out of scope of this amendment** (separately tracked):
- ADR 0019 itself — source of truth.
- dec-0014 amendment for cardinality drop + payload extension + storage unification + pd-logged_at collapse — separate sibling amendment.
- dec-0013 amendment for derivations extensions (`effectiveOccurrences` child-overlay, `effectiveProperty` allowed_kinds filter, `done` predicate child-overlay) — separate sibling amendment.
- dec-0018 amendment for `target_occurrence_id` correlation reframe — small, deferred to M1-S8 dispatch when dec-0018 flips accepted.
- `data-model.md` schema delta sweep — high-impact, announce-first per workflow, pending.

## Amendment 2026-05-17 — cascade-on-delete + cascade-at-write API locks

Surfaced during M1-S6.7 execution (Tasks 11 + 12 implementing cascade semantics in `itemsDao`). The cascade-on-delete default ("delete-forward, calendar-event pattern; past occurrences preserved") was locked 2026-05-14 in the kind-enum amendment above, but the API surface — function signatures, option enums, default behavior, invalid-combo guards — was not pinned. S6.7 implementation forced the lock; recording it here so callers (UI sprint S6.10+ and any future test fixture) have a single source of truth.

**Locked change 1 — `deleteItem(id, {past, stats})` cascade-on-delete API.**

```typescript
deleteItem(id, {
  past: 'keep' | 'drop',          // default 'keep' per delete-forward lock 2026-05-14
  stats: 'preserve' | 'drop',     // default 'preserve'
  now?: string                    // ISO 8601; test-injectable; default = new Date().toISOString()
}): Promise<void>
```

- **Soft-delete = parent archived.** `items.is_archived = 1`. Never a hard DELETE.
- **Future materialized occurrences** (kind='occurrence' AND origin_id=parent AND original_slot > now) **archived unconditionally** — they should not fire any more, regardless of options.
- **Past materialized occurrences** (kind='occurrence' AND original_slot <= now) — archived only if `past='drop'`.
- **Action_logs** of past occurrences — hard-deleted only if `past='drop' AND stats='drop'`.
- **Invalid combo rejected:** `past='keep' AND stats='drop'` throws `/past=keep.*stats=preserve/` — "don't drop stats of items you kept."
- **Atomicity:** all four steps wrapped in `withTransactionAsync`.
- **Future virtual (un-materialized) occurrences** stop because the recurrence engine reads `is_archived` on the parent (no extra plumbing).

**Locked change 2 — `editAncestor(id, change, {cascade, cutoff})` cascade-at-write API.**

```typescript
editAncestor(id, {
  name?: string,
  notes?: string | null,
  behaviors?: BehaviorName[],
  behavior_config?: JSONObject
}, {
  cascade: 'forward' | 'all' | 'none',  // 'forward' default (per delete-forward lock parallel)
  cutoff?: string                        // ISO 8601; default = new Date().toISOString()
}): Promise<void>
```

- **Always update the ancestor itself** (id row). No option gates that.
- **`cascade='none'`** — skip descendants entirely.
- **`cascade='forward'`** — apply `change` to descendants whose `original_slot > cutoff` (future-only).
- **`cascade='all'`** — apply to all descendants regardless of slot (past + future).
- **Descendants identified by** `origin_id = ancestor.id AND kind = 'occurrence'`.
- **Empty `change`** — short-circuit return, no transaction opened.
- **Atomicity:** ancestor + descendant updates in one `withTransactionAsync`.

**Implication.** key_locks unchanged at the lineage-architecture layer (kind enum, lineage cols, dual-purpose semantics, cascade default direction — all already locked 2026-05-14). What this amendment locks is the **DAO API surface** for the cascade defaults. Migration impact = none (no schema change). UI consumers in S6.10+ build dialogs against this signature. The `now`/`cutoff` injection points exist for test determinism; production callers omit and accept system clock.

**Out of scope of this amendment** (separately tracked):
- Per-behavior cascade override (e.g., lists may want different cascade than recurring items) — deferred per existing `open_specifics` entry.
- UI dialog wording for the delete-prompt ("delete past too?" + "preserve stats?") — S6.10+ UI sprint.
- `data-model.md` cascade-API mention — landed in S6.7 Task 15 §"materialization handler + tap dispatcher" subsection adjacent.

## Amendment 2026-05-17 — S6.10 archiveItem cascade API

Surfaced via M1-S6.10 F1 lock per `docs/sessions/M1-S6.10-prep.md`. Implementation-time decision: the cascade-on-delete `deleteItem({past, stats})` API (locked above) handles recurrence-edit-style soft-delete cleanly, but archive ranges across more scenarios (single-item archive, list + members archive, nested-list recurse). The earlier amendment did not pin the archive surface.

**Locked change — DAO signature:**

```typescript
archiveItem(id: ID, options?: {
  also_archive?: ID[],   // additional items to set is_archived=1 in same withTransactionAsync
}): Promise<void>
```

- Bare `archiveItem(id)` = parent only. Backward-compatible w/ S4 / S6 callsites (`ListDetail.tsx`, `Dashboard.tsx`) that pass 1-arg.
- `also_archive` = flat ID list. UI carries all cascade policy (Scope-label walk via `lt-scope=internal`/`external`, recursion through nested lists, per-nested-list user re-prompt). DAO just applies the flat list atomically.
- Atomic via `withTransactionAsync` — partial archives don't survive a crash. NS-2 (no presumed cascade default) + NS-5 (policy in UI code).

**Why not the `{past, stats}` shape from `deleteItem`:** archive doesn't have a natural past/future split. A list-archive that walks internal members is a fundamentally different scenario than archiving a recurring parent's future slots. Putting all policy in the UI gathers per-case and computes one flat list per call.

**UX spec carry-over to S7 (cascade-on-archive UI prompt):** on archive click → prompt "yes/no" → if yes: walk Scope labels (internal members → include; external → skip); per-nested-list member → re-prompt user ("this is also a list — archive its members too?"); recurse. UI computes flat ID list, passes to single `archiveItem` call. Anchor: carry-over items 8-1 / 8-2 in `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md`.

**Out of scope of this amendment** (separately tracked):
- The UI prompt dialog itself — S7+ UX sprint.
- Per-list-behavior archive-policy override (some lists may want bulk-archive default) — deferred to dogfood.

## Notes

### Uncertainty on `is_template` — RESOLVED 2026-05-14 (Path B+C hybrid)

**Status:** RESOLVED 2026-05-14 in side-quest conversation `occurrence-as-item-reframe` session 3 — see Amendment 2026-05-14 below.

**Outcome:** `is_template` column DROPPED entirely. `items.kind` enum value list does NOT include `template` (Path A foreclosed). Template intent migrates to thin side table `templates(item_id PK, promoted_at, promoted_by, clone_count, last_cloned_at)` — Path B (drop the flag) + Path C (side table for explicit promotion intent) hybrid. Promotion = explicit user action at M1 (auto-promote-on-Nth-clone deferred to dogfood, listed in open_specifics).

**Why Path B+C over derive-from-children:** "has children referencing me as origin" derivation would force every materialized occurrence-child to count as a "clone," promoting every recurring item to template by accident on first tap. Side table separates *user intent to promote* from *system-set occurrence machinery* — kind disambiguates at query, side table membership disambiguates at intent.

~~The column is in the migration sketch but its load-bearingness is unclear. Two readings:~~

- ~~**Treat as a soft promotion flag** (currently drafted). User explicitly marks an item "this is a template" → `is_template = true` → it hides from normal item lists and surfaces in template-picker UI. The flag is intent, set by the user, not derived.~~
- ~~**Derive from "has children referencing me as origin"** — i.e. an item is a template iff `EXISTS (SELECT 1 FROM items WHERE origin_id = X AND id != X)`. No column needed; "promote to template" becomes "first clone of this item" implicitly, or a UX-level decision with no schema cost.~~

~~Pre-fork conversation leaned drafted shape (explicit flag) on the read that "user wants to declare a list reusable before cloning it" (story 9 phrasing). But the same UX can be served by always allowing clone, and "template-ness" being a label or display rule, not a schema bit.~~

~~**Verdict:** ship the column in migration 005 (cheap to add, costly to add later if needed), but flag the question. If dogfooding shows users never mark templates explicitly and the picker UI is fine with "items that have been cloned," drop the column in a later migration. Revisit at end of M1-S6.5 or first week of M2 dogfooding, whichever surfaces first.~~

### Pointers

- T2 lock conversation: `docs/sessions/conversation-friday-logoff-deepdive/running.md` §"T2 lock — Templates / cloning / recurrence."
- Migration: `docs/sessions/M1-S6.5-prep.md` migration 005 row.
- Data-model rendering: `docs/data-model.md` items table notes (already current — schema-dbml-adoption sweep landed these columns).
- Related: dec-0014 (item property storage) for the property-fallback read pattern and `lifecycle:cloned` event shape per write-path invariant.
- Story sources: `docs/user-stories/009-friday-logoff-ad-hoc-weekend-work-goals.md` (US-009); CSV 5.2 (templates / soft templates); CSV 2.5 (items as templates); CSV 2.6 (promote item to regular).
