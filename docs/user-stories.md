# User Stories — TilesApp M1

Plain narrative stories with compact user paths. General-user voice ("a user…").

**Each story:**
1. **Title** (H2) and one-paragraph narrative — what the user wants, in their framing.
2. **Child stories** (optional) — forks or related sub-stories only relevant to this story. Pulled out later if they outgrow the parent.
3. **Paths** — concrete user paths through the app. Each has a **Path Goal** and a compact arrow chain (`Open X → tap Y → …`).

Covers M1-S1 through M1-S6 (built) and M1-S7 through M1-S10 (planned — marked).

---

## First launch

A user installs the app and opens it for the first time. They expect a clean starting state and a clear way to add their first thing.

### Paths

#### Path: Fresh install
**Path Goal:** Get into the app and see a starting surface for the first time.

Tap app icon → splash → DB initializes → dashboard loads (empty list, "+" FAB bottom-right, drawer toggle in header).

---

## Creating an item

A user wants to add a new thing to track. The shape of "thing" varies — habit, multi-behavior item, list, or something with labels assigned at creation. The form is the same entry point in every case.

### Child stories

- **Set behaviors at creation.** Pick one or more behaviors so the item acts the right way from day one.
- **Assign labels at creation.** Priority / Tags / Status on the form rather than as a follow-up edit ([decision 0004](decisions/0004-label-surfaces.md), NS-8).
- **Create a list.** A list is just an item with the List behavior; the user thinks of it as a folder/group but the create flow is the same.

### Paths

#### Path: Create a simple recurring habit
**Path Goal:** Add a habit to track ("Morning coffee") with the default behavior.

Dashboard → tap "+" FAB → type "Morning coffee" → Save → new row on dashboard.

---

#### Path: Create an item with multiple behaviors
**Path Goal:** Add an item that needs habit-tracking and overdue alerts ("Amoxicillin").

Dashboard → tap "+" FAB → type "Amoxicillin" → select Recurring habit + Alertable → Save → new row on dashboard.

---

#### Path: Create a list
**Path Goal:** Make a folder-style container ("Medications") for grouping items.

Dashboard → tap "+" FAB → type "Medications" → select List behavior → Save → list-style row on dashboard (tap navigates into List Detail rather than arming).

---

#### Path: Assign labels at creation
**Path Goal:** Set Priority and Tags on a new item up-front.

Dashboard → tap "+" FAB → type name → set Priority: High → add Tag: Health → Save → row appears with chips visible.

---

## The daily logging loop

A user wants to record that something happened. Logging needs to feel light but be deliberate enough to avoid pocket-tap mistakes. Two-tap armed-state mechanic from [decision 0003](decisions/0003-interaction-model.md) governs all paths.

### Child stories

- **Log without nav.** Most common case — log and stay on the dashboard.
- **Cancel before committing.** Wait (timeout) or tap elsewhere.
- **Switch targets mid-arm.** Change mind and arm a different row.
- **Open detail instead of logging.** Same arm step, opposite half.
- **Peek without committing.** Long-press shows quick-details, no log, no nav.
- **Log from inside a list.** Same mechanic, list context recorded for analytics.

### Paths

#### Path: Log — standard two-tap flow
**Path Goal:** Log that a thing just happened, stay on the dashboard.

Dashboard → tap row (arm — overlay shows `(i)` left, `(+)` right) → tap right half → row pulses green → "Xm ago" → 0m ago.

---

#### Path: Log — arm times out
**Path Goal:** Back out of an accidental arm by doing nothing.

Tap row (arm) → wait 3s → overlay fades → row at rest → nothing logged.

---

#### Path: Log — cancel by tapping elsewhere
**Path Goal:** Back out of an arm by tapping somewhere safe.

Tap row (arm) → tap empty space → row disarms → nothing logged.

---

#### Path: Log — switch armed rows
**Path Goal:** Change mind mid-arm and log a different row.

Tap Row A (arm) → tap Row B → A disarms, B arms → tap B right half → B logs and pulses green.

---

