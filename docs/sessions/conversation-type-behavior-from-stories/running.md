# Conversation: type-behavior-from-stories

Started: 2026-05-06
Last resumed: 2026-05-07
Parent: docs/sessions/conversation-deepdive-item-types/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Children: friday-logoff-deepdive (started 2026-05-07, **WRAPPED PERMANENT 2026-05-11** — all 8 tensions closed; cross-cutting locks consolidated into `synthesis-paired.md` §"Friday-logoff deepdive locks"; net architecture deltas landed in dec-0013 / dec-0016 / data-model.md / ui-map.md / backlog.md / M1-S6.5-prep.md via reconcile commits 2b96b1c + 2c58208. dec-0016 (Item lineage architecture) born from T2 lock.)

**Purpose.** Side-quest spinoff of `deepdive-item-types`. Walk all 25 user-stories in `docs/user-stories.md` to populate four output catalogs that drive M1-S6.5 (type/behavior cleanup) implementation. End-state: `data-model.md` + `ui-map.md` (or new `item-types.md`) + decision 0013 + `behavior_types` schemas all reflect the synthesized truth, ready for S6.5 code work.

**Locked axes (from parent deepdive plan walk):**
- **Walk traversal:** story-by-story, linear through `user-stories.md`. Burn fast through closed stories ("fits existing behaviors"); spend depth on the ~18 with `Gaps surfaced` sections.
- **Output shape:** matrix doc as working artifact (lives in this convo's `## Drafts`), then split into canonical homes when complete.
- **Scope:** all 25 stories, not just gappy ones — closed stories validate the existing-behavior coverage.
- **Output placement:**
  | # | Output | Lands in |
  |---|---|---|
  | 1 | User-facing types | `ui-map.md` section OR new `docs/design/item-types.md` (decide during walk) |
  | 2 | Behaviors catalog | `data-model.md` §4 |
  | 3 | Properties (config schemas) | Code — `behavior_types` seed migration + JSON Schema entries (lands in S6.5 code phase) |
  | 4 | Derivations | Decision 0013 (transition to `accepted`) + `data-model.md` note + `src/derivations/` scaffold (lands in S6.5 code phase) |

**Sprint home:** [M1-S6.5-prep.md](M1-S6.5-prep.md). This convo's matrix outputs feed that sprint's scope; S6.5 implementation phase consumes the synthesized catalogs.

**Anchors carried forward from parent deepdive (already settled):**
- 3 backend behavior anchors: `loggable` (renamed from `recurring_habit`), `scheduled`, `completable` (NEW). Plus supporting: `list`, `alertable`, `countable` (may collapse).
- "Type" = derived from `behaviors[]` array + config presence, not a stored column.
- 9 PDF user-types collapse to ~5 user-facing creation entries: `+ Note` · `+ To-Do` · `+ Event` · `+ Tracked Item` · `+ Habit`. Reminder TBD.
- `done` = derived, not stored. Catalogued as derivation per decision 0013.

**Where to start (resume entry).**
1. Open `docs/user-stories.md` at top.
2. For each H2 story: extract behaviors needed, properties needed, derivations needed. Closed story = one-line entry. Gappy story = depth pass.
3. Write into the matrix in `## Drafts` (story = row, columns = behaviors / properties / derivations / user-type / notes).
4. After all 26 walkable stories done: split matrix into the 4 canonical homes per the placement table.
5. Update decision 0013 to `accepted` once registry shape locks. Update behavior_types seed migration plan in S6.5-prep.

**Parallel-window walk (2026-05-07).** 30 H2 stories; 4 marked `*(planned — M1-S7/8/9/10)*` deferred. 26 walkable.

- **This doc (matrix in `## Drafts`):** all 26 walkable stories walked here on 2026-05-07. Walk attribution kept inline per-row but irrelevant downstream — matrix is unified working artifact.
- **Other parallel window:** writing to a separate doc (path TBD on his return). Independent walk of same 26 stories — used as cross-check / second-opinion source. Status: **still working** (2026-05-07).
- **Pending sync:** when other window finishes → compare both walks → reconcile / merge / surface disagreements → then split into 4 canonical homes per placement table.

**Window A findings (beyond original parent-deepdive anchors):**
- **New `action_logs` schema dimensions surfaced:** `list_id` (stories 3, 7 — list-context-on-log for analytics); `event_type` (story 13 — purchase vs usage discrimination); `quantity` (story 13 — par-list +1/-1).
- **New behavior candidates:** `stockable` (story 13 — par level + current count; may collapse to `loggable` config); `assignable` (story 11 — people primitive, M2).
- **New concepts requiring primitive decisions:** list-as-template vs list-as-instance (story 9 — lifecycle + reuse); recurring slot ≠ recurring item (story 12 — meal plan); interval / start-end pairing (story 10 — migraine duration).
- **Cluster D (per-log metadata) confirmed needed** by story 10 (severity/aura/dose/mood) and story 13 (quantity).
- **NFC binding confirmed not a behavior** — separate `nfc_tags` entity (story 5).
- **Heavy-gap stories deferring to M2+:** 9 (template/instance), 11 (people + kiosk + reward), 12 (meal plan module), 13 (shopping mode + stockable). For S6.5 scope, these confirm anchors are sufficient and park new primitives to backlog/decisions.

**Window C findings (2026-05-07):**
- **Cluster A resolution:** stories 20 (date-bounded), 21 (count-bounded), 22 (compose) confirm — `date-bounded` and `count-bounded` are **separate composable behaviors**, NOT flags on `completable`. Story 22 explicitly composes both. **Lean: add 2 new behaviors (`date-bounded`, `count-bounded`) for S6.5.**
- **Cluster D resolution:** story 26 is the foundational story for per-log metadata primitive; stories 10, 13, 25 all depend on it. Schema choice (per-item field defs in `behavior_config` JSON vs new `field_definitions` table) — open, but data points lean toward starting with JSON now (matches Critical Rule 10) and promoting if query patterns demand it.
- **Module abstraction (story 25) = convention, not new behavior** — bundle of `loggable + Cluster D + view template`, sitting on top of story 26's primitive. M2+ for M1 scope.
- **Project pattern (story 24) = composition, no new behavior** — `list + date-bounded + completable` + auto-complete derivation. Brainstorm queued for "project module" capture-flow wrapper.
- **Lifetime tracker (story 23) = List w/ derived header**, not new behavior. Confirms parent-aggregates-from-children is a derivation pattern, not a schema change.
- **Auto-archive on completion** (stories 20, 21, 22, 24) — items don't auto-archive today; needs new derivation/lifecycle rule. Park to S6.5 prep.

**Window D findings (2026-05-07) — recurrence-edges cluster:**
- **`action_logs` schema cluster confirmed** (stories 13, 15, 16): add `event_at` (separate from `created_at`), `is_backfilled`, `event_type` (purchase / usage / pause_start / pause_end / generic), `quantity`. Treat as one schema migration in S6.5 prep.
- **`scheduled` behavior config extensions (no new behaviors):**
  - `allow_early_completion` flag (story 14)
  - Multi-slot grammar — `slots[]` w/ weekday-keyed times (story 17)
  - Richer recurrence rule — interval/N-day, weekday-subset, monthly-nth-weekday (story 18, RFC 5545 RRULE territory)
  - EXDATE-style exceptions (story 15)
- **Per-instance override primitive (stories 17, 19):** new storage shape — `(item_id, occurrence_date, override_payload)`. Shared between slot-level edits (17) and single-instance edits (19). Open question: series-split = item-clone vs versioned config.
- **Pause-as-event** (story 15): aligns w/ `action_logs.event_type` schema work — pause_start / pause_end fit the same column rather than separate field-on-item.
- **5-state history-strip** (story 15): hit / miss / excused / non-day / paused — UI-side derivation requirement.
- **Confirms behavior anchors stable:** Window D added zero new backend behaviors. All 6 stories extend `scheduled` config or add `action_logs` schema dimensions.

Both windows append rows to the matrix in `## Drafts`. Row key = story name → no collision. Final sort by line# after both windows finish.

**Cross-window synthesis (2026-05-07):** [`synthesis.md`](synthesis.md). Cross-checks A/C/D findings, identifies convergent vs single-source primitives, resolves Cluster A open question (date- and count-bounded = separate composable behaviors), and proposes 6-phase S6.5 implementation order. **Caveat (post-hoc):** built on top of the consolidated matrix, NOT on two parallel walks. Several "leans" in §6 were unilateral calls by Window B — treat as data points pending group review, not group decisions. Read before writing M1-S6.5-prep scope.

**Window B raw walk preserved:**
- Rows: [`walk-windowB.md`](walk-windowB.md) (stories 14-19)
- Synthesis: [`synthesis-windowB.md`](synthesis-windowB.md)
- Window B's pass at A range (stories 1-13): [`walk-windowA.md`](walk-windowA.md)
- Window B's pass at C range (stories 20-26): [`walk-windowC.md`](walk-windowC.md)

**Paired row-by-row synthesis (2026-05-07):** [`synthesis-paired.md`](synthesis-paired.md). Per-story convergent / divergent / lean reconciliation of consolidated matrix vs Window B's three sub-walks. Cross-cutting locked-leans + 7 still-genuinely-open Qs. Authoritative input for S6.5-prep + decision 0013. **Caveat:** his sub-walks were post-exposure (not pristine parallel) — convergence = "survives informed second pass," not "two independent walks agreed."

**4-category review walk (in progress, 2026-05-07).** User-facing review of all 26 stories mapped to 4 architecture categories from the Output Placement table:

1. **Type** (ui-map.md or new `docs/design/item-types.md`)
2. **Behaviors** (data-model.md §4)
3. **Properties** (config schemas — `behavior_types` seed migration + JSON Schema)
4. **Derivations** (decision 0013 + `data-model.md` notes + `src/derivations/` scaffold)

**Format per story (locked w/ user 2026-05-07):**
```
**N. Story name** — one-line story description (what + key paths).

**Synthesized:** terse summary of paired-synthesis row finding (what + his additions if material).

- **Type:** ...
- **Behaviors:** ...
- **Properties:** ...
- **Derivations:** ...
- **S6.5:** specific work item(s) for prep doc / decision 0013 / migration / derivation lib.
```

Pace: 1 story per turn for comment. Source = `synthesis-paired.md`.

**Walk progress (2026-05-07):**
- Done in target format: stories 1, 2 (chat history only — not persisted; re-derive from paired-synthesis on resume).
- Pending: stories 3 → 26 (24 left).
- Resume entry point: present story 3 in target format, then 4-26 sequentially.
- Decisions surfaced during walk go into S6.5 prep doc + (when applicable) into open-Qs list below.

**Dogfood lessons (parallel-windows workflow, 2026-05-07) — for handoff.** First attempt at running two windows on the same conversation slug failed as a parallelism dogfood. Capture for next time:
1. **Shared `## Drafts` matrix → edit collisions.** Both windows tried to append to one table; concurrent writes triggered repeated "file modified since read" errors. **Fix:** each window writes to its OWN sub-doc from the start (`-windowA.md`, `-windowB.md`). Parent doc keeps an index pointing at sub-docs. Merge happens at synthesis time, not during walk.
2. **State block got rewritten across windows, losing attribution.** Window split labels drifted (A/B/C → A/B/D + C → "this doc + other doc"). **Fix:** State block is append-only during parallel work; each window's findings get a fenced block tagged with author + timestamp; reconciliation is a separate explicit step.
3. **One window deleted "redundant" parallel evidence.** I deleted my Window B sub-doc when its rows duplicated other window's rows — losing the parallel-walk artifact that was the whole point. **Fix:** never delete parallel-walk evidence. Redundancy IS the signal — convergence between independent walks is the validation. Archive, don't delete.
4. **Synthesis built on consolidated matrix is NOT peer review.** Without two truly independent walks, "cross-window synthesis" degrades to single-walk meta-analysis with simulated conflicts. **Fix:** synthesis only when two parallel artifacts exist; otherwise label as meta-analysis and don't claim peer review.
5. **Aggressive leans without parallel data → unilateral calls.** Synthesizing without a second voice produced confident leans on 11 open questions that should have stayed TBD. **Fix:** when only one walk exists, "lean" is not a valid output — either "TBD" or "data points on each side."
6. **Process suggestion for next parallel-window run:** start with `/pm-conversation-start {slug}` per window (not branching mid-thread); each window writes `-windowX.md` from the start; parent doc has only the index; reconciliation is its own step at the end. The shared-matrix model (which felt clever) is the failure mode.

**Open questions to resolve during walk:**
- Final placement: `ui-map.md` section vs new `docs/design/item-types.md`?
- Should `countable` survive as standalone behavior, or collapse to `loggable` config?
- Reminder taxonomy — standalone type or sub-feature of another?
- Bound-completion (date / count / either) — config on `completable` (lean) vs new behaviors? (Cluster A from parent deepdive)
- Per-log metadata primitive (Cluster D from parent) — `items.features` JSON now, promote to `field_types` later? Confirm during walk.

---

## Sub-docs

- `walk-windowA.md` — Window A's pass at stories 1-13
- `walk-windowB.md` — Window B's pass at stories 14-19
- `walk-windowC.md` — Window C's pass at stories 20-26
- `synthesis.md` — first cross-window synthesis (caveat: built on consolidated matrix, not 2 independent walks)
- `synthesis-windowB.md` — Window B's synthesis of his B-range walk
- `synthesis-paired.md` — paired row-by-row synthesis (authoritative for S6.5-prep + dec-0013)

---

## User Notes

- **Story 3 implication:** `countable` is not a property. `count` derived from `action_logs` on any `loggable` item — no separate behavior or config key needed. Reinforces open Q "should `countable` survive standalone" → lean: collapse / drop.

---

## Parked

_(none)_

---

## Drafts

**Matrix (populate story-by-story during walk; row key = story name):**

| Story (H2) | User-type at creation | Behaviors needed | Properties (config keys) | Derivations needed | Notes / gaps |
|---|---|---|---|---|---|
| 1. First launch | _(none — empty state)_ | _(none)_ | _(none)_ | _(none)_ | Empty dashboard surface; "+" FAB; drawer toggle. Closed. |
| 2. Creating an item | All 5 entries (+Note / +To-Do / +Event / +Tracked Item / +Habit) | Any combo (`loggable`, `scheduled`, `completable`, `list`, `alertable`, `countable`) | `name`; behavior-specific config slots emerge as behaviors picked | type-label (derived from `behaviors[]` + config presence) | Universal create form; multi-behavior pick; labels (priority/tag/status) at creation per [dec-0004](../decisions/0004-label-surfaces.md). **Open:** are 5 entries presets that pre-select behaviors, or single "+" with empty picker? Paths show single "+" with behavior picker — implies presets are launch-shortcuts, not separate forms. |
| 3. Daily logging loop | Any `loggable` item | `loggable` (two-tap armed-state writes `action_logs` row per [dec-0003](../decisions/0003-interaction-model.md)) | none on item; arm timeout (3s) likely global, not per-item config | `last-logged-at` ("Xm ago"), `streak`, `count`, `current state` (quick-details fields) — all derived from `action_logs` | Behavior-agnostic mechanic — every loggable row gets the same arm/log/cancel/switch surfaces. **Open:** list-context-on-log — does `action_logs` get a `list_id` column to capture which list user logged from? "silently captured for later analytics" implies yes. Confirm schema. |
| 4. Logging via NFC | Any `loggable` item with bound NFC tag | `loggable` (NFC = same pipeline as right-half tap → `action_logs` insert) | none on item — NFC binding lives in separate `nfc_tags` entity, not behavior config | same as #3 (last-logged, streak) | NFC scan → resolve UID → resolve `item_id` → log. Edge cases: unbound → register prompt; orphan → alert no-op; cold-start → deferred process post-DB-init. NFC is **not** a behavior — separate relation. Confirm. |
| 5. Registering NFC tag | Any item (tag binds to `item_id`) | _(none on item)_ | `nfc_tags` row: `uid`, `item_id` (separate table) | _(none)_ | Settings flow + alert-driven flow + edit existing. Reinforces: NFC binding is a separate entity, not a behavior on the item. No `nfc_taggable` behavior added. |
| 6. Drilling into item | Any item | _(none — access pattern, not behavior)_ | _(none new — Item Detail composes existing relations)_ | list-memberships (from `item_lists` relation); label chips (from `label_assignments`); per-behavior reporting modules (history / goals / calendar — surface in respective stories) | Pure nav/access story. Item Detail = composition surface for label chips + list-membership chips + behavior-shaped reporting. No new behavior signal here. |
| 7. Working with lists | List preset (item with `list` behavior) | `list` (container; nests recursively) | list members via relation (e.g., `item_lists` membership table); no member-count config — derived | list-context-on-log (log captures `current list` for analytics); member rows render with their own behavior signatures | Lists = items w/ `list` behavior, no separate table per [Critical Rule 2]. Tap on list row navigates instead of arms (per story 2). **Open:** can a list also be `loggable` (e.g., "Morning routine" list logs all members on a single log)? Not explicit — flag for cluster review. |
| 8. Labeling items | Any item | _(none — labels orthogonal to behavior per [dec-0001](../decisions/0001-labels-are-developer-concept.md))_ | label-assignment rows: `(item_id, label_id)`; label values managed in Settings (Tags / Priority / Status as three distinct features per dec-0001) | chip rendering on rows (color-coded by label value) | Word "label" never in UI — surface as Tags + Priority + Status. 4 access patterns: creation form / QuickActionSheet / EditItem / Manage values (CRUD on color + name + delete). Behaviors and labels stay separate per [Critical Rule 3]. |
| 9. Friday logoff (weekend goals) | List preset (the bundle); To-Do preset (per-item, completable + deadline-inherited); Habit preset (recurring sub-task) | `list` (group), `scheduled` (deadline on list — Monday 8AM), `completable` (per-item "Mark done"), `loggable` (recurring sub-task), Priority label. **No new behavior.** | `list.deadline` (Mon 8AM); `list.child_visibility` (internal/external, hardcoded cascade v1); per-member inherits implicitly; recurring sub-task has own `scheduled.recurrence` (weekdays); Priority label per item. **Lineage primitives (dec-0014 + T2 lock, 2026-05-08):** `items.cloned_from_id`, `items.origin_id` (carry-forward), `items.is_template` (replaces prior lean `list.reusable_template`). Property fallback on read through `origin_id` (1 hop). | `done` (from `action_logs` per dec-0013); `list_aged_out` (deadline + now()); `visibility filter` (auto-hide aged-out); `soft_due_hint` (implicit inheritance mode, story 9); analytics: completion-rate-by-priority over `WHERE origin_id=X` aggregate (cross-clone, single-pass). | **Post-fork resolution** (see `conversation-friday-logoff-deepdive/handoff.md`): (a) deadline propagation = implicit inheritance mode (vs story 24 display-only). UX call still open. (b) template-vs-instance **resolved** → universal `is_template` + pointer lineage; recurrence = behavior-driven (`list + scheduled.recurrence` → clone-per-cycle, `scheduled.recurrence` alone → log-per-occurrence); lazy materialization (ghost cycles). (c) sub-task survival = independent lifecycle if child has own `scheduled`. (d) analytics surface still TBD. Checklist (CSV 5.1) = system `property_def(name="checklist", type="json_array")` per dec-0014 — not behavior. |
| 10. Migraine tracking | Tracked Item (loggable), Habit (scheduled + alertable), Note (per-event annotations) | `loggable` (Migraine, triggers, meds), `scheduled` (daily preventative), `alertable` (missed-dose nudge) | `scheduled.recurrence`; `alertable.window`; **per-log metadata: severity / aura / dose / mood — Cluster D primitive** (currently `action_logs.note` only); start/end duration — possible new `interval` primitive or paired-log pattern | streak (daily preventative); correlation/pattern detection (gap, out of M1); 90-day report (gap, out of M1); `done`-equivalent for migraine end (gap — start/end pairing) | Heavy-gap story. Lifted gaps: (1) per-log metadata UI = Cluster D; (2) start/end pairing = potentially new primitive; (3) edit past logs = UI gap; (4) correlation = out-of-M1; (5) doctor-readable export = out-of-M1; (6) per-event notes UI uses existing `action_logs.note`. |
| 11. Family chores (kitchen display) | Habit (loggable + scheduled + assignee) | `loggable`, `scheduled` (weekly recurrence), Tag `Chore`; future: `assignable` (people primitive, M2); reward/star-aggregate-trigger (TBD primitive) | `scheduled.recurrence`; `assignee_id` (people primitive — M2 schema); reward threshold config (TBD) | completion-rate-per-kid (analytics, cross-entity); star-count aggregate-to-trigger derivation (reward); kiosk-mode visibility filter | No new M1 behaviors — `loggable + scheduled` covers chore mechanics. Gaps explicitly out-of-M1: (1) people primitive M2; (2) reward primitive TBD; (3) kiosk mode + (4) widget surface = M2+ (D3 mixed-board); (5) multi-user/profile primitive; (6) celebration animation. Park to M2 backlog. |
| 12. Basic meal planning | Tracked Item (meal in library, Tag: Meal); List preset (grocery list output) | `loggable` ("Mark cooked"); `list` (meal library = list of Meal-tagged items, grocery list = list); **NEW concept: recurring slot** (slot has recurrence, not item) | ingredients on meal item — **TBD primitive** (sub-items vs notes vs structured field); slot assignment = `(day, slot, item_id)`; slot-recurrence rule | weekly grid view (Mon–Sun × dinner); grocery-list aggregation across planned meals (cross-entity op) | Heavy gaps. Confirms `loggable + scheduled` insufficient — meal-plan needs new surfaces: (1) ingredient primitive; (2) day-slot scheduling (slot-recurrence ≠ item-recurrence — new concept); (3) weekly grid view; (4) aggregation op; (6) recurring slot vs recurring item — new mental model. Likely M2+ module. |
| 13. Grocery shopper companion | Tracked Item w/ stock-count (par-list); List preset (shopping list); meal-plan view from #12 | `loggable` w/ event-type discrimination (purchase vs usage — **new field on `action_logs.event_type`**); **NEW: `stockable` primitive** (par level, current count, +1/-1); quantity-on-log — **new field `action_logs.quantity`** | `par_level` (target stock); `current_count` (derived from purchase − usage logs); last-purchased timestamp (derived from latest purchase log); ingredient↔item links (from #12 ingredient primitive) | `current_stock` (purchase − usage aggregate); `last_purchased_at` (latest purchase log); `days_since_purchase`; List section as view over this-trip's purchase logs (no separate write); live re-aggregation when meal plan edits mid-trip | Heaviest-gap story. New primitives surfaced: **(a) action_logs.event_type** (purchase / usage / generic) — schema change; **(b) action_logs.quantity** — schema change; **(c) `stockable` behavior** — par + current count; **(d) global item search** mid-trip. Park `stockable` to cluster review — may be parameter on `loggable` rather than new behavior. M2+ shopping-mode surface. |
| 14. Completing scheduled early | Any `scheduled` item w/ `allow_early_completion` flag | `loggable` + `scheduled`; **NEW config key on `scheduled`: `allow_early_completion` boolean** | `scheduled.config.allow_early` (per-item flag); slot-resolution rule (closest upcoming / next / by-rule — TBD) | which slot an early log satisfies (derivation needed); refuse-vs-warn UX state on tight slots | 3 gaps: (1) flag location → `behavior_config` JSON key on `scheduled`; (2) slot-resolution rule TBD; (3) refuse-vs-warn UX TBD. No new behavior — config extension on `scheduled`. |
| 15. Pausing a habit (vacation / exception / excused) | Any `scheduled` item | `loggable` + `scheduled`; **NEW primitives: pause-event** (time-bounded or indefinite); **recurrence exceptions** (EXDATE-style); **excused-miss flag** on virtual missed-day | pause window or indefinite-flag (field on item OR new `action_logs.event_type: pause_start / pause_end` — aligns w/ story 13 event-type); recurrence rule w/ EXDATE list (weekday or single date); excused-flag on missed-day record | streak math respecting 3 inputs (pause + exception + excused); history-strip 5-state render (hit / miss / excused / non-day / paused); auto-resume after pause window | 5 gaps. Aligns w/ story 13 push for `action_logs.event_type` — pause-events fit same dimension. Heavy schema work. |
| 16. Backfilling past logs | Any `loggable` item | `loggable`; **schema additions** to `action_logs`: `event_at` (separate from `created_at`), `is_backfilled` flag | `action_logs.event_at` TIMESTAMP NOT NULL (when event happened); `action_logs.created_at` (when row written); `action_logs.is_backfilled` BOOLEAN | streak / "last logged" / current-period progress derivations switch to `event_at`; backfill+excused interaction (distinct ops) | **5 gaps. Schema change confirmed needed:** `event_at` + `is_backfilled` on `action_logs`. Multi-day backfill UI = new surface (week grid). Aligns w/ stories 13 (event_type) + 15 (event-type/pause) — `action_logs` schema work is a clustered theme. |
| 17. Customizing per-day times (multi-slot recurring) | Any `scheduled` item w/ richer schedule grammar | `loggable` + `scheduled` w/ **richer schedule grammar**: multi-slot per-day, weekday-keyed times; per-slot override | `scheduled.config.slots[]` — each slot: `(weekdays[], time)`; slot-level override entries (single-instance shifts); RFC 5545 RECURRENCE-ID parallel | next-up-slot derivation from generated occurrences (vs frequency-only); slot-aware logging (which of N slots satisfied); slot count remaining today | 4 gaps. Connects to story 14 (slot-resolution) and story 19 (single-instance edits — share override primitive). No new behavior — `scheduled` config extension. |
| 18. Custom recurrence intervals | Any `scheduled` item | `loggable` + `scheduled` w/ **richer recurrence rule grammar**: every-N-days, weekday-subset, monthly-by-weekday-position | `scheduled.config.recurrence` extends to: `interval` (every N days), `byweekday[]`, `monthly_nth_weekday(n, weekday)` — RFC 5545 RRULE territory | occurrence generator handles all rule shapes; off-cycle days don't render (every-N-days); calendar render for monthly-nth | No explicit gap section but extends rule grammar beyond current weekday-only picker. No new behavior — `scheduled` config extension. Combines with story 17 grammar. |
| 19. Editing one instance vs whole series | Any `scheduled` (recurring) item | `loggable` + `scheduled`; **NEW primitives:** per-instance override storage; series-split mechanism; skip/cancel single instance | per-instance overrides: separate table OR JSON list (RFC 5545 RECURRENCE-ID parallel — `(item_id, occurrence_date, override_payload)`); series-split = duplicate item w/ end-date on old + new w/ start-date OR versioned `behavior_config`; skip-list (EXDATE) | occurrence generator merges base rule + overrides + skips; "this and future" splits item or versions config; apply-to picker (3-button: this / this-and-future / all) | 5 gaps. **Heavy primitive: per-instance override storage.** Shares primitive w/ story 17 slot-level overrides. Series-split mechanism = open question (item-clone vs versioned config). |
| 20. Date-bounded course | Tracked Item w/ Date-bounded (e.g., antibiotic course) | `loggable` + **NEW `date-bounded` behavior** (gap explicit) + `scheduled` (recurrence within window) | `start_date`, `end_date` (or duration); `scheduled.recurrence` (2x/day); auto-extension rule (TBD strict 1:1 vs user-confirmed) | `Day X of Y`; `doses_taken / total_doses`; `behind_by_n_doses`; auto-archive on last log; auto-extend end_date when missed | **Cluster A primitive — date-bound.** 4 gaps: (1) date-bounded behavior new entry; (2) auto-extension rule TBD; (3) auto-archive on completion (items don't auto-archive today); (4) course-level vs lifetime aggregate → see story 23. |
| 21. Count-bounded goal | Tracked Item w/ Count-bounded (open-ended) | `loggable` + **NEW `count-bounded` behavior** | `target_count` (numeric); no time window | `progress` (count / target); auto-archive when count = target | **Cluster A primitive — count-bound.** Distinct from per-period goals (M1-S7) which are window-based. Open-ended timeframe — no end_date. 3 gaps: count-bounded behavior, numeric target field, open-ended vs period-based goal model. |
| 22. Time-and-count goal (either-bounded) | Tracked Item w/ Date-bounded + Count-bounded composed | `loggable` + `date-bounded` + `count-bounded` (compose, both fire as completion conditions) | `target_count` + `end_date` (both); resolution semantics: `met_early` vs `missed_at_deadline` | dual-progress display (count meter + days remaining); resolution = whichever fires first; archive w/ Met or Missed flag | **Cluster A resolution data point:** date- and count-bound compose as **separate behaviors**, not flags on `completable` — confirms cluster question lean toward separate composable behaviors. 3 gaps: composition, resolution semantics (met early vs missed), dual-progress UI. |
| 23. Lifetime aggregate (repeated courses) | List preset (parent lifetime tracker) + Tracked Item w/ date-bounded children | `list` (parent), child = date-bounded (per story 20); **NO new behavior** — gap 4 says "likely List w/ derived header, not new behavior" | parent-child relation via existing `item_memberships`; no schema change | parent-aggregates-from-children: `courses_ytd`, `lifetime_count`, `total_days_on_X`, `last_course_end_date` — all derived | Confirms: nesting + aggregate-derivation pattern, no new behavior. 4 gaps: (1) parent-aggregates query (membership table is membership-only); (2) lifecycle of completed-historical children (parent surfaces read-only); (3) cross-course pattern detection M2+; (4) schema vs convention — convention. |
| 24. Organizing a project | List preset (project) w/ date-bounded; To-Do preset for tasks (completable children) | `list` (project) + `date-bounded` (deadline) + `completable` (per task); auto-completion = derivation, not new behavior | project `end_date`; child task list (existing membership); optional Tag | `progress` (X/Y done); `soft_due_hint` (parent deadline propagated as hint, not inherited); `auto_complete` (all children done → parent Done — Met) | Composition test — `list + date-bounded + completable-children` covers it. **Brainstorm queued** (gap 3): "project module" = bundle these into a single capture flow ("New project") — `/pm-brainstorm-explore`. Other gaps: per-task timing + dependencies (Gantt, M2+); Gantt rendering; cross-project rollup. |
| 25. Installing a tracker module | Tracked Item w/ module-bundle preset (e.g., Migraine module, Bird module) | bundle of `loggable` + **per-log metadata schema (Cluster D primitive)** + custom view template | per-log field schema (severity scale / tag / number / text — per domain); module catalog entries; module-view template binding | timeline / correlation heatmap / domain-tuned views (vs generic count chart) | **Cluster D foundation here** — modules sit on top of per-log metadata primitive (story 26). 6 gaps: (1) per-log structured fields; (2) catalog + install flow; (3) custom render surface; (4) module = behavior bundle vs convention vs `modules` table — open, lean convention; (5) user-defined + sharing M2+; (6) overlap with story 10 (Migraine = concrete instance, this = abstraction). |
| 26. Capturing details when I log | Any `loggable` item w/ custom fields defined | `loggable` + **Cluster D primitive: per-log metadata schema** | per-item field definitions: `(name, type, scale|options)` — type ∈ number / scale / tag / text; storage: `behavior_config` JSON or new `field_definitions` table | history rendering per custom field; charts per numeric field; log-form expansion (arm-tap → form-fill) | **Cluster D foundational story.** Confirms primitive needed by stories 10 (severity/dose) + 13 (quantity) + 25 (modules). 5 gaps: (1) structured fields (action_logs.note insufficient); (2) field-definition storage choice — `behavior_config` JSON vs new table; (3) log-form rendering (single-step → expanded); (4) charting custom fields; (5) foundation for module story 25. |

Once full — split into 4 canonical homes per placement table.

---

## Held

_(none)_
