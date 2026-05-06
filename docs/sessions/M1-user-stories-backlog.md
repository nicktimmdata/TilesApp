# M1 User Stories — Backlog (queued for `user-stories.md`)

Story candidates surfaced during M1 deep-dive on item types + competitive research walkthrough. Active queue empty as of 2026-05-06; remaining content is parked stories + parked open questions.

---

## Open questions to drive future stories

- *[parked 2026-05-06]* What does pause/resume look like? (Setting? Time-bounded behavior? Tag?)
- *[parked 2026-05-06]* What does backfill do to "last logged" / current-period progress display?

---

## Parked — circle back

Stories the user explicitly deferred during a `/user-stories` walk. Skip on the next pass; revisit when conditions are better understood.

### Calendar clutter
A user wants recurring events on the calendar to feel useful, not noisy. TilesApp may diverge from iCal-style infinite-recurrence rendering.

**Paths:**
- Hide unfilled future slots past N days
- Collapse repeats ("Drink water — 8 today" instead of 8 calendar entries)
- Filter view to "this week's instances" vs "all recurrences"
- Calendar visibility toggle (already in deepdive)

**Why parked:** parking 2026-05-05; rendering decisions tied to surfaces not yet built.

---

### Have-to / want-to / neutral framing
A user wants the same primitive (`loggable` + goal) to feel like a chore, a habit, or a neutral tracker depending on motivation. Affects copy, chrome, notification voice, default chrome.

**Paths:**
- Set motivation at creation (chore / habit / tracker)
- Surface tunes accordingly (chore = assignee badge, habit = streak, tracker = count + history)
- Same item, change framing later → no schema migration

**Why parked:** parking 2026-05-05; cosmetic-but-deep — affects copy, chrome, notification voice. Revisit when chrome/notification systems are concrete enough to design against.

---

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

**Why parked:** parking 2026-05-05; research-target meta-story, not user narrative. Revisit when shaping a competitive-positioning pass; individual targets (Smart Lists, auto-aisle, templates) better captured as their own focused stories.

---

### Custom recurrence intervals (rule expressiveness)
A user wants recurrence rules richer than fixed weekday lists — every-N-day cycles, weekday subsets, and monthly-by-weekday-position ("first Monday") — without per-instance overrides.

**Variants:**
- **Every-N-days.** "Vitamin D every 3 days" — drifts off the weekday grid.
- **Weekday subset.** "Gym Mon/Wed/Fri only."
- **Monthly-by-weekday-position.** "Pay rent first Monday of every month."

**Why parked:** parking 2026-05-05; expressiveness gap, not a structural one — covered later when the recurrence editor is in scope. Per-instance time slots split off into "Customizing per-day times on a recurring item" (in `user-stories.md`).

---

## Pointer

Updated as competitive research walkthrough surfaces stories. When user-stories skill runs, walk top-to-bottom and write narratives + paths into `docs/user-stories.md`, deleting from this queue as each is migrated.
