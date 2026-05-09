# Use case: weekend-tracker (Friday logoff)

> **Writers:** user (plain-language input). Agent reads this verbatim as its run guidance — do not edit after the agent has started.
> **Reader:** smoke-test agent assigned this use case. Translates each scenario's `Insert intent` to SQL, executes, runs the `Question` query, records outcome in the run log.

## Metadata

- **Use case slug:** `weekend-tracker` (DB `TILES_WEEKEND_TRACKER`, run log `snowflake/runs/weekend-tracker-run.md`)
- **Anchor behaviors:** `list` + `scheduled` (recurrence=weekly, deadline=Mon 8AM) + `completable` (per-item) + `loggable` + nested `list` (sub-list inside parent list) + T2 lineage (template + clone-per-cycle)
- **Properties expected:**
  - At list level: `deadline` (timestamp, propagates to members per Friday-deepdive cluster 1 implicit-inheritance), `cycle_label` (text)
  - At item level: priority (label per dec-0001/0002, axes Priority); `notes` (text); `completed_at` (derived from action_logs)
  - At cycle level: `skipped_reason` (text, populated when cycle_skipped event fires)
- **Complexity flag:** high — exercises everything: T2 lineage (template + ghost cycles + materialized cycles + overrides), nested recurring lists with their own templates, exception cycles (skipped with reason), backfill (retro-log past deadline), ad-hoc extra cycles with custom deadline, cross-cycle aggregate retrospectives, completion-rate-by-priority

## Story narrative

I'm a PM. Every Friday before logging off, I brain-dump a short list of things I want to finish before Monday 8 AM — slide deck, doc reviews, expense reports, inbox cleanup, plus a nested recurring sub-list "Review PRs" that lives inside the weekend list when there are critical PRs to review. Each item gets a priority. The whole list has one deadline (Mon 8 AM) that propagates as a soft deadline to all members. Monday morning, the list ages out automatically — no manual archive. Next Friday, a fresh instance of the list materializes from the template and I brain-dump again.

Some weekends I do everything but forget to check things off — I want to **backfill** completions later (with the actual completion timestamp). Some weekends I'm on PTO or it's a holiday (Memorial Day) — I want to **skip the cycle cleanly with a reason**, not have it look like I failed everything. Sometimes I take a Wednesday off and want an **ad-hoc extra cycle** with a Wednesday-morning deadline, separate from my weekend cycles.

