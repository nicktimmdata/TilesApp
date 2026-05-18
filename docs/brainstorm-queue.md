# Brainstorm Queue

Loose feature concepts and ideas that haven't been thought through yet. Upstream of `docs/user-stories/`, `backlog.md`, and `decisions/`. Each entry is raw — a "what if we did X" thread that needs thought-partnering before it can become a story, decision, or backlog entry.

**Writers:** `/pm-brainstorm-add` (capture new entry — idea or brainstorm type) · `/pm-brainstorm-explore` (walk an entry; updates status, upgrades idea→brainstorm, routes outputs). Skill required for new entries and status changes; direct edits OK for typo / restructure of existing entries.

**Pin field:** entries can have a `**Pinned:** YYYY-MM-DD` body line — pin = "walk this next." Surfaces in `/pm-in-flight` Pinned section. Auto-unpin on terminal status (`promoted-*` / `dropped`). See `docs/workflow.md` "Pinning entries" for full semantics.

**When to add an entry:** an idea surfaces (research, conversation, dogfood) that's interesting enough to remember but not concrete enough to write as a story or escalate to a decision yet.

**When to run the skill:** open `/pm-brainstorm-explore`. Skill picks one entry (you name it, or it picks the first `untouched`) and walks through it as thought partner. Output flows downstream:

- User behavior emerges → `/pm-user-story-add` to write narrative
- North-star tension surfaces → `/pm-decision-explore` to lock the call
- Trigger-tied build-when item → append to `backlog.md`
- Sprint-relevant detail → forward-plan note in `sessions/M{X}-S{Y}-prep.md`
- Schema change candidate → propose for `data-model.md` "Proposed schema changes" section
- Dropped or deferred → mark `dropped` here with one-line reason

After running, update the entry's **Status** field.

---

## Status legend

- `untouched` — not yet brainstormed
- `exploring` — actively in flight (surfaces in `/pm-in-flight` Active brainstorms section, derived live)
- `promoted-to-story` — written as new file in `docs/user-stories/`
- `promoted-to-decision` — ADR opened in `decisions/`
- `promoted-to-backlog` — entry added to `backlog.md`
- `forward-plan` — captured in a sprint prep doc
- `dropped` — explicitly not pursuing (with reason)

When status moves off `untouched` / `exploring`, leave the entry here as a record. Don't delete — the queue is a corpus.

---

## Entries

### Notes as behavior — primitive vs property

**Type:** `brainstorm`

**One-liner:** Should `notes` be a row in `behavior_types` catalog (alongside scheduled / completable / list / etc.), or stay as pd-notes property only? ADR 0019's unifying frame ("Note → +loggable → +completable → +scheduled → +recurrence") positions Note as a starting primitive, but dec-0017 8-behavior lock doesn't include notes. Tension worth walking.

**Source:** `conversation-occurrence-as-item-reframe` session 2 (2026-05-14) — unifying frame surfaced "Note" as accretion-starting-point. Currently captured only via pd-notes (cross-kind property, `allowed_kinds=[regular, occurrence]`, NS-1 single-def win per ADR 0019). dec-0017 lock #5 (2026-05-11) locked 8 behaviors — `notes` not among them.

**Status:** `dropped` 2026-05-16: B verdict (notes stays as `pd-notes` universal property; no `behavior_types` catalog row). Outcome via sidebar debate (Advocate / Skeptic / Judge) — Judge ruled B high-confidence. Key factual rulings: (1) `behavior_config.notes` keys = YAGNI + category error (`pin_to_top` already enumerated in `object_settings` per dec-0020); (2) `loggable` drop 6 days prior = disqualifying precedent for amend-by-feel; (3) filter asymmetry refuted — pd-notes value lives in `item_properties` cache, single FK join; (4) "IS a Note" = classification, mirrors `pd-intent` shape (extend values OR system label per dec-0001/0002); (5) design-screen intuition = pattern-matching artifact (handoff 04:24 + 02:56 lock Note as text-only by design); (6) dec-0020 owns any future surface-scoped UI knobs. Hardest losing arg (named honestly per Judge): accretion-base asymmetry — `Note=[]` rhetorically uneven w/ `Note + completable`; re-enters live if future composition machinery needs uniform non-empty base. Re-open trigger captured in `docs/backlog.md` Edge cases to watch → "Item-detail composition-predicate confusion (overlapping behaviors)" — re-walk if dogfood surfaces composition-predicate confusion or overlapping-behavior leak.

**Notes:**

Three readings:

- **A. Note = absence-of-behaviors.** `items.behaviors=[]` + pd-notes default-active. No catalog row. Zero schema cost; composes w/ accretion. Cons: "absence" fragile signal; "+ Note" creation surface has nothing to dispatch on.
- **B. `notes` is catalog behavior.** `behavior_types` row `{name: 'notes', required_properties: ['pd-notes']}`. Items opt in via `behaviors[]`. Pros: explicit catalog; "+ Note" has clean dispatch. Cons: NS-1 ✗ 2nd path (pd-notes still on non-note items); behavior adds almost no logic.
- **C. `notes` as ABILITY behavior.** Catalog row gates whether item CAN have pd-notes (replaces cross-kind allowed_kinds). Pros: explicit opt-in. Cons: notes ~universal; opt-in friction.

Brainstorm prompts:
- Mental model: user thinks "taking a note" as DISTINCT primitive from "tracking X w/ a note attached"? Yes → behavior. No → property.
- ADR 0019 §key_locks "DAO uniformity across 4 occurrence types" — does Note become 5th? Or stay outside matrix?
- Does "+ Note" creation entry (dec-0017) need a behavior to dispatch on, or can it dispatch on `behaviors=[]`?
- NS-1: 2 notes paths (behavior + property both) — earnable, or violation?
- NS-2: behavior adds logic beyond "has notes"? If no, empty wrapper.
- Composition: Note + scheduled = "note w/ reminder." Differs from "scheduled item w/ notes filled in"?
- Cross-kind pds — pd-notes `allowed_kinds=[regular, occurrence]`; behavior add changes semantics?
- 9th behavior in catalog: amends dec-0017's 8-lock.

