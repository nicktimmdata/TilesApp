# Per-story review — Window A (stories 11-18)

**Author:** Window A · **Started:** 2026-05-11
**Purpose:** Per-story review pass on `walk-resumed-windowA.md` rows. Captures user comments + lock state + carry-forward Qs. Counterpart: `review-windowB.md` (other chat, stories 19-26). Synthesis after both complete.

**Format per story:**
```
## N. Story name
**Author:** Window A · **Timestamp:** YYYY-MM-DD
**Locks:** [Type / behaviors / properties / open Qs that closed]
**User comments:** [verbatim/synthesized user remarks]
**Arch impact:** [NONE / NEW BEHAVIOR / NEW PROPERTY / NEW MIGRATION / OPEN]
**Carry-forward Qs:** [items for synthesis or M2 backlog]
```

Parallel-walk protocol: this doc is append-only; no deletion of raw walk evidence in `walk-resumed-windowA.md`. Leans require convergence with `review-windowB.md` at synthesis.

---

## 11. Family chores (kitchen display)

**Author:** Window A · **Timestamp:** 2026-05-11

**Locks:**
- **Type = Routine** (`scheduled + completable`). Could also be Habit, but use case matches Routine (recurring mark-done, no per-event capture, no streak/correlation surfaces). User can promote post-creation if reward/star wanted.
- **Assignment to kids = NO M1 arch impact.** People primitive M2+.
- **People primitive shape (M2) = own table.** Walk-resumed already predicted `pd-assignee_id (per_item, FK to future people table)` (`walk-resumed-windowA.md:24`).
- **No circularity concern.** Precedent: `labels`, `action_logs`, `item_memberships`, `nfc_tags`, `behavior_types` all live as own tables alongside items. People = actors/subjects, not user-tracked items — different entity class, Critical Rule 2 doesn't apply.
- **Permissions = separate M2 layer.** `permissions(subject_person_id, action, target_item_id)` once multi-user lands. Orthogonal to people-table shape.

**User comments:**
- Chore could be Routine or Habit — use case matches Routine.
- Don't believe assigning to kids blocks anything or changes architecture.
- Expects people primitive ends up as its own table; no arch concern.
- People primitive will likely merge with permissions model — explored circularity question, resolved as non-issue (different entity classes; FK direction `items → people` only).

**Arch impact:** **NONE**

**Carry-forward Qs:**
- (M2) People primitive — own table confirmed lean. Schema TBD.
- (M2) Permissions model — separate layer over people-table. Schema TBD.
- (M2) Self-as-person — does single-user "me" become a `people` row when multi-user lands? Likely yes.
- (M2) Reward/star primitive — separate from chore Routine; would attach via label-aggregate or new entity. Defer.
- (M2) Kiosk mode + widget surface — display-layer concern, no M1 arch.

**Cross-story link:** People primitive shape decision also touches Story 25 (modules) if a person-typed module ever installs (e.g., "family member tracker"). Park.

---

## 12. Basic meal planning

**Author:** Window A · **Timestamp:** 2026-05-11

**Locks (composition over dec-0017 catalog — no new behaviors, no new tables):**

- **Ingredient = item** (FK-to-items lean). Each ingredient is a real `items` row, reusable across meals + grocery + stockable (story 13).
  - Behaviors: `per-log-fields` + `countable`.
  - Per_event: `pd-quantity` (number), `pd-purchase_kind` (purchase | usage).
  - Per_item: `pd-par_level` (optional, story 13 stockable target).
  - Derivations (dec-0013 seed): `lastPurchased`, `currentStock` (Σ purchase_qty − Σ usage_qty), `lastUsed`.
  - "Count-subtractable" = `per-log-fields` w/ `event_type` discrimination, NOT a new behavior.
  - Out-of-box ingredient template = preset behaviors + property_defs at creation. Module convention (story 25) territory.
- **Meal = list** (`list` behavior, contains ingredient items via `item_memberships`) + optional `scheduled` (recurring slot like Taco Tuesday) + optional `per-log-fields` (per-cook capture).
  - Derivation: `done` = cooked-this-cycle via `v_done` chain on action_logs.
