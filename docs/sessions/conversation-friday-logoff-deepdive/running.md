# Conversation: friday-logoff-deepdive

Started: 2026-05-07
Last resumed: 2026-05-11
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

**All tensions closed 2026-05-11.**
- ~~T3. Per-occurrence data home~~ — **CLOSED.** Confirmation pass against dec-0014 B′ + `cardinality=per_event`. 5 open Qs left as backlog items.
- ~~T4. "Internal to list"~~ — **CLOSED (loose direction).** 6 verdicts. Per-member visibility = label, not property. New label_axis "Scope" w/ `internal`/`external` values. Internal members are FULL items w/ full events.
- ~~T5. Aging-out semantics~~ — **CLOSED (loose direction).** 4 verdicts. NO schema delta. dec-0013 seed `agedOut` splits into `windowClosed` + `targetReached`.
- ~~T6. Nested-item lifecycle on parent age-out~~ — **CLOSED 2026-05-11 (loose direction).** 4 verdicts locked. Reads = direct parent only. Cascade-at-write keeps descendants consistent w/ ancestor edits. T8 #4 refined ("within bounds" via write-time propagation, not generator-time intersect).
- T7. Cross-clone aggregate stats — closed (origin_id query).
- ~~T8. Parent-vs-child rollup tracking~~ — **CLOSED w/ caveats.** 4 verdicts. T6 bounds-enforcement now resolved by T6 walk.

---

### T3 walk — Per-occurrence data home (2026-05-11) — **CLOSED**

**Status:** Resolved by dec-0014 B′ + `cardinality=per_event` (locked 2026-05-09, post-SQLite-smoke-test). All per-occurrence values write as `field_set` events into `action_logs` typed value cols, sharing one `occurrence_id` per user "I did this" action (always paired w/ a `pd-tap` row). Per_event values do NOT cache in `item_properties` — event log IS read path.

**T3 surface mapped:** effort (CSV 2.4), abandoned-reason free-text, provenance (default vs user-explicit), custom fields, plus story-10 migraine cluster (severity, aura, dose, mood, duration, note).

**4-category mapping (parent-thread walk format):**