Adjacent existing work to load:
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — 8-behavior catalog lock (#5, 2026-05-11). `notes` NOT in locked set.
- `docs/decisions/0019-occurrence-as-item.md` — unifying frame "Note → +loggable → +completable → +scheduled → +recurrence."
- `docs/decisions/0014-item-property-storage-architecture.md` — pd-notes cross-kind property post-2026-05-14.
- `docs/sessions/conversation-occurrence-as-item-reframe/running.md` §"Session 2 locks" — frame source.
- `docs/sessions/M1-S6.5-prep.md` migration 008 — pd-notes seed shape.
- `docs/decisions/0015-intent-routine-tracker-habit-split.md` — `intent` property; possible Note intent value?

**2026-05-15 addendum — design-team friction signal (mid-S6.5 cross-check):**

Locked call (pd-notes universal property, no catalog row) inherited the cons B-reading flagged. Design-team intuition was "Note is a kind" — felt correct in workflow. Surfaced friction: filter + view layer can't cleanly distinguish "item IS a Note" vs "item HAS notes attached."

Counter to original cons:
- "2 paths violates NS-1" = false collapse. Two paths answer two ORTHOGONAL questions: `'notes' IN behaviors` = "is a Note"; `pd-notes` value present = "has notes attached." Example: tracker w/ note attached = `behaviors=[scheduled, countable]` + `pd-notes="ran out of paper"`. Not a note, has notes. Both valid.
- "Behavior adds no logic" — wrong. `behavior_config.notes` carries note-specific UI config (default visibility, format, pin-to-top) w/ no other home in property-only model.

Strengthened arguments for behavior:
- **Filter:** `WHERE 'notes' IN behaviors` clean + indexable vs verbose `EXISTS (SELECT ... pd-notes ... value_text != '')` w/ dedupe.
- **"+ Note" picker re-find:** clean target vs fragile "items w/ empty behaviors AND pd-notes" (collides w/ mid-edit stripped items).
- **Accretion frame (ADR 0019 "Note → +loggable → +completable..."):** needs Note as starting base. Empty-behaviors isn't a thing to accrete onto.
- **NS-3:** user mental model — "Note is a kind" — wins.

**Reframed verdict:** NOT clean `promoted-to-decision`. Locked call resolved schema but inherited filter/view friction. Likely walk outcome = 9th behavior in catalog (amends dec-0017 lock #5). Possibly behavior + property BOTH (orthogonal questions).

**Walk readiness checklist:** load this addendum + ADR 0019 + dec-0017 lock #5 + dec-0014 amend 2026-05-14 + design-team friction context. Fork to test = "behavior + property both" vs "behavior replaces property" vs "stay locked, accept filter friction."

**Side-quest of:** `conversation-occurrence-as-item-reframe` session 2 unifying frame.

**M1 implication:** if landed, amends dec-0017 (9th behavior) + migration 006 seed. Out-of-scope for ADR 0019 lock — separate thread.

---

### Occurrence-level scheduling exceptions — unified primitive

**Type:** `brainstorm`

**One-liner:** Per-occurrence exceptions (skip / time-shift / note / forward-edit / annotation) need ONE consistent primitive. Currently split: skip locked as per_event pd by Window B; forward time-shift unresolved; notes locked as per_event pd. Question: does ALL per-occurrence exception data live on per_event property_defs (keyed by `occurrence_id`), or on `lifecycle` events, or something else?

**Source:** `conversation-type-behavior-from-stories` synthesis session 2026-05-13. Surfaced via thrash on story 19 (forward time-shift) D5 reframing. User correction: "occurrence isn't materialized yet because it doesnt have to be but the existence of the occurence in the future is not imagined. Its a real future one. It exists. It can get notes. It can get many things." Frames per-occurrence-data as unified question, not a series of one-off channel calls.

**Status:** `promoted-to-decision` (promoted 2026-05-14: 1 decision (ADR 0019 — Occurrence-as-item: lazy materialization + uniform DAO), 3 ADR amendments (dec-0014 cardinality drop + payload extension + storage unification + pd-logged_at collapse; dec-0016 kind enum + Path B+C templates + materialize_occurrence + lineage dual-purpose; dec-0013 derivations extend for child-overlay + allowed_kinds), 1 new migration (010 templates side table) + 4 reshaped (004 / 005 / 007 / 008) in M1-S6.5-prep.md. Walk doc: `docs/sessions/conversation-occurrence-as-item-reframe/`. Source decision: Window B's 3 per_event pds proven insufficient for forward time-shift (no occurrence_id pre-tap); 4-occurrence-type unification surfaced occurrence-as-items-row as resolving primitive. Options A/B/C all replaced — none of the original 3 shapes won; new shape = "each occurrence = own items row, DAO-identical to single-event item, lazy materialization as pure optimization." W-B's 3 per_event pds DROPPED entirely.)

**Notes:**

Window B locked 3 per_event pds for story 19 (2026-05-12, restored after 2026-05-13 retraction): `pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`. Forward time-shift for not-yet-tapped occurrence (the M1 hole) is the gating use-case.

Three primitive shapes on the table:

- **A. All `per_event` property_defs** — every exception type is its own `pd-occurrence_*` (skip / time_override / note / status / ...) keyed by `occurrence_id`. NS-1 reuse of property infrastructure. Forward + backward unified (same column read regardless of whether `pd-tap` has fired for that occurrence_id).
- **B. All `lifecycle` events** — `lifecycle:occurrence_{skipped, rescheduled, noted}` w/ payload. Sibling pattern to existing `cycle_skipped` (dec-0014 vocab). Each exception = its own action_logs row.
- **C. Single `per_item` json blob** — `pd-occurrence_exceptions = [{date, skip?, note?, time?}]`. One array per item, mutated atomically.

Decisions needed:
- Which shape (A / B / C / hybrid)?
- If A: do we keep `actioned_at` ambiguous (forward = planned shift, backward = actual correction) or split into two pds (`pd-occurrence_time_override` + `pd-occurrence_actioned_at`)?
- If B: `payload.action` enum extension list (occurrence_skipped, occurrence_rescheduled, occurrence_noted, occurrence_set_field).
- Migration 008 impact — current draft has Window B's 3 per_event pds; brainstorm outcome could replace / extend.

Adjacent existing work to load:
- `docs/decisions/0014-item-property-storage-architecture.md` — per_event property_defs shape + Amendment 2026-05-12 event_type vocab collapse. **The earlier "skip = lifecycle event" line in that amendment was retracted 2026-05-13** — don't follow that lean uncritically.
- `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowB.md` story 19 row — original Window B 3-pd lock + rejected options (typeless json, parallel occurrence_overrides table).
- `docs/sessions/conversation-type-behavior-from-stories/handoff-walk-resumed-windowB.md` story 19 row (matrix) — current restored shape.
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-prep.md` Resolution log §D5 — captures the thrash + retraction.
- `docs/brainstorm-queue.md` "Schedule fragment grammar — pd-recurrence as fragment array" — Q1 compositional fragments brainstorm. Related but separate (Q1 = additive schedule SOURCES; this entry = per-occurrence exceptions to a single rule). May converge in fragment-array walk if that lands.
- `docs/user-stories/019-editing-one-instance-vs-the-whole-series.md` (US-019).

**M1 implication:** gates migration 008 seed shape for occurrence-override pds AND `effectiveOccurrences` derivation read path. Must run before S6.5 code phase touches per-occurrence exception logic. NOT blocking S6.5 catalog seed (behavior_types) since current lock has 3 per_event pds in migration 008 — but the call may shift them.

**Fresh-context recommendation:** this walk benefits from a clean session w/ full project scan (decisions/ + data-model.md + both windows' walk docs + synthesis-prep). Earlier session synthesizer thrashed by importing "state-transition" framing from pause/clone onto skip — fresh head avoids that pattern.

---

### Schedule fragment grammar — pd-recurrence as fragment array

**Type:** `brainstorm`

**One-liner:** Reframe `pd-recurrence` from "single rule with growing grammar" to "array of schedule fragments, each tagged with source, period, schedule shape, and validity window." Aggregation in `effectiveOccurrences`.

**Source:** Story 17 review (multi-slot recurring) in `conversation-type-behavior-from-stories`, 2026-05-12. User reframe — wants traceability of how each fragment was created + composition over time. Collapses story 19 (per-instance override) into same primitive.

**Status:** `promoted-to-decision` (2026-05-16 — ADR 0019 Amendment 2026-05-16 + dec-0014 Amendment 2026-05-16; scope = data-model shape only, source/period vocab open)

**Notes:**

User-proposed shape (verbatim sketch):
```
{ source: "custom", period: "range-recurring", schedule: [{day:Mon, time:7am}], valid_from: 1/1, valid_to: 2/1 }
{ source: "item-pick", period: "weekly", schedule: [...], valid_from: ..., valid_to: ... }
```
"Everything should be arrays so doesn't matter if one or many but we should know how we got there."

Locked sub-decisions at parent conversation (2026-05-12, reaffirmed 2026-05-16):
- Conflict resolution: allow duplicates `(date, time)` w/ UI warning in fragment editor. Each tile independent (real case: 2 separate vitamin doses at 7am).
- `period` stored explicitly, user-picked at create.
- ~~Fragment internal `id` likely needed for edit-targeting; defer until cross-story need surfaces.~~ **LOCKED 2026-05-16** — stable uuid `id` per fragment inside `value_json` (multi-rule scenario surfaced the cross-story need).

**Data-model locks (2026-05-16 via `conversation-schedule-fragment-grammar`):**
- `pd-recurrence` shape: `Rule` → `Rule[]` (each fragment carries uuid `id`).
- Mutations: `field_set` whole-array replace; optional `payload.source_details.rule_id` provenance.
- UNIQUE partial index `(origin_id, original_slot) WHERE kind='occurrence'` DROPPED — race-safety = app-level materialization handler keyed by `(origin_id, rule_id, slot)`.
- `lifecycle:cloned.payload.mode='materialize_occurrence'` carries `rule_id`.
- Multi-rule overlap allowed w/ UI warning. Stats roll up to origin (no per-rule reporting).
- See ADR 0019 Amendment 2026-05-16 + dec-0014 Amendment 2026-05-16 + M1-S6.5-prep migrations 005 + 008.

**Still open (NOT data-model shape):**

Brainstorm prompts:
- Source enum vocabulary — what sources need to exist at M1 vs M2? `custom` / `item-pick` / `template` / `module-install` / `interruption` / `ad-hoc-override` … which are load-bearing?
- Period taxonomy — `range-recurring` / `weekly` / `single` / `multi-day` / `open-ended` — what grammar covers all stories 17, 18, 19, 20-22, 24?
- Schedule shape per source — does each source dictate its own sub-shape, or one universal `[{day, time}]` shape across all sources?
- ~~Storage shape — fragments as single `pd-recurrence` json array (mutations via `field_set`) vs fragments as `lifecycle:schedule_fragment_*` events (replayable per dec-0014)?~~ **LOCKED 2026-05-16** — `field_set` whole-array replace; `lifecycle:schedule_fragment_*` vocab REJECTED.
- ~~Migration story — existing items have `pd-recurrence` as single rule; how does fragment-array upgrade work without data loss?~~ **N/A pre-launch** — mig 008 seeds `array<RuleObj>` validation from start.
- Edit/delete affordances per source — does UI need separate editor per source type? How does user pick the right fragment to edit?
- NS-2 earn complexity — when does the trivial daily case (`array of 1`) earn the overhead of fragment array? Verbosity cost vs M2 power.
- Overlap with calendar-clutter (render layer) — fragment-array changes what `effectiveOccurrences` emits; render-side filtering still needed.

Adjacent existing work to load:
- `docs/sessions/conversation-type-behavior-from-stories/review-windowA.md` story 17 entry — source reframe
- `docs/decisions/0014-item-property-storage-architecture.md` — per_item / per_event property_def architecture; field_set + lifecycle event vocabulary
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — `scheduled` behavior + 8-entry picker lock
- `docs/sessions/M1-S6.5-prep.md` migration 008 — current `pd-recurrence` seed (per_item json)
- `docs/brainstorm-queue.md` "Calendar clutter — diverge from iCal-style infinite recurrence" — render-side concern; tightly paired
- `docs/user-stories/` US-017 (multi-slot), US-018 (custom intervals), US-019 (single-instance edit) — schedule-complexity story cluster

Likely paired with "Calendar clutter" entry (render layer). Stories 17 + 19 collapse into this primitive if it lands.

---

### List behavior — full management surface

**Type:** `brainstorm`

**One-liner:** `list` behavior opens a wide management surface: ordering, sort, completion-cascade semantics, hierarchy/circular-ref guards, lifecycle, list-level + per-membership properties, display ops, edge cases. Capture full surface before locking M1 schema for `item_memberships` and `list` config.

**Source:** Story 7 deepdive in `docs/sessions/conversation-type-behavior-from-stories/running.md` 4-category walk (2026-05-07). User flagged "lots needs to happen with lists" — wants full surface explored, not just what story 7 paths state.

**Status:** `exploring` (started 2026-05-08)

**Pinned:** 2026-05-07

**Notes:**

User's framing (verbatim, 2026-05-07): "Lists open up a lot of downstream behaviors... Reorder/Sort Items. Mark complete logic (mark list as complete & cascading.. mark item as cannot complete from a nested list (forces user to check it)... list members hierarchy and circular references.. im sure plenty others)."

Scope: list-level config + per-membership data + cascade rules + hierarchy guards + lifecycle + display surface. Expected output: split into (a) M1 schema additions for `item_memberships` and `behavior_config.list`, (b) M2+ build-when entries, (c) decision-worthy forks (cascade defaults, circular-ref policy).

**Surface map (raw, full sweep — refine in explore):**

1. **Membership ops** — add / remove / bulk / move / copy / multi-select / search-within-list.
2. **Ordering / sort** — manual drag (`item_memberships.position`), sort-by config (name/created/last-logged/count/streak/priority/status), saved default per-list, ascending/descending, section dividers.
3. **Completion cascading** —
   - mark list complete → cascade-mark members
   - mark member complete from nested list bubbles up
   - auto-complete parent when all children done (story 24)
   - block parent completion when a child is "cannot complete now" (forces user attention)
   - un-complete cascade — undo propagation? (open)
   - required-vs-optional members (some count toward completion, some don't)
   - skip flag (member skipped, doesn't block)
   - completion semantics per member type: To-Do (one-shot) / Routine (today vs forever?) / Tracker (does "done" even apply?) / Sub-list (all members done)
4. **Hierarchy** — sub-lists; circular-ref detection (block at write-time per NS-5 constraints-in-code); depth limit (∞ or capped); reparent / promote; breadcrumb in deep nesting; multi-membership across sub-lists.
5. **Lifecycle** — list deadline (story 9); auto-archive on age-out; `reusable_template` flag (story 9 lean); clone-as-template; archive cascade vs orphan members; soft vs hard delete; item deleted in list → membership cleanup.
6. **Display** — flat / grouped / kanban (M2+); compact vs spacious; hide-completed toggle; pin-to-top; show-in-dashboard; aggregate header (story 23 lifetime).
7. **Logging from list** — log member with list-context (story 3); list-as-loggable composition (open Q from paired-synthesis); bulk log selected; "log all members" one-shot.
8. **List-level config keys** — `name`, `description`, `icon/color`, `labels`, `deadline`, `reusable_template`, `auto_complete_when_children_done`, `default_sort` + direction, `show_in_dashboard`, `pin_to_top`, `loggable_as_list`, `cascade_archive_on_archive`.
9. **Per-membership properties** — `position`, `required_for_completion`, `skipped`, `section_id` — all on `item_memberships` row, NOT on item.
10. **Edge cases** — circular-ref attempt, archived item visibility within list, recurring item completion semantics in to-do list, "cannot complete now" as member-state vs item-state.
11. **Project-as-module shape** (added 2026-05-12 from story-24 review) — "Project" reads as preshipped settings + fields + cascading rules optimized for PM workflows, NOT a new picker entry. Ships as default-installed module parallel to Migraine module convention (story 25). Composes from existing primitives (list + date-bounded + completable + children-as-To-Dos). Module-level concept: what does a module install actually do to a List parent — seed property_def values, lock certain config keys, pre-create child template, register custom view template? Same shape applies to Friday-logoff: also a module candidate.

Brainstorm prompts:
- **Cascade default:** opt-in flag per list, or always-on auto-complete-when-children-done? Affects every list-with-completable-children item.
- **"Cannot complete now" primitive:** new explicit member-state with reason (block flag), or lean on `skipped` + reason? Story 7 doesn't surface this — story 9 / 24 might.
- **Required-vs-optional membership:** ship M1 (assume required default), or defer (all required, no escape)? Generalizes to weighted partial-progress — out of scope but worth flagging.
- **`item_memberships` schema:** promote from pure relation to richer entity (position / required / skipped / section_id columns) in S6.5? Or JSON `membership_config` blob for now (Critical Rule 10)?
- **Circular-ref policy:** validate at write (block) per NS-5, or render-time warn? Lean: write-time block.
- **List-as-loggable composition:** open Q from paired-synthesis. Resolving here unlocks "log all members" path.
- **Sub-list depth:** infinite OK, or cap at e.g. 5? UX clarity vs power-user reach.
- **Recurring member completion semantics:** routine-in-todo-list — does "complete in this list" mean "log today" or "remove from list"? Mental-model fork (NS-3).
- **Cascade archive:** when list archived, members survive vs archive too? Lean: members survive (reuse), unless `cascade_archive_on_archive` set.
- ~~**Parent→child override handling**~~ **CLOSED 2026-05-15 by property-inheritance-model loose lock:** no list-axis storage inheritance in M1 — precedence rule moot. Render-time join replaces stored-inherit. Reopen if axis-2 case surfaces.
- ~~**`pd-deadline_propagation` shape**~~ **CLOSED 2026-05-15 by property-inheritance-model loose lock:** no propagation pd needed. Story 24 already `display_only` (render-time join); story 9 weekend deadline likewise. Mig 008 list-property seed simplified accordingly.

Adjacent existing work to load:
- `docs/user-stories/` US-007 (Working with lists), US-009 (Friday logoff), US-023 (Lifetime aggregate), US-024 (Organizing project) — each touches a different list-management facet.
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` — story 7 row + cross-cutting "Two propagation modes" table (story 9 implicit-inheritance vs story 24 display-hint).
- `CLAUDE.md` Critical Rule 2 (lists are items, no separate table) + Rule 3 (behaviors orthogonal to labels) + Rule 10 (JSON-first storage).
- `docs/data-model.md` — current `item_memberships` shape; `list` behavior blurb.
- `docs/decisions/0006-detail-edit-architecture.md` — ListDetail vs ItemDetail split.
- `docs/decisions/0007-archive-ux.md` — archive semantics (extend for cascade decision).
- `docs/decisions/0013-derivations-registry.md` — list-aggregate derivations land here.
- `docs/backlog.md` "Behavior-aware long-press menu" — already mentions "Add nested item / Add parent item / Mark all done" for lists.
- Brainstorm queue tightly-coupled entries: "Right-tap on a list — log-only vs cascade-children", "Status rollup for nested items", "Lists as a top-level module" — narrower lenses on same surface; subsume references to this entry on explore.

**Likely paired with** brainstorm queue entries above + story 24 "project module" capture-flow brainstorm. Multiple sessions may split this into per-cluster brainstorms (cascade / hierarchy / lifecycle / display).

**M1 implication:** likely 4-6 schema decisions land here (item_memberships richness, list config keys, cascade default, circular-ref policy, **`pd-deadline_propagation` shape**, **parent→child override precedence rule**). **S6.5-prep MUST consume the explore output before locking `behavior_types` seed for `list`** AND the `pd-deadline_propagation` decision (story 24 walk attempted lock 2026-05-12 — blocked pending this explore session). Project-as-module shape feeds modules catalog work (story 25) but doesn't gate S6.5.

**2026-05-15 addendum — partial locks from drift-audit cross-check:**

**Tier 1 collapsed via property-inheritance-model loose lock 2026-05-15** (`docs/sessions/conversation-property-inheritance-model/running.md`): no list-axis (item_memberships) inheritance in M1. `origin_id`-axis inheritance kept (template/recurring chain). Items carry own values; parent-list properties surface via render-time join. Loose = implementation may carve exception per specific case.

- **Parent→child override precedence rule** → moot (no inheritance to precede)
- **`pd-deadline_propagation` shape** → moot (no propagation; just write-time bounds, e.g. child due_date ≤ parent due_date)

Side-quest convo `property-inheritance-model` opened + permanent-wrapped 2026-05-15 (loose lock: no list-axis inheritance in M1; `origin_id`-axis kept). Surviving locks: source-marker pattern OUT; end_date vs due_date distinct semantics (lists have due_date, not end_date — drift flag on mig 008); 4-state per-pd model collapses to 2-state (NULL vs explicit, covered by `item_properties` NULL semantics).

**Tier 2 sub-decisions locked:**

- **Completion cascading default:** prompt-when-situation-arises, no global auto-cascade. Auto-complete parent ONLY if 100% of children are completable AND all complete. Most lists have mixed-completability children — user won't notice complete state unless viewing list detail, so silent default is fine.
- **`cascade_archive_on_archive`:** YES + warn. User can promote child out (de-nest to top-level) before confirming archive cascade to save it.
- **Recurring member in to-do list:** DROPPED as not load-bearing for M1. Defer until dogfood surfaces a real instance. Was: "complete in this list" = log today vs remove from list?

**Status STAYS `exploring`** — Tier 1 collapsed via YAGNI, Tier 2 sub-locks captured above. Remaining open: list-level config keys (mostly UI), membership ops UI, ordering/sort UX, display modes, edge cases. None blocking S6.5 mig 006 `list` seed under YAGNI lock. `list` seed in mig 006 can proceed w/ minimal `behavior_config.list` shape (just enough for cascade-completion default + cascade-archive flag).

---

### Calendar clutter — diverge from iCal-style infinite recurrence

**Type:** `idea`

**One-liner:** Recurring items on the calendar should feel useful, not noisy — TilesApp may diverge from iCal-style infinite-recurrence rendering (collapse repeats, hide far-future unfilled slots, week-vs-all view filter, calendar visibility toggle).

**Source:** user-stories conversation, parked 2026-05-05; migrated 2026-05-06 from `M1-user-stories-backlog.md` (now deleted).

**Status:** `untouched`

---

### Dual timestamps — `logged_at` vs `happened_at`

**Type:** `brainstorm`

**One-liner:** `action_logs` carries two times — when the user logged it, and when the event actually occurred. Most logs they coincide; backfill (and possibly NFC offline queue / sync) splits them.

**Source:** user-stories conversation 2026-05-06 (`docs/sessions/conversation-user-stories/running.md`). Generalized from a narrower backlog edge case framing about backfill alone.

**Status:** `promoted-to-decision` (promoted 2026-05-15 via brainstorm-status-drift-audit cross-check — already silently resolved 2026-05-14: dec-0014 Amendment R' invariant + migration 007 in `M1-S6.5-prep.md`. Schema: `action_logs.actioned_at` ("happened_at") + `action_logs.created_at` ("logged_at"); `created_at != actioned_at` = canonical backfill signal. `pd-logged_at` NOT seeded — collapses to `action_logs.created_at`. Downstream questions (streak-math interaction w/ backfilled logs, pause-window crossover per dec-0012, NFC offline-queue sync moment, edit-as-correction-event per NS-4, mental-model UI exposure) remain latent — downstream-from-primitive, not blocking S6.5.)

**Notes:**

User framing: "logged at" vs "happened at" dual timestamps — generally the same; backfilling splits them. Concept extends past backfill — anywhere user logs an event for a different time than "now," the split appears.

Today: `action_logs` has a single `timestamp` column (per `docs/data-model.md` and `CONTEXT.md` §events). Treated as the event time. No insert-time field separate from event time.

Brainstorm prompts:
- Schema: add `logged_at` alongside `timestamp` (rename to `happened_at`)? Or derive `logged_at` from row insert metadata (rowid order, created_at trigger)? Migration cost vs precision.
- Display rule: which surfaces use `happened_at` (period progress, streaks, "last logged") vs `logged_at` (audit, "edited recently," conflict resolution)? Default: `happened_at` for state, `logged_at` for forensics.
- Streak math interaction: does a backfilled "I did the habit yesterday" extend yesterday's streak? Conflicts with intent of streak-as-discipline-signal. Tunable per-behavior?
- Pause/resume interaction (ADR 0012): a backfilled log inside a paused window — counts or excused? Decision likely cascades from 0012's resolution.
- NFC / queued capture: offline NFC scan synced later — does the scan timestamp become `happened_at` (tap moment) with `logged_at` = sync moment? Same primitive covers it.
- Edit semantics: if a user edits a log's `happened_at`, does that constitute a new event or mutation? Event-source purity (NS-4) suggests append a correction event, not mutate.
- Mental model (NS-3): does the user think in terms of "when I did it" vs "when I told the app" — or is the split internal-only? UI may not need to expose `logged_at` at all.

Adjacent existing work to load:
- `docs/data-model.md` — `action_logs` blurb (line 41).
- `CONTEXT.md` §events — current single-`timestamp` shape.
- `docs/decisions/0012-pause-resume-primitive-shape.md` — paused-window log semantics.
- `docs/decisions/0011-capture-surface-parity.md` — capture surfaces with possible offline/queued path.
- `docs/user-stories/016-backfilling-past-logs.md` (US-016) — the user-facing surface that motivated this.

Likely M1 implication: minimal — single-column timestamp is fine until backfill UI ships. M2+ if NFC offline queue or sync arrives.

---

**Type:** `idea`

**One-liner:** Tag overflow on the QuickActionSheet title row when tag names >12 chars or items have >3 tags. Layout squeezes title and wraps to multiple lines on the right. Migration paths exist (cap visible tags + "+M more" affordance, stack below title, ellipsis on chips) but not load-bearing yet — needs more dogfood signal before earning a fix.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2). Surfaced during M1-S6 / M1-S8 dogfood.

**Status:** `untouched`

---

### Right-tap on a list — log-only vs cascade-children

**Type:** `idea`

**One-liner:** Right-half tap on a `list`-behavior item logs against the list itself today. Could become configurable per list — (a) mark-only (current), (b) cascade — log against every direct child too. Lives in `behavior_config.list` if built. Open question: do users actually want cascade? Dogfooding decides.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `promoted` — depends on [dec-0020](decisions/0020-ui-object-storage.md) (2026-05-16). Storage home identified: `object_settings(key='cascade_on_tap', item_id=list_id|object_id=mode_id)`; resolver `PRECEDENCE = ['item', 'mode', 'dashboard', 'default']`. Refine when sprint scheduled for dec-0020 land.

---

### Lists as a top-level module

**Type:** `idea`

**One-liner:** Once the drawer grows past one module, "Lists" becomes a candidate top-level surface (or an Explore-style index of all `list`-behavior items). Today lists live behind dashboard's left-half-tap. Punt until a second module exists to compare against.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Status rollup for nested items

**Type:** `idea`

**One-liner:** When a parent list is `recurring_habit` and its 3 children are too, what does the parent's status mean? Tap parent → tap all children? Complete all children → parent auto-resets? Decide based on what feels right when building lists.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `dropped` 2026-05-16: deferred per user — concrete rollup case not pressing; original premise (`recurring_habit` parent + children) moot post dec-0017 lock #5 (behavior dropped). Revisit only if specific scenario surfaces in dogfood/build. Source: drift-audit walk #5 (`docs/sessions/conversation-brainstorm-status-drift-audit/`).

---

### Multi-period goal display

**Type:** `idea`

**One-liner:** Display question for water-style items with both daily (8) and weekly (40) goals. Stacked progress bars or just the most-granular? Pick what looks right; change later. Display tuning, not schema.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Antibiotic two-layer + behavior-conflict cases

**Type:** `idea`

**One-liner:** Antibiotic course is two layers entangled — the course itself (`loggable` + `alertable` + `series_ends_at`) and antibiotic-as-life-pattern (mini-tracker aggregating across courses). Surfaces behavior-conflict cases: `loggable` + `completable` interactions (date-bounded vs count-bounded vs either-bounded), `scheduled` vs `due` distinction, have-to vs want-to mapping onto due vs goal.

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04).

**Status:** `dropped` 2026-05-16: per user — brainstorm generalized to "template + per-person aggregation over time" use case. Generic frame covered by existing primitives (`origin_id` chain + dec-0013 derivations registry) modulo People primitive (M2+, gated in `docs/backlog.md:390`). No standalone brainstorm value-add; surfaces naturally when People primitive work begins. Source: drift-audit walk #6 (`docs/sessions/conversation-brainstorm-status-drift-audit/`).

---

### Item motivation framing — have-to / want-to / neutral

**Type:** `idea`

**One-liner:** Same backend (`loggable` + optional goal + optional `alertable`) covers chores (have-to), habits (want-to), and neutral tracking — but UX differs in surface tone, reward/penalty mechanics, notification voice, display chrome. Likely a config flag (`motivation: 'obligation' | 'aspiration' | 'neutral'`) rather than a behavior split.

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04). Re-surfaced 2026-05-06 from user-stories conversation parked list. Resolve when chore module / family-mode design lands; default neutral until then.

