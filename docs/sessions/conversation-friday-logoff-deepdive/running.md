# Conversation: friday-logoff-deepdive

Started: 2026-05-07
Last resumed: 2026-05-07
Parent: docs/sessions/conversation-type-behavior-from-stories/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Purpose.** Side-quest fork from `conversation-type-behavior-from-stories/running.md` (4-category walk-through of all 26 user-stories). Story 9 ("Friday logoff: ad-hoc weekend work goals") surfaced more depth than fits in a 1-turn walk row — fork into its own thread for full mapping.

**Inherited context (parent thread).** Parent walk maps each story to four output categories:

1. **Type** — user-facing creation entry (lands in `ui-map.md` or new `docs/design/item-types.md`).
2. **Behaviors** — backend behavior anchors needed (`loggable`, `scheduled`, `completable`, `list`, `alertable`, `countable`, + `date-bounded` / `count-bounded` from Cluster A).
3. **Properties** — config keys on each behavior (lands in `behavior_types` seed migration + JSON Schema entries, S6.5 code phase).
4. **Derivations** — computed values (lands in `docs/decisions/0013-derivations-registry.md` + `src/derivations/` scaffold, S6.5 code phase).

Walk format (locked w/ user 2026-05-07): story description + user needs (value-add level, not every UI action) + 4-category mapping + S6.5 work item.

Walk scope = **identification only** (types / behaviors / properties / derivations). Implementation, sequencing, and importance are **out of scope** here — those route to brainstorm-explore / S6.5-prep / decision ADRs after the walk.

Authoritative inputs (read first on resume):
- `docs/user-stories.md` "Friday logoff: ad-hoc weekend work goals" (story 9, ~lines 319-360).
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` story 9 row + cross-cutting "Two propagation modes" table (story 9 implicit-inheritance vs story 24 display-only-hint).
- `docs/sessions/conversation-type-behavior-from-stories/running.md` matrix row (story 9, in `## Drafts`).
- `CLAUDE.md` Critical Rules 2 (lists are items) + 4 (event-sourced state) + 10 (JSON-first storage).
- `docs/NORTHSTAR.md` (NS-1 reusable, NS-2 earn complexity, NS-4 state from events).

**Story 9 surface (raw — to refine).** User wants:
- brain-dump short list fast (capture speed)
- one deadline applies to whole group
- per-item priority
- nest a recurring sub-task inside same group
- list ages out automatically Mon 8AM
- list shape is reusable next Friday
- look back later: completion-rate-by-priority across past weekend lists

**Open clusters surfaced in parent walk (to explore here):**

1. **Deadline propagation mode.** Story 9 = implicit inheritance (list deadline propagates as soft member-deadline). Story 24 = display-only hint (children carry no deadline). Differentiator candidate: `list.reusable_template` flag, OR explicit `deadline_propagation` config key. Open: which axis differentiates, and what's the UX surface for the inheritance?
2. **Template vs instance.** "List as a template, reusable next Friday" — is the same list re-armed (lifecycle: aged-out → new instance), or is the template a separate primitive that spawns instances? Affects schema (`list.reusable_template` flag vs new `list_templates` entity vs clone-on-age-out lifecycle).
3. **Recurring sub-task lifecycle.** Story phrasing implies the recurring habit may survive the parent list's age-out ("survives independently or follows parent — TBD"). Open: nested item lifecycle on parent age-out — orphan / survive / cascade.
4. **Aged-out analytics.** "Members of aged-out lists, group by Priority" = cross-entity derivation. Where does this surface live? Story 9 says "TBD location." Out of scope for type/behavior walk but flag for backlog.

**Locked from parent walk (carry forward):**
- `list` + `scheduled` + `completable` + `loggable` composition. No new behavior.
- Auto-archive on age-out = cross-cutting lifecycle rule (also stories 20, 21, 22, 24).
- Priority label per item per dec-0001 / dec-0002.

**Where to start (resume entry).**
1. Re-read story 9 + paired-synthesis row.
2. Walk the 4 open clusters above. Each cluster: identify what new types / behaviors / properties / derivations it surfaces (or confirms absence).
3. Emit findings in target format (story description + user needs + 4-category mapping + S6.5 work item) — same shape as parent walk, with open-cluster expansions inline.
4. After deepdive: route findings into parent's running doc story-9 row + paired-synthesis cross-cutting (if propagation modes lock), and any new ADRs / brainstorm-queue / backlog entries.
5. Wrap as temp handoff. Parent walk resumes at story 10 once this lands.

---

## Parked

_(none)_

---

## Drafts

### Starting walk row (parent thread output, 2026-05-07)

This is the row I emitted in the parent walk just before forking. It's a baseline mapping — the deepdive should expand each open cluster into more detail, not redo this from scratch.

