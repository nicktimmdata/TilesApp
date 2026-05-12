# Walk-resumed Window A — stories 11-18

Per handoff-walk-resumed.md briefing. Range split: A=11-18, B=19-26.
Source-of-truth per row: synthesis-paired.md + dec-0017 framing applied.

Format reminder (locked):
- One-line story description; Synthesized; Type (picker entry); Behaviors (from 8-catalog); Properties (`pd-*`, dec-0014 B′); Derivations (dec-0013 seed); S6.5 work; Architecture impact (`NONE` / `NEW BEHAVIOR` / `NEW PROPERTY` / `NEW MIGRATION` / `OPEN`); Open Qs (numbered, terse).

Behavior catalog post-dec-0017 (8): `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. No `loggable`.

---

## 11. Family chores (kitchen display)

**One-line story description** — Recurring chore assigned to a kid, kid taps wall display to mark done, parent reviews weekly, optional star/reward loop. Paths: setup → kid-completes → kiosk-mode → parent-review → reward-threshold.

**Synthesized:** synthesis-paired row 11: `loggable + scheduled` covered chore mechanics pre-dec-0017; 6 gaps all M2+ (people, reward, kiosk, widget, multi-user, animation). No new M1 behaviors. Park to M2+ backlog, no S6.5 work. Under dec-0017 framing, `loggable` drops out — chore = Routine primitive (`scheduled + completable`); tap-to-mark-done dispatches through `completable`. No catalog impact.

- **Type (user-facing primitive):** **Routine** (dec-0017 picker entry — `scheduled + completable`). Chore = recurring scheduled mark-done task, intent-free (no per-event capture, no streak/correlation surfaces). Future M2 enhancement: chores could promote to Habit (intent=habit) if reward/streak surfaces want first-class star-tracking, but baseline = Routine.
- **Behaviors:** `scheduled` (weekly recurrence) + `completable` (manual mark-done). No `per-log-fields` — kid presses tile, that's `pd-tap` auto-emit via gesture context (per dec-0017 `pd-tap` reanchor). Tag `Chore` is a label, not a behavior. `assignable` is a NOT-IN-M1 candidate (people primitive) — flagged but deferred.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-recurrence` (per_item, json), `pd-bound` (per_item, text — `none` / `date` / `count`, default `none` for chore).
  - per_event: just `pd-tap` (auto-emit on right-half).
  - M2 candidates (NOT seeded in S6.5): `pd-assignee_id` (per_item, FK to future `people` table), `pd-star_value` (per_item, number — reward weighting).
- **Derivations (dec-0013 seed):** `lastLogged` (S6.5), `done` (S6.5 — per-cycle completion), `effectiveOccurrences` (S6.5 — for "today's chore tile" rendering). M2+ analytics: completion-rate-per-assignee (deferred; query shape = `WHERE labels include 'Chore' GROUP BY pd-assignee_id`); star-aggregate-to-trigger (deferred — needs reward primitive). No new seed entries — existing catalog covers all M1 paths.
- **S6.5 work:** no S6.5 work for the chore-specific surfaces (kiosk, assignee, reward all M2+). The composition (`scheduled + completable`) already in S6.5 migration 006 (`completable` insert). Confirm chore-as-Routine in data-model.md picker examples post-walk.
- **Architecture impact:** `NONE`. Pre-existing Routine primitive covers it; all 6 surfaced gaps are M2+ and don't change M1 catalog.
- **Open Qs:**
  1. Should chore default-promote to Habit (intent=habit) if user attaches a star reward, or stay Routine and let reward live as label-aggregate? TBD M2.
  2. People primitive shape (M2): standalone entity vs label_axis vs item-w/-`is_person`-flag? Don't decide in S6.5.

---

## 12. Basic meal planning

**One-line story description** — Plan dinners for the week, save meals to library, recurring meal slots ("Taco Tuesday"), generate grocery list from planned meals, log tonight's meal cooked. Paths: save-meal → plan-day → recurring-slot → week-view → grocery-aggregate → mark-cooked.