- **Grocery list = derived view** over upcoming-week meals' ingredient unions. NOT a stored List, NOT user-edited as a write surface (read-only check-off; check = usage log).
- **Weekly grid = bespoke UI surface** filtered to scheduled meal items. Reuses story 18 RRULE machinery (no schema).
- **"Recurring slot" reframed:** scheduled meal item w/ recurrence == the slot. No separate slot table. Pre-walk surfaced "slot has recurrence not item" worry; reconciled — scheduled meal IS the slot.

**User comments:**
- Items track "last bought" + "amount on hand"; ingredient = countable + count-subtractable + custom fields. ✓
- Create-meal flow = add ingredients (out-of-box template w/ pre-set behaviors). ✓
- Meal collects items via list. ✓
- Meal may or may not be recurring. ✓
- "I think it all tracks right." Confirmed.

**Arch impact:** **NONE (composition)** — downgraded from prior `OPEN`. Same composition pattern as story 24 (project = list+date-bounded+completable+derivation) and story 23 (lifetime tracker = list w/ derived header).

**Carry-forward Qs / UI/UX flags (mostly M2 module surface):**
1. **Cook → auto-decrement?** Cooking a meal auto-deducts each ingredient by recipe qty vs user manually logs usage. NS-3 mental model TBD. **Big M2 UX call.**
2. **Add-ingredient flow** = inline-create-or-pick w/ template defaults. NS-3 critical for M2 meal-plan module.
3. **Grocery list = read-only derived view** — user checks off; check = usage log w/ `event_type=purchase`. UI = query render.
4. **Meal-as-list interaction** — story 7 says lists nav. Meal-list may want right-half-arm-to-log-cook instead. Open.
5. **Recipe richness** (steps, video, source URL) — out of "basic." Defer.
6. **Out-of-box ingredient template** registration mechanism — module install (story 25) territory.

**Cross-story links:**
- Story 13 (grocery shopper) — same `currentStock` / `lastPurchased` derivations; same `per-log-fields + countable + pd-purchase_kind/pd-quantity` shape on ingredient items.
- Story 23 / 24 — confirms composition pattern (list + derivations, no new behavior).
- Story 25 — meal-plan as installable module w/ ingredient-template seeding.

---

## 13. Grocery shopper companion

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks (composition over dec-0017 catalog — no new behaviors):**

- **Par-list item = Tracker** (`per-log-fields` + intent=tracker) + `countable` (stock-count tile surface). Same item shape as story 12 ingredient — cross-story unification.
- **Shopping list = List** (`list` behavior).
- **Shopping-mode = M2 bundled surface** (parallels meal-plan module). Not a primitive.
- **`stockable` formally rejected** — collapses to `per-log-fields` + property_defs per Critical Rule 2 + dec-0017.

**Property_defs (NEW, M2-deferred — NOT in S6.5 migration 008 seed):**
- per_item: `pd-par_level` (number, target stock).
- per_event: `pd-quantity` (number, **unsigned** — option B from cross-story reconciliation).
- per_event: `pd-purchase_kind` (text enum: `purchase` | `usage`). Canonical name across stories 12 + 13.
- optional per_event: `pd-store` (text).

**Derivations:**
- S6.5 seed: `lastLogged`.
- M2 deferred: `currentStock` (Σ purchase_qty − Σ usage_qty filtered by `pd-purchase_kind`), `lastPurchasedAt` (latest event w/ `pd-purchase_kind=purchase`), `daysSincePurchase`, `parDeficit` (`pd-par_level − currentStock`).
- Shopping-mode list section = derived view over trip's purchase events (NOT a separate write). NS-4 ✓.

**S6.5 work:** none shopping-specific. Migration 008 seed pattern validated (arbitrary new per_event pds w/o schema change). Document 3 NEW property_defs in M1-S6.5-prep "Open at sprint dispatch" as M2 seed adds.

**Arch impact:** **NEW PROPERTY** (M2-deferred). 3 new property_defs identified, M2 module seeds them. `stockable` behavior rejected.