#### Path: Open Item Detail instead of logging
**Path Goal:** See full detail for an item without writing a log entry.

Tap row (arm) → tap left half → Item Detail opens.

---

#### Path: Quick-details peek via long-press
**Path Goal:** See an item's recent stats without arming or logging.

Long-press row → quick-details sheet slides up (streak / count / last logged) → release → sheet dismisses.

---

#### Path: Log an item that lives in multiple lists
**Path Goal:** Log a shared item from whichever list/view is open and have it count once.

Open list (or dashboard) → arm row → tap right half → row pulses green → log recorded against item once; current list silently captured for later analytics.

---

## Logging via NFC

A user wants to log by tapping a physical NFC sticker (on a pill bottle, jar, etc.) instead of opening the app and finding the row. Foreground, cold-start, and edge cases (unbound, orphan) all funnel through the same pipeline as a right-half tap.

### Child stories

- **Scan a known tag while app is open.** Should feel like a tap with no UI ceremony.
- **Scan an unknown tag.** Prompt to register.
- **Scan a tag whose item is gone.** Inform without crashing.
- **Cold-start scan.** Tag launches the app; the scan still gets processed.

### Paths

#### Path: Foreground scan — bound tag
**Path Goal:** Log an item by tapping its sticker, no UI ceremony.

App open on dashboard → tap phone to NFC sticker → matching item row pulses green, timestamp refreshes → no nav.

---

#### Path: Foreground scan — unbound tag
**Path Goal:** Be offered a way to register a tag that hasn't been linked.

App open → tap phone to unbound tag → alert: "This tag isn't linked to any item. Register it now?" → tap Register → Register NFC Tag opens with UID pre-filled.

---

#### Path: Foreground scan — orphan tag (item deleted/archived)
**Path Goal:** Find out the tag's item is gone without breakage.

App open → tap phone to orphan tag → alert explains item is gone → dismiss → no nav, no log.

---

#### Path: Cold-start scan
**Path Goal:** Use a tag to launch the app and log in one motion.

App closed → tap phone to tag → Android launches app → DB initializes → dashboard loads → launch tag processed (same outcomes as foreground: green pulse / register prompt / orphan alert).

---

## Registering an NFC tag

A user wants to bind a physical NFC sticker to an item so future scans on that sticker log that item. Reachable from Settings, from the alert on an unbound scan, or from editing an existing binding.

### Paths

#### Path: Register from Manage NFC Tags
**Path Goal:** Set up a new tag binding from the settings screen.

Drawer → Global Settings → Manage NFC Tags → tap Add → Register NFC Tag opens → type/scan UID → select item → Save → binding appears in tag list.

---

#### Path: Register during a scan (alert prompted)
**Path Goal:** Bind the tag the user just scanned, prefilled.

Alert (unbound scan) → tap Register → Register NFC Tag opens with UID pre-filled → select item → Save → tag is bound.

---

#### Path: Edit an existing binding
**Path Goal:** Change which item a tag triggers.

Manage NFC Tags → tap Edit on a tag → Register NFC Tag opens with UID + item pre-filled → select different item → Save → binding updated.

---

## Drilling into an item

A user wants to see the full detail for an item — label assignments, list memberships, behavior-shaped reporting (history, goals, calendar). Reachable from the dashboard, from inside any list, or from a related entity.

### Paths

#### Path: Open Item Detail from the dashboard
**Path Goal:** See full detail for an item from the main surface.

Dashboard → tap row (arm) → tap left half → Item Detail opens (name, label chips by type, list memberships, ⋯ menu with "Edit item").

---

#### Path: Open Item Detail from inside a list
**Path Goal:** See an item's full detail while browsing a list.

List Detail → tap member row (arm) → tap left half → Item Detail opens → hardware back returns to List Detail.

---

#### Path: Navigate to a linked list from Item Detail
**Path Goal:** Jump to a list that contains the item being viewed.

Item Detail → tap list-membership chip ("Medications") → List Detail for "Medications" opens.

---

## Working with lists

A user wants to group related items, drill into them, edit the list itself, and log members from inside the list view. Lists can contain other lists.