**Synthesized:** synthesis-paired row 12: `loggable + list + recurring-slot-concept` insufficient pre-dec-0017; 6 gaps; M2+ module. Convergence on "recurring slot ≠ recurring item" — slot has recurrence, item-in-slot varies (12) vs one item, many slots (17, dec-0017 `scheduled.slots[]`). Under dec-0017 framing, meal item = Tracker (`per-log-fields` + intent=tracker — for "mark cooked" + future ingredient capture), grocery list = List, weekly-plan-grid = NEW SURFACE (M2+ module). The slot-assignment-as-recurring-entity is genuinely new — not covered by 8-behavior catalog.

- **Type (user-facing primitive):** Meal item = **Tracker** (`per-log-fields` + intent=tracker — captures per-cook events; cooked-event = `pd-tap` w/ optional `pd-portion` / `pd-cook_notes` per-event). Grocery list = **List** preset. Weekly meal plan = **NOT a single item** — it's a view-surface over the (day, slot, item_id) assignment table. **Composition + NEW PRIMITIVE (M2+).**
- **Behaviors:** Meal: `per-log-fields` (intent=tracker for per-cook capture if user wants). Grocery list: `list`. **Recurring slot** = NOT a behavior — it's a NEW DATA SHAPE: `(day_of_week, slot_kind, item_id, recurrence_rule)` where the *slot-assignment* recurs, not the item. Distinct from `scheduled.recurrence` (which puts an item itself on a schedule).
- **Properties (property_defs, dec-0014 B′):**
  - Meal per_item: `pd-meal_tag` (system tag — via labels, not a property), `pd-ingredients` (per_item, json_array — TBD primitive: bullets via `pd-checklist` shape vs sub-items vs ingredient-as-FK to other items).
  - Meal per_event: `pd-tap`, optional `pd-portion` (number), `pd-cook_notes` (text).
  - Slot-assignment NEW STORAGE (NOT a property_def — needs own table or generalized `item_memberships` extension w/ `slot_kind` + `day_of_week` + `recurrence_rule` cols). M2+.
- **Derivations (dec-0013 seed):** `lastLogged` (when was this meal last cooked?). M2 NEW derivations: weekly-plan-grid render (per (day, slot) → resolve recurring slot OR one-off assignment), grocery-aggregation (cross-meal ingredient rollup w/ deduplication — depends on ingredient-primitive shape). No S6.5 seed additions — all M2+.
- **S6.5 work:** No S6.5 work. The Tracker primitive for "meal" is covered by existing post-dec-0017 catalog (`per-log-fields` + intent=tracker). Document the "recurring slot ≠ scheduled item" distinction in data-model.md §"User-facing primitives" as a known M2+ concept; surface as backlog Build-when.
- **Architecture impact:** `OPEN` (M2+). Two open primitives: (a) ingredient shape (sub-item vs structured field vs `pd-checklist`-style array vs FK to other items); (b) recurring-slot-assignment (new data shape — slot has recurrence, not item). Neither blocks S6.5; both belong in M2 meal-plan module spec.
- **Open Qs:**
  1. Ingredient primitive — `pd-checklist` reuse (string-bullet array) vs FK-to-items (each ingredient is a real item, joins to grocery list cross-meal) vs structured `pd-ingredients` json array w/ `(name, qty, unit)` shape? TBD M2.
  2. Recurring-slot storage — extend `item_memberships` w/ `slot_kind` + `recurrence_rule` cols, vs new `meal_plan_slots(day, slot, item_id, rule)` table? TBD M2.
  3. Weekly grid view — bespoke surface vs reuse calendar render (story 18 monthly-by-weekday-position territory)? TBD M2.

---

## 13. Grocery shopper companion

**One-line story description** — In-store companion: shopping-list to check off, meal plan as live reference, par-list of pantry staples w/ stock-level + last-purchased, mid-aisle lookup, log purchase from par list, add unplanned items. Paths: shopping-mode → check-off → adjust-meal-plan → browse-par → lookup → add-unplanned.

**Synthesized:** synthesis-paired row 13 + Window A finding: 4 new primitives surfaced — `action_logs.event_type` (purchase/usage), `action_logs.quantity`, `stockable` candidate, global item search. His-lean: `stockable` collapses to `loggable + event_type config`, not standalone behavior (per Critical Rule 2). Under dec-0017 framing, the event_type/quantity reanchor: per dec-0014 R′ the schema already supports per-event property_defs w/ typed value cols + `occurrence_id`, AND lifecycle/status_change event types — so "purchase vs usage" is **NEW per_event property_def** (`pd-purchase_kind` ∈ {purchase, usage}) NOT a new `event_type`. Quantity = NEW per_event property_def (`pd-quantity`). Stockable collapses to: Tracker w/ `pd-par_level` (per_item) + `pd-stock` derivation. No new behavior.

