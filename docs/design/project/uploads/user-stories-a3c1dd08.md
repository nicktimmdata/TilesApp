# User Stories — TilesApp M1

Plain narrative stories with compact user paths. General-user voice ("a user…").

**Writers:** `/pm-user-story-add` (new story) · `/pm-user-story-explore` (refine paths/maturity/LOE on existing story). Skill required for new stories; direct edits OK for typo / sentence reflow on existing entries. Format is locked through workshop iteration — don't re-litigate the shape mid-draft.

**Pin field:** stories can have a `**Pinned:** YYYY-MM-DD` body line directly under the title — pin = "develop this next." Surfaces in `/pm-in-flight` Pinned section. Orthogonal to maturity tag (when format extension lands; both can coexist). See `docs/workflow.md` "Pinning entries" for full semantics.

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

A user wants to add a new thing to track. The shape of "thing" varies — routine, tracker, habit, multi-behavior item, list, or something with labels assigned at creation. The form is the same entry point in every case.

### Child stories

- **Set behaviors at creation.** Pick one or more behaviors so the item acts the right way from day one.
- **Assign labels at creation.** Priority / Tags / Status on the form rather than as a follow-up edit ([decision 0004](decisions/0004-label-surfaces.md), NS-8).
- **Create a list.** A list is just an item with the List behavior; the user thinks of it as a folder/group but the create flow is the same.

### Paths

#### Path: Create a simple routine
**Path Goal:** Add a routine to track ("Morning coffee") with the default behavior.

Dashboard → tap "+" FAB → type "Morning coffee" → Save → new row on dashboard.

---

#### Path: Create an item with multiple behaviors
**Path Goal:** Add an item that needs routine-tracking and overdue alerts ("Amoxicillin").

Dashboard → tap "+" FAB → type "Amoxicillin" → select Routine + Alertable → Save → new row on dashboard.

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

Dashboard → tap "+" FAB → type "Pre-Workday Tasks" → select List behavior → set deadline Mon 8AM → Save → tap new list row → "Add item" → type "Finish design review notes" → set Priority: High → Save → repeat for 3 more (High, Medium, Low) → "Add item" → type "Read industry headlines" → select Routine, weekdays only → Save → close app.

---

#### Path: Saturday morning — work through the list
**Path Goal:** Log progress on weekend tasks; complete the recurring weekday-morning routine.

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

Dashboard → "+" FAB → create "Migraine" (Tracker) → repeat for triggers and meds → optional: "Migraine log" list grouping them.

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

Phone → Dashboard → "+" FAB → type "Take out trash" → select Routine → set weekly → assign person: "Aiden" *(People primitive: TBD — M2.)* → Tag: Chore → Save.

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

### Suggested architecture (2026-05-11, type-behavior-from-stories review)

Composition over dec-0017 catalog — **no new behaviors, no new tables**.

- **Ingredient = item** (FK-to-items). Each ingredient is a real `items` row, reusable across meals + grocery + stockable (story 13).
  - Behaviors: `per-log-fields` + `countable`.
  - Per_event: `pd-quantity` (unsigned), `pd-purchase_kind` (purchase | usage).
  - Per_item: `pd-par_level` (optional).
  - Derivations: `lastPurchased`, `currentStock` (Σ purchase − Σ usage), `lastUsed`.
  - Out-of-box ingredient template = preset behaviors + property_defs seeded at creation (module-install convention, story 25).
- **Meal = list** (contains ingredient items) + optional `scheduled` (recurring) + optional `per-log-fields` (per-cook capture).
- **Grocery list = derived view** over upcoming-week meals' ingredient unions. Read-only; user checks off = usage log w/ `event_type=purchase`.
- **Weekly grid = bespoke UI surface** filtered to scheduled meal items (no schema).
- **"Recurring slot" reframed:** scheduled meal IS the slot. No separate slot table.

**Open UX calls (M2 meal-plan module):**
1. Cook → auto-decrement ingredients (magical, brittle) vs manual usage log (honest, tedious).
2. Add-ingredient flow — inline-create-or-pick w/ template defaults.
3. Meal-as-list interaction — nav (story 7 default) vs arm-to-log-cook.

**Status:** OPEN → **NONE (composition)**. All M1-catalog. Surface work M2+ (grid, ingredient UX, aggregation query).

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

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

Composition over dec-0017 catalog — **no new behaviors**. Aligned w/ story 12 ingredient primitive.

- **Par-list item = Tracker** (`per-log-fields` + intent=tracker) + `countable` (stock-count tile). Same item shape as story 12 ingredient.
- **Shopping list = List**.
- **Shopping-mode = M2 bundled surface** (parallels meal-plan module). Not a primitive.
- **`stockable` behavior rejected** — collapses to property_defs.

**Property_defs (NEW, M2-deferred — not seeded in S6.5):**
- per_item: `pd-par_level` (number).
- per_event: `pd-quantity` (number, unsigned — Option B).
- per_event: `pd-purchase_kind` (text enum: purchase | usage). Canonical name; cross-story w/ story 12.
- optional per_event: `pd-store` (text).

**Derivations (M2-deferred):**
- `currentStock` (Σ purchase_qty − Σ usage_qty by `pd-purchase_kind`)
- `lastPurchasedAt` (latest purchase event)
- `daysSincePurchase`
- `parDeficit` (par_level − currentStock)
- Shopping-mode list = derived view over trip's purchase logs (NS-4 ✓, no separate write).