### Child stories

- **Open a list.** Same dashboard interaction as items, but the destination is List Detail.
- **Sub-lists.** Lists nest — "Everyday" → "Medications" → individual items.
- **Edit list properties.** Rename and re-label the list itself.
- **Log members in-context.** Current list silently captured alongside the log.

### Paths

#### Path: Open a list from the dashboard
**Path Goal:** Browse a list's members.

Dashboard → tap list-style row → List Detail opens (members sortable, ⋯ menu with "Edit properties" / "Remove items").

---

#### Path: Drill into a sub-list
**Path Goal:** Navigate from a parent list down to a nested list.

List Detail (Everyday) → tap Medications row → List Detail (Medications) opens → hardware back → Everyday.

---

#### Path: Edit a list's properties
**Path Goal:** Rename a list or change its label assignments.

List Detail → ⋯ → Edit properties → EditItem opens → rename / change labels → Save → List Detail reflects changes.

---

#### Path: Log a member while inside a list
**Path Goal:** Log an item without leaving the list view, while preserving list context for analytics.

List Detail → arm member row → tap right half → row pulses green → log recorded with current list silently captured.

---

## Labeling items

A user wants Tags, Priority, and Status assignments — a quick-glance signal of what an item is, how urgent it is, and where it stands. Per [decision 0001](decisions/0001-labels-are-developer-concept.md) the word "label" doesn't appear in the UI; these read as three distinct features.

### Child stories

- **Assign at creation.** Set values up-front on the Create form.
- **Assign via QuickActionSheet.** Long-press a row, change values inline.
- **Assign via EditItem.** Full-form edit with all label sections visible.
- **Manage available values.** Settings → Manage Tags / Priority / Status to create/rename/recolor/delete.

### Paths

#### Path: Assign labels at creation
**Path Goal:** Set Tags / Priority / Status on a new item without a follow-up edit.

(See "Creating an item — assign labels at creation.")

---

#### Path: Change labels via QuickActionSheet
**Path Goal:** Edit an item's labels without leaving the dashboard.

Dashboard → long-press row → QuickActionSheet → toggle tags / change priority / change status → dismiss → chips update on row.

---

#### Path: Change labels via EditItem
**Path Goal:** Edit labels in the full edit form.

Item Detail → ⋯ → Edit item → EditItem (Tags / Priority / Status sections) → change values → Save → Item Detail reflects new chips.

---

#### Path: Create a new tag value
**Path Goal:** Add a new tag option to the available set.

Drawer → Global Settings → Tags → Manage Tags → tap "+" → type name → pick color → Save → new tag available.

---

#### Path: Create a new Priority or Status value
**Path Goal:** Add a new Priority or Status option to the available set.

Drawer → Global Settings → Priority (or Status) → "+" → type name → pick color → Save.

---

## Friday logoff: ad-hoc weekend work goals

It's Friday afternoon. A user wants to capture a short list of things they intend to get done before Monday 8AM — a soft-deadline personal goal-set. They want to group them, tag a few high priority and others medium, and treat the bundle as a thing that lives until Monday morning and then stops being relevant.

### Child stories

- **Capture the list quickly.** Brain-dump, not setup ceremony.
- **Set a deadline on the whole group.** Monday 8AM belongs to the list; each item inherits implicitly.
- **Mark priority per item.** High / Medium / Low, visible at a glance.
- **Include a recurring sub-task.** Something to do every weekday morning, nested in the same list but with its own recurrence.
- **The list ages out automatically.** After Monday 8AM the instance stops being live; user doesn't archive manually. The list as a template is reusable.
- **Look back later: did I finish what I set out to?** Completion rate by priority across past weekend goal-lists.

### Paths

#### Path: Set up the list on Friday afternoon
**Path Goal:** Capture weekend tasks before logging off, with priority tags and a Monday 8AM deadline.

Dashboard → tap "+" FAB → type "Pre-Workday Tasks" → select List behavior → set deadline Mon 8AM → Save → tap new list row → "Add item" → type "Finish design review notes" → set Priority: High → Save → repeat for 3 more (High, Medium, Low) → "Add item" → type "Read industry headlines" → select Recurring habit, weekdays only → Save → close app.

