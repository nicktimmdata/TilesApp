# Use case: amoxicillin

> **Writers:** user (plain-language input). Agent reads this verbatim as its run guidance — do not edit after the agent has started.
> **Reader:** smoke-test agent assigned this use case. Translates each scenario's `Insert intent` to SQL, executes, runs the `Question` query, records outcome in the run log.

## Metadata

- **Use case slug:** `amoxicillin` (DB `TILES_AMOXICILLIN`, run log `snowflake/runs/amoxicillin-run.md`)
- **Anchor behaviors:** `loggable` + `scheduled` + `alertable` + `completable` + T2 lineage (`is_template`, `cloned_from_id`, `origin_id`)
- **Properties expected (course-level):** `dose_mg` (number), `frequency_per_day` (number), `course_days` (number), `course_end_date` (date), `kid_name` (text), `notes` (text)
- **Properties expected (per-dose, in event payload):** `dose_mg_actual`, `taken_at_meal`, `notes`
- **Complexity flag:** high — exercises T2 lineage in two modes (use-template inherit vs duplicate-as-fresh-template), template edit propagation, missed-dose course extension, completable count + date dual-bound, long-term aggregate per-kid via origin_id walk

## Story narrative

I'm tracking antibiotic courses for my two kids. The shape of "an antibiotic course" is stable enough that I want a **template** — what gets tracked (dose, frequency, days, end-date, alert window for missed doses, properties per dose). Each ear infection or other infection my kids get spawns a new course instance from that template. Kid 1 has had multiple courses over the past year (recurring ear infections); I want to see all of them in one history. When kid 2 catches their first infection, I want to start fresh — kid 2 should have their own clean lineage of antibiotic courses, not be mixed in with kid 1. The app should ask: "clone keeping history (kid 1's lineage) or fresh (start kid 2's lineage)?" When a dose is missed, I extend the course by one dose at the end (don't shorten the prescribed course). I want long-term retrospective: how many courses per kid this year, total doses, adherence patterns, how often missed doses extended a course.

## Scenarios

### Scenario 1 — Set up the antibiotic template

**Setup:** Fresh DB. Baseline schema applied. (Real-app context: this template might come pre-loaded or be sourced from a crowd-sourced marketplace of standard medical templates. For smoke test, build it here.)

**Insert intent:** Create root template item "Antibiotic", `is_template`=TRUE, `tracking_depth`=detailed. Behaviors: `loggable` + `scheduled` + `alertable` + `completable`.

Default config baked into template:
- `scheduled`: recurring event, `count`=14 doses (typical 7-day course at twice daily), `frequency_per_day`=2, custom slot times = 7 AM and 7 PM (overridable per instance). Equivalent semantically to "every 12 hours" but expressed as fixed slots so user has explicit control.
- `alertable`: alert 30 min AFTER scheduled slot if no log (late threshold). Plus "can't mark early, threshold 1 hour" — a dose can't be logged more than 1 hour BEFORE its scheduled slot time.
- `completable`: bound by `count_target`=14 AND `course_end_date` (= start + 7 days). First-to-trigger marks the course done.

Properties wired: `dose_mg`, `kid_name`, course-level `notes`. Per-dose payload fields (live in `action_logs.payload`, NOT in `item_properties`): `dose_mg_actual`, `taken_at_meal`, per-dose `notes`.

**Spawn mechanism (locked for this use case per user input 2026-05-08):** When a course instance spawns from this template, scheduled dose slots within the course do NOT pre-create real `items` rows. Each dose slot = a ghost row that points back to the course instance and inherits all properties from it until overridden. Ghost rows materialize into real rows only when the user logs the dose, edits a slot, or otherwise interacts with that specific slot. Until then, slots may be ephemeral / projected via a "spine" structure (course instance + recurrence rule + slot times → projected slot timestamps). Agent picks the implementation: denormalized projection table, recursive CTE on read, or actual ghost-row inserts at spawn — and records the choice in the run log.

**Question:** "Show me the antibiotic template — behaviors, schedule rule (count=14, frequency=2, slots=7 AM/7 PM), alert thresholds (30 min late + 1 hour early-prevention), completable bounds (count + end_date, first-to-trigger), properties wired. Marked as template. No instances yet."

---

### Scenario 2 — Kid 1, ear infection #1 (first instance)

**Setup:** Template exists from scenario 1.