**Open UX calls (M2 shopping module):**
1. `pd-quantity` default value on auto-emit (+1 vs require input).
2. Global item search mid-trip — whole `items` vs scoped.
3. Auto-add-to-par toggle on unplanned-item add.

**Status:** **NEW PROPERTY (M2-deferred).** No M1 catalog change. Migration 008 seed pattern validated (per_event property_defs are the extension surface).

---

## Completing a scheduled recurring item early

A user has scheduled recurring items — some pegged to a tight time slot (brush teeth PM — must happen at night) and others tied to a date but flexible about when within or before that date (take out trash Thursday morning). For flexible ones the user wants to do them early — Wed night — and have it count for Thursday's slot. For tight ones, an early tap shouldn't satisfy the slot.

### Child stories

- **Allow early completion (flexible-slot).** "Take out trash Thu morning" → done Wed evening counts for Thursday.
- **Block early completion (tight-slot).** "Brush teeth PM" → mid-morning tap doesn't satisfy tonight's slot.
- **Set the flag at creation or Edit.** Per-item, switchable later.

### Paths

#### Path: Complete a flexible scheduled item early
**Path Goal:** Take Thursday's trash out Wednesday night, have it count.

Dashboard (Wed 9pm) → arm "Take out trash" (next slot: Thu 7am) → tap right half → log written; Thu slot satisfied → row shows "Done — next Thu."

---

#### Path: Try to complete a tight scheduled item early
**Path Goal:** Block accidental early completion on tight-slot items.

Dashboard (Tue 10am) → arm "Brush teeth (PM)" → tap right half → app refuses or warns; no log against tonight's slot. *(Refuse vs warn: TBD.)*

---

#### Path: Toggle the flag at creation
**Path Goal:** Pick whether a new item allows early completion.

"+" FAB → name → select Scheduled / Recurring → toggle "Allow early completion" → Save.

---

#### Path: Change the flag later
**Path Goal:** Switch a tight item to flexible (or vice versa) after the fact.

Item Detail → Edit → toggle "Allow early completion" → Save → future slots respect new setting; past logs preserved.

---

**Gaps surfaced:**
1. Per-item "allow early completion" flag on scheduled-recurring items — new field or `behavior_config` key.
2. Slot resolution when an early log lands — which upcoming slot does it satisfy? Closest, next, by-rule? *(TBD.)*
3. Refuse-vs-warn UX for blocked early taps.

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

Composition over dec-0017 catalog. **No new behaviors.**

- **Type:** Routine (`scheduled + completable`).
- **Property:** `pd-allow_early` (per_item, 0/1) — already seeded in migration 008 per M1-S6.5-prep.

**Tile-occurrence binding principle (NEW lock, 2026-05-12):**
- **Tile = 1 occurrence.** Visible tile carries its `occurrence_date`. Tap satisfies THAT slot. NS-5 ✓ + NS-3 ✓.
- **Slot-resolution moves from tap-time to render-time.** No invisible matching at tap.
- Render-time question: which occurrences appear on which surface (today vs week vs month).

**Render-policy (NEW open Q):**
- `pd-week_view_mode` (per_item, enum: `compressed` | `expanded`) OR pure frequency-based derivation.
- Default heuristic: daily/sub-daily → `compressed` (1 next + overdue marker); weekly+ → `expanded`.
- Defer to render-layer design pass. Not S6.5 work.

**Open UX calls:**
1. Refuse-vs-warn for blocked early taps on tight items. Lean: toast + no-log.
2. Create-time default — tight (`=0`) vs flexible (`=1`). Lean: explicit user pick, no global default.
3. Week-view rendering policy for high-frequency items.

**Status:** **NONE.** `pd-allow_early` already seeded. Tile-occurrence 1:1 principle = architectural lock w/o schema change.

---

## Pausing a habit without tanking stats

