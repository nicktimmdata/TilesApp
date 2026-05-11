# Conversation handoff: friday-logoff-deepdive

Wrapped: 2026-05-07 (temp)
Running doc: `docs/sessions/conversation-friday-logoff-deepdive/running.md`
Side-quest of: `conversation-type-behavior-from-stories` (story 9 fork)

---

## What's done

- **T1 SUPERSEDED 2026-05-08.** Original lock resurrected `checklist` as standalone behavior; user reframe (during Snowflake smoke-test brainstorm) routed it to a system-defined `property_def(name="checklist", type="json_array")` per dec-0014. Bullets = array entries in `item_properties.value_json` w/ stable IDs; per-bullet changes = `field_set` events. SCD snapshot persistence dropped in favor of fine-grained events (matches universal write-path invariant). M1-S6.5-prep "kill checklist behavior" line is therefore restored — checklist no longer in `behaviors[]`.
- **T2 locked: templates / cloning / recurrence collapse to one mechanism.** Pointer-based lineage with property fallback to origin. UI hides joining; user feels "one list / one template."
- **CSV gap analysis complete.** All 22 user-input rows from `user_inputs/FridayDeepDive.csv` map to the locked architecture. No new behaviors needed beyond `checklist`. No new event types.
- **Recurrence machinery clarified:** `list + scheduled.recurrence` → clone-per-cycle; `scheduled.recurrence` alone → log-per-occurrence. Behavior-driven (Q1 (a) lock), no explicit `recurrence_mode` flag.
- **Lazy materialization** for ghost cycles. Future cycles render from template + rule until user touches them.
- **Drift identified** between this session's locks and existing arch docs — needs reconcile pass before S6.5 implementation.

## What's next

- Walk remaining tensions T3-T8 (T7 closed in this session via `origin_id`):
  - **T3.** Per-occurrence data home (effort, abandoned-reason — partially addressed via log_fields + action_log source).
  - **T4.** "Internal to list" — partially addressed via 1.5 cascade lock; full walk still useful.
  - **T5.** Aging-out semantics — partially resolved (derivation, not stored); full walk still useful.
  - **T6.** Nested-item lifecycle on parent age-out — touched ("independent if child has own scheduled"), needs full walk.
  - **T8.** Parent-vs-child rollup tracking — partially addressed via cycle membership + tracking_depth; full walk still useful.
- Reconcile T1 `checklist` resurrection in `M1-S6.5-prep.md` (currently says "kill checklist").
- Update parent thread (`conversation-type-behavior-from-stories`) story-9 row + paired-synthesis cross-cutting w/ this session's locks.

## Files touched

- `docs/sessions/conversation-friday-logoff-deepdive/running.md` — T1 lock, T2 lock, CSV mapping table, net session deltas added to `## Drafts`. Last-resumed line stamped.
- `user_inputs/FridayDeepDive.csv` — read-only; user's expanded story-9 surface input.
- (No code, schema, or other docs touched. Architecture docs out of date — see Drift flags.)

## Files to read first (next agent)

1. `docs/sessions/conversation-friday-logoff-deepdive/running.md` — running doc; Drafts hold T1/T2 locks + CSV mapping.
2. This handoff doc — terse re-entry summary.
3. `user_inputs/FridayDeepDive.csv` — source user input that drove gap analysis.
4. `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` — story 9 row + cross-cutting propagation table (parent thread synthesis).
5. `docs/sessions/conversation-type-behavior-from-stories/running.md` — parent walk thread; story 9 row in `## Drafts` is the pre-fork baseline.
6. `docs/sessions/M1-S6.5-prep.md` — destination for the locked behavior catalog updates.

## Key locked conventions / decisions