**9. Friday logoff (weekend goals)** — short-deadline grouped task list w/ priority + recurring sub-task; ages out Monday 8AM; reusable template.

**User needs:**
- brain-dump a short list fast
- one deadline applies to the whole group
- per-item priority for at-a-glance triage
- nest a recurring sub-task inside the same group
- the list disappears on its own once stale, no manual archive
- reuse the same list shape next Friday
- look back later: did I finish, and how does priority correlate?

- **Type:** List preset (group); To-Do preset (per-item, completable); Habit preset (recurring sub-task).
- **Behaviors:** `list` (group) + `scheduled` (deadline on list) + `completable` (per-item) + `loggable` (recurring sub-task). Priority label on items.
- **Properties:** `list.deadline` (Mon 8AM); `list.reusable_template` flag (lean from paired-synthesis); recurring sub-task `scheduled.recurrence` (weekdays).
- **Derivations:** `done` (per item from `action_logs` per dec-0013); `list_aged_out` (deadline + now()); visibility filter (auto-hide aged-out list); cross-entity analytics: completion-rate-by-priority over members of aged-out lists. **Implicit deadline inheritance** mode (story 9 = list deadline propagates as soft member-deadline) — distinct from story 24 display-only-hint mode.
- **S6.5:** (a) `list.deadline` + `list.reusable_template` + `deadline_propagation` mode in `behavior_config.list` spec. (b) Register derivations `list_aged_out`, `soft_due_hint` (story 9 = inherit, story 24 = display-only) in decision 0013. (c) Auto-archive on age-out → cross-cutting lifecycle rule (also stories 20, 21, 22, 24).

---

### Helpful context (not in row above)

**Walk format spec (locked w/ user 2026-05-07, parent thread):**

```
**N. Story name** — one-line story description (what + key paths).

**User needs:**
- value-add bullets (not every UI action; what user feels they need)

- **Type:** ...
- **Behaviors:** ...
- **Properties:** ...
- **Derivations:** ...
- **S6.5:** specific work item(s) for prep doc / decision 0013 / migration / derivation lib.
```

Properties = items mentioned in story / paths explicitly, not implied.
Implementation / sequencing / importance = out of scope. Route to brainstorm-explore / S6.5-prep / ADRs.

**Cross-cutting "Two propagation modes" table (from paired-synthesis):**

| Story | Mode | Behavior |
|---|---|---|
| 9 (Friday logoff list) | **Implicit inheritance** — list deadline applies to members | `list.deadline` propagates as soft member-deadline |
| 24 (project) | **Display-only hint** — list deadline shown but children carry no deadline | `list.deadline` rendered in header only |

Both modes must be specifiable. Lean: differentiator = `list.reusable_template` flag (story 9 = yes, story 24 = no) OR explicit `deadline_propagation` config.

**Story-9 paired-synthesis row (verbatim):**

> - **Convergent:** `list + scheduled + completable + loggable` composition; 4 open clusters: (a) deadline propagation, (b) template-vs-instance, (c) recurring sub-task survival, (d) analytics surface.
> - **My-only:** Left all 4 clusters open without leans.
> - **His-only:** Leans `list.reusable_template` config flag (no new behavior). Explicit that the implicit-vs-explicit deadline-inheritance is the load-bearing UX call.
> - **Lean / synthesis:** Adopt `list.reusable_template` flag (no new behavior). Deadline-on-list = implicit propagation per story phrasing — needs alignment w/ story 24 `soft_due_hint` (display-not-inheritance).

**Tightly-coupled brainstorm-queue entries** (read before exploring):
- "List behavior — full management surface" (just pinned 2026-05-07) — full list-surface brainstorm; clusters (1) + (3) here intersect cascade-archive + member-lifecycle.
- "Calendar clutter — diverge from iCal-style infinite recurrence" — touches recurring-sub-task render shape.
- "Status rollup for nested items" — touches cluster (3) recurring-sub-task survival.

**Critical rules in tension here:**
- NS-1 (reusable) — push: `list.reusable_template` is a flag, not a new entity. List_templates table = NS-1 violation candidate.
- NS-2 (earn complexity) — template-vs-instance is a real data-model fork; only earn the split if dogfood demands.
- NS-4 (state from events) — list age-out = derived from deadline + now(), NOT a stored `is_aged_out` field.
- Critical Rule 2 — lists are items, no separate table. Templates ditto.

---

### T1 lock — Item granularity (2026-05-07) — **SUPERSEDED 2026-05-08**

> **Status: superseded.** This lock framed `checklist` as a standalone behavior. User pushback on 2026-05-08 (during Snowflake smoke-test brainstorm) reframed: checklist is too thin to earn its own behavior — it's a *property* attachable to any item. Resolution recorded in dec-0014 Notes (system-defined `property_def(name="checklist", type="json_array")`). Original T1 text preserved below for context.