- **Type (user-facing primitive):** Par-list item = **Tracker** (`per-log-fields` + intent=tracker — captures purchase events with quantity + kind). Shopping list = **List**. Shopping-mode = bundled SURFACE (M2+, like meal-plan module), not a primitive.
- **Behaviors:** Par item: `per-log-fields` (intent=tracker for purchase event capture) + `countable` (count-on-tile surface — stock-count display). Shopping list: `list`. NO `stockable` behavior — collapses to `per-log-fields` + property_defs per Critical Rule 2 + synthesis-paired his-lean.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-par_level` (per_item, number — target stock target). NEW property_def, NOT in S6.5 seed today.
  - per_event: `pd-quantity` (per_event, number — "+1 jar" / "-1 jar"). NEW.
  - per_event: `pd-purchase_kind` (per_event, text ∈ `{purchase, usage}` — discriminates buy vs consume on the same item). NEW.
  - Optional per_event: `pd-store` (text — where bought).
- **Derivations (dec-0013 seed):** `lastLogged` (S6.5 — answers "when last purchased"). NEW deferred derivations: `currentStock` (purchase-quantity sum − usage-quantity sum); `lastPurchasedAt` (latest event w/ purchase_kind=purchase); `daysSincePurchase` (now() − lastPurchasedAt); par-deficit ("par_level − currentStock"). All M2+ shopping-mode derivations; defer to M2 module. List-section-as-view = view over this-trip's purchase events (no new write) — derivation only.
- **S6.5 work:** none on shopping mode itself (M2+). But the per_event property_def pattern (quantity, kind) confirms migration 008 seed pattern is correct — flexibility for arbitrary new per_event pds w/o schema change. Document `pd-quantity` + `pd-purchase_kind` as M2 NEW property_defs in M1-S6.5-prep "Open at sprint dispatch" as future seed adds.
- **Architecture impact:** `NEW PROPERTY` (deferred to M2 shopping module). 3 new property_defs identified (`pd-par_level`, `pd-quantity`, `pd-purchase_kind`), not seeded in S6.5 migration 008. Confirms dec-0017's `per-log-fields` covers the shopping use case via property_defs composition — no new behavior needed. `stockable` formally rejected.
- **Open Qs:**
  1. `pd-purchase_kind` as text enum vs separate `pd-is_purchase` boolean vs separate per_event property_defs (`pd-purchased` ∈ {1, null} + `pd-used` ∈ {1, null})? Lean: text enum w/ allowed_values for symmetric "give me all purchases" / "all usages" queries. M2.
  2. Should `pd-quantity` default to +1 on auto-emit (parallel to `pd-tap`'s value_num=1), or always require user input? TBD M2.
  3. Global item search mid-trip — is this a search surface over the whole `items` table (any item searchable from shopping-mode), or scoped to par-list + meal-plan items only? TBD M2.

---

## 14. Completing scheduled early

**One-line story description** — Scheduled recurring item with `allow_early_completion` flag — flexible items (trash, can-do-Wed-for-Thu-slot) accept early taps for the upcoming slot; tight items (brush-teeth-PM) refuse early taps. Paths: complete-flexible-early → block-tight-early → toggle-at-creation → change-later.

**Synthesized:** synthesis-paired row 14: new `scheduled.allow_early_completion` boolean config key; slot-resolution rule TBD; refuse-vs-warn UX TBD. His-only default-policy Q (tight-default-false vs flexible-default-true). Lean: explicit per-item flag, no global default. Under dec-0017 + dec-0014 R′ framing, the "config key" reanchors as `pd-allow_early` (per_item, boolean) — already enumerated in dec-0014 §"Resolved refinements" as a behavior-config property_def. No new behavior, no new property kind. Slot-resolution rule (closest-upcoming vs by-rule) + refuse-vs-warn UX are open.

- **Type (user-facing primitive):** **Routine** (dec-0017 picker — `scheduled + completable`). Same primitive as story 11; this story modulates `scheduled` config via property.
- **Behaviors:** `scheduled` + `completable`. No new behaviors. The "allow early" semantics live on `scheduled` behavior's config via `pd-allow_early` property_def per dec-0014 R′.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-allow_early` (per_item, number 0/1 — boolean encoding per dec-0014 pattern). **Already seeded in migration 008** per M1-S6.5-prep.
  - per_item: `pd-recurrence`, `pd-bound` (existing).
  - Optional: `pd-slot_resolution_rule` (per_item, text ∈ `{closest_upcoming, next_explicit, by_rule}`) — needed if there are multiple upcoming slots and user needs to pick which one gets satisfied. **Open — see Open Q 1.**