---

#### Path: Saturday morning — work through the list
**Path Goal:** Log progress on weekend tasks; complete the recurring weekday-morning habit.

Open app → tap "Pre-Workday Tasks" → tap "Read industry headlines" (arm) → tap right half (log) → row pulses green → long-press "Email Sarah" → QuickActionSheet → "Mark done" → item shows muted/struck.

---

#### Path: Monday 8:01AM — list ages out
**Path Goal:** Stop seeing the now-irrelevant weekend list without manually archiving.

Open app → "Pre-Workday Tasks" no longer prominent on dashboard (auto-hidden / archived / filtered out — TBD) → recurring "Read industry headlines" survives independently or follows parent (TBD).

---

#### Path: Three weeks later — analytics lookback
**Path Goal:** Understand completion rate of weekend work-prep tasks; check whether priority correlates with completion.

Open analytics surface (TBD location) → filter "members of aged-out lists" → group by Priority → see High 75% / Medium 50% / Low 10%.

---

## Migraine tracking and reporting

A person with chronic migraines wants to log when migraines happen, capture suspected triggers and medications, see patterns over time, and produce a summary for their neurologist.

### Child stories

- **Log a migraine fast, mid-attack.** One motion.
- **Mark when it ends.** Migraines have duration, not just a timestamp.
- **Log triggers opportunistically.** Wine, missed meal, bad sleep, etc. Each is its own item.
- **Log rescue meds.** Sumatriptan / ibuprofen — when, ideally dose.
- **Daily preventative check-in.** Daily-recurring + alert if missed.
- **Spot patterns.** Did wine precede migraines more than chance?
- **Report to doctor.** 90-day summary in a readable shape.

### Paths

#### Path: Set up tracking
**Path Goal:** Get items in place before the next attack.

Dashboard → "+" FAB → create "Migraine" (Recurring) → repeat for triggers and meds → optional: "Migraine log" list grouping them.

---

#### Path: Log a migraine in the moment
**Path Goal:** Record onset with minimum effort.

Arm "Migraine" → tap right half → logged. *(Severity/aura capture: TBD.)*

---

#### Path: Mark a migraine as ended
**Path Goal:** Record duration.

*(TBD — no primitive for start/end pair or editing past logs.)*

---

#### Path: Log a trigger
**Path Goal:** Capture a suspected trigger when it happens.

Arm trigger row → tap right half → logged. *(Or NFC sticker on wine bottle.)*

---

#### Path: Log rescue medication
**Path Goal:** Record meds taken during an attack.

Arm "Sumatriptan" → tap right half → logged. *(Dose: TBD.)*

---

#### Path: Daily preventative check-in
**Path Goal:** Take daily med, get nudged if missed.

Arm "Topiramate" → tap right half → logged. Missed → notification → tap → log. *(Notif: M1-S8.)*

---

#### Path: Spot patterns
**Path Goal:** Check whether a trigger correlates with migraines.

Open analytics (TBD) → select Migraine → cross-reference with triggers. *(Correlation UI: not in M1.)*

---

#### Path: Generate doctor report
**Path Goal:** Hand neurologist a 90-day summary.

Settings → Export Data → JSON. *(JSON ≠ readable. Doctor-friendly format: gap.)*

---

**Gaps surfaced:**
1. Metadata capture at log time (severity, dose, mood).
2. Start/end duration pairing.
3. Editing past log entries.
4. Correlation / co-occurrence analytics.
5. Doctor-readable export (vs. raw JSON).
6. Per-event notes UI (`action_logs.note` exists in schema).

---

## Family chores on a kitchen display

A user wants to run household chores from an always-on wall/counter touchscreen — the Skylight/Hearth/Cozyla pattern. Chores get assigned per kid, kids tap the display to mark done, a parent reviews progress over time. Optional star/reward loop keeps kids engaged.

### Child stories