**Decision:** Two distinct primitives, no overlap.

- **Path 1 (formal list, full child items)** stays available. User chooses when they want tracked sub-items w/ stats, labels, history. Already supported by `list` + child items.
- **`checklist` = standalone behavior, attachable to most items.** Functions like a Google Keep note: ad-hoc tracking, informal, no per-bullet stats. User clicks "add checklist" → card appears on item. Can add/nest/check/reorder bullets inside the card.

**Storage shape:**
- `behaviors[]` includes `checklist` when card present.
- `behavior_config.checklist` = spec (this item has a checklist) + optional denorm cache for fast read.
- Bullets carry stable UUIDs, persist forever.
- Nesting = recursive JSON `items: [{id, text, done, children: [...]}]`.

**State persistence: SCD-style, not full event log per click.**
- Each save = one `action_log` entry, payload = full card snapshot (Type-2 SCD: append, never overwrite, version-stamped).
- Save trigger = autosave-on-close (Google Keep style) w/ payload-dedup (skip event if no change vs prior).
- Replay: read latest save event = current state. Reproducible, append-only, Critical Rule 4 preserved.

**Naming:** "checklist" = the behavior + the user-facing card. "List" = formal container w/ child items. Two distinct words, two distinct shapes — matches CSV 5.1 instinct.

**Deferred (flagged, not designed):**
- Multiple checklists per item (v1 = single).
- Promote bullet → real item (CSV 2.6, T7-adjacent).
- Stats on checklists (free via replay if ever wanted).

### T1 supersede — Checklist as property (2026-05-08)

**Reframe:** checklist is not a behavior. Behaviors own action mechanics (loggable, scheduled, completable, list, alertable). Checklist is content — same shape category as `notes` — and attaching it doesn't change how the item *acts*. Too thin to earn `behavior_types` row + `required_properties` machinery.

**New shape (per dec-0014):**
- `property_defs` row: `name="checklist", type="json_array", validation={shape:[{id, text, checked, sort_order, parent_id}]}`.
- `item_properties` row per item that has a checklist: `value_json = [{id, text, checked, sort_order, parent_id}, ...]`.
- Bullets stay as array entries inside the property value, not their own items rows (NS-2).
- Bullet IDs stable across reorders/edits — events reference them.
- Per-bullet check/uncheck/add/edit/reorder = `field_set` event w/ `payload.bullet_id`. Per write-path invariant (dec-0014): every change writes an event; cache rebuilds from log.
- `behaviors[]` does NOT include `checklist`. Checklist presence = `item_properties` row exists for that item w/ checklist property_def.

**SCD-style snapshot persistence dropped.** The original T1 design used "save = one full-snapshot event." Reframe uses fine-grained `field_set` events per bullet change. Reasons: matches the universal write-path invariant from dec-0014; replay produces exact bullet-level history (which-bullet-was-checked-when), not just card-level snapshots; consistent w/ `field_set` vocab used everywhere else.

**Multiple checklists per item:** still v1=single. Solvable later by allowing >1 `item_properties` row per (item, property_def) — minor schema relax.

---

### T2 lock — Templates / cloning / recurrence (2026-05-07)

**Decision:** Recurring lists, templates, and cloning collapse to one mechanism: pointer-based lineage with property fallback to origin. UI hides the joining; user feels "one list / template."

**New fields on `items`:**
- `cloned_from_id` (FK, nullable) — immediate source clone.
- `origin_id` (FK, nullable) — root of lineage chain. **Carry-forward at clone time** (`origin_id = source.origin_id ?? source.id`), no walk needed at read time.
- `is_template` (bool, default false) — soft-vs-promoted, optional UX surface.

**No new behaviors.** No new `action_log` event types — clone creation = standard `event:created`.

**Read semantics:**
- Property reads on clone fall back through `origin_id` (1 hop) when local field is null.
- Edits write to clone's row, masking origin going forward.

**Two modes via the same fields:**
- **Use template** — at clone, copy nothing. All clone fields null → pure inheritance, origin edits propagate.
- **Duplicate** — at clone, copy origin's properties to clone's row. Independent, no propagation.
- User chooses at action time (CSV 5.2 prompt). Architecture supports both via field population.

**Lazy materialization:**
- Future cycles of recurring items = ghost (no row). UI renders from template + recurrence rule.
- Materialize on first user action (add member, edit, etc.).
- Past cycles user touched = real rows.
- Smooth gradient: ghost → empty materialized (all-null inherit) → overrides set → full duplicate.

**Recurrence behavior (Q1 lock = a, behavior-driven):**
- `list + scheduled.recurrence` → clone-per-cycle (heavy container).
- `scheduled.recurrence` alone (no list) → log-per-occurrence (lightweight).
- Distinguisher = behaviors[], no explicit `recurrence_mode` flag.

