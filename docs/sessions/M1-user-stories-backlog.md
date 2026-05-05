# M1 User Stories — Backlog (queued for `user-stories.md`)

Stories surfaced during M1 deep-dive on item types + competitive research walkthrough that haven't been written into `docs/user-stories.md` yet. When the user-stories skill is run, walk this list.

Each entry: short narrative + key paths to explore. Order is loose-by-theme.

---

## Recurrence — flexibility & lifecycle

### Complete-recurring-early — setting / behavior
A user wants to mark today's "drink water" done after a single tap, but **doesn't** want to mark tomorrow's brush-teeth-PM done at noon. Some recurring items are tap-anytime (logging-style); others are slot-bound (one slot per occurrence, can't pre-fill future). Likely a per-item or per-behavior setting.

**Paths:**
- Tap-anytime: brush teeth done early in evening — fine
- Slot-bound: can't tap tomorrow morning's brush at 10pm tonight
- "Backfill yesterday's missed brush" — separate path; see below

### Calendar clutter
A user wants recurring events on the calendar to feel useful, not noisy. TilesApp may diverge from iCal-style infinite-recurrence rendering.

**Paths:**
- Hide unfilled future slots past N days
- Collapse repeats ("Drink water — 8 today" instead of 8 calendar entries)
- Filter view to "this week's instances" vs "all recurrences"
- Calendar visibility toggle (already in deepdive)

### Temporary suspend / pause for accurate stats
A user wants to pause a habit during vacation without tanking their streak or completion rate. Or a user wants "eat clean weekdays, cheat day Sunday" baked in.

**Paths:**
- Vacation: pause "Take vitamins" Mon-Fri while traveling — resumes auto when window passes
- Pattern exception: "eat clean" recurring daily but Sunday is a planned cheat — Sunday miss doesn't count against streak
- Pause indefinitely, resume manually
- "Excused" vs "not-excused" miss distinction in stats

### Backfill past logs
A user forgot to log all week and wants to fill in retroactively. "I drank water 6 times Monday, 8 Tuesday, 4 Wednesday, didn't track Thu-Fri." Or "I had a migraine Tuesday — log it now."

**Paths:**
- Tap-and-hold a past day on the date strip → log against that day
- Multi-day backfill UI (week grid, fill counts per day)
- Backfill creates `action_log` rows with backdated `created_at` + flag `is_backfilled = true`?
- "Excused" miss vs "not-excused" miss — a miss can be marked excused after the fact (was sick, was on vacation), affecting streak/stats math

### Custom intervals + per-instance differences
A user wants every-3-days, weekday-only, "second Tuesday of the month," and per-instance time differences (Mon 8am, Fri 6pm, same item) without separate items.

**Paths:**
- Every N days/weeks/months
- Weekday subset
- Monthly-by-weekday-position ("first Monday")
- Per-instance time slots (Mon+Fri at different times of day, single item)

### Edit one instance vs whole series
A user wants to move next Friday's recurring meeting to Saturday without breaking the series. Standard calendar pattern; needs to feel native.

---

## Items as compositions (behavior conflicts)

### `loggable` + `completable` — three completion models
- **Date-bounded:** antibiotic, missed dose extends end date
- **Count-bounded:** "ask out 10 girls," hit count → done regardless of date
- **Either-bounded:** "read 12 books this year" — count + deadline

### Antibiotic two-layer
A parent wants to track ear infections in their kid: each course is a date-bounded `loggable` + `alertable`, but lifetime exposure aggregates as a "mini ear-infection tracker" item. Layer 1 children of layer 2.

**Paths:**
- Create new course → links to lifetime tracker
- Lifetime view: "5 courses this year, 12 total"
- Cross-course pattern detection (M2+)

### Project = list of todos / mini-sprint
A user wants to capture a project (paint kitchen, ship a feature, weekend chores) as a `list` of `completable` items. Optional list-level deadline propagates as soft due hint. Completion derives from children.

**Paths:**
- Create project list with deadline
- Add child todos
- List shows X/Y done
- All children done → list auto-completes
- Tag with sprint number for project tracking

### Have-to / want-to / neutral framing
A user wants the same primitive (`loggable` + goal) to feel like a chore, a habit, or a neutral tracker depending on motivation. Affects copy, chrome, notification voice, default chrome.

**Paths:**
- Set motivation at creation (chore / habit / tracker)
- Surface tunes accordingly (chore = assignee badge, habit = streak, tracker = count + history)
- Same item, change framing later → no schema migration

---

## Trackers as modules

### Migraine module / bird tracker / period tracker
A user wants single-purpose-tracker UX (Migraine Buddy, eBird, Clue) without leaving TilesApp. Bundle of saved view + per-log metadata schema + custom render layered over `loggable` + tags.

**Paths:**
- Create migraine module → spawns tracker item with severity 1-10 + suspected-trigger field + rescue-med relation
- Log migraine → severity + triggers captured at log time
- Module view: timeline + correlation heatmap
- Same shape for bird, period, mood, sleep

### Per-log metadata
A user wants to capture severity/dose/mood/notes at log time, not just count. User currently fakes severity in HabitNow by counting taps — gap confirmed.

---

## Capture & flexibility

### Apple Reminders dissection (research target)
**Why log:** user wants to outclass Apple Reminders. Need a story that walks through Reminders' best moves and asks "what could TilesApp do better?"

**What's good in Apple Reminders:**
- Smart Lists (saved filter as drawer entry — TilesApp's M1-S10 maps here)
- Tag system + Tag Browser (cross-list search)
- Subtasks (drag-onto to nest, travel with parent)
- Groceries list type with auto-aisle categorization
- Templates (save list as template)
- iOS 18 calendar+reminders unification
- "Remind when messaging X" / location triggers / time triggers
- Siri capture
- Section headers within lists

**Targets to match or beat:**
- Smart Lists → TilesApp's filters + saved views (already planned M1-S10)
- Subtasks → already supported via item_memberships
- Auto-categorization (aisle) → could apply to any tagged list (not just groceries)
- Templates → backlog; pair with project / module concepts
- Siri/voice capture → M2+; NS-8 (data entry speed) candidate

### Voice / NFC / share-sheet capture parity
A user wants every capture surface (manual create, NFC scan, Siri, share-sheet, widget tap) to funnel through the same write path so completeness of metadata (labels, behaviors) doesn't depend on which entry point was used. Already implied by NS-8.

---

## Open questions to drive future stories

- What does pause/resume look like? (Setting? Time-bounded behavior? Tag?)
- What does excused/not-excused miss look like in stats? (Per-log flag? Rule on streak math?)
- What does backfill do to "last logged" / current-period progress display?
- When you complete-recurring-early in slot-bound mode, where does the next slot land?
- Calendar clutter: rendering decision (collapse vs hide vs paginate) tied to which view?
- Tracker modules: backend marker or pure UI convention?

---

## Pointer

Updated as competitive research walkthrough surfaces stories. When user-stories skill runs, walk top-to-bottom and write narratives + paths into `docs/user-stories.md`, deleting from this queue as each is migrated.