- **Set up a recurring chore for a kid.** Assigned to one person, recurs daily/weekly.
- **Kid completes from the display.** One tap on the wall tablet, visible feedback.
- **Kiosk mode.** App launches in a no-chrome dashboard tuned for a wall display.
- **Per-person view.** Display groups or filters by assignee.
- **Parent reviews weekly.** Completion rate per kid at a glance.
- **Reward loop.** Stars accumulate, threshold triggers an allowance/treat. *(Primitive: TBD.)*

### Paths

#### Path: Set up a recurring chore for a kid
**Path Goal:** Add "Take out trash" as a recurring item assigned to one kid.

Phone → Dashboard → "+" FAB → type "Take out trash" → select Recurring habit → set weekly → assign person: "Aiden" *(People primitive: TBD — M2.)* → Tag: Chore → Save.

---

#### Path: Kid completes from the kitchen display
**Path Goal:** Mark chore done with one tap on the wall touchscreen.

Wall tablet always-on → Aiden's tile shows "Take out trash" → tap right half → tile pulses green, star animates → log written. *(Reward animation: TBD.)*

---

#### Path: Display in family kiosk mode
**Path Goal:** Show today's chores per kid, no edit chrome.

Drawer → Display Mode → Family Kiosk → screen filters Chore-tagged items grouped by assignee; FAB/drawer/settings hidden. *(Mode + layout: TBD — D3 widget surface, M2+.)*

---

#### Path: Parent reviews weekly progress
**Path Goal:** See whose chores got done, whose slipped.

Phone → analytics (TBD) → filter Tag: Chore → group by assignee → completion rate per kid this week.

---

#### Path: Reward threshold reached
**Path Goal:** Trigger a reward when a kid hits a star count.

Each completed chore adds 1 star → kid hits 10 → display surfaces "Reward earned!" → parent confirms → counter resets. *(Reward primitive: TBD.)*

---

**Gaps surfaced:**
1. People / assignee primitive (reserved in design tokens; not in M1 schema).
2. Reward / points aggregate-to-trigger (no current primitive).
3. Kiosk / family display mode (auto-launch, no-chrome dashboard).
4. Widget surface for tablet — D3 mixed-board reserved per CLAUDE.md, unbuilt.
5. Multi-user state on shared device (who tapped?) — no profile primitive.
6. Celebration animation beyond green pulse.

---

## Basic meal planning

A user wants to plan dinners for the week — pick a meal per day, see the plan at a glance, get a grocery list from the planned meals.

### Child stories

- **Save a meal to a library.** Reusable item the user can drop into a plan.
- **Assign a meal to a day.** "Chicken stir-fry on Wed."
- **Set a recurring meal.** "Taco Tuesday" — same meal every Tue, no replanning each week.
- **See the week's plan.** Mon–Sun grid, recurring slots auto-filled.
- **Generate a grocery list.** Aggregate ingredients including recurring slots.
- **Mark tonight's meal cooked.** Close the loop with a log.

### Paths

#### Path: Save a meal to the library
**Path Goal:** Add a reusable meal with ingredients.

Dashboard → "+" FAB → type "Chicken stir-fry" → Tag: Meal → Save → Item Detail → add ingredients. *(Ingredient primitive: TBD — sub-items vs. notes vs. structured field.)*

---

#### Path: Plan a meal for a specific day
**Path Goal:** Schedule a saved meal to Wednesday dinner.

Weekly plan view (TBD) → tap Wed dinner slot → pick "Chicken stir-fry" from Meal-tagged library → Save → slot shows meal name.

---

#### Path: Set a recurring meal
**Path Goal:** Lock "Tacos" to every Tuesday dinner so it auto-fills the plan.

Weekly plan → tap Tue dinner slot → pick "Tacos" → toggle "Repeat weekly" → Save → every future Tue dinner pre-filled with Tacos; user can override per-week without breaking the rule.

---

#### Path: See the week's plan
**Path Goal:** Glance at all 7 dinners.

Drawer → Meal Plan (TBD location) → grid: Mon–Sun, dinner column → filled slots show meal names; empty slots blank.

---