**Insert intent:** Spawn course instance from template using **use-template** mode (T2 inherit, no copy of properties to instance). New `items` row "Amoxicillin — Kid 1, May 2026", `cloned_from_id`=template id, `origin_id`=template id, `is_template`=FALSE. Per-instance overrides applied to course: `dose_mg`=250, `kid_name`="Kid 1", `course_start_date`=today. All other config inherits from template (count=14, frequency=2, slots=7 AM/7 PM, alert thresholds, course_end_date = start + 7 days = today+7). 14 ghost dose slots projected (or pre-materialized as ghost rows, per S1 spawn mechanism). Lifecycle event recording instance creation.

**Question:** "Show kid 1's new course — confirm lineage points to template, dose_mg=250 override applied, kid_name=Kid 1 set, all 14 dose slots projected (ghost or materialized) with their timestamps (today 7 AM, today 7 PM, +1d 7 AM, ...). Confirm slot 1's effective config inherits alert thresholds from template via the course."

---

### Scenario 3 — Log first three doses

**Setup:** Course #1 active.

**Insert intent:** Log days 1-2: 7 AM dose with breakfast (250mg, on-time), 7 PM dose with dinner (250mg, on-time), day 2 7 AM with breakfast (250mg, on-time). Three tap events with payload fields populated.

**Question:** "Show me kid 1's adherence so far — doses scheduled vs taken, on-time %, any misses."

---

### Scenario 4 — Missed dose → log as missed + extend course by 1

**Setup:** Three doses logged from scenario 3.

**Insert intent:** Day 2 evening dose: 7 PM scheduled, no log within 30-min alert window. Alert fires (lifecycle or status_change event — agent decides). User confirms the dose was actually missed (didn't take it late, didn't take it at all). User explicitly logs the slot as missed (status_change or `lifecycle:dose_missed` event referencing the scheduled slot). User then triggers "extend course by 1": the course gets one extra dose appended at the end — at the next 7 AM or 7 PM slot after the original `course_end_date`. Mechanism: append the extra slot to the schedule (or bump `course_end_date` to cover one more slot, however the schedule projection works); record a corresponding `lifecycle:course_extended` event linking the missed-dose event to the extension so the relationship is queryable.

**Question:** "Show kid 1's course — what was the original course_end_date, what is it now, which missed-dose event triggered the extension, and what's the timestamp of the appended slot? Total scheduled doses should now be 15 (14 prescribed + 1 make-up)."

---

### Scenario 5 — Continue logging, course completes

**Setup:** Course extended.

**Insert intent:** Log remaining doses (briefly — 2-3 days worth as representative; full 17 dose backfill is fine if agent wants thorough completable validation). Final dose lands on extended end_date. 20 doses total taken.

**Question:** "Is kid 1's course #1 done? By which rule (count threshold = 15 after extension, or end_date)? Which one triggered first?"

---

### Scenario 6 — Kid 1, ear infection #2 (one month later)

**Setup:** Course #1 completed.