**User comments:**
- Confirmed alignment w/ story 12 architecture suggestion — no conflict on `pd-quantity` / `pd-par_level`.
- Naming reconciled: canonical `pd-purchase_kind` (not `pd-event_type`).
- Option **B** locked: unsigned `pd-quantity` + explicit `pd-purchase_kind`. NS-3 user mental model wins (sign-on-number fragile).

**Open Qs:**
1. `pd-quantity` default value on auto-emit — `+1` (parallel to `pd-tap` value_num=1) vs always require input? TBD M2.
2. Global item search mid-trip — whole `items` table vs scoped to par-list + meal-plan items? TBD M2.
3. Auto-add-to-par toggle on unplanned-item add (story 13 path 6)? UX TBD M2.

**Cross-story links:**
- Story 12 (meal planning) — same ingredient-item primitive shape. Aligned at canonical pd names.
- Story 25 (modules) — pantry/shopping module install would seed `pd-par_level`, `pd-quantity`, `pd-purchase_kind` property_defs per ingredient template (story 12 cross-link).

---

## 14. Completing scheduled early

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks:**

- **Type:** Routine (`scheduled + completable`). Same primitive as story 11.
- **Behaviors:** `scheduled + completable`. **No new behaviors.**
- **Property:** `pd-allow_early` (per_item, 0/1) — **already seeded in migration 008** per M1-S6.5-prep.
- **Arch impact:** **NONE**.

**Big refinement — tile-occurrence binding (NEW principle, locks 2026-05-12):**

- **Tile = one occurrence (1:1).** Visible tile carries its own `occurrence_date`. Tap satisfies THAT slot. NS-5 ✓ (constraint in code) + NS-3 ✓ (user sees what they satisfy).
- **Slot-resolution dissolves at tap-time** — no invisible matching logic needed.
- **Slot-resolution moves to render-time** — the question becomes "which occurrences to render on which surface."
- Story 14 Q1 (closest_upcoming vs by_rule resolution) reframes to render-layer concern, not tap-time logic.

**User comments:**
- "If an item is visible it would only be linked to one occurrence." — locks tile↔occurrence 1:1.
- Week-view of daily item raises render-policy Q (show 7 vs show 1 next + overdue). "Probably linked to behavior set."

**Render-policy property (NEW open Q):**
- ~~`pd-week_view_mode`~~ **`pd-ui-week_view_mode`** (per_item, enum: `compressed` | `expanded`)? OR pure frequency-based derivation w/ user override only when overridden? (**RENAMED 2026-05-12 per D2 reconciliation** — conforms to Window B `pd-ui-*` family convention from story-23 review; running.md State lock 8g.)
- Default heuristic: daily/sub-daily recurrence → `compressed` (1 tile + overdue marker); weekly+ → `expanded`.
- Defer to render-layer design pass. **Not S6.5 work.**

**Derivations:** `effectiveOccurrences`, `done` (S6.5 seed — drive render-time occurrence list).

**S6.5 work:** Confirm `pd-allow_early` lands in migration 008 (already listed). No new schema.

**Open Qs:**
1. ~~Slot-resolution rule~~ — **REFRAMED.** Tile-occurrence is 1:1 at tap-time; slot-resolution = render-time policy.
2. Refuse-vs-warn UX for blocked early taps on tight items. Lean: toast + no-log. Design review.
3. Default at create-time — tight (`=0`) vs flexible (`=1`). Lean: explicit user pick, no global default.
4. **NEW:** Week-view occurrence-count policy for high-frequency recurring items. Compressed (1+overdue) vs expanded (N tiles). Per-item override vs pure derivation.

---

## 15. Pausing a habit

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks:**

- **Type:** Habit (`per-log-fields + intent=habit + scheduled`) or Routine (`scheduled + completable`). Pause/excused mechanics apply universally to scheduled items.
- **Behaviors:** No new. Existing `scheduled`, `completable`, `per-log-fields`.
- **Arch impact:** **NONE for M1.** Big M2 primitive unification below — no schema work blocks S6.5.

**Major reframe — Interruption Event primitive (unifies pause + EXDATE + excused):**

User insight 2026-05-12: pause-window, recurrence-exception, and excused-day are all the **same primitive** — a date-ranged item that affects others. Examples:
- Vacation 5/10-5/16 (range).
- Sick day 5/10 (single).
- Sabbath (weekly recurring).
- Holiday (single-date recurring).