A user wants streaks and completion rates to stay honest when life intervenes. Two flavors: a temporary vacation-style pause (no logging expected during the window, auto-resumes after) and built-in pattern exceptions (eat clean Mon–Sat, Sunday is a planned cheat day and shouldn't count as a miss). After the fact, a missed day can also be marked excused (sick, traveled).

### Child stories

- **Vacation pause.** Time-bounded suspension; auto-resumes when window passes.
- **Pattern exception baked into recurrence.** "Daily except Sunday" — Sunday isn't a miss, it's a non-day.
- **Excused miss after the fact.** Mark a past missed day excused (illness, travel) so streak survives.
- **Pause indefinitely.** Manual pause + manual resume when return date is unknown.

### Paths

#### Path: Pause during vacation
**Path Goal:** Suspend "Take vitamins" Mon–Fri while traveling, stats stay clean.

Item Detail → ⋯ → Pause → pick window: start/end dates → Save → row dimmed during window, "Paused — resumes Sat" badge, no miss recorded → window ends → row resumes normal behavior.

---

#### Path: Bake an exception into recurrence
**Path Goal:** Set "Eat clean" daily except Sunday so Sunday doesn't count as a miss.

"+" FAB or Edit → recurrence: Daily → exception: Sunday → Save → Sunday shows as non-day on history; streak math skips it.

---

#### Path: Mark a past day excused
**Path Goal:** Retroactively excuse a sick day so the streak survives.

Item Detail → history strip → tap missed day → "Mark excused" → optional reason → Save → day re-renders excused; streak recomputes.

---

#### Path: Pause indefinitely
**Path Goal:** Stop tracking a habit without deleting it.

Item Detail → ⋯ → Pause → "Indefinite" → Save → row dimmed; Resume from the same menu when ready.

---

**Gaps surfaced:**
1. Pause primitive — time-bounded vs. indefinite. Field on item or new event type in `action_logs`?
2. Recurrence with exceptions — RRULE-style EXDATE on weekday, single date, or both.
3. Excused-miss flag — a day with no log needs to be distinguishable from "not expected today."
4. Streak math respects pause + exception + excused — three inputs.
5. History-strip rendering: hit / miss / excused / non-day / paused — five states.

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

**Major reframe: Interruption Event primitive unifies pause + EXDATE + excused.**

Three gap concepts collapse to ONE primitive (M2):
- Vacation 5/10-5/16 → date-ranged Interruption Event item.
- Sick 5/10 → single-day Interruption Event item.
- Sabbath / weekend exception → recurring Interruption Event item.
- Holiday → recurring single-date Interruption Event item.

**Shape (M2):**
- Interruption Event = Calendar Event item w/ `scheduled` (range, optionally recurring) + `pd-pause_scope` (per_item, json: `all` | `specific_items` | `label_filter`).
- `dayState(item, date)` derivation = "any Interruption Event w/ range covering date AND scope includes item?" → `paused`.
- History strip resolves to 4 states: `hit | miss | paused | non-day` (excused = paused under this model).

**Two creation paths, ONE storage shape:**
- **Path A (top-down):** User picker → "Vacation 5/10-5/16" → visible item.
- **Path B (ad-hoc bottom-up):** Habit detail → "excuse 5/10" → hidden/system Interruption Event scoped to this habit.

**System-row visibility:**
- Lean: `is_system` column on items (parallels existing `is_template` from dec-0016) OR `pd-visibility` per_item enum.
- System rows hidden from main lists/search/calendar.
- Bonus NS-1: ad-hoc system row can be **promoted** to user-visible later — flip flag, no migration.

**Behaviors:** No new. Existing `scheduled`, `completable`, `per-log-fields` suffice.

**Properties:**
- `pd-recurrence` (existing, unchanged — EXDATE removed from fold plan).
- M2 NEW: `pd-pause_scope`, `is_system` flag (or `pd-visibility`).

**Lifecycle event vocabulary (dec-0014):** `lifecycle:pause_start/pause_end/excused` payload shapes still valid for direct-on-item events; Interruption Event primitive supersedes for unified path.

**Open M2 Qs:**
1. `is_system` column vs `pd-visibility` property.
2. `pd-pause_scope` json grammar (`all` / `specific_items` / `label_filter`).
3. Indefinite-pause: absence-of-end-event vs explicit `indefinite=true` flag. Lean: explicit.
4. Promotion UX (system row → user-visible).

**Status:** **NONE for M1.** Document Interruption Event primitive as M2 candidate in M1-S6.5-prep. Codify lifecycle payload shapes parallel to `cycle_skipped`.

---

## Backfilling past logs

A user forgot to log for a stretch of days and wants to fill in retroactively — sometimes a single past event ("had a migraine Tuesday"), sometimes a week's worth of counts at once ("drank water 6x Mon, 8x Tue, 4x Wed"). Backfilled logs should affect stats and streaks the same as in-the-moment logs but be marked in the audit trail so the user can tell them apart.

### Child stories

- **Backfill a single past day.** Tap-and-hold a past day → log against that date.
- **Multi-day backfill.** Week grid for filling counts across multiple days at once.
- **Backfilled logs are marked.** `is_backfilled = true` flag for audit transparency.

### Paths

#### Path: Backfill a single missed event
**Path Goal:** Log Tuesday's migraine on Wednesday morning.

Item Detail → history strip → tap-and-hold Tuesday → "Add log here" → optional time picker → Save → Tuesday cell fills; streak/stats recompute.

---

#### Path: Multi-day backfill
**Path Goal:** Fill in a week of water counts at once.

Item Detail → ⋯ → Backfill → week grid → enter counts per day (Mon: 6, Tue: 8, Wed: 4, Thu: —, Fri: —) → Save → matching `action_log` rows written with backdated event time.

---

#### Path: See that a log was backfilled
**Path Goal:** Distinguish backfilled logs from in-the-moment ones.

Item Detail → history → tap a log entry → detail shows "Backfilled on {date}" alongside event time. *(Surface: TBD.)*

---

**Gaps surfaced:**
1. Event time vs. row-creation time — `action_logs` likely needs an explicit `event_at` separate from `created_at`.
2. `is_backfilled` flag on `action_logs`.
3. Multi-day backfill UI surface — week grid not in M1.
4. "Last logged" / current-period progress derivations must use event time, not creation time.
5. Backfill + excused-miss interaction — backfilling a miss vs. marking it excused (see Pausing a habit story) are two different operations.

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

Cross-cutting mechanic, not a primitive. **No new behaviors, no new schema** — dec-0014 reshape already covers it.

- `action_logs.actioned_at` + `created_at` already in migration 007. Backfill detection = diff `actioned_at < created_at`; **no separate `is_backfilled` column**.
- All `pd-tap`-reading derivations (`lastLogged`, `periodCount`, `done`) already use `actioned_at` per T5 lock #3. Backfill "just works."
- Backfill credits cycle containing `actioned_at` (T5 #3 — even if cycle closed).

**Backfilled-marker rule (resolved 2026-05-12):**
- **Scheduled item:** `actioned_at` in current cycle window → on-time. Out-of-window → backfilled.
- **Non-scheduled item:** marker doesn't apply — no cycle = no late notion.
- Reuses `effectiveOccurrences` cycle math (S6.5 seed). No threshold constant, no new property.
- Form-left-open edge: UX implementation — form re-fetches `actioned_at = now()` on submit, not on open.

**Backfill ≠ excused** (gap 5):
- Backfill = "I did it, I just didn't log in time" → real log w/ past `actioned_at`. Streak/stats credit.
- Excused = "I didn't do it but it doesn't count" → Interruption Event per story 15. No log, no miss.
- Two distinct operations; both work cleanly under current schema.

**Open Qs (M2):**
1. Multi-day week-grid UI for batch backfill. M1 ships single-day via tap-and-hold history strip cell.
2. `pd-backfill_reason` (per_event, text) — capture mechanism: auto-empty vs prompt vs never. Defer until dogfood demands.

**Status:** **NONE.** dec-0014 (migration 007) + T5 #3 already lock everything. S6.5 work = verify migration 007 lands + document cycle-relative marker convention.

---

## Customizing per-day times on a recurring item

A user wants one recurring item to span multiple time slots within a week, where the slots and times vary by day. "Brush teeth at 7am and 9pm Mon–Fri, but 9am and 10pm Sat–Sun." Today this forces four separate items; the user wants one item with a richer schedule.

### Child stories

- **Multiple slots in one day.** "Brush teeth twice today — morning and night."
- **Different slots per weekday.** Mon–Fri pattern differs from Sat–Sun.
- **Edit a single slot.** Move tomorrow's 9pm slot to 10pm without touching the rule.

### Paths

#### Path: Set up a multi-slot recurring item
**Path Goal:** One item, two times per day, weekday-specific overrides.

"+" FAB → name "Brush teeth" → Routine → schedule editor → add slot: Mon–Fri 7am → add slot: Mon–Fri 9pm → add slot: Sat–Sun 9am → add slot: Sat–Sun 10pm → Save → row shows next upcoming slot.

---

#### Path: Log against the right slot
**Path Goal:** Tap once at 7am, satisfy only the morning slot.

Dashboard (Mon 7:05am) → arm "Brush teeth" (next slot: 7am) → tap right half → log written → row updates "next: 9pm tonight."

---

#### Path: Edit a single slot
**Path Goal:** Push tomorrow's 9pm slot to 10pm without changing the rule.

Item Detail → upcoming slots → tap tomorrow 9pm → "Move slot" → 10pm → Save → only that instance shifts.

---

**Gaps surfaced:**
1. Schedule grammar — multi-slot recurrence with weekday-keyed times. New `behavior_config` shape or schedule object.
2. Slot-level overrides — single-instance edits without rewriting the rule (RFC 5545 RECURRENCE-ID parallel).
3. Schedule editor UI — much richer than current recurrence picker.
4. Slot-aware "next up" derivation — display pulls from generated occurrences, not just a frequency.

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

**Major reframe: `pd-recurrence` as fragment array** (replaces single-growing-grammar approach).

```
pd-recurrence = [
  { source, period, schedule: [{day, time}, ...], valid_from, valid_to },
  { source, period, schedule: [{day, time}, ...], valid_from, valid_to },
  ...
]
```

Each fragment tagged w/ source (how user built it) + period + schedule + validity window. `effectiveOccurrences(item, range)` aggregates fragments where `valid_from ≤ date ≤ valid_to`. Always-array shape — single-occurrence case = array of 1.

**Wins:**
- NS-1: one reusable primitive across stories 17, 18, 19.
- NS-3: matches user mental model ("I added this schedule via X").
- NS-4: fragments event-sourced via `field_set` on `pd-recurrence` (dec-0014).
- **Story 19 collapses into same primitive** (per-instance override = fragment w/ `valid_from = valid_to = override_date`).

**Locked sub-decisions:**
- **Duplicates allowed** at same `(date, time)` w/ UI warning. Both render. Real case: 2 separate vitamin doses at 7am.
- `period` stored explicitly, user-picked at create.
- Fragment internal `id` likely needed (deferred).
- Item-level flags (e.g., `allow_early` per story 14) stay item-level.

**Deferred to brainstorm** (queued in `brainstorm-queue.md` 2026-05-12):
- Source enum (custom / item-pick / template / module-install / interruption / ad-hoc-override / …).
- Period taxonomy.
- Storage shape (single json array vs lifecycle events vs field_set replay).
- Migration from current single-rule `pd-recurrence`.
- Edit/delete UX per source.
- NS-2 cost on trivial daily case.

**Status:** **OPEN → BRAINSTORM.** Synthesis at brainstorm-exploration resolution. `pd-recurrence` shape in migration 008 holds until then.

---

## Custom recurrence intervals

A user wants recurrence rules richer than picking specific weekdays — every-N-day cycles, weekday subsets as the primary rule, and monthly-by-weekday-position. Today the recurrence editor only supports fixed weekday lists.

### Paths

#### Path: Every-N-days
**Path Goal:** Log a vitamin every 3 days regardless of weekday.
"+" FAB → name "Vitamin D" → Routine → Every 3 days starting today → Save → daily dashboard shows it on day 0, 3, 6…; off-cycle days don't render.

---

#### Path: Weekday subset
**Path Goal:** Surface gym only Mon/Wed/Fri.
"+" FAB → "Gym" → Routine → Weekdays: Mon, Wed, Fri → Save → Tue/Thu/weekend = no card; missed M/W/F renders as missed.

---

#### Path: Monthly-by-weekday-position
**Path Goal:** Pay rent first Monday of each month.
"+" FAB → "Rent" → Routine → Monthly → First Monday → Save → calendar renders one slot per month on the right Monday, not weekly.

---

### Suggested architecture (2026-05-12, type-behavior-from-stories review)

Pure `pd-recurrence` grammar extension. **No new behaviors, no new property_defs.**

Three new rule shapes:
- `interval` — `{kind: "interval", every: N, unit: "day", anchor: ISO_date}`
- `byweekday[]` — `{kind: "weekdays", days: ["MO","WE","FR"]}`
- `monthly_nth_weekday` — `{kind: "monthly_nth", nth: 1, weekday: "MO"}`

**Under fragment-array reframe (story 17):** each rule shape = a fragment's `period` value or `schedule` sub-shape. Single brainstorm entry covers full taxonomy resolution.

**Off-cycle vs non-day:**
- Off-cycle = rule says no occurrence (this story).
- Non-day = Interruption Event / EXDATE scope says skip (story 15).
- Same render state from one angle; semantically distinct. `dayState` (S7+) discriminates.

**S6.5 work:**
- Extend `pd-recurrence` JSON Schema validation for 3 new shapes.
- Implement parser in `effectiveOccurrences` (S6.5).
- Monthly-nth render math may defer to S7 (calendar surface S7+).

**Open Qs (lean-resolved):**
1. Monthly-nth math: parser S6.5, render S7. Lean accepted.
2. Every-N anchor: explicit `anchor` field; defaults to `pd-start_date` else `created_at`. Lean accepted.
3. Editor UI: schema supports all S6.5; UI ships weekday-subset (already exists), every-N + monthly-nth S7+. Lean accepted.

**Status:** **NONE.** Low-risk grammar extension; absorbed by fragment-array reframe.

---

## Editing one instance vs the whole series

A user wants the standard calendar pattern: when editing a recurring item, choose whether the change applies to just this one, this and future, or all. "Move next Friday's meeting to Saturday" → this only. "Time changed permanently from now on" → this and future. "Rename" → all.

### Child stories

- **Edit this instance only.** Single-occurrence override; rule untouched.
- **Edit this and future.** Splits the series; past instances keep old rule.
- **Edit all.** Rewrites the rule.
- **Skip / delete a single instance.** Cancel "next Tue" without breaking the series.

### Paths

#### Path: Move a single occurrence
**Path Goal:** Move next Fri 4pm meeting to Sat 10am, others unaffected.

Item Detail → upcoming → tap Fri 4pm → Edit → new time + date → Save → "Apply to: this only" → next Fri shows new time/date; remaining instances unchanged.

---

#### Path: Edit this and future
**Path Goal:** Change the recurring time from now on.

Item Detail → upcoming → tap next instance → Edit → new time → Save → "Apply to: this and future" → from this instance onward uses new time; past instances preserved.

---

#### Path: Edit the whole series
**Path Goal:** Rename or change every instance.

Item Detail → ⋯ → Edit item → change name / recurrence → Save → "Apply to: all" → all past + future entries reflect change.

---

#### Path: Skip a single instance
**Path Goal:** Cancel next Tue without breaking the series.

Item Detail → upcoming → tap Tue → "Skip this one" → confirm → instance hidden / marked skipped; rule continues.

---

**Gaps surfaced:**
1. Per-instance override storage — RFC 5545 RECURRENCE-ID equivalent; no future-instance override model today.
2. Series-split semantics for "this and future" — duplicate item w/ end-date on old rule? One item w/ versioned config?
3. Skip / cancel for a single instance — distinct from a missed log; the slot doesn't exist.
4. Apply-to picker UI — three-button confirmation common to calendar apps.
5. Overlap w/ "Customizing per-day times" — slot-level edits there share the single-instance-override primitive.

---

## Date-bounded course

A user wants a finite course with an end date that adjusts when doses are missed. Antibiotic, physical-therapy stretches, post-op exercise plan. Logging happens against the course; missing a day shifts the end date forward.

### Child stories

- **Set the course duration.** Start + end (or duration) at creation.
- **Log a dose / session.** Standard arm + tap.
- **Missed dose extends the course.** End date pushes out automatically.
- **Course completes when satisfied.** Auto-archive on last log.

### Paths

#### Path: Start a course
**Path Goal:** Add "Amoxicillin" — twice daily for 10 days.

"+" FAB → name → behaviors: Routine + Date-bounded → schedule: 2x/day → duration: 10 days → Save → row shows "Day 1 of 10."

---

#### Path: Log a dose
**Path Goal:** Record this morning's dose.

Dashboard → arm row → tap right half → log → row updates "Day 3 — 5/20 doses taken."

---

#### Path: Missed dose pushes end date
**Path Goal:** Skip a dose, end date shifts.

Day passes without log → next morning row reads "Behind by 2 doses — course extends to Day 11." *(Extension rule: TBD — strict 1:1 vs. user-confirmed.)*

---

#### Path: Course completes
**Path Goal:** Auto-archive when the last dose is logged.

Final dose logged → row marks Done → moves to archived; preserved in history.

---

**Gaps surfaced:**
1. Date-bounded behavior — `behaviors[]` no current entry.
2. Auto-extension rule — strict 1-for-1 vs. user-confirmed vs. fixed end.
3. Auto-archive on completion — items don't auto-archive today.
4. Course-level vs. lifetime — repeated courses should aggregate (see Antibiotic two-layer).

---

## Count-bounded goal

A user wants to track progress toward a target count with no time constraint. "Ask out 10 girls." "Submit 25 job applications." "Catch 50 species." Done when the count's hit, regardless of when.

### Child stories

- **Set the target.** Numeric target at creation.
- **Log toward the count.** Each log increments.
- **See progress.** "7 / 10."
- **Completes at target.** Auto-archive when count = target.

### Paths

#### Path: Start a count goal
**Path Goal:** Add "Ask out 10 girls" with target 10.

"+" FAB → name → behaviors: Loggable + Count-bounded → target: 10 → Save → row "0 / 10."

---

#### Path: Log toward the count
**Path Goal:** Increment progress.

Dashboard → arm row → tap right half → log → row "1 / 10."

---

#### Path: Hit the target
**Path Goal:** Complete and archive.

Tenth log written → row marks Done → moves to archived.

---

**Gaps surfaced:**
1. Count-bounded behavior — no current entry in `behaviors[]`.
2. Numeric target field — separate from goals (M1-S7) which are per-period.
3. Open-ended timeframe vs. period-based — current goal model assumes a window.

---

## Time-and-count goal (either-bounded)

A user wants a target combined with a deadline; whichever fires first ends it. "Read 12 books this year." "Run 500 miles before December." Done at count or deadline, whichever comes first.

### Child stories

- **Set both a target and a deadline.** Count + end date.
- **See dual progress.** Count + time-remaining.
- **Resolves on whichever fires first.** Hit count → Met. Hit deadline → resolved (Met or Missed).

### Paths

#### Path: Start a year-long target
**Path Goal:** Add "Read 12 books this year" — target 12, end Dec 31.

"+" FAB → name → behaviors: Loggable + Date-bounded + Count-bounded → target: 12 → end: Dec 31 → Save → row "0 / 12 — 365 days left."

---

#### Path: Log progress
**Path Goal:** Tick a book read.

Dashboard → arm row → tap right half → log → row "3 / 12 — 280 days left."

---

#### Path: Hit the count early
**Path Goal:** Reach 12 in October — auto-complete.

Twelfth log written → row marks Done — Met → archived.

---

#### Path: Deadline passes under target
**Path Goal:** Dec 31 arrives at 9 books — resolves as Missed.

Date crosses end → row marks Done — Missed (9/12) → archived; preserved for review.

---

**Gaps surfaced:**
1. Combined behavior composition — Loggable + Date-bounded + Count-bounded must compose.
2. Resolution semantics — "Met early" vs. "Missed at deadline" distinction in archived state.
3. Dual-progress display — count meter + time-remaining co-rendered on row.

---

## Tracking repeated courses with a lifetime aggregate

A parent wants two layers around recurring medical events: a finite course (this round of antibiotics — start date, end date, dose log) and a lifetime tracker (every ear infection ever — count of courses, cumulative exposure). New courses are children of the lifetime tracker, so the parent can answer both "are we on track with this round?" and "how many ear infections has she had this year?"

### Child stories

- **Create a lifetime tracker.** Long-lived parent item.
- **Start a new course as a child.** Date-bounded course nested under the parent.
- **See lifetime aggregates.** Parent shows "5 courses this year, 12 total" derived from children.
- **Drill from parent to course.** Tap a past course → open its detail.

### Paths

#### Path: Set up the lifetime tracker
**Path Goal:** Create the parent that will collect every future ear infection.

"+" FAB → name "Ear infections" → behaviors: List + tracker → Save → row appears, empty.

---

#### Path: Add a new course
**Path Goal:** Start this round as a child of the lifetime tracker.

Open "Ear infections" → "Add course" → name "Round 3 — Mar 2026" → Date-bounded course (10 days, twice daily) → Save → course appears as child row.

---

#### Path: Log doses against the active course
**Path Goal:** Tap the course tile, log a dose like any item.

Dashboard or list → arm "Round 3" → tap right half → log written; course day-count advances.

---

#### Path: View lifetime aggregates
**Path Goal:** See "5 courses this year, 12 total."

Open "Ear infections" → header shows aggregate (courses YTD + lifetime, total days on antibiotics, last course end date). *(Aggregate UI: TBD.)*

---

#### Path: Drill into a past course
**Path Goal:** Review a specific past round's dose log.

"Ear infections" → tap completed-course row → course's Item Detail opens with full dose history.

---

**Gaps surfaced:**
1. Parent-aggregates-from-children query — derived counts/sums from children; `item_memberships` is membership-only.
2. Lifecycle of completed-but-historical children — parent still surfaces them, read-only.
3. Cross-course pattern detection (frequency, gaps between courses) — M2+.
4. Schema vs. convention — is "lifetime tracker" a new behavior, or a List with a derived header? *(Likely the latter.)*

---

## Organizing a project

A user wants to capture a project they're working on — paint the kitchen, ship a feature, plan a trip — as a single thing with a list of tasks under it, an optional target end date, and a clear sense of how far along it is. The project itself is the unit; the tasks are children that drive completion.

### Child stories

- **Create the project.** Name + optional deadline.
- **Add tasks.** Children of the project, completable.
- **See progress.** Parent shows X/Y done, percent, soft-due hint.
- **Visualize on a Gantt chart.** See task durations and overlap on a timeline.
- **Auto-complete the project.** All children done → project marks Done.
- **Tag for grouping.** Tag projects ("Kitchen reno", "Q2") to slice across.

### Paths

#### Path: Start a project
**Path Goal:** Capture "Paint the kitchen" with a 2-week window.

"+" FAB → name "Paint the kitchen" → behaviors: List + Date-bounded → end: +2 weeks → optional Tag → Save → project row appears, empty list.

---

#### Path: Add tasks to the project
**Path Goal:** Break the project into small completable steps.

Open project → "Add task" → "Buy paint" → Save → repeat for "Tape edges", "Prime walls", "First coat", etc.

---

#### Path: Complete tasks, watch progress
**Path Goal:** Tick tasks off and see the project move toward done.

Project list → arm task → tap right half → task marks Done → project header updates "3/7 done — 11 days left."

---

#### Path: View the project as a Gantt
**Path Goal:** See task timing and overlap on a timeline.

Project → ⋯ → Gantt view → tasks render as bars across the project's window: dated tasks as positioned bars, undated tasks listed below the chart, completed tasks shaded → tap a bar → task detail. *(Per-task start/end + dependencies: TBD.)*

---

#### Path: Project auto-completes
**Path Goal:** Last task ticks → whole project resolves.

Final task done → project marks Done — Met → archived; tasks preserved as children.

---

#### Path: Reuse the shape for a sprint
**Path Goal:** Apply the project pattern to a 2-week dev sprint or weekend chores list.

Same flow as Paint Kitchen — name "M1-S7", deadline 2 weeks, child tasks, tag "Sprint." (Friday-logoff story covers a related ad-hoc weekend variant.)

---

**Gaps surfaced:**
1. Auto-completion derivation — parent's done-state derives from children; current List doesn't auto-complete.
2. Soft-due-hint propagation — list deadline shown alongside child tasks without forcing each child to inherit a deadline.
3. **Potential "project module" brainstorm** — bundle List + Date-bounded + completable-children + progress-header (and Gantt view) into a single capture flow ("New project") that pre-wires the right behaviors. Queue for `/pm-brainstorm-explore`.
4. Per-task start/end + dependencies — Gantt requires task-level duration and ordering relations; tasks today are completables w/ no timing.
5. Gantt rendering surface — new view, not in M1.
6. Cross-project rollup — "all my projects" view, completion rate over time. Out of scope for M1.

---

## Installing a tracker module

A user wants single-purpose-tracker UX inside TilesApp without it being a separate app. Same shape across domains: migraines, bird sightings, periods, moods, sleep. Each module is a bundle that pre-wires a tracker item with the right per-log metadata fields, a saved view tuned to the domain, and a custom render. The user picks a module and the surfaces appear ready-made.

### Child stories

- **Pick a module from a catalog.** Migraine, Bird, Period, Mood, Sleep, etc.
- **Module spawns its tracker item.** Behaviors + tags + per-log fields auto-configured.
- **Log captures domain metadata.** Severity / species / cycle phase / mood scale / sleep hours at log time, not just count.
- **Module view is custom.** Timeline, correlation heatmap, or domain-shaped chart instead of a generic count graph.
- **User-creatable modules.** Power users define their own (per-log fields + view) and share them. *(M2+.)*

### Paths

#### Path: Install a module
**Path Goal:** Add a Migraine tracker without configuring fields by hand.

Drawer → Modules → catalog → tap "Migraine" → preview (fields: severity 1-10, suspected triggers, rescue med; view: timeline + heatmap) → Install → tracker item appears on dashboard.

---

#### Path: Log with module-specific fields
**Path Goal:** Capture severity and triggers when logging.

Dashboard → arm Migraine → tap right half → log form expands inline (severity slider, trigger tags, optional note) → Save → log written with metadata.

---

#### Path: Open the module view
**Path Goal:** See the domain-tuned view instead of a generic count.

Tap module item → custom render: timeline of episodes color-coded by severity, trigger frequency strip, rescue-med overlay.

---

#### Path: Apply the same shape to a different domain
**Path Goal:** Install Bird and get the same module-mechanic with different fields.

Modules → "Bird sightings" → fields: species, location, count → view: life-list + species frequency. Same flow, different content.

---

#### Path: Create your own module
**Path Goal:** Define a new module shape for a personal domain.

Modules → "Create" → name → add fields (text / number / scale / tag) → pick view template → Save → custom module available alongside built-ins. *(M2+.)*

---

**Gaps surfaced:**
1. Per-log metadata primitive — `action_logs` has a `note` column but no structured per-domain fields. New schema or JSON field.
2. Module catalog + install flow — no concept today.
3. Custom render surface — domain-shaped views layered over generic item detail.
4. Module = behavior or convention? — behavior bundle, tag-with-config, or a separate `modules` table that wires items.
5. User-defined modules + sharing — open-ended; M2+.
6. Overlap with "Migraine tracking and reporting" story — that story surfaced gaps; this story names the abstraction over those gaps.

---

## Capturing details when I log

When a user logs an event, often they want to capture more than just "it happened." A migraine has a strength. A workout has a duration. A meal has a portion size. A purchase has a quantity. The user wants to attach these details to the single log entry — not to the item, the log. And they want to define what details an item should ask for, so the next time they log a migraine the strength field is already there.

### Child stories

- **Capture detail at log time.** Strength 7, dose 200mg, mood 3 — recorded on the log entry.
- **Define the fields once per item.** Pick what an item collects so future logs prompt for them.
- **Reuse values later.** Per-log fields show up in history, charts, exports.

### Paths

#### Path: Log with a custom field
**Path Goal:** Record migraine strength alongside the log.

Arm Migraine → tap right half → log form expands → enter strength: 7 → Save.

---

#### Path: Define what fields an item collects
**Path Goal:** Add a "strength" field to the Migraine item so future logs ask for it.

Item Detail → ⋯ → "Add custom tracking fields" → field name: strength → type: 1-10 scale → Save → next log of this item shows the field on the form.

---

#### Path: Review past logs with detail
**Path Goal:** See strength values across past migraines.

Item Detail → history → list shows each log with its captured fields → optional chart of strength over time.

---

**Gaps surfaced:**
1. Per-log structured fields — `action_logs.note` is unstructured text; need typed fields (number / scale / tag / text).
2. Field-definition storage — per-item field schema. New table or `behavior_config` JSON.
3. Log-form rendering — arm+tap is single-step today; structured fields require an expanded form.
4. Charting / history surface respecting custom fields — generic count chart insufficient.
5. Foundation for tracker modules ("Installing a tracker module") — modules sit on top of this primitive.

---

## Follow-up data on a logged event

A user wants to capture post-event measurements after the initial log — e.g., did the medication relieve the migraine four hours later, how was sleep that night. The follow-up attaches to the original event, not a new one.

### Child stories

- **Auto-prompted follow-up.** App schedules a push notification at a configured offset (e.g., 4h after a `pd-severity` log) asking for the follow-up field.
- **Manual late-entry.** User opens a past event and adds a field without a prompt.
- **In-notification quick entry.** *(Android expand vs iOS interactive: TBD per dec-0018.)*

### Paths

#### Path: Auto-prompted follow-up via push
**Path Goal:** Answer a follow-up question pushed N hours after the original log.

Initial log lands → app schedules notification at `event.actioned_at + pd-follow_up_offset` *(cardinality: TBD per dec-0018.)* → notification fires → user taps → app opens occurrence-detail form pre-filled with the prompted field → user enters value → Save → row added with same `occurrence_id`, later `actioned_at`.

---

#### Path: Manual late-entry from event history
**Path Goal:** Add a missed measurement to a past event without a prompt.

Open Item Detail → tap History → tap past event → "Add field" → pick property → enter value → Save → row added with same `occurrence_id`, later `actioned_at`.

---

#### Path: In-notification quick entry *(M1-S8 capability TBD)*
**Path Goal:** Answer the follow-up without opening the app.

Notification fires → user expands notification *(Android expand vs iOS interactive: TBD per dec-0018.)* → enters value inline → Submit → app records the row in background → notification clears.

Gaps:
1. `pd-follow_up_offset` cardinality — per property_def vs per item override. (dec-0018 leaves open.)
2. In-notification quick-entry mechanism — Android expanded vs iOS interactive vs both with capability detection. (dec-0018 leaves open.)
3. Follow-up discovery when notification dismissed without action — how does user find the unanswered prompt? (Inbox surface TBD, M1-S8.)
4. Multi-follow-up per event — relief at 4h + sleep impact at 24h. Single offset per property_def vs sequence of offsets. (TBD.)

---

## Child stats tracking

A parent wants to log child-specific metrics — weight, height, sleep hours, fever temp — under one container per kid. Each metric is a number, not a count. Logging needs to feel natural mid-chaos: arm row, type a number, done.

### Child stories

- **Set up a per-kid container.** "ChildA Tracking" list holding their metrics.
- **Add a number-tracker metric.** Weight / height / sleep — pre-wired single-number entry.
- **Log a number quickly.** Arm row → number pad → Save, no extra form chrome.
- **See history-by-value.** Trend chart per metric (weight over time, etc.).
- **Multiple kids.** Repeat the container shape per child.

### Paths

#### Path: Set up a kid's tracking container
**Path Goal:** Create one list per child that will hold their metrics.

"+" FAB → name "ChildA Tracking" → select List behavior → Save → empty list row appears.

---

#### Path: Add a number-tracker metric
**Path Goal:** Add "Weight" as a single-number tracker under the kid's container.

Open "ChildA Tracking" → "Add item" → name "Weight" → select Tracker preset → choose single-number field (unit: lb) → Save → metric appears as child row. *(Single-number-tracker preset: TBD — backlog.)*

---

#### Path: Log a number mid-chaos
**Path Goal:** Record today's weight without a multi-step form.

Open container → arm "Weight" → number pad appears → type "42" → Save → row updates "42 lb — today" → trend chart refreshes.

---

#### Path: Review trend over time
**Path Goal:** See weight trajectory across all past logs.

Tap "Weight" → Item Detail → history shows numeric chart (date × value); list of past entries below.

---

**Gaps surfaced:**
1. Single-number tracker preset — pre-wires `loggable + per-log fields (type: number)` w/ unit field. Not in catalog. (Backlog.)
2. Number-pad capture surface — `action_logs.quantity`-style or per-log structured number field via Cluster D.
3. History-by-value chart for numeric fields — generic count chart insufficient.
4. Unit field — lb vs kg, in vs cm. Per-tracker config, displayed on row.
5. Per-kid "container" pattern — list works, but "ChildA Tracking" implies child-as-entity. People primitive (M2, story 11) would supersede plain-list grouping.

---

## Setting and tracking goals *(planned — M1-S7)*

A user wants to set a target for how often something should happen ("water 8x/day") and see whether they're meeting it. Goals support multiple periods (daily / weekly / custom) and date-bounded overrides that auto-deactivate when the window passes.

### Child stories

- **Default goal per item.** Standing target the user expects to hit on most periods.
- **Date-bounded override.** Temporary higher/lower target for a known window. Auto-falls-off.
- **Glance at progress.** Dashboard hint of current period's progress without drilling in.

### Paths

#### Path: Add a daily goal
**Path Goal:** Set a daily target on an item so progress shows up.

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