**Note 2026-05-06:** Lens to carry into brainstorm — *items as the developer sees them vs items as the user feels them*. Same row in `items`, three felt-experiences. Frame motivation as the bridge between schema-truth and felt-truth.

**Status:** `untouched`

---

### Full chore support readiness — primitives plan

**Type:** `idea`

**One-liner:** TilesApp shouldn't ship chore-mode in M1, but data model should already cover it without rework when family-mode lands. Coverage check: chore = recurring action + completion → `loggable`/`completable`; assignee → people table (M2+); reward → per-log metadata or counter; rotation → derived from action_logs; verification → action_logs.verified_by_user_id (additive).

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04). Validates against family-app feature surfaces (Cozi, Cozyla, Hearth, Skylight).

**Status:** `dropped` 2026-05-16: superseded by backlog "Chores / family-task tracker module (preset template)" (Needs-triage, `docs/backlog.md:80`) — backlog item already owns M2+ readiness intent (composition pattern + US-011 gate). No standalone brainstorm value-add. Source: drift-audit walk #9 (`docs/sessions/conversation-brainstorm-status-drift-audit/`).

---

### Quick views / custom dashboards — user-composed mini-apps

**One-liner:** User assembles existing items, lists, trackers, and behaviors into a custom dashboard or "mini-app" surface — combining views, par-lists, meal plans, etc. into one composed screen.