**Shape (M2-deferred):**
- Interruption Event = Calendar Event item w/ `scheduled` (date range, optionally recurring) + `pd-pause_scope` (per_item, json: `all` | `specific_items` | `label_filter`).
- dayState(item, date) derivation = "any Interruption Event w/ range covering date AND scope includes item?" → `paused` (or `excused` — same state).
- `dayState → {hit | miss | paused | non-day}` (was 5-state; excused dissolves into paused via Interruption Event).

**Two creation paths, ONE storage shape:**
- **Path A (top-down):** Picker → user creates "Vacation" Interruption Event explicitly. Visible in lists/calendar.
- **Path B (ad-hoc bottom-up):** Habit detail → "excuse 5/10" auto-creates hidden/system Interruption Event scoped to this habit.

**System-row visibility:**
- Lean: `is_system` column on items (parallels existing `is_template` from dec-0016 lineage primitives) OR `pd-visibility` (per_item enum: `user` | `system`). M2 decision.
- System rows hidden from main lists/search/calendar.
- **Bonus NS-1 win:** ad-hoc system rows can be **promoted** to user-visible later — same row, flip flag. No migration needed.

**User comments:**
- "Handle EXDATE separately from recurrence" — user wants reusable primitive.
- "Create event - Vacation - 5/10 - 5/16; Click into Vacation; UX to prompt impact of habits, routines."
- Ad-hoc adds from within an item also wanted; "could be handled as a system only row, or similar."
- Q2: either (no strong preference); previous lean stands.
- Q3: dissolves into Interruption Event scope.

**Properties:**
- `pd-recurrence` (existing, unchanged — EXDATE removed from fold plan).
- M2 NEW: `pd-pause_scope` (per_item, json) on Interruption Event items.
- M2 NEW: `is_system` flag (column) or `pd-visibility` (property) for system-generated rows.

**Lifecycle events (dec-0014 vocabulary — unchanged):**
- `lifecycle:pause_start/pause_end/excused` still valid for direct-on-item events. But Interruption Event primitive supersedes for the unified path.

**Derivations:**
- S6.5: `effectiveOccurrences` extended to respect Interruption Event overlaps (NEW logic, NOT new seed entry).
- S7+: `dayState(item, date) → {hit | miss | paused | non-day}` — Interruption Event scope query lives here.

**S6.5 work:** Document Interruption Event primitive as M2 candidate in M1-S6.5-prep. Codify `lifecycle:pause_start/pause_end` payload shapes (parallel to `cycle_skipped`). No schema additions; no new behaviors.

**Open Qs (all M2):**
1. ~~EXDATE shape~~ — **REFRAMED.** Drops fold into `pd-recurrence`; lives in Interruption Event primitive.
2. Indefinite pause storage: `pause_start` w/ no `pause_end` (absence) vs explicit `payload.indefinite=true`. Lean: explicit. User: either.
3. ~~Multi-day excused storage~~ — **DISSOLVED.** Interruption Event w/ range covers it natively.
4. **NEW:** `is_system` column vs `pd-visibility` property for ad-hoc/system rows. M2.
5. **NEW:** `pd-pause_scope` schema (json grammar for `all` / `specific_items` / `label_filter`). M2.
6. **NEW:** Promotion UX — system row → user-visible Interruption Event (single tap promote, naming flow). M2.

---

## 16. Backfilling past logs

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks:**

- **Type:** Cross-cutting mechanic, not a primitive. Applies to any tap-emitting item (Habit / Tracker / Routine).
- **Behaviors:** No new. Write-path mode — DAO mints occurrence w/ caller-supplied `actioned_at` vs default-now.
- **Schema:** `action_logs.actioned_at` + `created_at` already in migration 007 per dec-0014 reshape. **No separate `is_backfilled` column** — diff IS the signal.
- **Properties:** No new. Optional M2: `pd-backfill_reason` (per_event, text) — defer until dogfood demands.
- **Derivations:** All `pd-tap`-reading derivations (`lastLogged`, `periodCount`, `done`) already use `actioned_at` per T5 lock #3. Backfill "just works."
- **Arch impact:** **NONE**. dec-0014 already covers all schema needs.