#### Path: Generate a grocery list
**Path Goal:** Get one shopping list from this week's planned meals.

Weekly plan → "Generate grocery list" → new List item created with aggregated ingredients → open → check off as bought. *(Aggregation logic: TBD.)*

---

#### Path: Mark tonight's meal cooked
**Path Goal:** Log that tonight's planned meal happened.

Dashboard → tonight's meal tile → arm → tap right half → tile pulses green → log written.

---

**Gaps surfaced:**
1. Ingredient primitive — sub-items, notes, or structured field? No pattern yet.
2. Day-slot scheduling — `scheduled` covers single date; recurring meal slots TBD.
3. Weekly grid view — no surface in M1.
4. Grocery-list aggregation across items — no current operation.
5. Recipe richness (steps, video, source URL) — out of scope for "basic."
6. Recurring slot vs. recurring item — the meal item itself isn't recurring; the *slot assignment* is. New concept; no current primitive maps cleanly.

---

## Grocery shopper companion

A user at the store wants their phone to act as a shopping companion in three layers: a shopping list to check off, the week's meal plan as a live reference (swap or skip mid-trip), and a par list of pantry staples with stock level + last-purchased date — both to remember things that weren't on the written list and to settle in-the-moment questions like "did I buy that 7 days ago or 11?" when an ingredient has a short shelf life.

### Child stories

- **Check off the shopping list.** Pre-added items (manual or auto from meal plan).
- **Glance at the meal plan in-store.** Confirm or adjust if an ingredient's out or something's on sale.
- **Browse the par list.** Pantry staples with par level + last-purchased; catches what wasn't pre-listed.
- **Look up last-purchased on demand.** Mid-aisle answer to "is this still fresh enough to skip?"
- **Log a purchase from the par list.** Tap to record bought-now, refreshes last-purchased.
- **Add an unplanned item.** Quick-add mid-trip and remember it next time.

### Paths

#### Path: Open shopping mode
**Path Goal:** Get a one-screen companion at the store.

Drawer → Shopping (TBD) → three sections: List, Meal Plan, Par List.

---

#### Path: Check off a list item
**Path Goal:** Mark "Milk" as in the cart.

Shopping mode → List section → tap "Milk" → row dims, check appears, log written. *(Bought = log? new behavior? TBD.)*

---

#### Path: Adjust the meal plan in-store
**Path Goal:** Swap Wed's meal because chicken's not in stock.

Shopping mode → Meal Plan section → tap Wed slot → pick alternate meal → Save → List section re-aggregates (delta items added/removed). *(Live re-aggregation: TBD.)*

---

#### Path: Browse the par list
**Path Goal:** Remember pantry staples that weren't on the written list.

