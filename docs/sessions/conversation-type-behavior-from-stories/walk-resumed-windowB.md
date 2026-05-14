# Walk-resumed Window B — stories 19-26

Per handoff-walk-resumed.md briefing. Range split: A=11-18, B=19-26.
Source-of-truth per row: synthesis-paired.md + dec-0017 framing applied.

---

## 19. Editing one instance vs whole series

**One-line story description** — recurring item gets edited; user picks "this only / this and future / all" applies; also single-instance skip without breaking the rule.

**Synthesized:** Per-instance override primitive shared with story 17 (slot-level edits). Series-split mechanism still open — item-clone vs versioned config. Apply-to picker UI is standard. His sub-walk added "skip ≠ miss ≠ excused ≠ paused" — 4 distinct day-state concepts; non-day in 5-state strip covers skip + exception. dec-0017 framing: no new behaviors; `scheduled` config extension + override storage primitive. Loggable dropped — tap-dispatch lands wherever composed behaviors dictate; not relevant here directly. **dec-0016 lineage now offers an alternative resolution route for the series-split question** — "this and future" = `lifecycle:cloned` w/ `mode=use-template` at the split point; old-rule item gets an `end_date` override; new item starts at split date w/ amended rule. Universal pointer lineage absorbs the series-split mechanism. **Open primitive: per-instance override shape** (single-occurrence-id-based payload) genuinely undecided.

