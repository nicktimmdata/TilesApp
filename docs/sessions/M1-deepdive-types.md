# M1 deep-dive — item types vs behaviors

Stand-alone session before M1-S7. Resolves what user-facing "types" mean vs what needs
distinct backend treatment. Output gates S7+ scope.

---

## Why this session exists

1. **Type vs behavior overlap.** Critical Rule #2 says items are universal — schema stays
   that way. Open question is the *user-facing* taxonomy: which behavior combos deserve a
   named "type" in the UI, which are just configs, and where do labels do the work instead.
2. **Views, filtering, organization.** Dashboard already cluttered pre-dogfood. Can't design
   coherent views until types are settled — what you filter by depends on what a "thing" is.

---

## Current behavior set (6)

| Behavior | What it does |
|---|---|
| `list` | Container, holds children via item_memberships |
| `recurring_habit` | Tap-to-log, timer resets, history — goal optional |
| `checklist` | Poorly defined; may overlap with `list` |
| `alertable` | Fires notification at threshold/time |
| `scheduled` | Has specific date/time |
| `countable` | Increment/decrement display |

---

## User's proposed taxonomy (from ItemTypes.pdf, 2026-05-04)

| User's type | Core claim of uniqueness |
|---|---|
| To-Do Item | Anything that might happen; mark-complete mechanic |
| Calendar Event | Required start time; one-time |
| Recurring Calendar Event | Calendar event + recurrence pattern |
| Temporary Recurring Calendar Event | Recurring with series end date (e.g. antibiotics 2 weeks) |
| Logged Item/Task (Ad-Hoc) | Unplanned thing that happened; "Remember This" |
| Recurring Tasks (Tracking) | Expected to recur, no defined schedule, no goal |
| Recurring Tasks w/ Goal (Habits) | Recurring + time-based or trigger-based goal |
| Reminder (Alert) | Surfaced at future time; child of another item, not standalone |
| Note | Knowledge to retain; not an event |

Key user insight (page 3): simplification may run around "on calendar / off calendar" toggle —
calendar event = item with start_time + show_on_calendar=true; not a separate type.

---

## Collapse analysis: what's truly distinct in backend

Mapping user types to behavior-layer reality:

| User type | Backend reality |
|---|---|
| To-Do Item | **GAP** — needs `completable` mechanic (mark-done, vanish) |
| Calendar Event | `scheduled` + `start_time` config |
| Recurring Calendar Event | `scheduled` + `recurrence_rule` config |
| Temporary Recurring | `scheduled` + `recurrence_rule` + `series_ends_at` config |
| Logged Item/Task (Ad-Hoc) | `recurring_habit` with no goal (already supported) |
| Recurring Tasks (Tracking) | `recurring_habit` with no goal (same thing) |
| Recurring Tasks w/ Goal (Habits) | `recurring_habit` + goals row (already supported) |
| Reminder (Alert) | `alertable` on child item — not a standalone type |
| Note | behaviors=[] item, or defer M2 |

**The 9 user types collapse to 3 real backend distinctions:**
1. "Did I do this repeatedly?" → `recurring_habit` (covers ad-hoc, tracker, habit)
2. "This happens at a specific time" → `scheduled` (covers all calendar variants via config)
3. "Did I finish this once?" → **MISSING** — no current behavior covers one-time completion

---

## The real gap: `completable`

To-Do needs completion state (done/not-done). Different from `recurring_habit` in:
- Interaction: tap once → done → item disappears from active view
- Semantics: "finished" vs "logged one occurrence"
- UX: habit says tap as many times as possible; to-do says tap once and you're done

Options considered:
- **A) New `completable` behavior** — recommended; earn-complexity test passes because
  To-Dos are the most common item type and their interaction model doesn't fit any existing behavior
- **B) `recurring_habit` with max_count=1** — rejected; UX differs too much to share a surface
- **C) To-Do as pure label/view thing** — rejected; doesn't solve mark-complete mechanic

---

## Proposed revised behavior set (7)