- ~~`checklist` is a behavior (Google Keep card), not collapsed into `list`. Snapshot-on-close, SCD-style action_log persistence.~~ **SUPERSEDED 2026-05-08:** checklist is a system-defined `property_def(name="checklist", type="json_array")` per dec-0014. Bullets = array entries in `item_properties.value_json`. Per-bullet `field_set` events, not card snapshots.
- `items.cloned_from_id` (FK), `items.origin_id` (FK, carry-forward), `items.is_template` (bool) — lineage primitives.
- Property fallback on read: clone reads null fields from origin (1 hop).
- Two clone modes (use-template = inherit / duplicate = independent) implemented via field population at clone time. User prompted at action.
- Lazy materialization: ghost cycles until first user action. Smooth gradient (no row → all-null inherit → overrides → full duplicate).
- Recurrence rule: `list + scheduled` → clone-per-cycle. Just `scheduled` → log-per-occurrence. Behavior-driven, no extra flag.
- No tree-depth cap. No lineage-depth cap.
- Aggregate stats: `WHERE id = X OR origin_id = X` single-pass query (origin_id is direct, no recursive CTE needed).
- Provenance (default-vs-explicit assignment): `action_logs.payload.source` field, no new item field.
- "Abandoned" state: not a new event_type or behavior. Status label axis values + cycle-window derivation handle it.

## Out of scope (queued separate)

- T3, T4, T5, T6, T8 — remaining tensions from this thread; resume to walk.
- Multiple checklists per item — v1 is single; multi-card later.
- "Suggestions for tracking / data quality" (CSV 4.1) — meta UX, defer to later sprint.
- Promote-bullet-to-real-item operation (CSV 2.6 sub-flavor) — architecture supports via lineage, op design deferred.
- Decision 0013 derivations registry additions: `cycle_window`, `default_vs_explicit_rate`, `list_aged_out`, `soft_due_hint`. Should be added to ADR at S6.5 reconcile.

## Drift flags surfaced

- ~~`docs/sessions/M1-S6.5-prep.md` — **MAJOR.** Currently scopes "kill checklist behavior." T1 lock resurrects it. Reconcile required before S6.5 implementation.~~ **RESOLVED 2026-05-08:** T1 superseded — `checklist` is a property_def, not a behavior. S6.5-prep "kill checklist behavior" line stands; reframed in dec-0014 as system `property_def`, not list+display-config.
- `docs/data-model.md` — stale catalog (`recurring_habit` not yet renamed to `loggable`; `completable` missing; `checklist` still listed as behavior — per T1 supersede 2026-05-08 it's a `property_def` not a behavior, drop from behaviors catalog and add to property_defs seed instead). Needs full pass at S6.5 reconcile.
- `docs/data-model.md` — new fields not reflected: `items.cloned_from_id`, `items.origin_id`, `items.is_template`, `items.tracking_depth`. Behavior-config additions: `list.child_visibility`. action_log payload `source` field.
- `docs/decisions/` — candidate new ADR for lineage architecture (T2). OR extend decision 0013 to cover cycle-window + lineage-aggregate derivations.
- `docs/decisions/0013-derivations-registry.md` — add `cycle_window`, `default_vs_explicit_rate`, `list_aged_out` derivations.
- `docs/ui-map.md` — new surfaces: "Add checklist" card, template-promotion prompt (CSV 5.2), ghost-cycle rendering on date spine, tri-state status cycle (blank → green → red).
- `docs/backlog.md` — candidate entries: multiple checklists per item; suggestions/data-quality nudges (CSV 4.1).
- `docs/NORTHSTAR.md` — T2 architecture reinforces NS-1 (reuse: one mechanism unifies templates + cloning + recurrence) and NS-2 (earn: lazy materialization). No tension; no update required, but worth referencing in any T2-related ADR.
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — parent walk story-9 row in `## Drafts` is pre-fork baseline; should be updated w/ this session's locks before parent walk resumes at story 10.
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` — cross-cutting "Two propagation modes" table needs revisit: implicit-inheritance (story 9) vs display-only-hint (story 24) still holds, but `list.reusable_template` flag was the prior synthesizing config — superseded by T2's universal `is_template` on items.

## Suggested startup prompt for new chat

> Resume `friday-logoff-deepdive`. T1 SUPERSEDED 2026-05-08 (checklist = `property_def`, not behavior — see dec-0014 Notes). T2 (templates/cloning/recurrence collapse) still locked. CSV gap analysis done — all rows map. Read this convo's Drafts + handoff for net deltas. Remaining tensions: T3 (per-occurrence data home — note dec-0014 B′ resolves much of this), T4 (internal-to-list), T5 (aging-out), T6 (nested-item lifecycle), T8 (parent-vs-child rollup). data-model.md still needs reconcile before S6.5 ships (S6.5-prep already updated, T1-conflict resolved). Pick a tension to walk or address drift first.