**Source:** User started a related user story in another chat (2026-05-05); paired with M1 competitive research Bite 18 (tap-to-log Groceries — module-style typed list). User wants this as a sub-module / quick-option, not a top-level admin task.

**Status:** `promoted` — depends on [dec-0020](decisions/0020-ui-object-storage.md) (2026-05-16). Storage home identified: dashboards = `objects(type='dashboard')` rows; composition meta lives in `views.display_config` w/ `scope_type='dashboard'`; per-(dashboard × item) tile config lives in `object_settings(object_id=dashboard_id, item_id=item_id)`. This entry was the load-bearing missing-owner case for dec-0020. Refine when sprint scheduled.

**Notes:**

User's framing (2026-05-05):
- A "quick view" or "custom dashboard" combines existing features into a personalized mini-app
- Example combination: grocery list + meal plan + par-list (qty + date-purchased tracked items) → one composed surface
- Related ask: **community views** for inspiration / sharing / starter templates

Brainstorm prompts:
- **How implemented?** Existing `views` table (`filter_config` + `display_config`) can describe one panel — does a dashboard = collection of views, or a new entity (`dashboards` with `dashboard_panels`)?
- **User path for creation?** Top-level "+ New dashboard" vs in-place "save current arrangement as dashboard" vs always-on edit-mode for the current view?
- **Where does user go to use it?** Drawer entry per dashboard, or a "Dashboards" submenu, or replace the home screen with a custom one?
- **Complexity dial:** simplest = pick N saved views → vertical stack. Richest = drag-drop grid with resize handles, per-tile config, nested item drilldown. Where do we land for v1?
- **Grid model:** fixed columns (1/2/3 wide) vs free placement vs auto-flow? Tile size = widget-preview shape (S10) repurposed?
- **Nested items in tiles:** drop a `list` into a tile → renders as a mini-list widget. Drop a `loggable` → renders as count + log button. Per-behavior tile renderer (NS-1 reusable)
- **Default tile shape:** 2-wide-as-widget assumption — does that align with M1-S10 widget-preview submenu, or is dashboard grid a different cell model?
- **Edit vs view mode:** lock by default with explicit edit toggle, or always editable with confirmation on dangerous moves?
- **Community views:** later concern — share what (filter_config + display_config + tile arrangement)? Import as starter template? Privacy: are item references stripped on share?
- **"Mode" concept** (e.g. "Shopping Mode") — a dashboard / view bundle that user enters as a temporary app state. Open questions: triggered manually or automatically (location, time, label match)? Locks navigation to mode-relevant surfaces while active, or just changes the home screen? Persists state across sessions or resets on exit? Relationship to dashboards — is a mode = dashboard + activation rule + scope, or a separate primitive?
- **NS tension:** NS-1 (reusable — every tile is an existing primitive) vs NS-2 (earn complexity — drag-drop grid is a heavy surface) vs NS-9 candidate (progressive disclosure — power belongs in model, not default UI)
- **Relation to M1-S10:** views + widget-preview submenu are upstream primitives. Dashboard composition layers on top. M2 territory likely