**Backfilled-marker rule (Q2 resolved 2026-05-12):**

- **Scheduled item:** `actioned_at` in current cycle window → on-time. Out-of-window → backfilled.
- **Non-scheduled item (Tracker w/o recurrence):** marker doesn't apply — no cycle = no late notion. Either logged or not.
- **One signal:** `actioned_at < cycle_window_start` for the relevant cycle = backfilled. Reuses `effectiveOccurrences` cycle math (already S6.5 seed).
- **No threshold constant.** No new property. No hybrid rule.
- **Form-left-open edge:** UX implementation — form re-fetches `actioned_at = now()` on submit, not on open. No schema concern.

**User comments:**
- "A daily goal might store the time but any check on 'on time' would turn to date. There's an acceptable window. If the recorded time is in the window, it's on time."
- Hybrid Option C (absolute fallback for non-scheduled) dropped — non-scheduled items don't surface backfilled marker.

**S6.5 work:**
- Verify migration 007 lands `actioned_at` + `created_at` separately (already drafted).
- Document cycle-relative backfilled-marker convention in M1-S6.5-prep "Use-case-locked conventions" (parallel to T5 #3 backfill-credits-cycle-containing-actioned_at).

**Open Qs:**
1. Multi-day week-grid UI = M2+. M1 ships single-day backfill via tap-and-hold history strip cell.
2. ~~Backfilled-marker render threshold~~ — **RESOLVED.** Cycle-relative for scheduled items; no marker for non-scheduled.
3. `pd-backfill_reason` capture mechanism — auto-emit empty vs user-prompted vs never? Lean M2+ if dogfood shows users want to explain backfills.

---

## 17. Customizing per-day times (multi-slot recurring)

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks:**

- **Type:** Routine or Habit. Multi-slot is a `scheduled` grammar extension applicable to either.
- **Behaviors:** No new. `scheduled + completable` (or `+per-log-fields`).
- **Arch impact:** **OPEN → re-shaped to brainstorm.** Big reframe of `pd-recurrence` storage shape; brainstorm item queued for synthesis-time resolution.

**Major reframe — `pd-recurrence` as fragment array (NEW lock 2026-05-12):**

User proposal: instead of single growing-grammar rule, `pd-recurrence` = array of schedule fragments, each tagged w/ source + period + schedule shape + validity window.

```
pd-recurrence = [
  { source: "custom", period: "range-recurring",
    schedule: [{day: "Mon", time: "07:00"}],
    valid_from: "2026-01-01", valid_to: "2026-02-01" },
  { source: "item-pick", period: "weekly",
    schedule: [...], valid_from: ..., valid_to: null }
]
```

`effectiveOccurrences(item, range)` aggregates across fragments where `valid_from ≤ date ≤ valid_to`. Always-array shape — single-occurrence case = array of 1.

**Wins (per NS):**
- **NS-1:** one reusable primitive across stories 17, 18, 19.
- **NS-3:** matches user mental model ("I added this schedule via X").
- **NS-4:** fragments can be event-sourced via `field_set` on `pd-recurrence` (dec-0014).
- **Always-array uniformity:** no special-case code paths.

**Story 19 collapses into same primitive** — per-instance override = fragment w/ `valid_from = valid_to = override_date`. Q1 of story 17 dissolves into fragment array.

**Locked sub-decisions (2026-05-12):**
- **Conflict resolution:** Allow duplicates at same `(date, time)` w/ UI warning in fragment editor. Both occurrences render — each tile independent. Real case: 2 separate vitamin doses at 7am.
- **`period` field:** stored explicitly, user-picked at create time (not derived).
- **Fragment internal `id`:** likely needed for edit-targeting; defer until cross-story need surfaces.
- **Fragment-level vs item-level flags** (`allow_early`): item-level stays (story 14 lean unchanged).

**Deferred to brainstorm (queued in `brainstorm-queue.md` 2026-05-12, top of Entries):**
- Source enum vocabulary (custom / item-pick / template / module-install / interruption / ad-hoc-override / …).
- Period taxonomy (range-recurring / weekly / single / multi-day / open-ended).
- Storage shape (single property json array vs lifecycle events vs field_set replay).
- Migration story (existing `pd-recurrence` single-rule items → fragment array).
- Edit/delete affordances per source.
- NS-2 earn complexity (trivial daily case = array of 1, overhead worth it?).

**S6.5 work:** Hold — `pd-recurrence` shape is in migration 008. Lock fragment-array decision at brainstorm-exploration synthesis. If lands pre-S6.5, migration 008 reshapes `pd-recurrence` schema. If lands post-S6.5, write migration 009.

**Derivations:** `effectiveOccurrences` (S6.5 seed) absorbs fragment-aggregation logic. `nextUpSlot` derivation deferred S7.

**User comments:**
- "How does the app know how the user created the slots? IMO there's an object per source and then app aggregates."
- "Everything should be arrays so doesn't matter if one or many but we should know how we got there."

**Open Qs:**
1. ~~Per-instance override storage shape~~ — **REFRAMED.** Fragment w/ tight validity window = the override.
2. ~~Series-split semantics~~ — **REFRAMED.** Old fragment's `valid_to` set; new fragment added w/ `valid_from`. No item clone needed (dec-0016 lineage still available if user wants explicit fork).
3. ~~Per-slot alertable config~~ — fragment may carry slot-specific config (e.g., `alertable` per slot) if needed. Defer to brainstorm.
4. **NEW:** All open Qs migrate to brainstorm entry "Schedule fragment grammar."

**Cross-story links:**
- Story 18 (custom intervals) — same `pd-recurrence` property, different fragment grammar; benefits from same array architecture.
- Story 19 (single-instance edit) — collapses entirely into this primitive.
- Story 15 (Interruption Event) — separate primitive (date-ranged items affecting others) but conceptually parallel.

---

## 18. Custom recurrence intervals

**Author:** Window A · **Timestamp:** 2026-05-12

**Locks:**

- **Type:** Routine (or any primitive carrying `scheduled`). Pure `scheduled` config extension.
- **Behaviors:** No new. `scheduled + completable` baseline.
- **Arch impact:** **NONE** (grammar extension only).

**Grammar additions to `pd-recurrence`:**
- `interval` — every-N-days: `{kind: "interval", every: N, unit: "day", anchor: ISO_date}`
- `byweekday[]` — weekday subset: `{kind: "weekdays", days: ["MO","WE","FR"]}`
- `monthly_nth_weekday`: `{kind: "monthly_nth", nth: 1, weekday: "MO"}`

**Under fragment-array reframe (story 17):** each rule shape becomes a fragment `period` value or fragment's `schedule` shape. Brainstorm entry "Schedule fragment grammar" (top of brainstorm-queue.md) covers full taxonomy resolution.

**Off-cycle vs non-day discrimination (`dayState` S7+):**
- Off-cycle = rule says "no occurrence this day" (story 18 every-N-days, weekday-subset).
- Non-day = EXDATE / Interruption Event scope says "skip this otherwise-scheduled day" (story 15).
- Same render state from one perspective; semantically different. Document in `dayState` spec when it lands.

**S6.5 work:**
- Extend `pd-recurrence` JSON Schema validation for 3 new rule shapes.
- Implement occurrence-generator parser in S6.5 `effectiveOccurrences`.
- Monthly-nth-weekday render math may defer to S7 (calendar surface S7+).
- Document RFC 5545 RRULE-ish grammar in M1-S6.5-prep "Use-case-locked conventions."

**User comments:**
- "Seems fine and low risk."

**Open Qs:**
1. Monthly-nth-weekday math — S6.5 seed vs S7 deferral. Lean: parser in S6.5, render in S7 when calendar surface ships.
2. "Every N days" anchor — explicit `anchor` field on rule shape; defaults to `pd-start_date` if present, else item `created_at`.
3. Recurrence editor UI rollout — schema supports all from S6.5; UI ships weekday-subset (already exists), every-N-days + monthly-nth in S7+.

**Cross-story links:**
- Story 17 — fragment-array reframe absorbs all grammar from this story; same `pd-recurrence` property.
- Story 15 — off-cycle vs non-day rendering discrimination depends on this story's rule-shape vocabulary.