- **Type:** N/A. T3 isn't a creation surface — affects how `loggable` items behave during capture.
- **Behaviors:** confirms `loggable` w/ per_event property associations. **No new behavior.** Behavior declares which property_defs surface at capture via `behavior_types.optional_properties` (dec-0014 B′ shape, names-not-IDs). Example: `loggable.required_properties=["tap"]`; `loggable.optional_properties=["effort","abandoned_reason","note"]`. Story-10 migraine adds `["severity","mood","aura","dose","duration_min"]` to its hand-configured tracker.
- **Properties:** confirms `property_defs(cardinality=per_event)` is correct home. Cluster D primitive type set (locked story-10 synthesis): **scale, number, tag-list (json_array), text** + `pd-tap` (number, always-written). Pds to seed in migration 008 for common open fields: `pd-effort` (number 1-5), `pd-abandoned_reason` (text), `pd-note` (text), `pd-severity` (scale), `pd-mood` (scale), `pd-aura` (json_array per migraine S5 convention), `pd-dose` (number), `pd-duration_min` (number). Provenance: `action_logs.source ∈ {default, user-explicit}` — no per_event property_def needed.
- **Derivations:** new derivations consuming per_event values are query-direct from `action_logs` (no `item_properties` chain). Examples: `avgSeverity(item, window)`, `dayCountByMoodValue(item, window)`. Not yet in dec-0013 seed — defer to module-specific work (Migraine module M1-S6.5) or post-M1. `effectiveProperty` chain only covers `per_item` inheritance.
- **S6.5:** (a) seed `pd-effort`, `pd-abandoned_reason`, `pd-note` in migration 008 (partially queued per S6.5-prep "New schema work" #008). (b) Lock Cluster D field types (scale / number / tag-list / text) into `property_defs.type` enum values + JSON Schema validation. (c) Confirm `loggable.optional_properties` array shape in behavior_types reshape (migration 006). (d) `pd-tap` write-path canary already in S6.5-prep DAO rewires — confirm coverage.

**5 open Qs left as backlog inside this draft** (resolve later, don't route out yet):

1. **Pre-tap vs post-tap capture UX.** Does user enter property values BEFORE tap (form), AFTER (inline), or both? Not schema — design call. Route candidate: `/pm-brainstorm-add`.
2. **Existing `action_logs.payload.note` vs promoting to `pd-note`.** Pre-dec-0014 schema had free-text `note` on payload. Post-dec-0014 uniformity says promote to `pd-note` (per_event, text). Lean: promote — keeps `payload` for non-property metadata only (source, behavior, mode). Route candidate: light decision in M1-S6.5-prep "Open at sprint dispatch."
3. **Per_event derivations registry promotion threshold.** When does a per_event derivation earn its own dec-0013 seed entry vs ad-hoc query? Lean: 2+ reuse sites OR named in a module spec. Route candidate: append to dec-0013 §"Open sub-questions" alongside existing "exact threshold for promotion" item.
4. **Custom fields UX surface (B′ unlocks).** dec-0014 B′ enables user-defined property_defs; M1 doesn't surface UI. Defer to post-dogfood. Route candidate: already implicit in S6.5-prep "Open at sprint dispatch" item ("UI rewires for custom-fields surface").
5. **Per-occurrence editing surface (story-16 backfill interaction).** Story 16 adds `event_at` + `is_backfilled` to action_logs. Does edit-past-log UI allow editing per_event property values, or only tap timestamp + the backfill dimension? Touches T3 + story 16 + write-path invariant. Route candidate: flag in synthesis-paired §"Open questions still genuinely TBD" alongside story-16 row.

**Net schema/code delta from T3 walk:** none beyond what dec-0014 + S6.5-prep already locked. Confirmation-pass only.

---

### T8 walk — Parent-vs-child rollup tracking (2026-05-11) — **CLOSED w/ caveats**

**Source surface:** story 9 "look back later: completion-rate-by-priority across past weekend lists." Partially carried by cycle membership + `tracking_depth` (dec-0016); rollup semantics now locked.

**4 verdicts (user-direction, 2026-05-11):**

1. **"Complete at list level" has TWO surfaces — register both as separate derivations.**
   - **Completion STATE** = (a) user marked the list complete explicitly, OR (b) every member marked complete by deadline using `event_at` (backfill counts — Mon 6pm log w/ event_at=Sunday satisfies a Sunday deadline).
   - **Completion RATE** = `members_completed_by_deadline / total_members`. Per cycle window. Example math: Week 1 = 8/10 = 80%; Week 2 = 12/14 = ~86%.
   - **New derivations to add to dec-0013 seed at next reconcile pass:** `listCompletionState(list_id)` and `listCompletionRate(list_id, cycle_window)`. Both use `event_at` (not `created_at`) for deadline comparison.

2. **Rollup state lives as saved SQL views, not eager-cached columns.**
   - Saved metrics / views w/ filter-passing-as-WHERE-clauses (parameterized by template_id, window, label axis). Aligns w/ dec-0013 Option A start + sqlite-smoke views layer.
   - **For now =** Option A explicit. Promotion to Option D (eager column cache on list-clone rows) deferred until measured pressure.
   - **New parameterized view to add to dec-0013 seed at next reconcile:** `v_list_completion_by_label(template_id, label_axis, window)` — example query "completion rate by priority across all Friday-logoff cycles" composed from this.

3. **`tracking_depth` semantics locked as FORM-RICHNESS / presentation control.**
   - Same data stored underneath (dec-0014 write-path invariant unchanged — every state change writes an event, no exceptions).
   - basic = log tap writes `pd-tap` event only.
   - detailed = log tap surfaces behavior's `optional_properties` capture form (effort, severity, mood, abandoned_reason, etc.); user fills or skips. Property events ride alongside the tap, shared `occurrence_id`.
   - Column ships in migration 005 (per dec-0016) w/ INTEGER values 1=basic, 2=detailed. Other values reserved.
   - **Data-storage optimization deferred:** long-term, basic-tracked items could theoretically prune property-row capture entirely (since none are filled), but user lean = "doubt it becomes useful." Park as future build-when, not active.

4. **Nested recurring item must operate WITHIN BOUNDS of parent cycle.**
   - Not "must share parent schedule" exactly — child can have its own `scheduled.recurrence` (e.g., daily-weekday inside a Friday-Sun parent cycle), but it only fires while parent cycle is active. After parent age-out, child doesn't run independently until next parent cycle materializes.
   - **Overturns prior T6 lean** ("independent lifecycle if child has own scheduled"). T8 verdict locked direction; T6 walk still needed for bounds-enforcement mechanics (user flagged: "trickier logic"). Possible alternate framing: instead of true parent-child relationship, leverage a related-flag / property; not consequential short-term.
   - For T8 rollup: this means list-completion-rate at parent level only counts direct list-members. Nested recurring child's own occurrences don't enter the list's rollup; they're tracked in the child's own stream (and bounded by parent cycle window for visibility purposes).

**Caveats / follow-ups (deferred):**

- **T6 bounds-enforcement logic.** How exactly is "within parent cycle bounds" enforced? Child has own `scheduled.recurrence` rule — at occurrence-generation time, do we intersect child's rule w/ parent's cycle window, or filter generated occurrences post-hoc? Tricky. Defer to T6 walk.
- **T4 interaction w/ `tracking_depth`.** "List-only items that don't exist independent of list" — was raised by user as a possible secondary meaning of tracking_depth=basic. T8 locked tracking_depth as form-richness only (not sub-record handling). T4 walk needs to revisit whether internal-only members are full items (current dec-0016 stance: yes, w/ `list.child_visibility=internal`) or sub-records (alternative).
- **Routing for new derivations + view.** Three additions noted for next dec-0013 reconcile pass: `listCompletionState`, `listCompletionRate`, `v_list_completion_by_label`. Not appended now — will route in batch after T4/T5/T6 walks land, to avoid multiple back-to-back ADR edits.

**Net schema delta from T8 walk:** none beyond dec-0016 (`tracking_depth` column already locked). New derivations queued for dec-0013 seed (deferred batch update). One T6 pivot direction-locked.

---

### T5 walk — Aging-out semantics (2026-05-11) — **CLOSED (loose direction)**

**Source:** story 9 list age-out Mon 8AM + stories 20-22, 24 (date-bounded, count-bounded, project). Already-resolved baseline: `agedOut` derivation in dec-0013 seed (parameterized per-cycle, NS-4 derived not stored), visibility filter auto-hides aged-out items, aged-out items persist in DB.

**4 verdicts (user-direction, all loose-locked 2026-05-11):**

1. **Split `agedOut` into two distinct derivations.** Replaces single combined entry in dec-0013 seed.
   - `windowClosed(item)` = `scheduled.deadline` or `end_date` passed AND not archived AND not complete. Captures stories 9, 20, 24 (failure-mode age-out: "ran out of time"). Neutral / negative semantic.
   - `targetReached(item)` = `count_target` reached. Captures stories 21, 22 (success-mode age-out: "you hit the goal"). Positive semantic.
   - Reasoning: "ran out of weekend" and "hit 100 pushups" are different emotional states — same dashboard-hide behavior but UI may treat them differently (celebrate target-reached vs neutral on window-closed).

2. **Aged-out vs Archived = same hide mechanic, separate reasons tracked (b-prime).** Three mutually-exclusive end-of-window states:
   - **Complete** — task done. Success path.
   - **Archived** — user opted out before deadline (event-recorded `lifecycle:status_change`).
   - **Aged-out** — `windowClosed=true` AND not complete AND not archived (i.e. user was still engaged, didn't finish in time).
   - Dashboard filter combines: `WHERE NOT (archived OR complete OR windowClosed)`. The `windowClosed` derivation itself gates on "not archived AND not complete," so analytics for "members of aged-out lists" cleanly exclude voluntary opt-outs. Critical for completion-rate-by-priority analytics from story 9.

3. **Editing after age-out = event-at-determines-cycle (b).** Backfill always credits the cycle window that contains `event_at` (story 16 backfill field), even if that cycle is closed. Cycle stats refresh retroactively. "I forgot to mark these last weekend, doing it now" works naturally.
   - Deadline edits = normal property edits on `scheduled.deadline`. Trigger `field_set` event per dec-0014 write-path invariant (audit trail is free — no separate "deadline changed" event needed). `windowClosed` derivation recomputes from new deadline.
   - Backfilling w/ `event_at` outside any cycle window: lands in current cycle or unassigned (TBD, not a T5 blocker).

4. **No "dead window" — view-dependent rendering.** Aged-out is per-cycle, NOT per-item/template.
   - Template (origin item) never ages out — it has no cycle-instance window.
   - Each cycle-clone has its own window. `windowClosed(cycle_id)` only fires on the specific cycle.
   - View matrix:
     - **Calendar view:** renders each cycle on date spine, scheduled start → end. Past cycles = past entries. Future cycles = ghost previews (per dec-0016 lazy materialization) until materialized.
     - **To-do list sorted by date:** recurring item appears at next cycle's start-date as upcoming entry.
     - **Drill into item:** can cycle between weeks/cycles for per-cycle detail.
     - **Dashboard "active now":** shows the cycle currently inside its window. Between cycles = nothing visible on this surface (correct behavior — nothing's active).

**Net schema delta from T5 walk:** none. All derivation/UX calls.

**Queued for next dec-0013 reconcile pass** (deferred batch w/ T8 additions):
- Replace single `agedOut` seed entry w/ `windowClosed(item)` + `targetReached(item)`.
- `windowClosed` derivation must gate on `NOT archived AND NOT complete` for clean analytics.
- Note: `agedOut` SQL view (`v_aged_out`) in S6.5-prep should split into `v_window_closed` + `v_target_reached` to match — flag at S6.5 dispatch.

---

### T4 walk — Internal to list (2026-05-11) — **CLOSED (loose direction)**

**Source:** CSV 1.5 "items internal to list." Pre-walk lock: `behavior_config.list.child_visibility = internal | external` w/ hardcoded cascade to children (v1).

**T8 carry-in:** raised "list-only items that don't exist independent of list = 0 historical events" as possible secondary meaning of tracking_depth=basic. **Rejected by this walk:** internal members are FULL items w/ full write-path-invariant events per dec-0014. They're just visibility-scoped. tracking_depth stays as form-richness control only (per T8 verdict #3).

**Distinction reaffirmed (carry-forward from T1 supersede / dec-0014):**

| | What it is | State / lifecycle |
|---|---|---|
| **Bullets** (`pd-checklist`) | Text entries in property `value_json` array. NOT items. | No own row, no own labels, no own events beyond `field_set` on the bullet. Use case: weekend "things to remember" — pack lunch, charge phone. |
| **Internal list members** | Full `items` rows. Full lifecycle. Visibility-scoped to parent list via label. | Full write-path-invariant events. Can have labels, scheduled, log fields. Use case: weekend goals "mow lawn," "call mom" — real tracked items, but only relevant in this list. |

**6 verdicts (user-direction, all loose-locked 2026-05-11):**

1. **Hide affordance.** Internal members hidden from dashboard / global search / date-spine / sorted views. Visible only when user clicks into the parent list. List-detail likely offers "show child items" / "show more detail" expandable toggle. Not consequential.

2. **Per-member visibility = label, not per-member property (architectural pivot).** Reasoning (user direction): prioritize labeling system for enum properties (NS-1 reuse); views likely already optimized to filter on labels (label_assignments indexed on item_id) faster than scanning across multiple tables. New label_axis "Scope" (placeholder name — fine for now) w/ values `internal` / `external` (placeholder; v1 adequate). Per-member assignment via `label_assignments` rows.

3. **`child_visibility` config stays — it's the cascade-default driver.** `behavior_config.list.child_visibility = internal | external` on the LIST item. App reads this at member-add time to apply the default Scope label to new members. Two layers, not in conflict: `child_visibility` = config the app reads to set/update labels; labels = what views read to filter. Decoupled.

4. **View filter path = labels.** Dashboard / search / date-spine / sorted views all filter via `label_assignments` join on the Scope axis. Filter shape: `WHERE NOT EXISTS (label_assignments WHERE axis='scope' AND value='internal')` (or equivalent — exact SQL TBD at S6.5 dispatch). No new derivation entry in dec-0013 seed — plain label join.

5. **Promotion internal → external = label edit.** No new operation. User flips the Scope label on the member item. Same affordance as any label edit. Connects to backlog "Promote checklist bullet to real item" only in spirit — different mechanic (bullets are property values, not items).

6. **Archive cascade = prompt-then-cascade.** Parent list archive → internal members also archive, with user-confirmation dialog ("3 internal items will also archive. Continue?"). User can decline / override per-member. Use case (user-given): list of 3 where only 1 is the primary tracker — user archives list, internal helpers cascade. External members do NOT cascade (they have their own life on the dashboard).

**Net schema deltas from T4 walk:**

- **NEW label_axis seed:** "Scope" with values `internal` / `external` (names placeholder, fine for v1). Lands in next label_types seed migration. Configured per dec-0001 / dec-0002 labels architecture.
- `behavior_config.list.child_visibility` stays unchanged (per CSV 1.5 / dec-0016 lock). No rename.
- No new derivations (visibility = plain label join).

**Queued for next reconcile pass:**
- Add "Scope" label_axis to the labels seed migration (likely migration 006 or new — TBD at S6.5 dispatch).
- Update dec-0016 §Consequences to mention the labels-as-filter mechanism for `child_visibility` cascade.
- Update data-model.md to describe the relationship (`child_visibility` config drives default-Scope-label assignment).
- ui-map.md List Detail entry to note "show child items" expandable toggle for internal members.

---

### T6 walk — Nested-item lifecycle on parent age-out (2026-05-11) — **CLOSED (loose direction)**

**Source:** story 9 nested recurring sub-task ("recurring habit inside the weekend list"). T8 #4 (2026-05-11) direction-locked: child operates within bounds of parent cycle, not independently. User flagged: "trickier logic" — T6 walk resolves the mechanics.

**Mechanics primer (shared context, established during walk):**

Two patterns for recurring items, both following dec-0016 lazy materialization, differing only in what gets materialized per occurrence:

| | Recurring non-list (e.g. "stretch daily") | Recurring list (e.g. "Friday weekend goals") |
|---|---|---|
| Atomic unit per occurrence | A log entry. | A cycle of the list (membership + deadline + state). |
| What materializes on first user action | `action_logs` row (the log itself). | An `items` row (a clone of the list w/ that cycle's state). |
| Why the difference | Non-list occurrence has no state besides "did I do it" → log is enough. | List cycle has its own membership + deadline + edits → needs a row to hold them. |

Same lazy principle, different artifact. Non-list child = no ghost rows per occurrence, just virtual dates derived from rule at query time. Parent list cycle = ghost row until first user touch materializes the clone.

**4 verdicts (user-direction, all loose-locked 2026-05-11):**

1. **Bounds enforcement mechanic = direct-parent filter at read + cascade-at-write for ancestor changes (combined option a + write-time propagation).** This is the user-proposed reframe that supersedes the prior "generate-time intersect vs filter-time" framing.
   - **Read path:** when computing child occurrences for a date range (calendar, analytics, streak, etc.), check **direct parent only**. Cheap, no chain walk. A helper function (e.g. `getEffectiveOccurrences(child, range)`) consolidates the direct-parent filter so callers can't forget it. Pure rule generator stays separate (testable, reusable for debug "what would have fired" queries).
   - **Write path:** when ancestor changes (archive, deadline edit, count-target edit, complete-mark, etc.), app cascades the change down to descendants with user-confirmation prompts (same pattern as T4 #6 internal-member archive cascade). Either auto-applies based on behavior config or prompts at edit time. After cascade, descendants carry their own correct state.
   - **Why this works:** writes maintain descendant consistency, so reads only need to verify direct parent. Avoids per-read chain walk. Matches T4 cascade pattern for archive — same model extended to other ancestor edits.
   - **Mechanic w/ concrete example:** Parent Friday-logoff list active Fri 6pm → Mon 8AM. Child "stretch daily 9am." Helper walks child rule for current week, drops occurrences where parent isn't active: Fri 9am drops (before parent starts), Sat 9am keeps, Sun 9am keeps, Mon 9am drops (parent ended at 8AM, 1 hour earlier), Tue 9am drops (between cycles).

2. **Mid-cycle age-out edge case** — subsumed by Q1 mechanic. Mon 9am > Mon 8AM deadline → outside parent window → helper drops. No separate decision needed.

3. **Multi-level depth (A nests B nests C) = direct-parent check at read; cascade-at-write propagates ancestor changes down the chain.** Verdict (b) (walk-chain) collapses to (a) (direct-parent) for pure date-range recurrence because date ranges nest transitively (B's bounds are already within A's bounds by construction). Cases where it would matter — mid-chain archive, count-bounded ancestor reaching target, manual deadline edit propagation — are handled by write-time cascade, not by walking the chain at read time. Reads stay flat; writes carry the propagation cost (with user-confirmation prompts as needed).

4. **Alternate "independent" mode** — deferred to backlog. Use case: user wants child to survive parent age-out (e.g. "I want to keep stretching even on weekends with no goal list"). Architectural shape = item opts out of write-time cascade and has a "related-to" (non-bounded) relationship to its former parent, not a bounded parent-child link. Real but not blocking M1 — story 9 and current stories all use bounded parent-child semantic. Logged in backlog Needs-triage for future consideration.

**Caveats / follow-ups (deferred):**

- **Cascade prompt UX TBD.** When ancestor is edited, exact prompt wording and "apply to N descendants?" surface — design call at sprint dispatch. Likely a modal w/ count + per-descendant overrides. Could also be "auto-apply" if user has preference set. Out of scope for T6 lock.
- **Cascade conflict resolution.** What if a descendant has been independently edited (e.g. its own deadline manually set)? Does cascade overwrite or skip-with-warning? Lean: prompt user per-conflict. Defer.
- **`getEffectiveOccurrences` helper signature.** Exact module location + helper name TBD at code phase (M1-S6.5 derivations scaffold). Likely lives in `src/derivations/` alongside `effectiveProperty`, `effectiveConfig` (dec-0013 seed). Could promote to first-class derivation entry if reused 2+ places — meets the threshold suggested in T3 walk Q3.

**Net schema delta from T6 walk:** none. All read/write-path logic + helper composition.

**Queued for next dec-0013 reconcile pass** (deferred batch w/ T5 + T8 additions):
- Possible new derivation entry: `parentActiveOn(child, date)` — predicate used by the `getEffectiveOccurrences` helper. Or: bake into `effectiveProperty` / `effectiveConfig` chain — these already walk `origin_id` lineage; extending to membership-parent walks is adjacent. TBD shape at S6.5 dispatch.
- Possible new derivation entry: `effectiveOccurrences(child, range)` — the helper itself. If consumed by 2+ surfaces (calendar render + streak counter + notification scheduler all qualify), promote.

**Queued for backlog** (new entry):
- "Independent-mode item (opt-out from parent cascade)" — Needs-triage entry. Architecture: alternate relationship type that links to a former parent without inheriting bounds or cascade. Not blocking M1.

**T8 #4 refinement note:** the T8 lock said "nested recurring item is bound within parent cycle window, not independent" — this T6 walk refines HOW that's enforced. Mechanism = direct-parent filter at read + cascade-at-write, NOT generator-time intersect (which was the strawman framing in my T6 Q1 first pass). T8 #4 verdict stands as direction; T6 supplies the mechanism.

---

## Held

_(none)_