Adjacent existing work to load:
- `data-model.md` `views` table (existing primitive)
- `M1-S10-prep.md` (views + widget-preview submenu — direct upstream)
- `backlog.md` "Custom views — filter + display config UI" + "Native OS-level widgets"
- `backlog.md` "Tracker modules — bundled view + per-log metadata + custom render" — related (modules are domain-specific bundles; dashboards are user-composed bundles)
- Brainstorm entries: per-person-org, smart tags — both feed dashboard composition (org as pre-built dashboard? smart-tag as live tile?)
- User story (in another chat, not yet in repo) — pair with that when it lands

---

### Person / role assignment — assignee, subject, responsible party

**One-liner:** First-class "person" concept that any item or grouping can be linked to in one or more roles (responsible party, subject, observer, …) — independent of whether that person is an app user.

**Source:** User's original deepdive submission briefly mentioned "items associate to people"; M1 competitive research Bite 16 (kid agency loops) re-surfaced. Family apps all bake assignee in but tie it 1:1 to an account. User wants person decoupled from user account.

**Status:** `promoted-to-dec-0022` (2026-05-17, S6.9 dispatch). Outcome: 6-role enum on 2 axes (permission `{owner, editor, logger, viewer}` + semantic `{subject, actor}`); `people` + `item_people` tables shipped via migration_013 + `person-self` seed; M1 = identity-only (permissions/UI/smart-defaults/backfill deferred to M2 family-mode). See [dec-0022](decisions/0022-people-primitive.md) for full key_locks + M1/M2 boundary.