| Behavior | Notes |
|---|---|
| `list` | unchanged |
| `loggable` | renames `recurring_habit`; covers ad-hoc log, tracker, habit |
| `completable` | **new**; one-time mark-done, completion derived from action_logs |
| `scheduled` | gains recurrence config + series_ends_at + show_on_calendar flag |
| `alertable` | unchanged; child-item pattern (1 item can have many alert-children) |
| `countable` | unchanged |
| ~~`checklist`~~ | **kill**; it's `list` + display_config.display_style='checklist' |

User-facing creation presets (types as templates, not backend enforcement):

| UI label | Behavior combo |
|---|---|
| To-Do | `completable` + optional `scheduled` due-date |
| Event (one-time) | `scheduled` (show_on_calendar=true) |
| Recurring Event | `scheduled` + recurrence config |
| Log / Tracker | `loggable` (no goal) |
| Habit | `loggable` + goals row |
| Reminder | child item + `alertable` |
| List | `list` |
| Note | defer M2 |

After creation, item is behaviors + config. "Type" doesn't constrain future edits.

---

## Key pushbacks (things to argue against)

1. **`checklist` as separate behavior** — kill it; list + display config
2. **Note in M1** — defer; `items.notes` text field covers 80% of need
3. **`recurring_habit` name** — rename to `loggable`; current name implies habits only
4. **Recurring Calendar Event as unique type** — it's `scheduled` + config variation
5. **Reminder as standalone** — child item pattern, not a creation type

---

## Core question

**Are these types genuinely distinct, or do they just FEEL distinct because of minor config differences?**

User clarified: the 9 PDF items are USER-FEEL categories, not backend types. So the question
becomes: are they a coherent set to drive user-story exploration?

Framework to apply per type:
- Different *interaction model* (how you tap/complete it) → probably needs distinct behavior
- Different *render surface* (what it looks like) → probably just display config
- Different *data shape* (new fields, new log semantics) → probably needs distinct behavior or config
- Just "feels different" to user → probably just a view filter or creation template

---

## Resolutions reached this session

1. **9 types are user-feel categories, not backend types.** Backend reconciliation isn't
   required for two types to feel distinct to users (NS-3: user mental model wins).

2. **9 types validated as coherent set for user-story exploration.** Caveats:
   - 3v4 (Recurring vs Temp Recurring) may completely overlap — parked for user-story analysis
   - Item 8 (Reminder) self-flagged by user as "really an ad-hoc item with time and distinct
     properties" — keep exploring as listed but candidate for sub-feature, not peer type
   - Gap: List not in the 9 (intentional? lists are containers, orthogonal to leaf items)

3. **5v6 (Logged vs Recurring Tracking) — different user stories despite similar backend.**
   User confirmed: "Met Celebrity" vs "Migraine Tracking" are completely different user
   stories. Backend may be the same (`loggable`), tags+views drive the differentiation.

4. **Big insight: "type" lives at the user organization layer (tags + views), not backend.**
   Same backend behavior can produce different "types" if post-creation experience diverges.
   Behaviors = data shape. Tags = grouping. Views = rendering. Type = bundle of all of these
   that the user picks at creation.

5. **Calendar visibility: two-state boolean confirmed.** No null state. Default at creation
   set by behavior. Override via tag (mechanism still TBD).

6. **Scratched the "behavior-driven vs tag+view-driven vs hybrid" classification.** Was a
   schema distinction muddying user-feel discussion. At user-feel level, doesn't matter
   whether differentiation comes from a column, JSON config, tag, or view.

---

## Conversation plan

See plan section below.

---

## Competitive research plan

Goal: see how popular productivity tools organize item types, calendar, lifecycle, and views.
Pull patterns we like / dislike. Use to validate or revise the 9-type taxonomy.

For each app, capture:
- What "types" exposed to users (creation flow)
- Lifecycle (completion, dismissal, recurrence handling)
- Calendar treatment (what shows, when it leaves)
- Tag/label/view system
- What we like / what we'd avoid

Apps to analyze:
- **TickTick** (multi-purpose; user already flagged its event model as "not quite right" —
  outstanding-until-acknowledged)
- **Todoist** (task-first, scheduling layered on)
- **Apple Reminders** (minimal, native iOS)
- **Notion** (database/property-driven, opposite end of spectrum from typed apps)
- **Things 3** (opinionated, projects vs to-dos vs Today)