**Insert intent:** ~30 days later, kid 1 has another ear infection. Spawn another instance from antibiotic template using same use-template mode. Different overrides this time: `dose_mg`=300 (pediatrician bumped), `kid_name`="Kid 1", `course_start_date`=today. Inherits count=14, frequency=2, slots=7 AM/7 PM from template. `course_end_date`=today+7 (derived). New `items` row, `origin_id`=antibiotic template id (same root), `cloned_from_id`=antibiotic template id (cloned directly from root, not from course #1).

**Question:** "Show me all of kid 1's antibiotic courses — should be 2 instances, both rooted at the antibiotic template, with their respective bounds."

---

### Scenario 7 — Log adherence on course #2

**Setup:** Course #2 active.

**Insert intent:** Log first 4 doses across 2 days, all on time, all 300mg with meals.

**Question:** "Show kid 1's course #2 progress — doses taken / scheduled, on-time %."

---

### Scenario 8 — Kid 2 first ear infection: clone-as-fresh prompt

**Setup:** Kid 1 has 2 historical courses.

**Insert intent:** Kid 2 catches their first ear infection. UX prompts user: "Clone the antibiotic template — keep history (kid 1's lineage) or fresh (start kid 2's lineage)?" User picks **fresh**. Mechanism: T2 **duplicate** mode — new template item "Antibiotic — Kid 2", `cloned_from_id`=root antibiotic template id, but `origin_id`=NEW (this template is its own root for kid 2's lineage going forward), `is_template`=TRUE, properties duplicated/copied from origin (independent — future edits to root antibiotic template do NOT propagate to kid 2's template).

**Question:** "Show me kid 2's antibiotic template — confirm it's its own template with its own origin_id, decoupled from the root antibiotic template's lineage. Show the relationship: cloned_from points to root, but origin_id does NOT."

---

### Scenario 9 — Kid 2 first course (instance of kid 2's template)

**Setup:** Kid 2's template exists.

**Insert intent:** Spawn course instance from kid 2's template (use-template inherit). Per-instance overrides: `dose_mg`=200 (smaller kid), `kid_name`="Kid 2", `course_start_date`=today. Inherits count=14, frequency=2, slots=7 AM/7 PM, alert thresholds, course_end_date=start+7. `origin_id`=kid 2 template id. Log first 4 doses across 2 days.

**Question:** "Show kid 2's first course — confirm it inherits from kid 2's template (not the root). Show all of kid 2's antibiotic courses (should be just this one)."

---

### Scenario 10 — Kid 1 third ear infection

**Setup:** Kid 2 has 1 course; kid 1 has 2 historical courses.

**Insert intent:** Kid 1 has another ear infection. Spawn new instance from root antibiotic template (kid 1's lineage continues). Per-instance overrides: `dose_mg`=300, `kid_name`="Kid 1", `course_start_date`=today. Inherits count=14, frequency=2, slots=7 AM/7 PM, course_end_date=start+7. Log 2 doses to confirm flow works.

**Question:** "Show me everything kid 1 has been on this year — should be 3 antibiotic courses, all rooted at the antibiotic template's origin_id."

---

### Scenario 11 — Per-kid course retrospective

**Setup:** Kid 1 has 3 courses (1 extended due to missed dose). Kid 2 has 1 course.

**Insert intent:** No new data.

**Question:** "For each kid this year, show: number of antibiotic courses, total doses taken, total doses scheduled, on-time %, late %, missed-and-not-retro-logged %."

---

### Scenario 12 — Cross-kid aggregate

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Total antibiotic doses given across both kids this year. Total courses. Average course length (days). Average dose-per-course."

---

### Scenario 13 — Course-extension retrospective

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Show every course extended due to missed dose(s) this year — kid, course label, original end_date, extended end_date, count of doses missed that triggered extension."

---

### Scenario 14 — Lineage walk per kid

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "For each kid, walk their antibiotic lineage chain — origin item, all instances rooted at that origin, in date order. Should make it trivial to retrieve 'all of kid 1's antibiotic history' as one query."

## Notes / open questions for the agent

- **Use-template vs duplicate distinction at clone time.** Scenarios 2, 6, 10 = use-template (kid 1 lineage continues from root). Scenario 8 = duplicate (kid 2 forks own root). Agent needs to clearly populate `cloned_from_id` and `origin_id` differently in these two modes per T2 lock. Friction → surface.
- **Course extension mechanism (scenario 4).** One mechanism: log the missed slot as missed, then append one extra dose slot at the next 7 AM or 7 PM after `course_end_date` (extending end_date as needed) with a `lifecycle:course_extended` event linking to the missed-dose event. If long-term retrospective (scenario 13) makes "show me extended courses" awkward to query, that's the bend signal — note in run log.
- **Completable rule when count + date both bound (locked):** first-to-trigger marks the course done. With extensions, count_target updates accordingly (14 → 15 if extended once).
- **Ghost-row spawn / spine projection (locked, S1).** Dose slots project from course instance + recurrence rule + slot times; ghost rows or spine entries until materialized at log time. Each ghost slot inherits all properties from the course instance until overridden. Agent picks projection mechanism (denorm table / recursive CTE / pre-inserted ghost rows) and notes it.
- **Template field propagation (locked):** when the template (or course instance) gets a property edit, the change propagates to all descendants — including past instances. User cannot think of a clear case where this should NOT propagate. Agent should treat property reads as 1-hop fallback through `origin_id` chain (per T2 lock) so this is dynamic by construction. Surface friction if any retrospective query gets confusing because "what was true at time T" diverges from "what's true now."
- **Per-dose properties live in event payload, not item_properties.** `dose_mg_actual`, `taken_at_meal`, per-dose `notes` should NOT mutate `item_properties` — those are course-level. Per-dose values stay in `action_logs.payload`.
- **Missed-dose representation.** Each scheduled slot can be: logged-on-time, logged-late (>30min), missed-and-extended, or missed-and-skipped. Try alert-as-event-in-`action_logs` first per spec. If "show me all missed doses for kid 1 ever" requires complex schedule-projection vs log-gap join, surface friction.

## Out of scope

- Other medications (chronic allergy med, pain reliever, etc.) — different use case (chronic-loggable, not course-bounded).
- Side-effect tracking as structured data — for now any side effects go in per-dose or course `notes`.
- Pharmacy refill / calendar integration.
- Pediatrician handoff / prescription provenance.
- Course abandonment with reason (allergic reaction, etc.) — moved to weekend-tracker use case where abandon-reason fits naturally for cycle exceptions.

## Run log pointer

- `snowflake/runs/amoxicillin-run.md` (filled in at run time)