Long-term, I want to look back: completion rate by priority across past weekends, how often Review PRs made the list, total PRs reviewed on weekends over a year, which weekends I skipped and why, how often I had to backfill (signal that I'm not logging in real-time enough).

## Scenarios

### Scenario 1 — Set up Friday logoff template + nested Review PRs sub-list child + PR Review template

**Setup:** Fresh DB. Baseline schema applied.

**Insert intent:** Create two `is_template`=TRUE items (Friday logoff template and PR Review template), plus one structural child item INSIDE the Friday logoff template (the Review PRs sub-list — not a separate template, just a list-typed child item with a flag).

1. **Friday logoff template** — root weekend list. Item "Friday logoff", behaviors `list` + `scheduled`, `is_template`=TRUE. Recurrence: weekly, materializes Friday afternoon, deadline Mon 8 AM. `tracking_depth`=detailed. `deadline_propagation`=implicit.

2. **Review PRs sub-list (child of Friday logoff template, NOT a separate template).** Item "Review PRs" with behavior `list`, parented under Friday logoff template, `is_template`=FALSE (it's a structural child of the template, not its own template). Flag: `recurs_with_parent`=TRUE — meaning this child is part of the parent template's recurring shape and clones alongside the parent each cycle. Schedule of the sub-list is INHERITED from the parent (it must follow the same schedule by nature of being recurs-with-parent — no own `scheduled` config).

3. **PR Review template** — separate template item that PR todos clone from. Item "PR Review", `is_template`=TRUE, behaviors `completable` + label-able by Priority. Custom properties: `pr_url` (text), `pr_number` (text). Lives outside the weekend lineage. PRs added under any Review PRs sub-list cycle = clones of this template.

**Question:** "Show me: the Friday logoff template (`is_template`=TRUE) with its Review PRs sub-list child (parented under, `recurs_with_parent`=TRUE, schedule inherited). Show the PR Review template separately (`is_template`=TRUE, properties + behaviors). No cycle instances exist yet."

---

### Scenario 2 — First Friday: materialize cycle (parent + recurs-with-parent child together)

**Setup:** Templates from scenario 1. It's now Friday 5 PM.

**Insert intent:** User opens "this weekend" and triggers materialization. Two items materialize together because the Review PRs sub-list child has `recurs_with_parent`=TRUE on the parent template:

1. **Weekend cycle** — new `items` row "Friday logoff — week of 2026-05-08", `cloned_from_id`=Friday-logoff-template id, `origin_id`=Friday-logoff-template id, `is_template`=FALSE, deadline=Mon 2026-05-11 8 AM.
2. **Review PRs sub-list cycle** — new `items` row "Review PRs — week of 2026-05-08", `cloned_from_id`=Review-PRs-sub-list-child id (the child item under Friday logoff template), `origin_id`=Review-PRs-sub-list-child id, `is_template`=FALSE, parent reference = weekend cycle id. Schedule + deadline inherited from parent (no own scheduled config).

Lifecycle events for both materializations.

Brain-dump 4 top-level todos as children of the weekend cycle (each = child item with priority label):
1. "Finish Q2 slide deck" — Priority P1
2. "Review architecture doc Sarah sent" — Priority P2
3. "File expense report" — Priority P2
4. "Clean inbox to <50" — Priority P3

The Review PRs sub-list cycle is materialized but empty so far (PRs added in scenario 3).

**Question:** "Show me this weekend's full tree — weekend cycle with 4 top-level todos and 1 empty Review PRs sub-list cycle hanging off it. Each top-level todo's effective deadline = Mon 8 AM (inherited). Confirm both materialized items have lineage pointing to their respective templates."

---

### Scenario 3 — Populate Review PRs sub-list with PR todos

**Setup:** Weekend cycle materialized w/ 4 top-level todos + 1 empty Review PRs sub-list cycle.

**Insert intent:** User adds 3 PRs to this weekend's Review PRs sub-list. Each PR = a new `items` row that clones from the PR review template (use-template inherit). For each:

- `cloned_from_id`=PR-review-template id, `origin_id`=PR-review-template id, `is_template`=FALSE
- parent reference = this weekend's Review PRs sub-list cycle id (NOT the weekend cycle directly)
- per-instance `pr_url` and `pr_number` properties set (custom-field values)
- Priority label assigned

Three PRs:
- "PR #4521 — auth refactor", pr_url=https://github.com/.../pull/4521, Priority P1
- "PR #4530 — fix login bug", pr_url=https://github.com/.../pull/4530, Priority P2
- "PR #4533 — onboarding copy", pr_url=https://github.com/.../pull/4533, Priority P2

**Question:** "Show me the full tree for this weekend's cycle — top-level items + Review PRs sub-list now populated with 3 PR todos. Each PR's effective deadline should be Mon 8 AM (inherited from weekend cycle, propagated through 2 hops: weekend → sub-list → PR todo). Each PR todo's lineage should point back to the PR review template via `origin_id`."

---

### Scenario 4 — Sat/Sun: complete some items

**Setup:** Cycle has 4 todos + 1 nested sub-list with 3 PRs.

**Insert intent:** Saturday afternoon, user checks off:
- "Finish Q2 slide deck" — completable status_change to done, actioned_at=Sat 2 PM
- "PR #4521 — auth refactor" — done, actioned_at=Sat 4 PM
- "PR #4530 — fix login bug" — done, actioned_at=Sun 11 AM

3 status_change events. The other 4 items (architecture doc, expense report, inbox, PR #4533) remain not-done.

**Question:** "Show me this weekend's progress as of now — what's done, what's not, with completion timestamps. Group by priority and show completion rate per priority within this cycle."

---

### Scenario 5 — Mon 8 AM age-out (derivation, not stored)

**Setup:** Cycle deadline reached (Mon 8 AM).

**Insert intent:** No new event. The list's age-out state is derived (per dec-0013 `list_aged_out` derivation = deadline + now()). At 8 AM Monday, the cycle should derive as aged-out. Visibility filter on the home view should auto-hide it. No `is_aged_out` field is stored.

**Question:** "Show me the cycle's effective state right now — should be 'aged out'. Show what's still incomplete (3 items: architecture doc, expense report, inbox; 1 PR). The aged-out cycle should not appear in 'currently active lists'."

---

### Scenario 6 — Backfill: I did it, just didn't log

**Setup:** Cycle aged out. 3 items + 1 PR still showing incomplete.

**Insert intent:** Tuesday morning user realizes they actually filed the expense report on Saturday — just forgot to check it off. Retro-log a status_change event with status=done, `actioned_at`=Sat (the actual completion time), `created_at`=now (Tue). The aged-out cycle's completion stats should update to reflect the backfilled completion.

**Question:** "After backfill, show this cycle's completion rate again — should now reflect 1 more done. Show backfilled events distinctly from real-time logged events (gap between actioned_at and created_at indicates backfill)."

---

### Scenario 7 — Next Friday: fresh cycle from template

**Setup:** It's the following Friday afternoon. Previous cycle aged out.

**Insert intent:** Materialize cycle 2. Both the weekend cycle AND the nested Review PRs sub-list cycle auto-materialize together (repeats-with-parent, per scenario 1 setup). Two new `items` rows, both with deadline = Mon 2026-05-18 8 AM (or sub-list deadline inherits from parent). Previous cycle's items do NOT carry forward — fresh brain-dump.

Brain-dump 3 fresh top-level todos (different from week 1):
1. "Prep board memo" — P1
2. "Review hiring loop notes" — P2
3. "Clean inbox" — P3

Then add 2 PR todos under cycle 2's Review PRs sub-list (each = new instance of PR review template):
- "PR #4571 — telemetry hookup" — P1
- "PR #4572 — copy fix" — P2

**Question:** "Show cycle 2's full tree (top-level + nested sub-list + its 2 PRs). Confirm Review PRs sub-list is a NEW instance for cycle 2 (separate items row, separate cycle), NOT a carry-over of cycle 1's sub-list. Confirm both sub-list cycles trace back to Review PRs sub-list template via lineage."

---

### Scenario 8 — Ad-hoc extra cycle (PTO Wednesday)

**Setup:** Cycle 2 active. User has Wed off this week, wants a focused list before going on PTO.

**Insert intent:** Spawn an ad-hoc instance from Friday-logoff template with a custom deadline (Wed 2026-05-20 8 AM, NOT Mon). This is the CSV 1.1.2 / friday-deepdive ad-hoc additive occurrence pattern — a clone with custom deadline, separate from the regular Friday cadence. Brain-dump 3 quick items: "Sync w/ design", "Hand off launch checklist", "Out-of-office reply". All P1.

**Question:** "Show me all currently-active cycles spawned from Friday-logoff template — should be: cycle 2 (regular weekly, Mon deadline) + this ad-hoc cycle (Wed deadline). Both inherit from same template. Show how I'd query 'regular weekly cycles only' vs 'all cycles including ad-hoc'."

---

### Scenario 9 — Memorial Day exception (cycle skipped with reason)

**Setup:** It's now Friday 2026-05-22, the Friday before Memorial Day weekend (Mon 2026-05-25 is Memorial Day).

**Insert intent:** User decides to skip the cycle entirely — no work over Memorial Day weekend. Lifecycle event: `event_type`=`lifecycle`, `payload`={action: "cycle_skipped", reason: "Memorial Day — taking the long weekend off", projected_cycle_label: "week of 2026-05-22"}. The cycle does NOT need to be materialized as an `items` row — the lifecycle event references the template + projected cycle. (Per friday-deepdive cluster 1 / dec-0014 spec: explicit lifecycle event, not absence-of-data.)

**Question:** "Show me skipped cycles for the Friday-logoff lineage — should be just this one. Show the reason. Confirm 'incomplete cycle' analytics distinguishes 'skipped intentionally' from 'didn't get to it'."

---

### Scenario 10 — Vacation: skip 2 cycles

**Setup:** A few weeks later user goes on a 2-week vacation.

**Insert intent:** Two `cycle_skipped` lifecycle events, reason="vacation", referencing the two projected cycles during vacation. No materializations.

**Question:** "Show me all skipped cycles this quarter for the Friday-logoff lineage. Group by reason."

---

### Scenario 11 — Edit template: add property mid-life

**Setup:** Several materialized + skipped cycles in history.

**Insert intent:** User decides to start tracking "energy level at logoff" (1-5 scale) per Friday cycle — a quick gut-check of how spent they were heading into the weekend. Add new property_def `energy_level` (number 1-5) to the system. Wire it to the Friday-logoff template via `field_set` on template's `required_properties` (or `optional_properties` — agent decides). Per T2 use-template inherit semantics, future ghost cycles + new materializations pick it up; past materialized cycles do NOT retroactively get it.

**Question:** "Show me which cycles have `energy_level` in scope — should be: template ✓, future projections ✓, past materialized cycles ✗. Confirm the property's effective scope behaves correctly under T2 inheritance."

---

### Scenario 12 — Override one cycle: launch week

**Setup:** Future Friday is launch week, user wants a totally different shape.

**Insert intent:** Materialize the upcoming cycle preemptively. Replace inherited members with launch-specific items entirely (different shape from typical brain-dump): "Final QA pass", "Stakeholder demo prep", "Comms draft", "Rollback runbook ready". All P1, all with same Mon deadline. Lineage still points to Friday-logoff template; this is an override, not a fork.

**Question:** "Show me this launch-week cycle — its 4 launch-specific items, all P1, all w/ Mon 8 AM deadline. Confirm lineage still points to Friday-logoff template (this is an override, not a fork). Confirm the cycle's nested Review PRs sub-list still auto-materialized alongside the parent (even though top-level items diverge from typical pattern)."

---

### Scenario 13 — Retrospective: completion rate by priority

**Setup:** Multiple cycles materialized, some skipped, with mixed completion across priority labels.

**Insert intent:** No new data. (Agent may backfill 4-6 historical cycles with realistic completion patterns to make retrospective meaningful — note backfill in run log.)

**Question:** "Across the last 8 Friday-logoff cycles (excluding skipped): per priority (P1, P2, P3), what % of items got marked done before age-out, including backfilled completions? Order most-completed to least."

---

### Scenario 14 — Retrospective: skipped cycles with reasons

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Show me all skipped Friday-logoff cycles this quarter, with reason. Group counts by reason category (Memorial Day / vacation / other)."

---

### Scenario 15 — Retrospective: ad-hoc cycles count

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "How many ad-hoc cycles have I spawned from Friday-logoff template this year (cycles with non-default / non-Monday deadline)? Show their dates, deadlines, and completion rates."

---

### Scenario 16 — Retrospective: how often Review PRs made the weekend list

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Of the Friday-logoff cycles I materialized this year (non-skipped), how many included the Review PRs nested sub-list with at least 1 PR todo? Show as count + percentage."

---

### Scenario 17 — Retrospective: long-term PR review activity

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Across all Friday-logoff cycles this year, how many PR review todos got marked done (across all the nested Review PRs sub-list instances)? Show as a single number + month-by-month trend. Should walk via origin_id on the Review PRs lineage AND the parent-cycle reference."

---

### Scenario 18 — Retrospective: backfill rate (signal of real-time logging discipline)

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "How often do I backfill (i.e., mark items done with `actioned_at` significantly earlier than `created_at`)? Show this quarter as: total completions / backfilled completions / backfill rate. Higher rate = signal I'm not logging real-time."

## Notes / open questions for the agent

- **Nested sub-list shape (locked, scenarios 1-3).** Two `is_template`=TRUE items (Friday logoff template, PR Review template) plus one structural child of Friday logoff template (Review PRs sub-list, `recurs_with_parent`=TRUE, schedule inherited — NOT its own template). When the weekend cycle materializes, the Review PRs sub-list cycle clones alongside it via the recurs-with-parent flag. PRs added inside that sub-list cycle = clones of the standalone PR Review template. Multi-level lineage (PR todo → PR Review template) PLUS parent-child membership (PR todo → sub-list cycle → weekend cycle). Surface friction if "all PR review activity ever this year" (origin_id walk via PR Review template) is awkward to combine with "scoped to weekend cycles only" (parent walk through sub-list cycles up to weekend cycles).
- **Deadline propagation through the sub-list (scenario 3 question).** Weekend cycle has Mon 8 AM deadline. Review PRs sub-list inherits schedule from parent (recurs-with-parent), so its members effectively inherit the same Mon 8 AM through the sub-list. Per friday-deepdive cluster 1 implicit-inheritance — deadline propagates through 2 hops (weekend cycle → sub-list → PR todo). Surface friction if 2-hop inheritance is awkward to query.
- **Skipped cycle stats policy (locked, per user 2026-05-08).** A skipped cycle (lifecycle:cycle_skipped event, scenarios 9-10) is excluded from completion-rate stats entirely — both numerator AND denominator. Distinct from "did not do" — an item left unchecked in a non-skipped cycle counts as a miss (in denominator, not in numerator). Skipped cycles MUST surface in calendar / per-recurrence views (so user can see "I skipped this date"). All scenario-13-style stats queries should explicitly EXCLUDE skipped cycles; scenario-14-style "show skipped cycles + reasons" should explicitly INCLUDE them.
- **Cycle materialization vs ghost cycles (scenarios 5, 7, 9).** Aged-out cycles (5) are materialized but no longer "active". Skipped cycles (9, 10) are NOT materialized but DO have lifecycle events. Future cycles (7) ghost until touched. Surface friction if "show me all cycles" requires unioning across these three states clumsily.
- **Backfill timestamp distinction (scenario 6, 18).** `actioned_at` (when it actually happened) vs `created_at` (when the row was written). Both must be queryable independently. The `created_at - actioned_at > threshold` predicate needs to be cheap.
- **Ad-hoc cycle distinction (scenario 8, 15).** An ad-hoc cycle has the same template lineage as regular cycles but a different deadline (not aligned to recurrence). Querying "regular weekly cycles only" should be feasible without the user having had to flag ad-hoc cycles explicitly. Friction → surface.
- **Override behavior (scenario 12).** User materializes a cycle with custom items that differ from typical patterns; lineage still points to template. Confirm cycle's items are independent from template at materialization time AND nested Review PRs sub-list still auto-materializes alongside parent (override applies to top-level item set, not to whether sub-list appears).

## Out of scope

- Multi-user weekend tracking (partner's separate list) — Phase 2.
- Calendar integration (export weekend cycles as calendar events).
- Stakeholder visibility / sharing.
- Sub-bullets within a single todo (use Review PRs sub-list pattern for nesting instead).
- Auto-suggesting items from prior cycles (machine-learning-y; out of scope).

## Run log pointer

- `snowflake/runs/weekend-tracker-run.md` (filled in at run time)