Optionally also: Google Tasks, Motion, Sunsama, Reminders + Calendar combo.

---

## Open questions / decisions pending

- Rename `recurring_habit` → `loggable`? (schema migration needed)
- Kill `checklist` behavior? (schema migration needed)
- Add `completable` behavior?
- Notes: behaviors=[] item or out of scope?
- Negative habits: does `goals.direction='lower'` cover UX fully?
- Trigger-based habits: note for M3 backlog
- "On calendar" toggle: item-level config key or `scheduled` behavior config key?

---

## Parked discussions (in-flight, not yet resolved)

> **Migration outcome (2026-05-05, workflow refactor Step 8):** items below have been routed per the workflow refactor:
> - **Items 1-4 (Note as composable layer · Calendar visibility · Event/holiday lifecycle · Schema debate)** — gated on calendar visibility / user-feel taxonomy. Stay parked here; resolve when the gating event fires (deepdive arc Steps 3-5 or schema-debate trigger).
> - **Items 5-7 (Item motivation framing · Full chore support readiness · Antibiotic two-layer + behavior-conflict cases)** — migrated to `docs/brainstorm-queue.md` as `idea` entries. Walk via `/pm-brainstorm-explore` when topic intersects an upcoming sprint.
> - **Item 8 (Project = list of todos / mini sprint plan)** — already routed (note inline says "defer to user-stories.md when ready"). Pick up when a story-walk session names it; user-stories backlog already exists at `docs/sessions/M1-user-stories-backlog.md`.
> - **Item 9 (Candidate NS-9: Progressive disclosure)** — migrated as forward-plan note in `docs/sessions/M1-S7-prep.md` + `docs/in-flight.md` Forward-plan watch. Escalate via `/pm-decision-explore` when EditItem behavior-management UI lands.
> - **Item 10 (Circle back: explain user's original logic)** — meta-task. Stays here as a deepdive-arc to-do; actioned during deepdive Steps 4-6.
>
> Items remain in-place (not deleted) — this section is the corpus record of the deepdive thread.

### "Note" as composable layer (parked 2026-05-04)
User reframed mom's birthday as: note (knowledge) + recurring date + reminder that
surfaces on calendar. Composable layering — each piece adds one capability.

Open question: does "Note" need a backend marker, or is it just a UI creation preset?

Two options:
- **Note as behavior**: adds `note` to behaviors array. Item shape becomes
  `['note', 'scheduled', 'alertable']`. Distinguishable from non-note items.
- **Note as UI preset only**: no schema change. User clicks "Add Note," gets item
  with empty behaviors and large notes field. Add date later → gains `scheduled`.

Pre-finding: existing schema may already support birthday as item with `['scheduled',
'alertable']` + populated `notes` text field. No new behavior needed.

Resolve after calendar visibility / on-calendar UX is fully nailed down.

### Calendar visibility (in-flight)
Two-state boolean confirmed (no null). Default at creation from behavior — only
"add event" path explicitly settled, others (habit, to-do, reminder, tracker) still
open. Override mechanism (tag metadata vs view filter vs system preset) not yet
resolved. Currently grounding in concrete examples before picking mechanism.

### Event/holiday lifecycle (in-flight)
User: events/holidays are genuine user-facing category. Closer to reminder than
to-do but standalone (not child of parent). TickTick model ("outstanding until
acknowledged") rejected. Open: when March 9 comes, where does mom's birthday go?
Auto-roll, stay in past, vanish?

### Schema debate: behaviors model vs nullable fields (parked 2026-05-04)
User raised: why can't all items have all fields nullable? E.g., to-do item has
`is_completable=true`, `is_completed=true/false`. Note has `is_completable=false`,
`is_completed=null`. Same idea for start_date — all items have it, just null when not used.

This is a real alternative to current behaviors model. Both express the same thing
with different syntax.
- Nullable fields: simpler schema, conditional tap handler (`if (is_completable) ...`)
- Behaviors model: cleaner write polymorphism (`behaviorHandlers[primary].onTap()`)

For ~10 fields, nullable wins on simplicity. For ~30 with complex config (alert
thresholds, recurrence rules, countable units), behaviors win on cleanliness.

Resolve after user-feel taxonomy is settled — the schema choice doesn't matter
until we know how many properties + how complex.

### Item motivation framing — have to / want to / neutral (parked 2026-05-04)

User flagged during competitive research walkthrough: psychological framing of an item
matters for UX, even when backend primitive is identical.

- **Have to** — chores, obligations, externally imposed (take out trash, take antibiotic)
- **Want to** — habits, self-chosen (drink water, meditate, exercise)
- **Neutral** — tracking without judgment (migraines, mood, bird sightings, period)

Same backend (`loggable` + optional goal + optional `alertable`) covers all three. Difference
is in:
- **Surface tone** — chore wants accountability cue; habit wants encouragement; neutral wants
  unobtrusive logging
- **Reward/penalty mechanics** — chore can have rotation/assignment/reward; habit has streak;
  neutral has neither
- **Notification voice** — "you owe this" vs "you said you wanted to" vs nothing
- **Display chrome** — chore may want assignee badge; habit may want streak; neutral may want
  count + history graph

Not a behavior split. Likely a config flag on `loggable` (`motivation: 'obligation' |
'aspiration' | 'neutral'`) that tunes copy/chrome/defaults. Or a tag-based convention.

Resolve when chore module / family-mode design lands. Until then, default neutral.

### Full chore support readiness — primitives plan (parked 2026-05-04)

Family-app survey showed chores are universally a bespoke surface (Cozi, Cozyla, Hearth,
Skylight) with assignee + reward + rotation baked in. TilesApp shouldn't ship chore-mode in
M1, but the data model should already cover it without rework when family-mode lands.

**Primitive coverage check:**
- Chore = recurring action + completion tracking → `loggable` (or recurring `completable`,
  TBD) covers it
- Assignee → multi-user + people table (M2+); fits existing label/tag pattern
- Reward (stars/points/allowance) → per-log metadata (severity-style) or counter on a related
  reward item; tracker-module backlog entry covers this primitive
- Rotation ("whose turn?") → derived from action_logs (last assignee → next in cycle); pure
  query, no schema change
- Verification (parent approves kid done) → action_logs.verified_by_user_id (additive column)
- Have to / want to / neutral framing → handled by motivation flag above

**Confidence:** high. No rework needed when chore-mode lands. Validated against family-app
feature surfaces.

### Antibiotic example correction + behavior-conflict cases (parked 2026-05-04)

Earlier prose treated "antibiotic course" as a single Temporary Recurring item. User
clarification: antibiotic is two layers entangled.

1. **The course itself** — `loggable` + `alertable` + recurrence + `series_ends_at`. Lives
   for ~14 days, then dies.
2. **Antibiotic as life-pattern** — "this is a thing that happens many times in someone's
   life" (parent tracking ear infections in a kid; adult tracking antibiotic exposure for
   gut-health awareness). Lives forever, aggregates across courses.

Layer 2 is essentially a **mini antibiotics tracker** — same idea as the migraine module or
bird-watching module. Validates tracker-modules backlog entry. The layer-1 item is a child
event of the layer-2 lifelong tracker, often grouped under a parent event ("tooth infection
course," "kid's third ear infection course").

**Behavior-conflict cases this surfaces:**

- **`loggable` + `completable` interaction — two distinct completion models:**
  - **Date-bounded ("must complete by"):** course has end date; missed log → end date
    *extends* (or makes up the dose at the tail). *Antibiotic, post-surgery PT, election
    GOTV until Nov 5.*
  - **Count-bounded ("must complete N times"):** target count drives completion regardless
    of date. Hit N logs → flips done. *"Ask out 10 girls," "log 100 books read," "do 30
    classroom observations to certify."*
  - **Either-bounded:** has both — count target AND end date. Whichever hits first ends
    it (or both required to claim done). *"Read 12 books this year."*
  - Implication: behavior-combo semantics depend on which of `series_ends_at` /
    `target_count` is set. Config differentiates. **Extend logic** (auto-pushing end date
    on missed instances) is a third config knob distinct from both bounds.

- **Subtle: `scheduled` vs `due` are different concepts often conflated:**
  - **Scheduled** implies *start date* — when to begin. Pre-event framing.
  - **Due** implies *end date* — when to be done by. Pressure framing.
  - An item can have either, both, or neither. *Antibiotic course: scheduled start +
    series_ends_at (due-ish). Ask-10-girls: no scheduled, optional due, target_count drives
    completion.*

- **Have-to vs want-to maps onto due vs goal:**
  - **Due date** = *have-to* talk (deadline pressure, obligation framing)
  - **Goal / target count** = *want-to* talk (aspirational, no penalty for missing)
  - Same item can wear either hat depending on motivation framing (NS-9 candidate / motivation
    flag). *"Read 12 books this year"* with due Dec 31 = have-to. Same item with target 12
    and no date = want-to.

- **`loggable` + `scheduled`** — "Drink water at 9am, 12pm, 3pm" — does scheduled override
  recurring tap-to-log? Or are they parallel? (Scheduled = nudge, loggable = actual count.)
- **`completable` + recurrence** — Things 3's "can't complete recurring early" trap. TilesApp
  shouldn't replicate; event-sourced log avoids it by default.

These cases are precisely why we're doing this research and the user-story walk-through.
Behavior-conflict resolution rules need worked examples before code.

### Project = list of todos / mini sprint plan (parked 2026-05-04)

Not yet captured: a "project" in the GTD sense (Things 3 model) is just a `list` of
`completable` items. Optional deadline at list level. Mini sprint plan emerges naturally
from existing primitives — no new behavior needed.

User story to walk through later (defer to user-stories.md when ready):
- Capture project = list of todos
- Per-item progress aggregates into list-level "X of Y done"
- Optional list-level deadline propagates as soft due-date suggestion
- List-level completion when all children done (auto-derived)
- Sprint-plan flavor: tag projects with sprint number + timeline
- Reusable as template (M2+)

Validates `list` + `completable` combo as a first-class user-feel pattern. Adjacent to
Friday-weekend-goals story — same primitive shape, different mental framing (project vs.
weekend list).

### Candidate NS-9: Progressive disclosure / cognitive load (proposed 2026-05-04)

User flagged during competitive research walkthrough: behaviors-mutability gives TilesApp
power, but exposing every behavior toggle in EditItem could overwhelm. Need explicit value
that biases toward hiding complexity behind progressive-disclosure ("Advanced") affordances.

**Existing NS coverage (or lack):**
- NS-2 (Earn complexity) — about codebase, not UX surface
- NS-3 (User mental model wins) — about naming alignment, not surface density
- NS-8 (Speed and ease of data entry) — adjacent (fast path), but specific to capture

Genuine gap. Productivity-app failure mode (Notion's "build system, abandon") is exactly
this: capability without disclosure discipline.

**Proposed NS-9 sketch** — "Capability over surface." Power belongs in the model, not the
default UI. Defaults match the soccer-mom / mid-chaos user; depth lives behind explicit
"Advanced" / "Show all behaviors" / "Edit config" affordances.

**Tension test:** "We need to expose this so users can configure it." Valid when daily
flow needs it; invalid when it's a power-user knob. Default to hidden.

Resolve via /decision when EditItem behavior-management UI lands (likely M1-S7+ or M2).
Not auto-added to NORTHSTAR.md — needs explicit ack.

### Circle back: explain user's original logic + how behaviors model works
User has not yet been walked through:
- The reasoning behind the current `behaviors[]` array model (CONTEXT.md §4)
- How behavior_config JSON works
- What `behavior_types` table buys us (centralized metadata, validation, UI hints)
- The "constraints in code, not schema" principle (NORTHSTAR NS-5)

Once user-feel taxonomy is settled, walk back through the schema model so user can
make informed call on behaviors vs nullable-fields. Until then, classification of
"behavior-driven vs tag+view-driven" is muddying user-feel discussion.

---

## Inputs

- User's ItemTypes.pdf (uploaded 2026-05-04)
- CONTEXT.md §4 (schema, behavior_types)
- NORTHSTAR.md — especially NS-1, NS-2, NS-3
- docs/decisions/0001-labels-are-developer-concept.md

## Output target

- One or more ADRs in docs/decisions/ covering type/behavior resolution
- Updated sprint plan: revised S7 scope
- Forward-plan notes in relevant prep docs