**Notes:**

User's framing (2026-05-05):
- A "person" exists as its own concept. May or may not map to an app user (real-life person tracked even if they don't have an account)
- Items / groupings link to people via **role** (not just "assignee" — multiple role kinds): responsible party, subject, observer, …
- "Or whatever else I'm missing" — role taxonomy itself is a brainstorm output

Brainstorm prompts:
- New entity: `people` table (id, name, color, optional `user_id` FK)? Or just a label_type?
- Role: a column on a join table (`item_people(item_id, person_id, role)`), or a separate label_type per role, or a single "people" label_type with a role attribute on the assignment?
- Cardinality: one item → many people in many roles, OR one person → many items? Both, but which surface drives the UX?
- Relationship to per-person color (Bite 14 brainstorm) — same color palette? Person color = top-level-org color when person is the org axis?
- Migraine story (US-010 in `docs/user-stories/`) — kid's ear-infection course tracks **subject = kid** even though kid isn't an app user. Validates "person ≠ user"
- Chore rotation: "whose turn?" derived from `action_logs.last_actor` over the assigned-people set (parked discussion in deepdive already noted)
- Privacy / sharing implication when a person IS a user — does linking them grant read access? (M2 family-mode territory)
- M1 implication: if `person` is its own entity, does M1 ship a single hardcoded "self" person, or skip until M2? Affects whether assignment fields are designed-for-future or punted entirely

Adjacent existing work to load:
- `M1-deepdive-types.md` parked: "Full chore support readiness — primitives plan" (assignee mapped to M2+ people table)
- `M1-deepdive-types.md` parked: "Item motivation framing (have to / want to / neutral)" — motivation may interact with role (chore → assignee, habit → subject = self)
- `backlog.md` "Sharing / permissions model — M2 family-mode" — `actor_user_id` already on `action_logs`
- Brainstorm queue entry "Per-person organization + hierarchy + color resolution" — tightly coupled (person is a top-level org axis)
- User stories: migraine + ear-infection scenarios reference subject-of-tracking pattern

**Likely paired with the per-person-org entry.** Person-as-entity is the data layer; per-person-org-label is the surface. Brainstorm them together or in sequence.

---

### Smart tags / tag groups — rule-based auto-assignment

**One-liner:** Tags that get assigned (or grouped) automatically by rules — text-match, label combinations, time conditions, behavior state — instead of manually picked at create time.

**Source:** M1 competitive research Bite 15 + user follow-up to Bite 14 (2026-05-05). Apple Reminders' smart-list pattern + user's mention of `SmartTag1(PriorityHigh + Due Today/Tomorrow) = RED` as a color-override source.

**Status:** `untouched`

**Notes:**

User's partial example (got cut): "Text match `contains any ['Child1'` ..." — suggests rule examples like:
- Text match: name contains `Child1` OR `Child2` → auto-assigns `Kids` smart tag
- Label combo: `priority:High + due ≤ 1d` → auto-assigns `Urgent` smart tag (drives red color override per Bite 14)
- (More rule shapes user wants — to capture in brainstorm session)

Brainstorm prompts:
- Smart tag = saved filter (a `views` row), or a separate primitive that *materializes* tag assignments? Same primitive used differently, or different shapes?
- Rule grammar: text-match (contains / equals / regex), label combo (AND / OR / NOT), time conditions (due in N days, last-actioned > N days), behavior state (has goal / unmet today)? Which subset for M1?
- Tag-of-tags ("group" pattern) — `Kids` group includes `Child1` + `Child2` — schema as recursive label, or a saved filter, or a label_type with allows_multiple-roots?
- How does smart-tag interact with user-applied tag? Override / coexist / merge?
- Are smart tags stored (cached assignment row) or always-derived (compiled at read time)? Performance vs freshness tradeoff
- Decision 0001 (labels are developer concept) — smart-tag still a label in code, but UI distinguishes "you tagged this" vs "system tagged this because of rule X"?

Adjacent existing work to load:
- Decision 0001 / 0002 / 0004 (labels three-layer pattern)
- `data-model.md` `views` table (`filter_config` recursive AND/OR tree — already exists)
- `M1-S10-prep.md` (smart-list / saved-filter direction)
- Brainstorm queue entry "Per-person organization + hierarchy + color resolution" — tightly coupled (color overrides depend on smart-tag mechanism)

**Likely paired with the per-person-org entry.** Both touch the label system + views compiler. May be one brainstorm session that splits into two outputs.

---

### Per-person organization + hierarchy + color resolution (TickTick-style)

**One-liner:** Top-level organization label (per-person, per-area, per-context) with master color, hierarchical aggregation, and tag/smart-tag color overrides — driving widgets, views, and visual coding across the app.

**Source:** M1 competitive research Bite 14 + user's lived workflow in TickTick (2026-05-05). User uses TickTick today for custom family calendar sync — Google custom calendars → TickTick auto-creates list per calendar → tag with `[name]` for on-the-go capture → smart-list aggregation to parent ("Kids") → widget/view scope = individual / parent / exclude.

**Status:** `partially-promoted` — partial dependency on [dec-0020](decisions/0020-ui-object-storage.md) (2026-05-16). Walk during ui-object-architecture session found: layers 1-3 (master color, tag override, smart-tag rule output) land in existing slots (`labels.color`, `views.filter_config`/`display_config`). Only "user-defined schemes/modes as overlay objects" earns dec-0020 entry, and that need overlaps strongly w/ entry #15. Refine the remaining smart-tag rule + hierarchy aggregation pieces separately when sprint scheduled.

**Notes:**

User's TickTick pattern (currently working):
- Google custom calendar `Child1` syncs into TickTick as a list automatically
- Quick-capture event tagged `[Child1]` surfaces under that list
- Parent grouping `Kids` aggregates `Child1 + Child2` automatically
- Widget / view: select individually, select parent ("Kids only"), or exclude mode

User's proposed model:
- One **top-level organization label** per item (label type TBD — could be a new label type or repurpose existing)
- Each value gets a **master color**: `INBOX [Default]`, `Child1`, `Child2`, `Dad`, `Mom`, `House`
- **Tag overrides** master color (e.g. `tag:School` = yellow)
- **Smart-tag overrides** further (e.g. `priority:High + due in 0-1d` = red)

Brainstorm prompts:
- Is "top-level organization label" a true hierarchy, or flat-with-aggregation? Where does our `labels`/`label_types` model fight a real tree?
- Existing `label_types` has `applies_to` + `allows_multiple` — does top-level-org need a new constraint (`is_primary` / `single_root`)?
- Color resolution waterfall — master → tag override → smart-tag override → behavior-hue fallback. Do we want this layered, or one source-of-truth at a time?
- "Smart tag" implies rule-based label assignment — separate from `views` (saved filters)? Or same primitive used differently?
- Aggregation primitive: how does `Child1 + Child2 → Kids` happen? Parent label with children labels (new schema), or tag-of-tags, or `views` with scope=label?
- Per-person palette already reserved in design tokens (5 colors). Same palette for non-person top-level orgs (House, Inbox, Project)?
- M1 implication: if top-level-org and smart-tag patterns surface here, they probably influence M1-S10 (views) design — even if M1 is single-user
- Decision tension: NS-1 reusable (one label primitive vs many) vs NS-3 user mental model (hierarchy is a real thing users think in)

Adjacent existing work to load before brainstorming:
- Decision 0001 (labels are developer concept) — three-layer pattern
- Decision 0002 (label default types and seeds)
- Decision 0004 (label surfaces)
- `data-model.md` `label_types` / `labels` / `label_assignments`
- `backlog.md` "Sharing / permissions model — M2 family-mode"
- `M1-S10-prep.md` Today/Anytime/Someday forward-plan note (system tag direction overlaps)

---

### Per-item pd scoping vs global property_defs

**Type:** `idea`

**One-liner:** Custom fields like `pd-psi_start` / `pd-psi_end` for a Filled Tires tracker today must be added to global `property_defs` w/ `allowed_kinds` JSON gate — there's no mechanism for "this pd exists only for this item." Question: should custom fields be visible only to owning item, or stay globally registered w/ practical scoping via naming convention + per-log-fields config list?

**Source:** M1-S6.10 sprint-start dogfood scenario walk (2026-05-17). User provided Practice Organizer list w/ "Filled Tires" tracker capturing PSI start / end per fill. Today's path: add pds to global `property_defs`, name them `pd-psi_start` / `pd-psi_end` (intent-scoped via naming), reference in tracker's `behavior_config.per-log-fields.fields = ['pd-psi_start', 'pd-psi_end']`. Friction: pds technically reusable globally; any future regular-kind item could carry them. Architectural Q surfaced during F5 scope walk — user asked "did we account for adding custom fields and assigning them as allowed only for item adding field to or global?"

**Status:** `resolved` — graduated to `docs/decisions/0025-custom-field-storage.md` (2026-05-17). User proposed refined option B′ (parent_item_id + locked_to_parent flag on property_defs) which resolves both A's collision risk and B's lost-reuse path via a single sharing-flag promotion mechanic. Lands as dec-0024 Xc deliverable #5 (S6.13).

**Notes:**

Two shapes on the table:

- **A. Stay global, scope via convention.** Naming convention + `behavior_config.per-log-fields.fields` list = practical per-item scope. Pros: zero schema change, matches dec-0014 + dec-0019 lock (pds are global registry). Cons: collisions possible (two items both want a `pd-temperature`); creation UX doesn't show "your custom fields"; multi-item reuse of a custom-named pd is accidental.
- **B. Per-item pd scoping.** New mechanism — pd row carries `owner_item_id` (nullable; null = global system pd). Pros: clean creation UX ("add a custom field to THIS item"); collision-free namespacing per item. Cons: new schema mechanism; need to decide what "global vs per-item" means when reused across user-created items.

Brainstorm prompts:
- How often does user actually create a custom field? Dogfood signal needed before committing to (B)'s schema cost.
- Does "shared custom field across multiple items" become a real use case (e.g., temperature on multiple thermal-tracking items)? If yes → per-item scoping is too restrictive; need namespace primitive instead.
- Per dec-0019 NS-1: same pd reusable across kinds via `allowed_kinds` JSON. Does per-item scoping break that pattern?
- Could `pd-ui-*` graduation rule (dec-0020 three-tier) extend to custom domain pds? In-memory default → seeded per-item → graduated to shared.

Adjacent existing work to load:
- `docs/decisions/0014-item-property-storage-architecture.md` — property_defs as global registry
- `docs/decisions/0019-occurrence-as-item.md` — `allowed_kinds` JSON gate (kind-level, not item-level)
- `docs/decisions/0020-ui-object-storage.md` — `pd-ui-*` three-tier graduation rule
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — Tracker / Habit creation flow w/ per-log-fields capture form

**M1 implication:** F5 dogfood seed (Practice Organizer) uses path A for Filled Tires placeholder ("countable" only, no PSI capture in M1). Real Filled Tires PSI capture form is out of M1-S6.10 scope per Won't-do. Walk when dogfood produces real friction signal.

**Side-quest of:** M1-S6.10 sprint-start F5 widget-stub dogfood scenario walk (2026-05-17).

---

### Hide-if-logged-within-rule — generalized auto-hide derivation

**Type:** `idea`

**One-liner:** Items that should disappear from a surface after one log in current cycle ("Saw That Weird Thing" tapped once on Wednesday → hide from Practice widget for rest of practice) want a generalized `hideIfLoggedThisCycle` derivation predicate + `object_settings` overlay — could subsume the per-(list × item) `completable_within_list` override pattern locked at F5.

**Source:** M1-S6.10 sprint-start F5 widget-stub dogfood walk (2026-05-17). User said: "weird thing is mountable in general, but would like to mark complete within list and hide. could end up being a hide if logged within rule. ok to defer if too complex, push to brainstorm post sprint." Captures a generalization candidate the locked `completable_within_list` override gestures at — auto-hide derived from log presence in current cycle window rather than explicit per-membership completion flag.

**Status:** `untouched`

**Notes:**

Two shapes on the table:

- **A. Explicit completable-within-list override (current F5 lock).** object_settings row per-(item × list) carrying `completable_within_list: true`. Tap inside list = sets per-cycle completion flag (where? membership row? object_settings cycle-scoped row? TBD). Hides on widget when flag set + cycle current. Pros: explicit user control; clear UI. Cons: redundant w/ "did the user log this in current cycle?" — derivable from existing action_logs + cycleWindow derivation.
- **B. Hide-if-logged-within-rule derivation.** New derivation `hideIfLoggedThisCycle(item_id, surface_id)` → boolean. Reads: action_logs (any field_set for item in current cycle window per parent list's cycleWindow), plus `object_settings.hide_if_logged` flag per-(item × surface). Pros: no new flag state to maintain — pure derivation. Composable w/ other auto-hide cases. Cons: tighter coupling between dashboard render + derivation chain; perf cost on widget render (one cycle-aware log query per item).

Brainstorm prompts:
- Could this subsume per-(item × surface) explicit-completion-state entirely? I.e., dashboard "completed today" = derivation, not stored state.
- Touches dec-0013 derivations registry — would add a 19th derivation. Does it want union or intersection `appliesTo` (per F2 lock)?
- Per dec-0020 NS-4 carve-out: object_settings holds the `hide_if_logged` flag (UI pref); derivation runs against action_logs (domain state). Two-layer architecture.
- Does this generalize beyond list-membership? E.g., "hide from dashboard if logged today" as a per-item setting w/ no parent list?
- Naming: `hideIfLoggedThisCycle` vs `autoHideOnLog` vs `tapOnceOnlyPerCycle` — user-mental-model framing matters per NS-3.

Adjacent existing work to load:
- `docs/decisions/0013-derivations-registry.md` — derivation pattern; F2 Amendment 2026-05-17 (`appliesTo` shape-union variant)
- `docs/decisions/0020-ui-object-storage.md` — object_settings overlay model
- `docs/sessions/M1-S6.10-prep.md` — F5 lock w/ explicit `completable_within_list` per-(item × list) override (the simpler version this would generalize)

**M1 implication:** Out of M1-S6.10 scope. F5 locks the simpler `completable_within_list` shape; this brainstorm is the generalization candidate for a later sprint if "Saw That Weird Thing" + similar tap-once items proliferate. Walk if dogfood surfaces multiple instances wanting the same pattern.

**Side-quest of:** M1-S6.10 sprint-start F5 widget-stub dogfood scenario walk (2026-05-17).

---

## Entry format example

---

## Entry format example

```markdown
### {Concept name}

**One-liner:** {one sentence — what's the idea}

**Source:** {where it surfaced — research bite, conversation, dogfood note, etc.}

**Status:** `untouched`

**Notes:** {optional — relevant context, related work, open questions}

---
```