Shopping mode → Par List section → rows show name, par level, last purchased ("Peanut butter — par 2, last bought 12d ago") → tap row → arm → tap right half → logged as purchased; last-purchased refreshes; the item also appears in the List section as already-completed for this trip. *(User-feel: "I added it and bought it." Implementation: List section is a view over this trip's purchase logs, no separate write.)*

---

#### Path: Look up last-purchased mid-aisle
**Path Goal:** Decide whether to rebuy a short-shelf-life ingredient.

Shopping mode → search/scan "Cilantro" → row shows last-purchased ("8d ago") → user judges against shelf life → either log purchase now or skip.

---

#### Path: Add an unplanned item
**Path Goal:** Capture an item picked up off-plan.

Shopping mode → "+" → type "Cilantro" → optional: add to Par list → log purchase now → item shows in the List section as already-completed for this trip. *(Same user-feel as par list path: "I added it and bought it." List section is a view over the trip's purchase logs.)*

---

**Gaps surfaced:**
1. Stock count primitive — par level, current count, increment/decrement.
2. Purchase event vs. usage event — `action_logs` is single-stream; need to distinguish "bought" from "used."
3. Last-purchased query — DAO must filter logs by event type.
4. Live re-aggregation when meal plan edits mid-trip — depends on grocery-list aggregation gap from meal-planning story.
5. Shopping mode surface — no bundled in-store view in M1.
6. Quantity in logs — `action_logs` is eventful with no count field; par list needs "+1 jar" / "-1 jar."
7. Search/lookup of an arbitrary item mid-trip (not just par-list rows) — no global item search surface.

---

## Setting and tracking goals *(planned — M1-S7)*

A user wants to set a target for how often something should happen ("water 8x/day") and see whether they're meeting it. Goals support multiple periods (daily / weekly / custom) and date-bounded overrides that auto-deactivate when the window passes.

### Child stories

- **Default goal per item.** Standing target the user expects to hit on most periods.
- **Date-bounded override.** Temporary higher/lower target for a known window. Auto-falls-off.
- **Glance at progress.** Dashboard hint of current period's progress without drilling in.

### Paths

#### Path: Add a daily goal
**Path Goal:** Set a daily target on a habit so progress shows up.

Item Detail → "Add goal" (location TBD) → Goal Editor → period: Daily, target: 8, direction: higher → Save → Item Detail shows "X / 8 today."

---

#### Path: Add a date-bounded override goal
**Path Goal:** Override the default for a known window without editing the original.

Item Detail → Goal Editor → new goal: Daily, target: 12, start: trip start, end: trip end → Save → during window the override applies; afterward the default takes over with no manual cleanup.

---

#### Path: Check current progress
**Path Goal:** See current-period progress at a glance.

Dashboard → row shows progress indicator ("3 / 8 today") → optional: tap into Item Detail for fuller view of attainment over time.

---

## Getting notified *(planned — M1-S8)*

A user wants the app to nudge them when too much time has passed since they last logged an alertable item. Notifications fire from the device locally (no server scheduler).

### Child stories

- **Notification fires.** User reminded an alertable item is overdue.
- **Acting on a notification.** Tap takes them somewhere useful; logging satisfies the alert.
- **Configure the threshold.** Set how many hours before "overdue" kicks in (M1-S8.2).

### Paths

#### Path: Receive an overdue notification
**Path Goal:** Be reminded when an alertable item is overdue.

Threshold elapses → push notification: "Time to log Amoxicillin" → tap notification → app opens (dashboard or Item Detail — TBD).

---

#### Path: Log after a notification
**Path Goal:** Satisfy the alert by logging the action.

App open (from notification) → arm item row → tap right half → log → alert satisfied → no further notification until next threshold breach.

---

#### Path: Configure an alert threshold
**Path Goal:** Set how long without a log counts as overdue.

Item Detail → ⋯ → Edit item → EditItem → Reminder section → enter threshold ("8 hours") → Save → next alert scheduled from latest log.

---

## Exporting data *(planned — M1-S9)*

A user wants a portable JSON snapshot of their database — for backup, migration to a future cloud version, or because it's their data.

### Paths

#### Path: Export to JSON
**Path Goal:** Get a JSON file of the full local database.

Drawer → Global Settings → Export Data → tap Export → JSON snapshot generated → system share sheet opens → save file or send.

---

## Filtering and views *(planned — M1-S10)*

A user wants to focus on a subset of items — overdue goals, items by tag, etc. — and save common filters as reusable views.

### Child stories

- **Apply an ad-hoc filter.** Quick narrowing without saving.
- **Save a view.** Promote a useful filter to a named drawer shortcut.
- **Toggle a view on / off.** Apply and clear easily.

### Paths

#### Path: Filter to unmet goals
**Path Goal:** See only items whose current-period goal isn't yet met.

Open filter surface (TBD location) → select "Goal status: overdue" → dashboard refreshes to filtered set.

---

#### Path: Filter by label
**Path Goal:** See only items with a specific tag (or priority, or status).

Open filter surface → select "Tag: Health" → dashboard shows only Health-tagged items → logging from filtered view works the same.

---

#### Path: Save a view for reuse
**Path Goal:** Promote a useful filter combination into a named drawer shortcut.

Open filter surface → set conditions (tag: Health + status: Active) → tap "Save view" → name it → view appears in drawer → tap drawer entry → filter applies; tap "All" to clear.