- **Derivations (dec-0013 seed):** `effectiveOccurrences` (S6.5 — generates the upcoming slot list a flexible early-tap resolves against). `done` (S6.5 — per cycle window). NEW deferred: `slotMatchedByEarlyTap` derivation (which of N upcoming slots an early log satisfies; depends on slot_resolution_rule + actioned_at). Defer to S7 when slot-resolution rule locks.
- **S6.5 work:** Confirm `pd-allow_early` lands in migration 008 seed (already listed). No new schema. Document slot-resolution rule as open Q in M1-S6.5-prep "Open at sprint dispatch."
- **Architecture impact:** `NONE`. `pd-allow_early` already seeded; scheduled+completable composition unchanged.
- **Open Qs:**
  1. Slot-resolution rule when an early tap lands and multiple upcoming slots exist (e.g., user has slots Mon-Tue-Wed and taps early on Sunday — does Sunday's tap satisfy Monday slot, or the next available? Lean: `closest_upcoming` default + user-overridable via `pd-slot_resolution_rule`. Decide at S7 when stories 17/18 multi-slot grammar lands.
  2. Refuse-vs-warn UX for blocked early taps on tight-slot items — toast warning + no log? Modal confirm? Just silent no-op? Lean: toast w/ "Too early for [slot]" + no log. TBD via design review.
  3. Default policy at item creation — should new Routines default `pd-allow_early=0` (tight) or `=1` (flexible)? Lean per his synthesis: no global default — user picks explicitly at create-time. Confirm.

---

## 15. Pausing a habit

**One-line story description** — Streak/stat integrity when life intervenes. Vacation pause (window), recurrence exception (Sunday is non-day in "daily except Sunday"), excused-miss post-hoc, indefinite pause. Paths: vacation-pause → recurrence-exception → mark-excused → indefinite-pause.

**Synthesized:** synthesis-paired row 15: 5 gaps — pause primitive (window vs indefinite), recurrence exceptions (EXDATE), excused-miss flag, 5-state history strip (hit/miss/excused/non-day/paused), schema additions. His-lean: pause = log-event rows in `action_logs` (event_type: pause_start / pause_end / excused), NOT field-on-item. Per dec-0014 §"Resolved refinements" + dec-0017 cross-cutting lock 7: `action_logs.event_type ∈ {field_set, lifecycle, status_change}` — pause/excused = `lifecycle` events w/ `payload.action ∈ {pause_start, pause_end, excused, cycle_skipped}`. Already locked. No new event_type vocabulary. No new behavior.

- **Type (user-facing primitive):** **Habit** (dec-0017 picker — `per-log-fields` + intent=habit + `scheduled.recurrence`). Pause/excused mechanics apply to any scheduled item but most relevant for Habit (streak survival). Also applies to Routine (`scheduled + completable` — pause an antibiotic course).
- **Behaviors:** `scheduled` + `completable` (Routine) OR `per-log-fields` + `scheduled` (Habit). No new behaviors. Pause + excused + EXDATE are all data-shape additions (lifecycle events + recurrence-rule shape), NOT new behaviors.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-recurrence` (per_item, json — extends to RFC 5545 RRULE-ish shape w/ EXDATE list).
  - **NEW** `pd-exdates` (per_item, json_array — list of date strings or weekday literals; OR fold into `pd-recurrence` JSON shape). Lean: fold into `pd-recurrence.exdates` field — single recurrence-rule property keeps grammar coherent.
  - Pause = NOT a property — it's a pair of `lifecycle` events: `payload.action='pause_start'` + `payload.action='pause_end'` (or no-end-yet for indefinite). Stored on `action_logs.payload` per dec-0014 reshape.
  - Excused = `lifecycle` event w/ `payload.action='excused'` + `payload.date` (which missed day excused) + optional `payload.reason` (text).
- **Derivations (dec-0013 seed):**
  - `effectiveOccurrences` (S6.5) — must respect EXDATE + pause window (skip occurrences in pause range). NEW logic addition to existing derivation, NOT new seed entry.
  - `windowClosed` (S6.5) — already gates on NOT archived AND NOT complete; should also be aware of paused-window-covering-day (paused day ≠ closed window).
  - **NEW deferred (S7):** `dayState(item_id, date)` → enum `{hit, miss, excused, paused, non-day}`. 5-state history-strip derivation. Reads from `action_logs` (pause_start/pause_end/excused events + tap events) + recurrence rule (non-day check). Defer to S7 + history-strip UI work.
  - `streak` (deferred S7) — already not in S6.5 seed; pause/excused/non-day awareness layered when it lands.
- **S6.5 work:** Confirm `lifecycle:pause_start/pause_end/excused` payload shapes in M1-S6.5-prep "Use-case-locked conventions to codify" (parallel to `cycle_skipped` already there). Extend `pd-recurrence` JSON validation to include `exdates` field — document in migration 008 seed.
- **Architecture impact:** `NONE`. dec-0014 reshape covered the lifecycle-event vocabulary; dec-0017 covered behavior catalog; only convention codification + recurrence-rule JSON shape extension needed. No new tables, no new behaviors.
- **Open Qs:**
  1. EXDATE shape — single property `pd-recurrence.exdates` (lean) vs separate `pd-exdates` property_def vs lifecycle event per skip? Lean: fold into pd-recurrence JSON. Confirm.
  2. Indefinite pause storage — `lifecycle:pause_start` w/ no `pause_end` event ever (presence/absence semantics), vs `pause_start.payload.indefinite=true` (explicit flag)? Lean: explicit flag for clarity in event-replay scans.
  3. Excused day storage — `lifecycle:excused.payload.date` (event records the affected past day) — does multi-day excused write N events or 1 event w/ date range? Lean: N events (one per day) for streak-math simplicity. Confirm.

---

## 16. Backfilling past logs

**One-line story description** — Forgot to log; fill in retroactively. Single past day (tap-and-hold history strip), multi-day grid, backfilled-logs-marked-in-audit. Paths: single-event-backfill → multi-day-backfill → see-backfilled-marker.

**Synthesized:** synthesis-paired row 16: confirmed — `action_logs.actioned_at` (renamed from earlier `event_at`) separate from `created_at`; `is_backfilled` flag — but per dec-0014 schema reshape, backfill detection is the diff `actioned_at <<< created_at` (no separate `is_backfilled` column needed). His scope-split: single-day backfill (tap-and-hold history strip) = M1; multi-day backfill (week grid) = post-M1. Under dec-0014 framing all this is already covered — `actioned_at` + `created_at` are first-class. T5 lock #3 covers backfill semantics: credits the cycle containing `actioned_at`, even if closed.

- **Type (user-facing primitive):** Any primitive that emits taps — primarily **Habit / Tracker / Routine** (anything that user logs). Story-level it's a mechanic, not a primitive.
- **Behaviors:** No specific behavior — backfill is a write-path mode (DAO mints occurrence_id w/ caller-supplied `actioned_at` vs current-time default). Cross-cutting mechanic. Existing behaviors handle it via existing schema.
- **Properties (property_defs, dec-0014 B′):**
  - No new property_defs. `actioned_at` is a column on `action_logs` (already covered by migration 007).
  - "Backfilled marker" surface = derived from `created_at - actioned_at > threshold` OR `actioned_at < created_at`. No separate `is_backfilled` flag column; the diff IS the signal per dec-0014.
  - Optional: `pd-backfill_reason` (per_event, text — captured at backfill time if user provides one). M2+ surface; defer.
- **Derivations (dec-0013 seed):**
  - All `pd-tap`-reading derivations (`lastLogged`, `periodCount`, `done`) already use `actioned_at` not `created_at` per T5 lock #3. Backfill "just works" through existing derivations.
  - NEW deferred: `isBackfilled(log)` derivation — `actioned_at < created_at - tolerance`. UI rendering only, not S6.5 seed. M2 if surface demands.
  - `dayState` (from story 15) — backfilling a `pd-tap` on a previously-missed day flips state miss → hit; existing logic handles via `actioned_at` filter.
- **S6.5 work:** Verify migration 007 lands `actioned_at` + `created_at` as separate cols (already drafted in M1-S6.5-prep). Document backfill-vs-realtime detection convention in M1-S6.5-prep "Use-case-locked conventions" (parallel to backfill-credits-cycle-containing-event_at, T5 #3).
- **Architecture impact:** `NONE`. dec-0014 reshape (migration 007) already supplies `actioned_at` + `created_at`. T5 lock #3 already locks the credit-cycle semantics. Only UI work for tap-and-hold + history strip remains (in S6.5 derivation-views work or S7).
- **Open Qs:**
  1. Multi-day week-grid UI — deferred per his scope-split. Confirm M1 ships single-day only (tap-and-hold history strip cell). Multi-day grid = M2+.
  2. Backfilled-marker rendering threshold — what `created_at - actioned_at` delta counts as "backfilled" vs "just barely late typing"? Lean: > 1 hour ago = backfilled marker shown. TBD UI design.
  3. Capture `pd-backfill_reason` per_event property_def — auto-emit empty / user-prompted / never? Lean: M2+ if dogfood shows users want to explain backfills.

---

## 17. Customizing per-day times (multi-slot recurring)

**One-line story description** — One recurring item, multiple time slots per day, slots/times vary by weekday. "Brush teeth Mon-Fri 7am+9pm, Sat-Sun 9am+10pm." Single instance edit (move tomorrow's 9pm to 10pm without touching rule). Paths: setup-multi-slot → log-against-right-slot → edit-single-slot.

**Synthesized:** synthesis-paired row 17: multi-slot grammar (`slots[]` w/ weekday-keyed times); per-instance override primitive shared w/ story 19. No new behavior — `scheduled` config extension. His-only: concrete grammar `[{days:[Mon-Fri], times:[7am,9pm]}, {days:[Sat-Sun], times:[9am,10pm]}]`. Under dec-0017 framing, the grammar reanchors to `pd-recurrence` shape (existing per_item property_def from migration 008 seed). Per-instance override = NEW storage shape — shared w/ story 19. Open: series-split mechanism (item-clone vs versioned config).

- **Type (user-facing primitive):** **Routine** (dec-0017 picker — `scheduled + completable`) or **Habit** (if intent=habit + per-event capture). Multi-slot is a `scheduled` grammar extension that applies to any primitive carrying `scheduled`.
- **Behaviors:** `scheduled` + `completable` (or `+ per-log-fields` for Habit). No new behaviors. Multi-slot is purely a `pd-recurrence` grammar extension.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-recurrence` (per_item, json) — grammar extends to: `{slots: [{days: [...weekdays...], times: [...HH:MM...]}, ...], rrule: ..., exdates: ...}`. Single property covers all complexity; grammar grows.
  - **NEW per-instance override storage** — same primitive as story 19. Two options surfaced (open Q 2): (a) new `item_overrides(item_id, occurrence_date, override_payload_json)` table (RFC 5545 RECURRENCE-ID parallel); (b) `lifecycle:slot_override` events w/ `payload.occurrence_date + payload.new_time` queried at occurrence-generation time. Lean per dec-0014 event-sourcing invariant: option (b) — event log IS source of truth, occurrence generator merges base rule + override events. No new table. Confirm at synthesis.
- **Derivations (dec-0013 seed):**
  - `effectiveOccurrences` (S6.5) — must handle multi-slot grammar (generate one occurrence per `(day, slot.time)` combo) + override events (merge by occurrence_date+slot_index).
  - **NEW deferred:** `nextUpSlot` derivation — given current time, find next upcoming slot occurrence. Replaces older "frequency-only" lookup. Defer to S7 + dashboard chrome work; or implement in S6.5 as part of `effectiveOccurrences` if scope allows.
- **S6.5 work:** Extend `pd-recurrence` JSON Schema validation to allow `slots[]` shape (in migration 008 seed property_def). Document override-event shape (`lifecycle:slot_override.payload`) in M1-S6.5-prep "Use-case-locked conventions" — pair with story 19 single-instance edits.
- **Architecture impact:** `OPEN`. Per-instance override storage = genuinely-open primitive shared w/ story 19. Two leans (table vs event-sourced) — pick at synthesis. Multi-slot grammar itself is `NONE` (just `pd-recurrence` schema extension).
- **Open Qs:**
  1. Per-instance override storage shape — new `item_overrides` table vs `lifecycle:slot_override` events vs versioned `pd-recurrence` (each edit writes new pd-recurrence event w/ scope=this_instance)? Lean: lifecycle events per dec-0014 invariant. Synthesis decision.
  2. Series-split semantics for "this and future" — duplicate item w/ `cloned_from_id` + start-date on new + end-date on old (uses dec-0016 lineage), vs versioned `pd-recurrence` w/ effective-from date? Lean: dec-0016 clone — single mechanism, lineage tracked. Confirm — shared w/ story 19.
  3. Slot grammar — does `slots[]` JSON allow per-slot alertable config (different alert per slot)? Lean: no — alertable on item; if user wants different alerts per slot they create separate items. Confirm.

---

## 18. Custom recurrence intervals

**One-line story description** — Richer recurrence than fixed-weekday picker — every-N-days, weekday-subset-only, monthly-by-weekday-position ("first Monday of month"). Paths: every-N-days (Vitamin D every 3 days) → weekday-subset (Gym Mon/Wed/Fri) → monthly-nth-weekday (Rent first Monday).

**Synthesized:** synthesis-paired row 18: `scheduled.recurrence_rule` extends to every-N-days, weekday-subset, monthly-nth-weekday (RFC 5545 RRULE territory). No new behavior. His-only disambiguation: off-cycle days (rule says no) DON'T render at all ≠ exception-day (EXDATE — rule says yes but skipped) renders as non-day. Different semantics. Under dec-0017 framing, all of this reanchors to `pd-recurrence` JSON shape — same property as story 17. Grammar grows; behavior catalog stable.

- **Type (user-facing primitive):** **Routine** (or any primitive w/ `scheduled` behavior). Custom intervals are pure `scheduled` config extension.
- **Behaviors:** `scheduled` + `completable` (Routine baseline). No new behaviors.
- **Properties (property_defs, dec-0014 B′):**
  - per_item: `pd-recurrence` (per_item, json) — grammar extends w/:
    - `interval` (every-N-days): `{kind: "interval", every: N, unit: "day", anchor: ISO_date}`
    - `byweekday[]` (weekday subset): `{kind: "weekdays", days: ["MO","WE","FR"]}`
    - `monthly_nth_weekday`: `{kind: "monthly_nth", nth: 1, weekday: "MO"}`
    - Combinable w/ existing `slots[]` (story 17) and `exdates` (story 15).
  - Same single property, growing grammar. No new property_def.
- **Derivations (dec-0013 seed):**
  - `effectiveOccurrences` (S6.5) — occurrence generator must handle all rule shapes including monthly-nth-weekday math.
  - **Rendering branch:** "non-day" (story 15 EXDATE) vs "off-cycle" (story 18 every-N-days, rule says no) — same `dayState=non-day` derivation, but distinguished by source. Document in `dayState` spec when it lands (S7). Not S6.5 seed.
- **S6.5 work:** Extend `pd-recurrence` JSON validation in migration 008 to cover all 3 new rule shapes (interval, weekday-subset, monthly-nth-weekday). Implement occurrence-generator stub in `effectiveOccurrences` to handle them, OR defer monthly-nth to S7 if time-bounded. Document RFC 5545 RRULE-ish grammar in M1-S6.5-prep "Use-case-locked conventions."
- **Architecture impact:** `NONE`. `pd-recurrence` JSON shape extension; existing `scheduled` behavior + `effectiveOccurrences` derivation absorb the complexity. No new property_def, no new table, no new behavior.
- **Open Qs:**
  1. Should monthly-nth-weekday math land in S6.5 `effectiveOccurrences` seed, or defer to S7 (since calendar-render surface is S7+)? Lean: implement parser in S6.5, deepen render logic in S7 when calendar surface ships.
  2. Anchor date for "every N days" — user-set (story example: "starting today") vs creation date implicit? Lean: explicit `anchor` field on rule shape; defaults to `pd-start_date` if present, else item `created_at`.
  3. Does the recurrence editor UI surface all grammar shapes from S6.5 onward, or does S6.5 ship grammar in schema but UI ships shapes gradually? Lean: schema supports all; UI ships weekday-subset first (already exists from M1-S2/4), every-N-days + monthly-nth in S7+.

---
