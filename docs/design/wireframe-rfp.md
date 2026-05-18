# TilesApp — Wireframe RFP

*Brief for external UI/UX designers bidding on the wireframe pass.*

---

## 1. What we're asking for

Low-to-mid fidelity **wireframes** for an Android-first mobile app. We want a designer's organizational pass: how the screens lay out, how the modules group, how a user flows from one surface to the next, and how the core actions feel on a phone in one hand.

**In scope:**
- Wireframes for the surfaces listed in §6.
- Annotated flow diagrams between surfaces (tap-paths, gesture-paths, notification-paths).
- A point of view on the **Simple vs. Advanced** mode split (§9).
- Card / row anatomy explorations — how a single item renders across contexts.

**Out of scope:**
- High-fidelity visual design, color palettes, illustration, motion specs (later phase).
- Implementation, prototyping in code, native builds.
- Branding, naming, copywriting beyond placeholder labels.

We will provide: full user-story set (32 narratives), interaction-model decision docs, existing design tokens, prior layout direction (dense rows, drawer + module-led nav).

**A note on what's "locked."** This brief calls several things out as current direction — dense rows, two-tap gestures, drawer-led nav, NFC support, the eight item types in §5. Treat these as **internal first-pass conclusions, not constraints**. We arrived at them while building, but the wireframe pass is exactly where we'd like a designer's outside eye to push back if something seems off. If you have a strong reason to redirect one, say so in the deck — we'd rather hear "your dense-row instinct misses the mark for a multi-modal app like this, here's why" than receive a brief-compliant pass that papered over a real concern. Conversely, things we won't entertain redesigning (platform, the consolidation thesis, the data-derived-from-events model) are called out separately in §11.

**90% rule.** Optimize the deck for **what 90% of users will touch at least once**: creating items, logging them, browsing the dashboard, organizing into lists, applying labels, setting reminders and basic recurring schedules, viewing item history. Niche surfaces (NFC tag binding, kiosk mode, multi-slot recurrences, custom module layouts) matter for the long tail and should be acknowledged — but should not eat bid budget away from the 90% surfaces.

---

## 2. The product in one paragraph

TilesApp is an **all-in-one personal productivity app** — to-dos, reminders, calendar events, lists, habits, routines, trackers, chores, and projects, all living in one shared system instead of scattered across a dozen single-purpose apps. The defining idea: **every item is the same kind of thing under the hood, and every item can talk to every other item.** A medication is an item. A grocery list is an item. A migraine log is an item. The grocery list can hold the medication. The medication can carry tags shared with the migraine log. The same labels, schedules, history, NFC stickers, widgets, and notifications work across every type. One of the more powerful affordances in the app — **tap-to-log**, customizable per item's intent (one-shot completion, count-up, structured field capture) — is a marquee capability, not a thesis. The thesis is *consolidation with flexibility*: it may not be the best-in-class migraine tracker on the market, but it is the only migraine tracker that also ships with your chores list, your kid's stat tracker, your appliance-service reminders, your daily routines, and your weekend project board — and lets all of them share structure, surface together, and live under one roof.

---

## 3. North Stars (design must honor these)

| # | Principle | What it means for wireframes |
|---|---|---|
| **User mental model wins** | What the user sees matches how they think. No code-side jargon ("behaviors", "DAO") in UI. | Labels like "Tags," "Priority," "Routine" — not "label_type" or "recurring_habit_behavior." |
| **Speed and ease of data entry** | Capture surfaces are optimized ruthlessly. The "soccer mom with five kids mid-chaos" test: would she actually use this in a noisy moment, or is it one tap too many? | Tap-to-log must be reachable from any context in ≤2 taps. Create-item flow defaults to "set everything now" rather than "edit later." |
| **Reusable, modular** | One general system over many specific ones. Lists, habits, trackers, reminders all share the same row anatomy, the same label system, the same scheduling model, the same history. This shared infrastructure is what lets items nest under items and surface together. | Don't design eight unrelated card types. Design one card with named state/decoration variants that holds every item type and lets them coexist in the same list. |
| **Earn complexity** | Default is "don't add it." Every new screen, mode, or affordance must be forced by real need. | Wireframe the M1 surfaces deeply; flag M2 ideas separately (§13). Don't pad the deck. |

---

## 4. The user we're designing for

A busy adult managing many recurring things at once — medications, household routines, hobby tracking, kid-related stats, projects with deadlines. Likely scenarios:

- One-handed on a phone, often mid-multitask.
- Sometimes at a wall-mounted tablet (M2+).
- Sometimes scanning an NFC sticker stuck to a physical object (the pill bottle, the air filter, the fridge).
- Wide range of technical sophistication — must feel obvious to a casual user but allow power-user depth when wanted.

---

## 5. The eight things a user can create

The "+ New" picker has eight entries. Each maps to a different combination of underlying behaviors, but to the user they're distinct, named things:

| Type | What it is | Example |
|---|---|---|
| **Note** | A piece of text. No timer, no schedule. | "Kid's shoe size: 11." |
| **To-Do** | A one-shot task. Tap = done. | "Renew passport." |
| **Calendar Event** | A single scheduled moment with an alert. | "Dentist Thu 3pm." |
| **List** | A container that groups other items (lists can hold lists). | "Medications." |
| **Reminder** | A note + an alert at a chosen time. | "8pm — call mom." |
| **Routine** | A recurring schedule with completion. | "Take pill 3×/day." |
| **Tracker** | Capture data over time, no goal pressure. | "Log every bird I see." |
| **Habit** | Capture data with goal/streak intent. | "Drink 8 glasses water/day." |

A single item can appear in multiple lists. It is *one* item, not copies. Tapping it from any context fires the same event on the same row. Lists are **lenses**, not folders.

---

## 6. Surface inventory (the screens to wireframe)

Group into a coherent navigation model. Drawer + module-led is the current direction (see §1 lock-language note) — propose alternatives if you see a better fit. The three tiers below are budget guidance, not rigid scope.

**Tier 1 — 90% surfaces (deepest pass).** These are the screens nearly every user will see on day one.

1. **Dashboard** — the user's home. Mixed feed of due/overdue items, quick-access lists, recently-tapped.
2. **List Detail** — viewing a single list (which is itself an item).
3. **Item Detail** — full screen for one item: history, stats, goals, schedule, labels, settings.
4. **Create Flow** — the "+ New" picker → type-specific creation form.
5. **Quick-Details Sheet** — invoked by long-press on a row. Compact summary without leaving context.
6. **Capture Form** — the inline form expansion when a tap requires structured data (severity, dose, quantity, notes).
7. **Schedule Editor** — set/edit a recurrence (daily, weekly, basic patterns).
8. **Labels Admin** — manage Tags, Priority, Status.
9. **Settings** — global preferences, data export.
10. **Notification** — Android notification anatomy: what the user sees when a reminder fires.

