# Paired synthesis: my-walk × his-walk, row-by-row

Parent: `docs/sessions/conversation-type-behavior-from-stories.md` (consolidated matrix in `## Drafts`).
Date: 2026-05-07.
Authors: Window A/C/D (this session, in `conversation-type-behavior-from-stories.md`'s consolidated matrix) × Window B (in `-windowA.md`, `-windowB.md`, `-windowC.md`).

**Honesty caveat (carried from his sub-docs):** his three sub-walks were not pristine — he read the consolidated matrix before walking. Treat his sub-doc rows as "informed second opinion" not parallel-walk evidence. Where we converge, signal is real (independent re-read confirms). Where he diverges, his read is incremental refinement on top of mine, not separate.

**How to read this doc:** per story, four fields:

- **Convergent.** Where both walks agree. Real signal — durable for downstream synthesis.
- **My-only.** Things in my row he didn't add (or framed differently). Useful for assessing whether I overreached.
- **His-only.** Things he added on top of mine. Refinements + new questions.
- **Lean / synthesis.** Combined decision per row, or "TBD — both flag" if open.

Cross-cutting synthesis at bottom (`## Cross-cutting`).

---

## Per-story synthesis

### Story 1. First launch

- **Convergent:** Empty dashboard surface, "+" FAB, drawer toggle. Closed story.
- **My-only:** None.
- **His-only:** Open Q whether label-value seeding (Tags/Priority/Status defaults) happens at first launch — dec-0004 silent on this.
- **Lean / synthesis:** Add open Q to S6.5 prep — confirm whether first-launch seeds default label values.

### Story 2. Creating an item

- **Convergent:** 5 user-types (Note/To-Do/Event/Tracked/Habit); single create form w/ behavior multi-pick; labels-at-creation per dec-0004; type-label derivation. Open Q (presets-vs-single-+) — both flag.
- **My-only:** None.
- **His-only:** Row-render branch on `list` behavior presence — tap target differs (list = nav, arm = log).
- **Lean / synthesis:** Presets are launch-shortcuts on a single form. Render-branch on `list` behavior is load-bearing — capture in ui-map.

### Story 3. Daily logging loop

- **Convergent:** `loggable` + two-tap mechanic; arm timeout (~3s) global not per-item; derivations = last-logged / streak / count / state from `action_logs`. `action_logs.list_id` schema add for list-context.
- **My-only:** Flagged list_id as "open / confirm." His read makes it load-bearing for path "Log item in multiple lists."
- **His-only:** Confirms list_id is M1 not deferred.
- **Lean / synthesis:** **`action_logs.list_id` = M1 schema add.** Both walks converge on load-bearing.

### Story 4. Logging via NFC

- **Convergent:** `loggable` shared pipeline; NFC binding = separate `nfc_tags` table, not behavior; 4 paths (foreground bound / unbound / orphan / cold-start).
- **My-only:** None.
- **His-only:** Edge case — archived item w/ tag still bound = orphan path.
- **Lean / synthesis:** NFC = relation, not behavior. Archive-with-bound-tag goes through orphan path (= alert no-op).

### Story 5. Registering NFC tag

- **Convergent:** `nfc_tags(uid, item_id)`; 3 access paths (Manage / alert-prompt / edit-existing); no behavior on item.
- **My-only:** None.
- **His-only:** Optional `registered_at` field on `nfc_tags`.
- **Lean / synthesis:** Add optional `nfc_tags.registered_at` (nice-to-have for tag-list sort).

### Story 6. Drilling into item

- **Convergent:** Pure access/composition surface; no new behavior; composes label chips + list-membership + per-behavior reporting modules.
- **My-only:** Listed reporting modules generically (history / goals / calendar).
- **His-only:** **Named 4 specific per-behavior reporting modules:** history (loggable), calendar (scheduled), goal-report (bounded), task-progress (list w/ completable children).
- **Lean / synthesis:** Use his 4-module naming for ui-map composition spec.

### Story 7. Working with lists

- **Convergent:** `list` behavior, no separate table (Critical Rule 2); nests recursively; tap on list-row navigates not arms; list-context-on-log captured.
- **My-only:** Flagged "list-as-loggable" as open Q for cluster review.
- **His-only:** Same Q raised independently. **Proposes interpretation:** `list + loggable` composition, derivation = "log on list = log-each-member."
- **Lean / synthesis:** Both walks raise list-as-loggable independently → strong signal it's a real product Q. **Defer cluster decision** but his interpretation (compose `list + loggable`, derivation = log-each-member) is the leading candidate.

### Story 8. Labeling items

- **Convergent:** Labels orthogonal to behavior (dec-0001, Critical Rule 3); 3 features (Tags / Priority / Status); 4 access patterns (creation / QuickActionSheet / EditItem / Manage).
- **My-only:** None.
- **His-only:** None.
- **Lean / synthesis:** No divergence. Closed.

### Story 9. Friday logoff (weekend goals)

- **Convergent:** `list + scheduled + completable + loggable` composition; 4 open clusters: (a) deadline propagation, (b) template-vs-instance, (c) recurring sub-task survival, (d) analytics surface.
- **My-only:** Left all 4 clusters open without leans.
- **His-only:** **Leans `list.reusable_template` config flag** (no new behavior). Explicit that the implicit-vs-explicit deadline-inheritance is the load-bearing UX call.
- **Lean / synthesis:** **Adopt `list.reusable_template` flag** (no new behavior). Deadline-on-list = implicit propagation per story phrasing — needs alignment w/ story 24 `soft_due_hint` (display-not-inheritance) — see story 24.
- **Post-deepdive update (2026-05-08, see `conversation-friday-logoff-deepdive/handoff.md`):** `list.reusable_template` flag **superseded** by universal `items.is_template` + pointer lineage (`cloned_from_id`, `origin_id` carry-forward) per T2 lock. Templates/cloning/recurrence collapse to one mechanism: clone w/ property fallback through `origin_id`. Two clone modes via payload (`use-template` = inherit nulls, `duplicate` = copy fields). Lazy materialization for ghost recurring cycles. Recurrence behavior-driven: `list + scheduled.recurrence` → clone-per-cycle; `scheduled.recurrence` alone → log-per-occurrence. (b) cluster **closed.** (a) deadline-propagation-mode UX call still genuinely open. Checklist (T1) reframed as system `property_def(name="checklist", type="json_array")` per dec-0014, not behavior.

### Story 10. Migraine tracking

- **Convergent:** `loggable + scheduled + alertable`; 6 gaps lifted; Cluster D primitive needed; start/end-pairing primitive TBD.
- **My-only:** Listed metadata fields (severity/aura/dose/mood) without typing them.
- **His-only:** **Cluster D field types confirmed = 4 types: scale, number, tag-list, text.** Severity = scale, dose = number, aura = tag-list, mood = scale, notes = text.
- **Lean / synthesis:** **Cluster D primitive = 4 field types (scale / number / tag-list / text).** Lock for S6.5 spec.

### Story 11. Family chores (kitchen display)

- **Convergent:** `loggable + scheduled` covers chore mechanics; 6 gaps all M2+ (people / reward / kiosk / widget / multi-user / animation). No new M1 behaviors.
- **My-only:** None.
- **His-only:** None.
- **Lean / synthesis:** Park to M2+ backlog. No S6.5 work.

### Story 12. Basic meal planning

- **Convergent:** `loggable + list + recurring-slot-concept` insufficient w/ current primitives; 6 gaps; M2+ module.
- **My-only:** Named "recurring slot ≠ recurring item" without disambiguating from story 17.
- **His-only:** **Explicit naming distinction:** "recurring slot" (12, slot has recurrence, item-in-slot varies) ≠ "multi-slot recurrence" (17, one item, many slots/cycle).
- **Lean / synthesis:** Adopt his naming distinction. Document both shapes in any future meal-plan-module spec.

### Story 13. Grocery shopper

- **Convergent:** 4 new primitives — `action_logs.event_type`, `action_logs.quantity`, `stockable` candidate, global item search. Heavy M2+ surface.
- **My-only:** Flagged `stockable` for cluster review without leaning.
- **His-only:** **Leans:** `stockable` collapses to `loggable + event_type config`, NOT standalone behavior. Defensible per Critical Rule 2.
- **Lean / synthesis:** **Adopt his lean:** `stockable` = `loggable` w/ `event_type` config. No new behavior. Schema adds (event_type, quantity) confirmed cross-story (13 + 15 + 16).

### Story 14. Completing scheduled early

- **Convergent:** New `scheduled.allow_early_completion` boolean config key; slot-resolution rule TBD; refuse-vs-warn UX TBD. No new behavior.
- **My-only:** None.
- **His-only:** **Default-policy question:** tight-slot default false, flexible-slot default true?
- **Lean / synthesis:** Default-policy is a 4th open Q on this story. Lean: ship w/ explicit per-item flag, no global default — user picks at creation.

### Story 15. Pausing habit

- **Convergent:** Pause primitive needed; recurrence exceptions (EXDATE); excused-miss flag; 5-state history strip (hit / miss / excused / non-day / paused); schema additions.
- **My-only:** Said pause = "field on item OR new event_type" (open).
- **His-only:** **Leans event-sourced:** pause = log-event rows in `action_logs` (event_type: pause_start / pause_end / excused), NOT field-on-item. Aligns Critical Rule 4.
- **Lean / synthesis:** **Adopt his lean.** Pause-as-event aligns with event-sourcing rule + reuses `action_logs.event_type` schema dimension from story 13. One schema dimension covers stories 13 + 15 + 16.

### Story 16. Backfilling past logs

- **Convergent:** `action_logs.event_at` (separate from `created_at`); `action_logs.is_backfilled` flag; derivations switch to event_at.
- **My-only:** None.
- **His-only:** **Scope split:** single-day backfill (tap-and-hold history strip) = M1; multi-day backfill (week grid) = post-M1.
- **Lean / synthesis:** **Adopt scope split.** Ship single-day in S6.5 + history-strip work; defer week-grid UI.

### Story 17. Customizing per-day times

- **Convergent:** Multi-slot grammar (`slots[]` w/ weekday-keyed times); per-instance override primitive shared w/ story 19. No new behavior — `scheduled` config extension.
- **My-only:** None.
- **His-only:** **Concrete grammar example:** `[{days:[Mon-Fri], times:[7am,9pm]}, {days:[Sat-Sun], times:[9am,10pm]}]`.
- **Lean / synthesis:** Use his example shape in S6.5 schema spec.

### Story 18. Custom recurrence intervals

- **Convergent:** `scheduled.recurrence_rule` extends to every-N-days, weekday-subset, monthly-nth-weekday (RFC 5545 RRULE territory). No new behavior.
- **My-only:** None.
- **His-only:** **Disambiguation:** off-cycle days (story 18, rule says no) don't render at all ≠ exception-day (story 15 EXDATE, rule says yes but skipped) renders as non-day. Different semantics.
- **Lean / synthesis:** Document both semantics in derivation spec — rendering branches on which rule path produced the day's status.

### Story 19. Editing one instance

- **Convergent:** Per-instance override primitive; series-split mechanism (item-clone vs versioned config — open); apply-to picker UI.
- **My-only:** None.
- **His-only:** **Skip-as-distinct-from-miss:** `instance_skip` = slot doesn't exist, ≠ miss. Named `effective_rule_at_date` derivation.
- **Lean / synthesis:** **Skip ≠ miss ≠ excused ≠ paused** = 4 distinct day-state concepts. Combined w/ story 15's 5-state strip → confirms 5 final states (hit / miss / excused / paused / non-day) where non-day covers both skip and exception.

### Story 20. Date-bounded course

- **Convergent:** New `date-bounded` behavior; auto-extension rule TBD; auto-archive on completion = new lifecycle rule.
- **My-only:** None.
- **His-only:** **Auto-extension lean:** strict 1:1 default, user-confirmable override (one config knob).
- **Lean / synthesis:** Adopt his lean. Auto-archive = cross-cutting new lifecycle rule (also stories 21, 22, 24).

### Story 21. Count-bounded goal

- **Convergent:** New `count-bounded` behavior; numeric target; no time window; auto-archive at target.
- **My-only:** None.
- **His-only:** None.
- **Lean / synthesis:** No divergence.

### Story 22. Time-and-count goal

- **Convergent:** Composes `date-bounded + count-bounded` as separate behaviors (Cluster A resolution confirmed); resolution Met-early vs Missed-at-deadline; dual-progress display.
- **My-only:** None.
- **His-only:** **New question:** count-hits-early — archive immediately vs continue past target? **Lean: archive on first-fire, no flag.**
- **Lean / synthesis:** Adopt his lean (archive on first-fire). Validate w/ user before locking.

### Story 23. Lifetime aggregate

- **Convergent:** `list` w/ derived header, NOT new behavior; parent-aggregates-from-children = new derivation pattern; M2+ for cross-course pattern detection.
- **My-only:** None.
- **His-only:** **Aggregate-window selector primitive** on header (YTD vs lifetime toggle).
- **Lean / synthesis:** Add aggregate-window toggle to derivation spec. Implementation deferred per heavy-gap story.

### Story 24. Organizing a project

- **Convergent:** `list + date-bounded + completable-children` composition; auto-completion derivation; brainstorm queue for "project module" capture-flow.
- **My-only:** Said `soft_due_hint` propagation generically.
- **His-only:** **Disambiguation:** `soft_due_hint` is display-only hint, NOT inherited as deadline on each child. Distinct from story 9 deadline-on-list propagation (which IS implicit inheritance).
- **Lean / synthesis:** **His distinction is load-bearing.** Story 9 = implicit deadline inheritance (soft on members); Story 24 = display hint only (children carry no deadline). Two different propagation modes — must spec both in S6.5 prep.

### Story 25. Installing tracker module

- **Convergent:** Bundle of `loggable + Cluster D + view template`; module catalog UI = M2+; user-defined modules = M2+.
- **My-only:** Left "behavior bundle vs convention vs `modules` table" open.
- **His-only:** **Commits to convention:** module = Tracked Item w/ pre-configured `behavior_config.log_fields[]` + tag for view-template lookup. No new schema. Per Critical Rule 10.
- **Lean / synthesis:** **Adopt convention.** No new schema, no `modules` table. Modules = preset rows in catalog mapping (name → log_fields config + view tag).

### Story 26. Capturing details when I log

- **Convergent:** Cluster D foundational; per-item field defs (4 types: scale/number/tag/text); log-form expansion; foundation for stories 10, 13, 25.
- **My-only:** Listed "behavior_config JSON vs new field_definitions table" as open.
- **His-only:** **Storage decision:** `behavior_config.log_fields[]` JSON (Critical Rule 10), promote to typed table only when query patterns demand.
- **Lean / synthesis:** **Adopt JSON-first storage.** Final field-type list (from story 10): `scale`, `number`, `tag` (single or multi?), `text`. Open: tag = single value vs multi.

---

## Cross-cutting

### Strong cross-row leans (locked by both walks)

1. **Cluster A resolution (stories 20, 21, 22):** `date-bounded` + `count-bounded` = separate composable behaviors, NOT flags on `completable`. Lock for S6.5 — add 2 new behaviors.
2. **Cluster D foundation (stories 10, 13, 25, 26):** per-log metadata schema; 4 field types (scale / number / tag / text); storage = `behavior_config.log_fields[]` JSON (Critical Rule 10).
3. **`action_logs` schema migration (stories 13, 15, 16) — one migration:** add `event_at`, `is_backfilled`, `event_type` (purchase / usage / pause_start / pause_end / excused / generic), `quantity`, `list_id`. Single coordinated migration in S6.5.
4. **`scheduled` config extensions (stories 14, 15, 17, 18, 19) — no new behaviors:** `allow_early_completion`, multi-slot grammar, RRULE-rich recurrence, EXDATE exceptions, per-instance override storage.
5. **No new behaviors for project / lifetime / module / pause / stockable** — all are composition + derivation + schema. Confirms behavior anchor list stable: `loggable`, `scheduled`, `completable`, `list`, `alertable`, `countable` (status TBD), + 2 new (`date-bounded`, `count-bounded`).
6. **Auto-archive on completion** (stories 20, 21, 22, 24) — new lifecycle rule, cross-cutting. S6.5 prep.

### Day-state concepts (stories 15, 18, 19)

5 distinct day states for history-strip / streak math:

| State | Meaning | Source |
|---|---|---|
| **hit** | log written for an expected day | `action_logs` event_at on expected day |
| **miss** | expected day, no log | absence on rule-says-yes day |
| **excused** | expected day, no log, marked excused | `action_logs.event_type=excused` event |
| **paused** | item paused over this day | `action_logs.event_type` pause window covers day |
| **non-day** | rule says no expected log (off-cycle / EXDATE / instance-skip) | recurrence rule + exceptions + skip flags |

### Two propagation modes (stories 9, 24)

| Story | Mode | Behavior |
|---|---|---|
| 9 (Friday logoff list) | **Implicit inheritance** — list deadline applies to members | `list.deadline` propagates as soft member-deadline |
| 24 (project) | **Display-only hint** — list deadline shown but children carry no deadline | `list.deadline` rendered in header only |

Both modes must be specifiable. ~~Lean: differentiator = `list.reusable_template` flag~~ — **superseded 2026-05-08 (T2 lock):** `is_template` is universal on items, not a list-specific flag, so it can't differentiate propagation mode. Differentiator now collapses to either (a) explicit `behavior_config.list.deadline_propagation` key (`inherit` vs `display_only`), or (b) derive from composition (story 9 = list+scheduled+completable + per-item due rendering vs story 24 = list+scheduled w/ header-only render). UX call still open.

### Cluster D field types (story 10 confirms)

`scale` (1-N), `number`, `tag` (single or multi-tag — open), `text`. Minimum 4 for S6.5 spec.

### Module strategy (story 25 vs story 10)

Hand-built first (S6.5 ships Migraine as a hand-configured Tracked Item w/ `behavior_config.log_fields[]`). Module catalog UI = M2+. User-defined modules = M2+.

### Friday-logoff deepdive locks (2026-05-11, side-quest, wrapped permanent)

Cross-cutting verdicts surfaced from the `conversation-friday-logoff-deepdive` side-quest (forked off story 9). Detail + reasoning in that conversation's wrapped handoff. Consolidated here for parent-walk rollup.

1. **`agedOut` splits into `windowClosed` + `targetReached`** (T5 #1). Failure-mode vs success-mode end-states have different emotional semantics — different UI treatment possible while sharing dashboard-hide behavior. Both are derivations per dec-0013 seed.
2. **Three end-states mutually exclusive** (T5 #2): `complete`, `archived`, `windowClosed`. Dashboard filter combines all three. `windowClosed` derivation gates on NOT archived AND NOT complete so analytics for "members of aged-out lists" exclude voluntary opt-outs cleanly.
3. **Backfill via `event_at` credits the cycle containing it** (T5 #3) — backfill always credits the cycle window containing `event_at`, even if closed. Cycle stats refresh retroactively. Deadline edits = normal `field_set` events on `pd-scheduled_deadline`; audit trail free per dec-0014.
4. **Aged-out is per-cycle, never per-item** (T5 #4): template/origin item never ages out — only specific cycle-clones do. View-dependent rendering: calendar shows past cycles + future ghosts; dashboard "active now" shows only currently-in-window cycle; sorted-by-date shows next upcoming.
5. **List rollup = two derivations** (T8 #1): `listCompletionState` (binary: marked complete OR all members done by deadline) and `listCompletionRate` (`members_completed_by_deadline / total_members`). Both use `event_at`. Aggregates to `v_list_completion_by_label` parameterized view for story-9 "completion-rate-by-priority" query.
6. **Rollup state = saved SQL views, not eager cache columns** (T8 #2): dec-0013 Option A default; promote to Option D only on measured pressure.
7. **`tracking_depth` = form-richness control, NOT write-path bypass** (T8 #3): basic = log tap writes `pd-tap` event only; detailed = surfaces behavior's `optional_properties` capture form. Same data underneath. dec-0014 write-path invariant preserved.
8. **Internal-members-via-Scope-label** (T4 walk, architectural pivot): per-member visibility = new `lt-scope` label_axis (`internal` / `external`), not a per-member property. `behavior_config.list.child_visibility` stays as cascade-default driver; views filter via `label_assignments` JOIN on Scope axis. Internal members are FULL items w/ full events. Lands in migration 009 per M1-S6.5-prep.
9. **Cascade-at-write for ancestor edits** (T4 #6 + T6 #1): when ancestor changes (archive, deadline edit, count-target edit, complete-mark), app cascades to descendants with user-confirmation prompts. After cascade, descendants carry own correct state — read paths stay flat (direct-parent only).
10. **Nested-item bounds enforcement via `effectiveOccurrences` helper** (T6 #1): all consumers (calendar, analytics, streak, notification scheduler, backfill UI) use `effectiveOccurrences(child, range)` which wraps pure rule generator + `parentActiveOn` filter. Pure generator stays available for debug. Multi-level enforcement = write-time cascade, NOT chain walk at read.
11. **Per-occurrence data home = `cardinality=per_event` property_defs** (T3 walk, confirmation against dec-0014 B′): no new architecture. Effort, abandoned-reason, severity, mood, dose etc. all write as `field_set` events on per_event pds. `loggable.optional_properties` array shape surfaces capture form. 5 routing-only open Qs left in friday-logoff draft.
12. **Lineage architecture** = dec-0016 (locked 2026-05-11). T2 universal pointer lineage (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) on `items`. Templates / cloning / recurring cycles collapse to one mechanism. Lazy materialization on user touch.
13. **Checklist = property, not behavior** (T1 supersede 2026-05-08, dec-0014). `pd-checklist` (json_array) per item.

**Backlog adds from friday-logoff:** multiple checklists per item, promote-bullet-to-real-item, suggestions/data-quality nudges, template-promotion clone dialog, independent-mode item (opt-out from parent cascade).

### Open questions still genuinely TBD

1. **Story 1:** Default label values seeded at first launch?
2. **Story 7:** Can `list` itself be `loggable`? Cluster review.
3. **Story 9:** Implicit vs explicit deadline-inheritance — needs UX call (and consistency w/ story 24's hint-only mode). [Note: `is_template` no longer the differentiator post-T2 lock; see Two propagation modes table above.]
4. **Story 14:** Default policy for `allow_early_completion` boolean (or always per-item explicit)?
5. **Story 17 + 19:** Series-split mechanism — item-clone vs versioned config?
6. **Story 22:** "Continue past target" flag for count-bounded — lean no, validate.
7. **Story 26:** `tag` field type = single value or multi-tag?

---

## What this synthesis is and isn't

**Is:** row-by-row reconciliation of two informed reads of the same 26 stories. His reads were not pristine (post-exposure to my matrix), so convergence = "my read survives a second informed pass" not "two independent walks agreed." Useful for catching omissions and getting refinements.

**Isn't:** parallel-walk validation. The parallelism dogfood failed (per main convo doc L84-90 lessons). Don't claim peer-review weight.

**Use:** input to S6.5 prep doc + decision 0013 + future canonical-homes split. Open Qs above are real product/spec calls that need user judgment before locking.