**Tree depth:** no cap. UX guides users away from over-nesting via rendering.

**Lineage depth:** no cap (user never sees chain; aggregate stats use `WHERE origin_id = X` single index scan).

**Aggregate stats query shape:** `WHERE id = X OR origin_id = X`. No recursive CTE needed (origin pointer is direct).

---

### CSV → architecture mapping (gap analysis result, 2026-05-07)

All 22 CSV rows map cleanly. No new behaviors beyond `checklist` (T1) needed. Lineage fields (T2) handle templates + cloning.

| CSV | Need | Maps to | Notes |
|---|---|---|---|
| 1.1 | recurring deadline Mon 8AM | `scheduled.recurrence` + `scheduled.deadline` | ✓ existing |
| 1.1.1 | move date for holidays | `scheduled` per-instance override (story 19) | ✓ existing |
| 1.1.2 | ad-hoc additive occurrences | **clone w/ custom deadline** | T2 machinery; "rdates" rejected |
| 1.2 | start date default + provenance | action_log payload `{source: default \| user-explicit}` | ✓ NS-4, no new field |
| 1.3 | tag = work | labels system | ✓ existing |
| 1.4 | detailed tracking flag | `items.tracking_depth` (basic / detailed), item-level | locked existence; final home deferred (not a blocker) |
| 1.5 | items internal to list | `list.child_visibility=internal` + cascade to children w/ override | hardcoded cascade for v1, generalize later |
| 2.1 | quick add | UX, no architecture | ✓ |
| 2.2 | priority default medium | labels (Priority axis dec-0001) | ✓ existing |
| 2.2.1 | track if priority explicitly assigned | action_log source field (same as 1.2) | ✓ |
| 2.2.2 | allow unassigned | labels system | ✓ existing |
| 2.3 | items optionally recurring | `scheduled.recurrence` on child | ✓ existing |
| 2.4 | size/effort at iteration level | `loggable.log_fields[]` (effort = scale field) | ✓ story-10 Cluster D |
| 2.5 | items as templates | `is_template` + lineage (T2) | ✓ |
| 2.6 | promote item to regular | operation using lineage fields, no new schema | ✓ |
| 3.1 | "didn't finish / abandoned" | status label axis values; cycle-window derivation handles "didn't do in window" | ✓ no new event_type, no new behavior |
| 3.2–3.5 | analytics queries | derivations layer | ✓ free via action_logs + cycle windows |
| 4.1 | suggestions / data-quality nudges | meta UX, defer | not architecture |
| 5.1 | checklist as property | system `property_def` (T1 supersede 2026-05-08, dec-0014) | ✓ |
| 5.2 | templates / soft templates | `is_template` + lineage (T2) | ✓ |
| 5.3 | tracking complexity | templates + lineage handle | ✓ |

---

### Net session deltas (for handoff to S6.5-prep registry update)

**Behaviors changed:**
- **Resurrect `checklist`** as standalone behavior (T1). **Conflicts w/ S6.5-prep "Kill checklist" decision — needs reconcile in S6.5-prep update.** Lean: T1 supersedes — Google Keep card is real, distinct from `list`.

**Item-level fields added:**
- `cloned_from_id` (FK, nullable).
- `origin_id` (FK, nullable, carry-forward).
- `is_template` (bool, default false).
- `tracking_depth` (basic / detailed) — locked existence, home tentative.

**Action_log payload addition:**
- `source: default | user-explicit` field on field-set events (provenance for default-vs-explicit derivations).

**Behavior config additions:**
- `list.child_visibility` (internal / external) + cascade-to-children semantic.
- `scheduled.deadline` confirmed (existing).
- Per-instance overrides on `scheduled.recurrence` (story 19, confirmed).

**Read-path additions:**
- Property fallback through `origin_id` chain (1 hop).
- Cycle window derivation from `scheduled.recurrence` + cycle bounds (registers in decision 0013).
- Aggregate-by-origin queries (`WHERE origin_id = X`).

**Open tensions remaining (T3–T8, not walked this session):**
- T3. Per-occurrence data home (effort, abandoned-reason — partially addressed via log_fields + action_log source).
- T4. "Internal to list" — partially addressed via 1.5 cascade lock; full T4 walk still useful.
- T5. Aging-out semantics — partially resolved (derivation, not stored state); full T5 still useful.
- T6. Nested-item lifecycle on parent age-out — touched via "independent lifecycle if child has own scheduled," needs full walk.
- T7. Cross-clone aggregate stats — closed (origin_id query). T7 = done.
- T8. Parent-vs-child rollup tracking — partially addressed via cycle membership + tracking_depth; full T8 still useful.

---

## Held

_(none)_
