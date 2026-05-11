# Conversation: habit-routine-tracker

Started: 2026-05-08
Last resumed: 2026-05-11

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Scope.** Explore how to group tasks for the user — user-facing taxonomy / grouping primitives, not internal behaviors.

**Working candidate categories (initial seed):**
- **Habits / routines / trackers** — recurring "do this thing daily / weekly" shape. Three labels in user vocabulary; need to decide whether they're one category w/ 3 names, three distinct things, or a spectrum.
- **Notes** — capture/jot shape (Google-Keep-card-like; intersects T1 `checklist` behavior locked in friday-logoff-deepdive).
- **To-dos / lists** — completable items grouped under a parent container (intersects T2 list architecture locked in friday-logoff-deepdive).

**Open from seed:**
- Which labels does the user see in UX? Are habit/routine/tracker three different things or one?
- How do these grouping categories map onto the behavior composition lock from parent walk (`loggable`, `scheduled`, `completable`, `list`, `checklist`, `alertable`, `countable`)?
- Is "grouping" here about user *creation* entry points (item-type presets per docs/design/item-types planning) or about *organization/views* after items exist?

Authoritative inputs (read first):
- `docs/user-stories.md` — full story corpus, especially habit/routine flavors.
- `docs/sessions/conversation-friday-logoff-deepdive/running.md` — T1 (checklist) + T2 (list/templates/cloning) locks, behavior catalog snapshot.
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — type/behavior walk progress.
- `docs/NORTHSTAR.md` — NS-1 (reusable primitives), NS-3 (user mental model wins).

---

## Parked

_(none)_

---

## Drafts

### Session locks (2026-05-11) — habit / routine / tracker = 3 distinct primitives

**Resolution of seed Q (1 thing vs 3 vs spectrum): 3 distinct primitives, with habit = specialized tracker.**

| Primitive | Behaviors | Differentiator | App role |
|---|---|---|---|
| **Routine** | `scheduled + completable` (+ `loggable` for archive) | has schedule + binary completion is the point | "did you do it on time?" — adherence |
| **Tracker** | `loggable + per-log fields` | `intent=tracker` | "what happened?" — descriptive + diagnostic analytics (patterns, triggers, correlations) |
| **Habit** | `loggable + per-log fields` | `intent=habit` (user-picked) | "change future behavior" — prescriptive (streaks, accountability) |

**User-mental-model anchors (per user 2026-05-11):**
- Routine: "I want to do this every day at this time." Yes/no completion. May or may not become a habit, beside the point.
- Tracker: "Record of what happened." Migraine, bird sightings, dog poop in yard. Descriptive + diagnostic analytics primary concern. Predictive/prescriptive often outside user's control.
- Habit: "Behavior modification goal." Subset of tracker. Tagging unlocks habit-only features. Goal is to change future behavior. Example: "respond to kids w/ X language instead of Y."

**Schema locks:**
- `intent` property on item: single value, `tracker XOR habit` (NOT a set). Set at creation, user-editable later.
- Intent does NOT compose on a single item. If user wants both surfaces (e.g., sleep tracker + behavior-mod for sleep), they create two items and **nest as related** (see open Q below).
- Tracker w/ goal stays tracker. Goal-presence ≠ habit-ness. **Counter-example:** bird-watching tracker w/ "100 species this year" goal — still tracker, not habit.
- Goals (M1-S7) attach to either intent.

**Per-log capture primitive — number input:**
- Tracking items need "enter a number" capture, NOT just "+1 count."
- Affects log-form rendering: arm→tap currently single-step; number-entry needs expanded form (overlaps Cluster D from parent walk).
- Foundation already in Cluster D primitive (per-log structured fields, story 26). Number is a field type.

**Routine + Habit / Routine + Tracker composition resolution:**
- Don't compose on one item. **Nest as related.**
- Example A (kid debrief): Routine ("9pm evening debrief, yes/no") + Habit ("parenting language enum + notes") = two items. Habit nested as related under routine. Click into debrief → associated habit surfaces.
- Example B (weigh-in): Tracker ("weight number") w/ reminder at 8am. Number tracker nested as related under parent ("ChildA Tracking" list).

**Features gated by intent:**
- **Habit-only:** streak math, goal-meeting affordances, accountability nudges, progress-to-target rendering.
- **Tracker-only:** trigger correlation / co-occurrence analytics, heatmaps, timeline-by-severity, life-list (story 25 modules).

**Action items queued:**
- New user story: **child stats tracking** ("ChildA Tracking" list w/ weight/height/etc., quick-number-entry surface).
- Backlog: **single-number tracker template** (preset pre-wiring number field + history-by-value chart).
- Yes: update locked walks (paired-synthesis + parent walk + matrix in `conversation-type-behavior-from-stories/running.md`) — they treat habit/tracker as interchangeable. Need revisit pass.

**Locks rejected during session:**
- Earlier lean: "habit = tracker w/ active goal, derive intent from goal presence." Rejected — bird tracker counter-example.
- Earlier mapping: "habit = `loggable + scheduled`, routine = `list + scheduled`." Rejected — user reframed routine as schedule-driven yes/no, habit as event-capture w/ rich metadata + behavior-mod intent.

---

### Related-items relation lock (2026-05-11)

**Locked:** Reuse existing `item_memberships`. Parent-child w/ properties — no new table, no new relationship_type column. UI may surface as "add related habit" but underlying storage = membership row w/ display-context property distinguishing the visual treatment.

**Implication:** an item w/ `intent=routine` (or any non-list intent) can hold members via `item_memberships`. "List behavior" is not a prerequisite for being a parent in the membership table. Parent's Item Detail surfaces members under "Related items" / similar section. The data-model decoupling of "has members" from "is a list" needs verification — current behaviors lock has `list` as the container behavior, but membership table is generic.

**Open follow-on:** if non-list items can hold members, what differentiates a routine-w/-members from a list? Probably: `list` behavior unlocks list-specific affordances (member ordering, bulk ops, cascade-archive) while plain membership = lightweight related-items surface.

---

## Held

_(none)_