- **Type (user-facing primitive):** Any picker entry whose composition includes `scheduled.recurrence` (Calendar Event w/ recurrence, Routine, or Habit). Per dec-0017 §"User-facing creation picker" — composition extensions row applies. Not a new picker entry — this is an edit/lifecycle path on existing entries.
- **Behaviors:** `scheduled` (required — recurrence rule needed for "series" semantics) + whatever composition the underlying picker entry brings (e.g. Routine = `scheduled + completable`; Habit = `per-log-fields + scheduled + intent=habit`; Calendar Event = `scheduled + alertable`). **No new behavior** — primitive surfaces as per-occurrence override + (dec-0016) lineage clone for "this-and-future."
- **Properties (property_defs, dec-0014 B′):**
  - Per_item: `pd-recurrence` (cardinality=per_item, json, seeded migration 008) — series-rule.
  - Per_item: `pd-end_date` (cardinality=per_item, date, seeded migration 008) — used at "this-and-future" split to bound the old item's rule.
  - **NEW per_event property_def candidate: `pd-occurrence_override`** (cardinality=per_event, type=json) — single-instance shifts (new time/date/skip flag for one occurrence_id). Could also encode as `pd-occurrence_skip` (per_event, number 0/1) + reuse existing per_event `pd-actioned_at` shift via `field_set` on the shifted occurrence. **Shape genuinely open** — see Open Qs.
  - `pd-occurrence_id` (cardinality=per_event, text — already part of `action_logs.occurrence_id` per dec-0014 §"Resolved refinements" #2; not a separate property_def, BUT consumers reading "what overrides exist for upcoming occurrences" need a query path).
- **Derivations (dec-0013 seed):**
  - `effectiveOccurrences` (S6.5 first-citizen) — wraps rule generator + `parentActiveOn`. **Extension needed:** rule output must be merged w/ per-instance overrides (move time/date) and skip flags before consumer reads. Currently spec'd to filter by parent; doesn't yet absorb per-occurrence overrides.
  - `effectiveConfig` (S6.5 first-citizen, 1-hop origin fallback) — if "this and future" uses dec-0016 clone, new item reads its own recurrence rule, old item reads its `pd-end_date` override; no per-occurrence override needed here.
  - `propertyInScope` (S6.5 first-citizen, timestamp-aware) — guards against rule edits affecting occurrences before the edit point (which is the whole `actioned_at <= descendant.created_at` invariant).
  - **NEW (defer S7):** `mergedOccurrenceShape(item_id, occurrence_id)` — combines rule output + override payload for one occurrence. Calendar render consumer.
- **S6.5 work:**
  - Add per-occurrence override storage primitive to S6.5-prep migration 008 seed list OR (cleaner) hold it open and decide at S6.5 dispatch — depends on Open Q 1 resolution.
  - Extend `effectiveOccurrences` derivation spec in dec-0013 seed to note "consumer merges override payloads from `action_logs` w/ rule output."
  - Document "this-and-future" series-split as dec-0016 clone-w/-mode pattern in M1-S6.5-prep §"Use-case-locked conventions" (already has the use-template vs duplicate row; add a "series-split-this-and-future" row pointing at `lifecycle:cloned` mode=use-template + end_date override on parent).
- **Architecture impact:** `NEW PROPERTY` — per-instance override = typed per_event property_defs (option b, **LOCKED 2026-05-11 in per-story review**). dec-0016 absorbs "this-and-future" via `lifecycle:cloned` mode=use-template + `pd-end_date` on parent. No new table.
- **Open Qs:**
  1. ~~**Per-instance override shape (TBD).**~~ **RESOLVED 2026-05-11 — option (b) typed per_event property_defs.** Seed at S6.5 migration 008: `pd-occurrence_actioned_at` (date, per_event), `pd-occurrence_skip` (number, per_event), `pd-occurrence_note` (text, per_event); add more `pd-occurrence_*` as override fields surface. Reasons: fits dec-0014 invariant ("events ARE state"), uses existing `(occurrence_id, property_def_id)` index, queryable typed cols, no new table/write path. Rejected: (a) typeless json scan no index help; (c) parallel `occurrence_overrides` table breaks dec-0014 + reintroduces `item_event_properties`-style source-of-truth ambiguity.
  2. **Skip semantics:** is single-instance skip a `field_set` on `pd-occurrence_skip` per_event, OR a `lifecycle` event w/ `payload.action='occurrence_skipped'` + `payload.occurrence_id`? Aligns w/ existing M1-S6.5-prep §"Use-case-locked" weekend `cycle_skipped` pattern — argues `lifecycle` event. **Open at synthesis** — Q1 lock resolved override-payload shape but skip channel is a separate write-path call (field_set typed col vs lifecycle blob). Lean still: `lifecycle:occurrence_skipped`, matches `cycle_skipped` convention.
  3. **Apply-to picker copy** — "this only / this and future / all" wording is standard calendar app. UX call, not architecture. Defer to S7/S8 UI work.
  4. **Notification trigger sync** — when "this and future" splits the series, do scheduled notifications re-fire from the new item? Hooks into M1-S8 (Getting notified) — out of S6.5 scope.

---

## 20. Date-bounded course

**One-line story description** — finite course with end date that auto-extends on missed doses (antibiotic, PT, post-op). Logs against course; missing shifts end date; auto-archive on last log.

**Synthesized:** Cluster A primitive — `date-bounded` is a separate composable behavior (locked across stories 20/21/22; both walks converged). Per dec-0017: `date-bounded` is in the final 8-behavior catalog. Auto-extension rule TBD (his lean: strict 1:1 default, user-confirmable override). Auto-archive on completion = cross-cutting new lifecycle rule (shared w/ stories 21, 22, 24). Course-level vs lifetime aggregate splits cleanly w/ dec-0016 lineage — lifetime parent uses `WHERE id=X OR origin_id=X` over course children.

- **Type (user-facing primitive):** Composition. Picker entry depends on intent — Routine if scheduled-action driven (most antibiotic flows: take pill 2x/day for 10 days); Tracker if pure data-capture w/ duration window (less common — PT log w/ severity); Habit if behavior-modification framing w/ window. Per dec-0017 picker row composition extensions: Routine `+ scheduled.recurrence` is core; `+ date-bounded` extends to give the duration window. **Most natural fit: Routine + date-bounded.**
- **Behaviors:** `scheduled` (recurrence rule — 2x/day) + `completable` (each dose marks the slot done — Routine default per dec-0017) + `date-bounded` (auto-archive when `end_date` reached). Tracker variant adds `per-log-fields` + `intent=tracker`. **No new behavior beyond `date-bounded`** (already in dec-0017 catalog).
- **Properties (property_defs, dec-0014 B′):**
  - Per_item: `pd-recurrence` (json, cardinality=per_item, seeded migration 008) — the 2x/day rule.
  - Per_item: `pd-start_date` (date, cardinality=per_item, seeded migration 008) — course start.
  - Per_item: `pd-end_date` (date, cardinality=per_item, seeded migration 008) — course end. `date-bounded` behavior reads this to fire auto-archive.
  - ~~Per_item: `pd-bound`~~ **DROPPED 2026-05-12 in story-22 review.** Presence of `date-bounded` in `behaviors[]` is canonical signal (NS-4). Cross-cutting amendment.
  - **NEW property_def `pd-auto_extension_rule`** (cardinality=per_item, type=text, allowed_values=`{strict, user_confirm, fixed}`). **LOCKED 2026-05-11 in per-story review — option B (property_def, not hardcoded).** Reason: user explicitly wants all three modes available long-term; plan now rather than ramp later. Default value at creation: `strict`. UI surface = creation-form advanced section + edit screen.
  - Auto-emit per_event: `pd-tap` on every dose log per dec-0014.
- **Derivations (dec-0013 seed):**
  - `windowClosed` (S6.5 first-citizen) — `pd-end_date` passed + NOT archived AND NOT complete. Drives dashboard hide + analytics.
  - `lastLogged` (S6.5 first-citizen) — "Day X of Y" derives from start_date + lastLogged.
  - `periodCount` (deferred S7) — `doses_taken / total_doses` shows count progress within the date window.
  - **NEW derivation candidate (S6.5):** `doseProgress` — `(taps_since_start_date) / (expected_doses_by_today)` for "behind by N doses" display. Could be a derivation OR a UI helper computed inline. Seed as TS derivation; promote to view if hot.
  - **NEW derivation candidate (defer S7):** `effectiveEndDate` — applies auto-extension rule. Reads `pd-end_date` (base) + delta from missed-doses count.
  - **NO auto-archive lifecycle rule** (REFRAMED 2026-05-11 in per-story review). `done` is already a derivation per dec-0013 — once it flips, dashboard view filter `WHERE NOT done` hides the item. No separate `lifecycle:archived` event for the automatic case. **`date-bounded` and `count-bounded` contribute to `done` via their derivations** (`windowClosed`, `targetReached`), nothing more. Manual archive (user hits archive button) still a lifecycle event — that captures user intent — but auto-archive on bound-met collapses to view semantics. Cross-cutting cluster 20/21/22/24 no longer needs a shared lifecycle rule.
- **S6.5 work:**
  - Add `date-bounded` behavior row to migration 006 (`behavior_types` seed) + spec `required_properties=[pd-end_date]` + `optional_properties=[pd-start_date, pd-auto_extension_rule]`. Per dec-0017 catalog.
  - Spec `windowClosed` derivation contribution to `done` in dec-0013 seed (`done` first-citizen already exists; `date-bounded` extends its predicate chain).
  - Document dashboard default filter `WHERE NOT done` in `ui-map.md` (covers both soft + hard bounds — no Cluster-A-specific code).
  - Add `doseProgress` (or alias `boundProgress`) derivation to dec-0013 seed list — S6.5 first-citizen if simple enough, otherwise defer S7.
- **Architecture impact:** `NEW BEHAVIOR + NEW PROPERTY` — `date-bounded` per dec-0017 (already in 8-behavior catalog). Adds `pd-auto_extension_rule` to S6.5-prep migration 008 seed (LOCKED in per-story review).
- **Open Qs:**
  1. ~~**Auto-extension rule storage**~~ **RESOLVED 2026-05-11 — property_def `pd-auto_extension_rule`** (option B). All three modes (strict / user_confirm / fixed) supported long-term; plan now. Default at creation = `strict`. UI surface = creation-form advanced section + edit screen.
  2. ~~**Cross-story auto-archive lifecycle rule**~~ **MOOT 2026-05-11 — collapsed to view semantics.** No auto-archive event fires on bound-met; `done` derivation + dashboard filter `WHERE NOT done` covers it. Cluster A behaviors just contribute predicates to `done`, nothing more. Manual archive still a lifecycle event when user hits the button — preserves user intent for that separate case.

---

## 21. Count-bounded goal

**One-line story description** — track progress toward numeric target; no time constraint; done at count. ("Ask out 10 girls", "Submit 25 applications", "Catch 50 species.")

**Synthesized:** Cluster A primitive — `count-bounded` separate composable behavior (locked across 20/21/22). Per dec-0017: in final 8-behavior catalog. Auto-archive at target. Distinct from per-period goals (M1-S7 window-based). Story uses old "Loggable" picker term — re-frame under dec-0017: this is Tracker (count = data capture) or Habit (count = behavior modification). Some examples ambiguous — "Catch 50 species" reads as Tracker; "Ask out 10 girls" reads more behavior-modification (Habit).

- **Type (user-facing primitive):** Tracker or Habit per dec-0017 picker. User-picked `intent` resolves it. Per dec-0017 picker rows: Tracker `+ countable` (`+ pd-count_target` from picker composition extensions). Habit similar. `count-bounded` adds hard auto-archive at target. Could also fit Calendar Event composition for ambitious one-time-count cases ("ship 50 PRs Sat 9-5") but most natural is Tracker/Habit.
- **Behaviors:** `per-log-fields` (Tracker/Habit base per dec-0017) + `countable` (count is meaningful — tap-to-count UI per dec-0017 catalog) + `count-bounded` (auto-archive at target). `intent=tracker` or `intent=habit` per dec-0015. **No time bound** (intentionally — no `date-bounded`, no `scheduled.recurrence` reset). The countable default scope = lifetime per dec-0017 cross-cutting lock #9.
- **Properties (property_defs, dec-0014 B′):**
  - Per_item: `pd-count_target` (cardinality=per_item, type=number, seeded migration 008) — the target number. `count-bounded` behavior `required_properties=[pd-count_target]`.
  - Per_item: `pd-intent` (cardinality=per_item, type=text, allowed_values=`{tracker, habit}`) — picker-set intent per dec-0015.
  - ~~Per_item: `pd-bound`~~ **DROPPED 2026-05-12 in story-22 review.** Presence of `count-bounded` in `behaviors[]` is canonical signal (NS-4). Cross-cutting amendment.
  - Auto-emit per_event: `pd-tap` on every count log per dec-0014. `countable` reads `COUNT(*) WHERE item_id=X AND property_def_id='pd-tap'` for lifetime count.
- **Derivations (dec-0013 seed):**
  - `targetReached` (S6.5 first-citizen, per T5 walk) — `count_target` reached via `periodCount`-style sum (window-less version). This is the success-mode end-state. Triggers auto-archive.
  - `lastLogged` (S6.5 first-citizen).
  - `periodCount` (deferred S7) — but in window-less mode it's just lifetime count from `pd-tap`. May surface earlier if count-bounded ships in S6.5.
  - **NO auto-archive lifecycle rule** (inherited from story-20 lock #6 amendment, 2026-05-11). `targetReached` contributes to `done` derivation; dashboard filter `WHERE NOT done` hides the item. No `lifecycle:archived` event fires automatically.
- **S6.5 work:**
  - Add `count-bounded` behavior row to migration 006 (`behavior_types` seed) + `required_properties=[pd-count_target]`.
  - `pd-count_target` already seeded in S6.5-prep migration 008.
  - `targetReached` derivation already in dec-0013 seed (T5 walk addition).
  - No NEW properties — full coverage via existing seeds.
- **Architecture impact:** `NEW BEHAVIOR` — `count-bounded` per dec-0017 (in the locked 8-behavior catalog). Nothing else new — all properties seeded, derivation already in dec-0013.
- **Open Qs:**
  1. ~~**Continue-past-target flag?**~~ **RESOLVED 2026-05-12 — no flag.** Walk lean confirmed. Logging past target requires user action: raise `pd-count_target` OR remove `count-bounded` behavior. `done` derivation auto-hides on target-hit per story-20 reframe. Reasons: simplest mental model; user friction at the "I want more" moment forces explicit re-intent (matches NS-2 earn complexity); if dogfood shows people repeatedly raising target post-hoc, ramp later via `pd-allow_over_target` property_def.
  2. **Lifetime count scope** — story example "Catch 50 species" is naturally lifetime; "Ask out 10 girls" naturally lifetime. But user might want "10 in 90 days" hybrid (compose `count-bounded + date-bounded` = story 22). Confirms cluster compose path is right.

---

## 22. Time-and-count goal (either-bounded)

**One-line story description** — target + deadline; whichever fires first ends it. Examples: "Read 12 books this year." Resolves Met-early or Missed-at-deadline.

**Synthesized:** Cluster A resolution data point — `date-bounded` + `count-bounded` compose as separate behaviors (NOT flags on `completable`). Confirms locked cluster Q. Per dec-0017: both in final 8-behavior catalog. Resolution semantics = whichever fires first; archive flag (Met early vs Missed at deadline). His new Q (count-hits-early continue-past-target) leaned no — single-walk = data point. dec-0017 composition pattern is clean: Tracker/Habit + `countable` + `count-bounded` + `date-bounded`.

- **Type (user-facing primitive):** Tracker or Habit per dec-0017 picker (intent-driven). Composition extensions row: Tracker `+ countable + scheduled.recurrence` already covers; add `+ date-bounded` + `+ count-bounded` for either-bounded. "Read 12 books this year" = naturally Tracker (data-capture-rich, books read); "Run 500 miles before December" = could be Habit (behavior modification) or Tracker.
- **Behaviors:** `per-log-fields` (Tracker/Habit base) + `countable` (tap-to-count UI) + `count-bounded` (target hit ends) + `date-bounded` (deadline hit ends). Either fires first → archive. **No new behavior** — pure composition of two Cluster A behaviors locked in dec-0017.
- **Properties (property_defs, dec-0014 B′):**
  - Per_item: `pd-count_target` (already seeded — number).
  - Per_item: `pd-end_date` (already seeded — date).
  - ~~Per_item: `pd-bound`~~ **DROPPED 2026-05-12 per-story review.** Presence of `date-bounded` / `count-bounded` in `behaviors[]` is canonical signal (NS-4). `pd-bound` was redundant from start; compose case made redundancy obvious. **Cross-cutting amendment** — propagates to stories 20+21 + migration 008 seed (`pd-bound` row removed).
  - Per_item: `pd-intent` (tracker or habit).
  - ~~**NEW property_def candidate: `pd-resolution_state`**~~ **REJECTED 2026-05-12 — derived, not stored.** `boundResolution(item_id)` reads `targetReached.actioned_at` vs `windowClosed.actioned_at` — whichever fired first determines `{met_early, met_at_deadline, missed_at_deadline, pending}`. NS-4 (state from events).
- **Derivations (dec-0013 seed):**
  - `targetReached` (S6.5 first-citizen) — count hit; fires first → met_early archive.
  - `windowClosed` (S6.5 first-citizen) — deadline passed without target met → missed_at_deadline archive. Gates exclude archived/complete per T5 #2.
  - **NEW derivation candidate (S7):** `boundResolution(item_id)` — returns one of `{met_early, met_at_deadline, missed_at_deadline, pending}` based on `targetReached` vs `windowClosed` timestamps + current state. Surfaces in UI for "Met early" vs "Missed" badge. Defer S7.
  - **NEW derivation candidate (S7):** `dualProgress(item_id)` — returns `{count, target, days_remaining, end_date}` tuple for UI rendering. Could just be inline computation; not necessarily a registry entry.
- **S6.5 work:**
  - Composition already handled by Cluster A behaviors landing in migration 006.
  - Spec auto-archive-on-bound-met lifecycle rule (cross-cutting w/ stories 20, 21, 24) — flag which firing trigger wins in compose case. M1-S6.5-prep §"Use-case-locked conventions" addition: "compose `date-bounded + count-bounded` → first fire wins; emit `lifecycle:archived` w/ `payload.resolution ∈ {met_early, missed_at_deadline}`."
  - **No NEW property_def** unless Open Q 1 surfaces resolution-state-as-stored decision.
- **Architecture impact:** `NONE` — pure composition of dec-0017 behaviors. All properties seeded. Derivations either seeded or deferred S7. Cross-cutting lifecycle rule shared w/ cluster.
- **Open Qs:**
  1. ~~**`pd-bound` representation in compose case**~~ **RESOLVED 2026-05-12 — DROPPED entirely.** Option (b) presence-driven. Cross-cutting amendment back to stories 20+21 + migration 008 seed.
  2. ~~**Resolution-state storage**~~ **RESOLVED 2026-05-12 — derived via `boundResolution(item_id)`.** No `pd-resolution_state` property.
  3. ~~**Met-early continue-past-target flag**~~ **RESOLVED via story 21 lock (2026-05-12):** no flag. `done` flips on first-firer; raise target or drop bound behavior to keep logging.

---

## 23. Lifetime aggregate (repeated courses)

**One-line story description** — parent lifetime tracker collects every course of recurring medical events; aggregates count/duration across child courses; drill into past course detail.

**Synthesized:** No new behavior — List + derived header pattern. Parent-aggregates-from-children = new derivation pattern. dec-0016 lineage `WHERE id=X OR origin_id=X` is now the canonical aggregate query pattern (single-pass, no recursive CTE). His sub-walk added aggregate-window selector primitive (YTD vs lifetime toggle on header). Cross-course pattern detection = M2+. dec-0017 framing: this is a List w/ Tracker children; List is a picker entry, Tracker children are picker entries — pure composition.

- **Type (user-facing primitive):** Composition. Parent = **List** picker entry per dec-0017 (`list` behavior); each child course = **Tracker** or **Routine** w/ `date-bounded` (whichever fits the per-course behavior — antibiotic course = Routine + date-bounded; bird-count course = Tracker + date-bounded). **OR** more interesting: per dec-0016 lineage, parent is a "template-like" item w/ `origin_id` clones for each course. Could go either way:
  - **List variant (story-explicit):** "+ List" w/ `behaviors: List + tracker`. Parent has `list` behavior; child courses are `item_memberships` members. Aggregate query is `WHERE id IN (members)` — same shape as `WHERE origin_id=X` when memberships happen to match lineage.
  - **Lineage variant (dec-0016 absorbs):** parent is template w/ `is_template=true`; each course is a clone w/ `origin_id=parent.id`. Aggregate query = `WHERE id=X OR origin_id=X`. No `list` behavior needed; cross-clone aggregate is free.
  - **Lean (data point):** lineage variant cleaner per dec-0016 §"Consequences" — "Cross-clone aggregate stats are free." Story phrasing "New courses are children of the lifetime tracker" maps either way; lineage is the more powerful primitive. But it changes user mental model from "list of courses" to "template w/ instances." Story example uses "Add course" + "appears as child row" which fits List + memberships. **Genuinely open** — dec-0016 doesn't foreclose List variant; both can coexist.
- **Behaviors:** **List variant:** parent = `list`; child = `scheduled + completable + date-bounded` (Routine) or `per-log-fields + date-bounded` (Tracker). **Lineage variant:** parent = `is_template=true` + `per-log-fields` (declares optional_properties); child = clones inheriting parent template's behavior set via `origin_id` fallback. **No new behavior either way.**
- **Properties (property_defs, dec-0014 B′):**
  - Per_item on parent (List variant): no special properties — `list` behavior + child memberships drive everything.
  - Per_item on parent (lineage variant): `is_template` column on `items` (per dec-0016 migration 005, NOT a property_def per dec-0014 §6 — stays direct column).
  - Per_item on child: `pd-start_date`, `pd-end_date`, `pd-recurrence` (course-specific).
  - **NEW property_def candidate: `pd-aggregate_window`** (cardinality=per_item on parent, type=text, allowed_values=`{ytd, lifetime, last_N_months}`) — his lean "aggregate-window selector primitive" on header. Lean (data point): start as UI-only state (no persist), promote to property_def only if user wants to save preference per-item. Confirm at synthesis.
- **Derivations (dec-0013 seed):**
  - **List variant:** `listCompletionRate` / `listCompletionState` (S6.5 first-citizens, T8 walk) — aggregate-from-members. Doesn't quite cover "courses YTD" but the membership-traversal infrastructure is there.
  - **Lineage variant:** `WHERE id=X OR origin_id=X` is the query pattern — could spec as a derivation `lineageAggregate(item_id, agg_op, window)` or leave as inline DAO helper. Lean: helper, not derivation — too parameterized to belong in registry.
  - **NEW derivation candidate:** `coursesInWindow(parent_id, window)` — count of child courses whose `pd-start_date` falls inside window. Defer S7.
  - **NEW derivation candidate:** `cumulativeDoses(parent_id)` — sum of `pd-tap` count across all children. Defer S7.
  - **NEW derivation candidate:** `lastCourseEndDate(parent_id)` — max `pd-end_date` across children where `targetReached` or `windowClosed`. Defer S7.
  - All three above could share a parameterized view `v_parent_aggregate(parent_id, agg_op, window)` — similar shape to `v_list_completion_by_label`. Defer S7.
- **S6.5 work:**
  - Document parent-aggregates-from-children query pattern in M1-S6.5-prep §"Use-case-locked conventions" — both variants. Confirm which is canonical.
  - **No NEW behaviors, no NEW migrations.** Lineage variant uses dec-0016 columns already landing in migration 005. List variant uses existing memberships.
  - Aggregate-window toggle = UI work; no derivation seed needed yet.
- **Architecture impact:** `NONE` — composition + derivation pattern. No new behaviors, no new schema. Open primitive between List vs lineage variants is a UX/modeling choice, not a missing schema concept.
- **Open Qs:**
  1. ~~**List variant vs lineage variant**~~ **RESOLVED 2026-05-12 — lineage variant canonical.** User mental model = template + clones, not container + drops. Reasoning: List variant is "weird" — chaining unrelated courses into an arbitrary container; lineage matches how user thinks ("this is another antibiotic course like the last one"). UX surfaces "save as template" / "start new course from this one" — does NOT suggest drag-into-list for course aggregation. List variant tolerated (user can still drop courses into a List manually — app doesn't prevent wrong things) but not the suggested path. dec-0016 lineage + `WHERE id=X OR origin_id=X` is the canonical aggregate query.
  2. ~~**Aggregate-window storage**~~ **RESOLVED 2026-05-12 — UI-only state (Option A) for now.** When persistence is needed later, lands as `pd-ui-aggregate_window` per dec-0014 + new CONTEXT.md §7 convention. **Cross-cutting convention locked:** per-item UI state = `pd-ui-*` property_def family. Same write/read/lineage path as any property; no new mechanism. Prevents scatter across React state / AsyncStorage / ad-hoc tables.
  3. ~~**Aggregate query helpers**~~ **DEFERRED S7+ per walk lean.** `v_parent_aggregate(parent_id, agg_op, window)` parameterized view shape — promote when courses-count hits hot-path threshold. NOT in S6.5 scope.

---

## 24. Organizing a project

**One-line story description** — capture a project (kitchen paint, ship feature, plan trip) as single thing w/ task list, optional end date, progress sense. Tasks drive completion.

**Synthesized:** Composition test — `list + date-bounded + completable-children`. No new behavior. Auto-completion = derivation. Brainstorm queued for "project module" capture flow (single picker entry that pre-wires). Critical synthesis-paired lean: **`soft_due_hint` is display-only**, distinct from story 9's `list.deadline` implicit inheritance. Two propagation modes must be specifiable. dec-0017 framing: project = List picker entry w/ compose extensions; tasks = To-Do picker entries (`completable`). Per-task Gantt = M2+.

- **Type (user-facing primitive):** **List** picker entry per dec-0017 + composition extension `+ scheduled + completable` (the row's "+ scheduled + completable" extension column directly covers project). Children = **To-Do** picker entries (default `completable`). Brainstorm: bundle into "+ Project" preset on top of List — a launch shortcut that pre-wires `list + date-bounded` + auto-completion derivation, but the underlying type is still List. Reminder is the existing precedent for "picker shortcut that pre-configures another type" (Reminder = Note + alertable per dec-0017).
- **Behaviors:** Parent project = `list` (container) + `date-bounded` (deadline → `windowClosed` when passed) + `completable` (parent marked done when all children done — derived). Children = `completable` (To-Do default). **No new behavior.** Optional: parent w/ `count-bounded` ("ship 10 features this sprint") — pure compose.
- **Properties (property_defs, dec-0014 B′):**
  - Per_item on parent: `pd-end_date` (seeded migration 008) — deadline.
  - Per_item on parent: `pd-bound` (seeded migration 008) — set to `date` for date-bounded parent.
  - Per_item on children: no special properties — default `completable` semantics from migration 006 seed.
  - **Soft-due-hint:** synthesis-paired locks two propagation modes:
    - Story 9 mode (implicit inheritance) — `list.deadline` cascades to members. Requires either `behavior_config.list.deadline_propagation='inherit'` OR composition signal (`list + scheduled + completable`).
    - Story 24 mode (display-only hint) — `list.deadline` rendered in header only. Children carry no deadline.
  - **NEW property_def candidate: `pd-deadline_propagation`** (cardinality=per_item on list parent, type=text, allowed_values=`{inherit, display_only}`). Defaults at picker time:
    - "+ Friday logoff" path = `inherit`.
    - "+ Project" path = `display_only`.
  - Lean (data point): add `pd-deadline_propagation` as a NEW PROPERTY at S6.5 — both walks converge that two modes must be specifiable, and a stored flag is cleaner than deriving from composition.
- **Derivations (dec-0013 seed):**
  - **NEW derivation candidate (S6.5):** `autoCompleteList(parent_id)` — `true` if all children `completable=done`. Drives parent auto-complete cascade-at-write. Could ride on `listCompletionState` (S6.5 first-citizen, T8 walk) — that one's binary: "marked complete OR every member marked complete by deadline." Project case = same logic, no deadline check. Lean: spec `listCompletionState` to absorb both ("deadline check skipped if no `pd-end_date`"). No new derivation needed.
  - `listCompletionRate` (S6.5 first-citizen) — "X/Y done — N days left" progress display. Drives header.
  - `windowClosed` (S6.5 first-citizen) — deadline passed without all-tasks-done. Project marked Missed.
  - `softDueHint` (deferred S7 per dec-0013 seed) — implicit-inheritance vs display-only-hint differentiator. **Spec change:** if `pd-deadline_propagation` lands per Open Q below, derivation reads it; otherwise derives from composition.
  - **Cross-cutting auto-archive (S6.5):** parent project auto-completes when all children done → cascades to `lifecycle:archived` per cluster (20/21/22/24).
- **S6.5 work:**
  - Spec `listCompletionState` derivation as picker-entry-agnostic (works for Friday logoff weekend, Project, Lifetime tracker) — note in dec-0013 seed.
  - **NEW property_def `pd-deadline_propagation`** — add to migration 008 seed list. Cardinality=per_item, type=text, allowed_values=`{inherit, display_only}`. Two-mode propagation locked per synthesis-paired's "Two propagation modes" table.
  - Document auto-complete cascade-at-write in M1-S6.5-prep §"Use-case-locked conventions."
  - Brainstorm-queue capture for "+ Project" picker shortcut (already in synthesis-paired story 24 row); not S6.5 code work, just a brainstorm log.
- **Architecture impact:** `OPEN` — lock attempt 2026-05-12 BLOCKED pending broader brainstorm on parent→child defaults + override-handling pattern (which `pd-deadline_propagation` is one instance of). Routed to existing brainstorm entry "List behavior — full management surface" (extended 2026-05-12 w/ Project-as-module + override-handling + S6.5 hard block).
- **Open Qs:**
  1. ~~**`pd-deadline_propagation` lock**~~ **DEFERRED 2026-05-12 to brainstorm session.** User reframed: question is broader than one property — need cross-project alignment on "parent List default → child item inherit/override" pattern. `pd-deadline_propagation` is one instance; same shape applies to recurrence, intent, etc. Brainstorm gates S6.5 `behavior_types[list]` seed lock.
  2. **"+ Project" picker entry vs module** — user reframed: Project = module (preshipped fields + settings + cascading rules), NOT new picker entry. Composes from existing primitives. Ships as default-installed module parallel to Migraine module convention from story 25. Same shape applies to Friday-logoff. Captured in extended brainstorm entry; not S6.5 architecture.
  3. **Per-task start/end + dependencies (Gantt)** — out of M1. Park to backlog. Confirms gap 4 in story.
  4. **Cross-project rollup ("all my projects" view)** — M2+. Park.

---

## 25. Installing a tracker module

**One-line story description** — single-purpose-tracker UX inside TilesApp (migraine, bird, period, mood, sleep). Each module = bundle pre-wiring tracker item w/ per-log fields + saved view tuned to domain + custom render. Pick module → ready-made surfaces.

**Synthesized:** Module = convention, NOT new behavior. Bundle of `per-log-fields` + per-event `property_defs` + view template. Sits on top of story 26's per-log metadata primitive. M2+ for catalog UI; user-defined modules = M2+. dec-0017 framing changes this materially: **`per-log-fields` is the registration point for per-event property_defs** per dec-0017 cross-cutting lock #5. Module install = "create item w/ `per-log-fields` behavior + seed N `pd-*` property_defs w/ `cardinality=per_event` referenced by behavior's `optional_properties` array." His commit (per synthesis-paired): module = preset rows in catalog mapping name → log_fields config + view tag. Under dec-0014 B′ + dec-0017, this is now: catalog row = `(name, item_template_config, [list of property_def names], view_template_id)`.

- **Type (user-facing primitive):** **Tracker** or **Habit** picker entry per dec-0017 (intent depends on module — Migraine = Tracker; Steps habit = Habit). Module install = preset that pre-wires the picker creation form with behaviors + per-event property_defs + view template. Could also be considered a separate UX entry ("Drawer → Modules → catalog") but creates a Tracker/Habit under the hood.
- **Behaviors:** `per-log-fields` (mandatory — registers per-event capture form per dec-0017) + `intent=tracker|habit` per dec-0015 + optional `scheduled.recurrence` (cycling reset for habit case) + optional `countable` (count-meaningful module) + optional `count-bounded` / `date-bounded` (target tracking module). Module catalog row drives which optional behaviors light up. **No new behavior** — `per-log-fields` was introduced precisely to be the registration point.
- **Properties (property_defs, dec-0014 B′):**
  - Per-item: `pd-intent` (`tracker` or `habit`).
  - Per-event: module-seeded property_defs per dec-0014 §B′ + dec-0017. Each module bundle declares its own set. Examples:
    - Migraine module (story 10 lifted): `pd-severity` (per_event, number 1-5), `pd-aura` (per_event, json_array), `pd-trigger` (per_event, json_array), `pd-dose` (per_event, number mg), `pd-mood` (per_event, number or text).
    - Bird module: `pd-species` (per_event, text or json_array), `pd-location` (per_event, text), `pd-bird_count` (per_event, number).
    - Period module: `pd-cycle_phase` (per_event, text, allowed_values), `pd-flow` (per_event, number 1-5).
    - Mood module: `pd-mood` (per_event, number 1-10) — reuses same `pd-mood` from migraine if name matches per dec-0014 B′ promotion flow (reuse by name).
    - Sleep module: `pd-sleep_hours` (per_event, number), `pd-sleep_quality` (per_event, number 1-5).
  - Behavior_types.optional_properties on `per-log-fields` = JSON array of property_def names. Module install populates this list per item (the optional_properties array is *referenced* in the behavior_types row, but actual item-level capture form rendering uses item's `behaviors[]` membership + behavior_types lookup per dec-0014 §B′).
  - Module catalog entry shape (M2+): `(module_name, behavior_set, property_def_names_per_event, view_template_id, default_tags)`. No new schema in M1 — modules hand-wired as preset Tracker items during S6.5/S7 dogfood, per his commit lean.
- **Derivations (dec-0013 seed):**
  - All derivations on a module-tracker item are the same as any per-log-fields item: `lastLogged`, `periodCount` (S7), etc. No module-specific derivations at the registry level.
  - **NEW derivation candidates per module domain (M2+):**
    - Migraine: `attackFrequency`, `severityTrend`, `triggerCorrelation`.
    - Bird: `lifeListCount`, `speciesFrequency`.
    - Period: `cycleLengthAvg`, `phaseDuration`.
  - These belong to module-specific code, NOT central registry. Catalog-defined. M2+.
- **S6.5 work:**
  - Confirm `per-log-fields` behavior's `optional_properties` JSON column shape supports per-event property_def names list per dec-0014 §B′. Migration 006 adds `required_properties` + `optional_properties` JSON cols on `behavior_types` — `per-log-fields` row uses `optional_properties` to hold module-style property_def name lists.
  - **Hand-built first per his commit lean:** S6.5 ships migraine as hand-configured Tracker w/ pre-seeded `pd-severity` / `pd-aura` / `pd-dose` / `pd-mood` per-event property_defs (already accounted for in story 10's walk). No catalog UI in M1.
  - **No NEW migrations, no NEW behaviors, no NEW property_defs beyond what story 10 already seeds** for migraine.
  - Module catalog UI = M2+ (per gap 2).
  - User-defined modules + sharing = M2+ (per gap 5).
- **Architecture impact:** `NONE` for M1 — module storage shape LOCKED 2026-05-12 as **template extension (option C)**: modules ARE templates per dec-0016. Stock module = `items` row w/ `is_template=true`, behaviors[] filled, per-event `pd-*` property_defs seeded. Install = clone w/ `lifecycle:cloned mode=use-template` per dec-0016. Same primitive as user "save as template." No new tables. Custom fields = `pd-*` property_defs (already canonical). Behavior preferences = `behavior_config` JSON (already canonical).
- **Open Qs:**
  1. ~~**Module storage in M2**~~ **RESOLVED 2026-05-12 — option C (template extension).** Rejected: (A) app-code preset (can't user-customize / fork), (B) isolated DDL clone (new tables / new primitive). C aligns w/ NS-1 + NS-2 + already-locked dec-0016 lineage. Modules are first-class items.
  2. **Stock vs user-template distinction** — once stock modules ship, need a way to tell "this template came w/ the app" vs "user saved this from their work." Two candidates: (a) new `items.source` column (`'stock' | 'user'`); (b) label trick (system label "Module" assigned to stock-installed items). Lean (data point): defer — M1 ships migraine hand-configured (story 10), no shipped modules to distinguish from yet. M2 catalog UI work decides. **Park to backlog.**
  3. **Custom render binding** — `view_template_id` FK vs convention ("module name = view name") vs `pd-ui-view_template` per the new UI-state convention (lock #8b 2026-05-12). M2+. Park.
  4. **User-defined modules sharing** — out of scope. Park.
  5. **Overlap w/ story 10 (Migraine concrete instance)** — confirmed: story 10 = concrete; story 25 = abstraction. No conflict.
  6. **Connection to story 24 Project-as-module thread** — same primitive applies. Project module = template item w/ `behaviors=['list','date-bounded','completable']` + child template + propagation defaults. Brainstorm entry "List behavior — full management surface" already extended w/ Project-as-module surface map item (2026-05-12). When brainstorm runs, this storage shape is the proposed answer for "how do project modules persist."

---

## 26. Capturing details when I log

**One-line story description** — when logging an event, capture per-log details (strength 7, dose 200mg, mood 3); detail attaches to *the log*, not the item. Define what details an item should ask for (per-item field defs).

**Synthesized:** Cluster D foundational story — per-log metadata primitive that stories 10, 13, 25 all depend on. Synthesis-paired locks JSON-first storage (Critical Rule 10): `behavior_config.log_fields[]`, promote to typed table if query patterns demand. **Under dec-0014 B′ this resolves cleanly: per-event `property_defs` w/ `cardinality=per_event`, stored directly in `action_logs.value_*` typed columns** — no `behavior_config.log_fields[]` JSON path needed; the typed-column write path IS the storage. dec-0017 framing: `per-log-fields` behavior is the new behavior introduced precisely to advertise per-event capture form + `optional_properties` list. Story 26 = foundational confirmation of this behavior's reason for existing. 4 field types (scale / number / tag / text) confirmed from story 10. Tag = single vs multi still open per synthesis-paired Q7. dec-0014 supports both via `type=text` (single tag) vs `type=json_array` (multi-tag, per checklist precedent).

- **Type (user-facing primitive):** **Tracker** or **Habit** picker entry per dec-0017 (intent-driven). Both carry `per-log-fields` by default. Per dec-0017 picker rows: Tracker default `per-log-fields + intent=tracker`; Habit `per-log-fields + intent=habit (user-picked)`. **No new picker entry** — this story validates the picker rows. Could also retroactively bolt on To-Do composition extension (`+ per-log-fields`) for "capture details when ticking off task" but unusual; default is Tracker/Habit.
- **Behaviors:** `per-log-fields` (mandatory — the whole point of this story). Adds: declare per-event property_defs as `optional_properties` on the behavior, render capture form, store via `action_logs.value_*` typed cols per dec-0014 §"Resolved refinements" #2. Optional compose: `+ intent=tracker|habit`, `+ countable`, `+ scheduled.recurrence`, etc.
- **Properties (property_defs, dec-0014 B′):**
  - Per-event property_defs are the entire point. Field types from synthesis-paired:
    - `pd-{field_name}` with `cardinality=per_event`, `type ∈ {text, number, date, json_array}`. The 4 user-facing types (scale / number / tag / text) map to:
      - **scale (1-5, 1-10)** → `type=number` + `validation` JSON (e.g., `{min: 1, max: 5}`).
      - **number** → `type=number` (no validation).
      - **tag (single)** → `type=text` + `allowed_values` (enum) — OR routed to a label per dec-0001 if enumerated globally.
      - **tag (multi)** → `type=json_array` (per dec-0014 Notes §"Checklist resolved as..." established json_array as a `property_defs.type` extension).
      - **text** → `type=text` (free-form).
  - Per-item property_defs to declare a field's existence on the item: NOT needed under dec-0014 B′ — declaration lives in `per-log-fields.optional_properties` (behavior_types JSON col), referencing property_def names. App reads behavior_types row at item creation/edit, surfaces the capture form fields.
  - Per-item: `pd-tracked_properties` (cardinality=per_item, type=json_array, seeded migration 008 per S6.5-prep) — per-item override list specifying which of the behavior's `optional_properties` are active on this specific item. (Per item, user might enable severity + mood but skip aura.) This is the "define what fields an item collects" Path Goal.
- **Derivations (dec-0013 seed):**
  - All existing derivations work — `pd-tap` auto-emit still fires on every occurrence per dec-0014; per-event property values stored in `action_logs.value_*` cols are queryable directly.
  - **NEW derivation candidate (S7):** `propertyHistory(item_id, property_def_id)` — returns time-series of `field_set` events for a given per-event property. Powers "chart of strength over time." Could just be a DAO helper, not registry.
  - **NEW derivation candidate (S7):** `propertyAggregate(item_id, property_def_id, agg_op)` — avg severity, sum dose, max sleep_hours. M2+ analytics.
- **S6.5 work:**
  - `per-log-fields` behavior already locked for migration 006 per dec-0017.
  - `pd-tracked_properties` already in S6.5-prep migration 008 seed list.
  - `action_logs.value_text / value_num / value_date / value_json` columns already in migration 007 reshape.
  - **Tag field type single-vs-multi**: extend `property_defs.type` allowed list to include `json_array` (already established per dec-0014 Notes Checklist resolution). Single tag = `type=text` + `allowed_values`. Synthesis-paired Q7 resolves: support both via type field — user picks single or multi at field def creation. **Both walks should agree.**
  - **Log-form rendering** = UI work (S6.5 or S7 depending on dispatch); arm+tap single-step expands inline to multi-field form when item has `per-log-fields` + populated `pd-tracked_properties`.
  - **Chart per numeric field** = M2+ per gap 4.
- **Architecture impact:** `NONE` — fully absorbed by dec-0014 B′ + dec-0017's `per-log-fields` behavior. All needed property_defs, columns, behaviors already in S6.5-prep scope. Story 26 is confirmation, not architecture-bending.
- **Open Qs:**
  1. ~~**Tag single vs multi field type**~~ **RESOLVED 2026-05-12 — both supported via existing schema.** Single tag = `property_defs.type=text` + `allowed_values` (enum). Multi tag = `type=json_array` (stored in `action_logs.value_json`). User picks at field-def creation. Aura-style multi-symptom example demonstrates real need. No new schema work — both types already in dec-0014 reshape.
  2. **Per-item field defs UX** ("Add custom tracking fields" Path Goal) — surfaces in M2 dogfood; M1 ships hand-configured presets (per his story-25 commit lean) + the `pd-tracked_properties` machinery to support the UX when it lands.
  3. ~~**Log-form expanded-render trigger**~~ **RESOLVED 2026-05-12 — expand only when `pd-tracked_properties` non-empty.** Bare `per-log-fields` w/ empty `pd-tracked_properties` → single-step tap (just `pd-tap`). Populated `pd-tracked_properties` → inline expanded form. Implementation: dispatch logic reads `pd-tracked_properties` at tap time (live) OR pre-bakes into tile config at item creation (cached). Lean = live read for simplicity; pre-bake only if perf matters. Either way, the user-pick is captured at tile creation: "tap behavior for this tile = quick-log OR quick-entry-form" — quick-entry-form becomes one of the tap-target options when item has `per-log-fields`.