**Tier 2 — power-user / long-tail surfaces (lighter pass — propose treatment, don't over-invest).** Useful and worth showing, but a minority of users will touch them.

- **Goal Editor** — set/edit a goal (period, target, direction, date window). Most users will set a reminder before they set a goal.
- **Advanced Schedule Editor** — multi-slot per day, every-N-days, monthly-nth-weekday. Day-one users use simple daily/weekly; advanced patterns reveal later.
- **"Apply to" Confirmation** — when editing a recurring item: *this instance / this and future / all*.
- **Filter / Saved Views** — build and save a smart-list query.
- **Widget** — Android home-screen tile for fast-tap targets.
- **NFC Tag Register / Scan Result** — bind a scanned tag to an item; handle bound and unbound scans. (NFC is a differentiator for the small subset of users who'll stick tags on physical objects — not a critical design element for the rest.)

**Tier 3 — flag-and-stub.** Acknowledge with a placeholder; don't wireframe in depth unless a strong opinion emerges.

- **Backfill** — log an action with a past timestamp.
- **Upcoming Instances** — scrollable list of next-N occurrences for a recurring item.
- **History Strip** — per-day cell view of an item's recent activity.

---

## 7. Interaction model (current direction)

This is our first-pass gesture model — it works, but a designer pushing back here is welcome. Wireframes should default to honoring it; if you propose changes, flag them explicitly.

- **Tap (left half of a row)** → drill into Item Detail.
- **Tap (right half of a row)** → arm-to-log. A second tap commits the log and triggers a success pulse. (Two-tap-to-act prevents accidental logs.)
- **Long-press on a row** → Quick-Details sheet.
- **NFC scan on a bound tag** → log immediately + show confirmation. *(Power-user; see §6 Tier 2.)*
- **NFC scan on an unbound tag** → offer to bind to an item. *(Power-user.)*

The core invariant — which we *would* defend — is that every log source (in-app tap, NFC, widget, future voice) ends at the same write path and produces an identical success state. Wireframes should reinforce that consistency.

---

## 8. Card / row anatomy

The most important component in the app. Likely renders 20–100 instances per screen. Design it once, deeply.

**Anatomy must support:**

- Item name + (optional) parent-list context.
- Up to ~3 label chips (Tag, Priority, Status — distinct visual treatment per type).
- A state badge or color (see states below).
- A progress indicator when relevant: "3 / 8 today," "Day 3 of 20," "Last done 4h ago."
- A right-half tap target that visibly arms.

**Row states to design:**

- `idle` — default.
- `due-soon` / `overdue` — schedule-driven.
- `armed` — first tap landed, awaiting confirm.
- `success-pulse` — momentary feedback after log commits.
- `completed` (for one-shot To-Dos) / `archived`.
- `paused` — dimmed + "Resumes Sat" badge.
- `met` / `missed` — terminal states for bounded items (count goal reached, course ended).
- `skipped` — slot-level (user skipped today's dose).

The same item rendered in two different lists may need to show different fields (compact in one, full in another). The card system must support this without becoming eight unrelated cards.

---

## 9. Simple vs. Advanced modes

A core design challenge: the app must feel **obvious** to a first-time user creating a Reminder, while also exposing depth (multi-slot schedules, conditional goals, per-log fields, lifetime aggregates) for power users.

We do **not** want a separate "Advanced" screen behind a toggle. We want **progressive disclosure** — the default Create flow for a Reminder asks two questions; the default Create flow for a Routine asks four; the Routine editor reveals slot-per-day customization only when the user reaches for it.

**Wireframes should show:**

- The minimum-viable path through each Create flow.
- Where and how advanced controls reveal (overflow menu, "more options" expand, contextual hints).
- How the Item Detail screen scales from "Note with two fields" to "Tracker with goals, schedule, labels, per-log fields, history strip" without feeling like two different apps.

---

## 10. Compelling user stories (themes to optimize for)

Of the 32 user stories provided, these seven carry the most weight in the wireframe pass. Read them all, but treat these as the load-bearing ones. Together they exercise the breadth of the app — and the breadth itself is the pitch.

| Story | Theme | What the wireframe must answer |
|---|---|---|
| **US-024: Organizing a project** | Items as children of items; mixed types under one parent. | How does a project containing a checklist, a tracker, a deadline, and a notes item read at a glance? How does the parent row summarize what's inside? |
| **US-007: Working with lists** | Lists as lenses, not folders. Same item in many places. | How does a row reinforce "this is the same thing as in the other list" without implying duplication? |
| **US-008: Labeling items** | Tags, Priority, and Status all running through one shared label system. | How do the three label types render with distinct hierarchy on a dense row without becoming visual noise? |
| **US-012: Basic meal planning** | A specialized use case (weekly meal grid) composed from the same primitives the rest of the app uses. | How does a custom-layout module live alongside ordinary list/dashboard screens without feeling like a different app? |
| **US-003: The daily logging loop** | Fast capture in dense lists — tap-to-log as the marquee affordance. | How does an arm → confirm → success flow feel when you're tapping through 8 items on a busy morning? |
| **US-026: Capturing details when I log** | Tap-to-log customized by intent — bare tap for a routine, expanded form for a tracker. | How does an inline capture form expand from a tap on a tracker item, without slowing the bare-tap path for a routine item? |
| **US-029: Setting and tracking goals** | Progress and overrides surfaced cleanly across many item types. | How is "3 / 8 today" surfaced on a row, vs. on Item Detail, vs. when a date-bounded override is active? |

**Cross-cutting themes worth pulling forward:**

- **Everything talks to everything.** Items nest under items. Labels cross item types. A list of "this week's focus" can hold a habit, a to-do, a tracker, and a calendar event side by side. The card and row systems must make this feel native, not awkward.
- **Lens-not-copy.** The same item in three lists is one row in the database. Wireframes must reinforce this — never imply duplication.
- **One affordance, many intents.** Tap-to-log is the same gesture everywhere, but what it captures depends on the item: a routine logs a timestamp; a tracker logs fields; a to-do marks done; a count-up item increments. Design it so the user reads the right behavior from the row, not from a help screen.
- **Capture stays cheap.** The consolidation pitch falls apart if capture in a tracker is slower than the standalone tracker app the user came from. Capture surfaces must be ruthlessly fast even when they're rich.
- **State derives from history.** No "edit last-actioned" field. To correct a mistake, you delete or backfill a log entry. Wireframes should make this model legible.
- **Soft modes via progressive reveal.** Don't gate features behind a power-user toggle; let the surface grow as the user's data does (see §9).

---

## 11. Constraints

**Platform.** Android phone, Phase 1. Native dev-client app. No web, no iOS, no smartwatch, no auth. Wireframe a tablet/kiosk variant only if explicitly proposed (see §13).

**Truly fixed** (the consolidation thesis depends on these — push back only with a major rethink):
- The eight-item-types model and the single-card-system constraint (§5, §8).
- State derives from immutable history (no "edit last-actioned" field).
- One write path for every log source.

**Current direction — open to a counter-proposal** (see §1 lock-language note):
- Two-tap-to-act + long-press-for-details interaction model.
- Dense-rows layout direction (vs. full-card-grids).
- Drawer + module-led primary navigation.
- Existing design tokens in `src/theme/tokens.ts` (visual refinement is a later phase; treat as starting palette).

**Explicitly open for the designer's call:** information hierarchy within a row, drawer contents and ordering, dashboard module composition, create-flow form patterns, capture-form interaction, navigation between Item Detail sub-views, empty/error/first-run treatments, where advanced controls reveal vs. hide.

**Non-goals:** social features, AI suggestions, theming, dark-mode spec, motion language, accessibility (AA targets come in a later phase — design with reasonable defaults but don't audit against WCAG yet).

---

## 12. Deliverables

1. **Wireframe set** (figma or equivalent) covering the core surfaces in §6.
2. **Flow diagrams** showing tap-paths and gesture-paths between surfaces — including: cold-start NFC scan path, two-tap log path, create-item path per type, edit-recurring-item path.
3. **Card/row anatomy sheet** with all state variants (§8) called out.
4. **Simple-vs-Advanced reveal logic** documented — which controls show by default, what gesture or affordance reveals more.
5. **Annotated notes** where decisions need PM input (open questions, branch points, areas where the user-story brief was ambiguous).

---

## 13. Ideas / to consider (do not prioritize unless time allows)

These surfaced from user-story analysis but are either M2-bound, single-use, or specialized. Flag them in your deck if you have a strong opinion; otherwise treat as future work.

- **Kiosk / wall-tablet mode** (US-011) — full-screen, no-chrome layout for a family chore display.
- **Module catalog** (US-025) — discover/install pre-configured tracker templates.
- **Custom module surfaces** — heatmaps (migraine frequency), timelines (life-list birds), Gantt (project tasks), weekly calendar grid (meal planning).
- **Multi-section scrollable layouts** (US-013 grocery mode) — stacked List + Meal Plan + Par List on one screen.
- **Number-pad capture surface** (US-028) — arm → numpad → save with no other chrome, for fast single-value logging.
- **Follow-up data on a logged event** (US-027) — return to a past log entry and add fields (e.g., a migraine started yesterday, you add severity today).
- **Lifetime aggregate header** (US-023) — for repeated-course items, show all-time totals on the parent.
- **Notification quick-actions** — log/snooze/dismiss without opening the app.

---

## 14. What we will provide

- All 32 user-story narratives (markdown).
- The eight-entry creation taxonomy with backend mapping (for reference, not constraint).
- Existing design tokens (`src/theme/tokens.ts`).
- The relevant interaction-model decision docs.
- Access to the PM for one or two scoping calls.

---

## 15. Evaluation criteria

Bids will be evaluated on:

1. **Grasp of the consolidation pitch.** Bidders who design a separate, siloed experience per item type — eight unrelated card systems, eight unrelated detail screens — have missed the point. The app's value is that a habit, a tracker, a chore, and a calendar event live next to each other and share infrastructure. Wireframes must make that legible.
2. **Card and list depth.** Cards and lists are the load-bearing components — they carry items of every type, in many contexts, with shared labels and nested children. Show us you spent time here.
3. **Quality of the Simple-vs-Advanced reveal strategy.** This is the hardest design problem in the app: a first-time user must not feel overwhelmed by an app that contains a dozen tools' worth of capability. We want a thoughtful POV on progressive disclosure.
4. **Capture stays cheap.** Bidders whose flows make logging slower than a standalone single-purpose app have undermined the consolidation pitch. Fast capture isn't the *thesis*, but it's a non-negotiable.
5. **Flow legibility.** Can a new engineer take a wireframe + flow diagram and build the screen without re-derived assumptions?
6. **Restraint.** Bids that pad the deck with M2 features will rank below bids that go deep on M1.

---

*Questions / clarifications: contact the PM.*
