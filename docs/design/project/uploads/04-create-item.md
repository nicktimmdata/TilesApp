# Design Handoff Draft — Create-Item Flow (8-Entry Picker)

**Status:** Draft for commissioning Claude Design pass.
**Source convo:** `docs/sessions/conversation-claude-design-executions/running.md`
**Coverage:** Touches every item-creation path. Story 1 (onboarding), plus every story that mentions "+ New" / FAB / Add. Indirect to ~all 31 stories — everything starts here.
**Stability:** taxonomy LOCKED via `dec-0017` (8-entry picker + behavior catalog reshape). User-facing names locked.

---

## What we're commissioning

The **"+ New" creation flow** — the picker users hit when they tap the FAB / "Add" affordance, and the per-entry create form that opens once they pick. End-state target: user can pick from 8 user-named primitives, name the item, optionally configure key behaviors, and land on the new item's detail screen.

## User mental model

"+ New" → small picker w/ 8 entries, each a noun the user already says out loud. Pick → quick create form scoped to that primitive's defaults. Save → land on Item Detail (or directly into Build-a-Tracker for trackers, per bundle 01).

**The user never sees "behavior," "composition," or "primitive."** Picker entries are nouns; create-form fields are plain English. Behavior composition happens silently from the defaults table.

## The 8 picker entries (locked — dec-0017)

| Entry | One-line user blurb | Backend behavior defaults | Form fields shown |
|---|---|---|---|
| **Note** | "Capture a thought." | (text only) | Title, body |
| **To-Do** | "Something to do once." | `completable` | Title, optional deadline, optional checklist |
| **Calendar Event** | "Something that happens at a time." | `scheduled` + `alertable` | Title, when, recurrence toggle, alert |
| **List** | "A group of items." | `list` | Title, optional list-as-routine toggle |
| **Reminder** | "Nudge me about something." | Creates a Note + `alertable` | Title, when, repeat |
| **Routine** | "Something I do on a schedule." | `scheduled` + `completable` | Title, recurrence, time-of-day |
| **Tracker** | "Capture data each time it happens." | `per-log-fields` + `intent=tracker` | Title → optional handoff to Build-a-Tracker (bundle 01) |
| **Habit** | "Build a streak." | `per-log-fields` + `intent=habit` | Title, recurrence (daily / weekly target), optional log-template |

(Quotes are placeholders — design agent should sharpen the user-facing blurbs.)

## Surface contents

### Picker

Bottom-sheet or full-screen picker (design call) opens from FAB or "+ New" affordance. Each entry = row w/ icon, name, one-line blurb. Tap → opens that primitive's create form.

- 8 entries, scrollable but should fit on one screen on most phones.
- Order: design agent to propose. Lean: most-frequent-first (Note, To-Do, Reminder, Calendar Event, then Routine, Tracker, Habit, then List).
- Visual grouping or dividers optional — design call. Possible groupings: capture (Note, Reminder), one-shot (To-Do, Event), structural (List), recurring (Routine, Tracker, Habit).

### Create forms (per entry)

Each form opens after picker selection. Goal: minimum fields to get a usable item; advanced config (full behavior add, custom fields, etc.) lives on Edit later.

**Shared elements:**
- Title field (always).
- Save / Cancel.
- Optional "Add another" toggle for batch-create (Notes, Reminders).
- Optional label chips (Priority / Tags / Status) — design call whether shown on Create or deferred to Edit.

**Per-entry form shape (rough):**

- **Note.** Title, body (multi-line). Save.
- **To-Do.** Title, optional deadline date/time, optional checklist quick-add. Save.
- **Calendar Event.** Title, start date/time, end (optional), recurrence picker (none / daily / weekly / monthly / custom), alert (none / at time / minutes before). Save.
- **List.** Title, optional "this list is a routine" toggle (= add `scheduled + completable`). Save.
- **Reminder.** Title, when (date/time), repeat (none / daily / weekly). Save.
- **Routine.** Title, recurrence (daily / weekly / monthly / custom), time-of-day window. Save.
- **Tracker.** Title. Save → option to launch Build-a-Tracker builder for log-template fields (bundle 01), or skip ("Set up later").
- **Habit.** Title, recurrence (daily / weekly), target count per period (optional, e.g., "8 per day"), optional launch of Build-a-Tracker.

### Behavior of advanced options

NOT in initial create form. Lives on EditItem after creation:
- Adding extra behaviors (e.g., making a Routine countable, adding `alertable` to a Note).
- Per-item config fields (par_level, unit, etc.).
- Custom log-template fields (handoff to bundle 01).
- Pause, archive, delete.

Goal: create-form is fast. Edit is where users go to grow an item.

## Locked architecture this design can rely on

- **Taxonomy:** 8 entries above are exact, locked names. Don't rename. (dec-0017 lock #2.)
- **Behavior defaults table:** dec-0017 §"User-facing creation picker" — design agent should NOT modify the defaults; design only governs how the form renders them.
- **Tracker / Habit hand-off to Build-a-Tracker (bundle 01):** Tracker create flow optionally launches the log-template builder; Habit also can. Both can skip ("Set up later"). Bundle 01 covers that builder surface.
- **Reminder = Note + `alertable`** is a UX simplification, not a separate item type backend-side. Design treats it as its own picker entry; backend stores as Note.
- **Item Detail destination:** after save, route to bundle 02 (Item Detail + Tiles). Tiles auto-compose from the behaviors set by Create.
- **Tokens + dense rows direction** — see `docs/design/README.md` and `src/theme/tokens.ts`. Picker rows should match existing dense-row aesthetic. Each picker entry can color-cue w/ behavior hue (e.g., Routine = teal, Tracker = neutral, List = indigo) but this is design call.

## Open Qs for design agent (small — fold into design pass)

1. **Picker layout.** Bottom-sheet vs full-screen vs FAB radial. Lean: bottom-sheet w/ 8 rows.
2. **Picker ordering / grouping.** Frequency-ordered? Grouped by capture / one-shot / structural / recurring? Lean: frequency-ordered for v1, revisit w/ usage data.
3. **Picker icons.** Each entry needs an icon. Behavior hues for cuing.
4. **Default-show vs collapse advanced fields** in create forms — e.g., does Calendar Event show recurrence picker by default, or behind "Make it recurring" toggle? Lean: collapse all advanced behind "More options".
5. **Tracker / Habit "Set up later" vs "Build now"** copy + UX — should builder launch inline (slide-up) or push to its own surface? Bundle 01 will define the builder; this form just decides the handoff.
6. **Save behavior** — instant save and route to Item Detail, or stage in form until explicit Save? Lean: explicit Save, route to Item Detail after.
7. **Reminder entry** — does it ever route to To-Do or Event instead of Note? dec-0017 leaves this out of M1 (voice-intent routing M2+). For now: always Note + `alertable`.
8. **Re-entry from inside flows** — e.g., user is on a List, taps "+ Add to list" — does that launch the same picker (with List context preselected), or skip the picker and go straight to To-Do create form? Design call.

## Out of scope for this bundle

- Build-a-Tracker log-template builder (bundle 01 — referenced via handoff).
- Item Detail destination after save (bundle 02).
- Item Edit form (separate bundle).
- Onboarding first-run flow (separate bundle — Create-Item is an *ingredient* of onboarding, not the whole thing).
- Module install / preset-tracker picker (M2+).
- Voice-intent routing of Reminders (dec-0017 out of M1).

## Deliverables expected

- HTML/CSS/JS prototype of:
  - **Picker surface** in default state (8 entries visible).
  - **Create form** for each of the 8 entries — empty state + filled state.
  - **Hand-off state** from Tracker / Habit form into Build-a-Tracker launch (just the transition / CTA, not the builder itself — bundle 01 owns that).
- Light + dark mode renders of picker + 2-3 representative create forms.
- Token references from `src/theme/tokens.ts`.

## Stories to read for context (for design agent)

- `docs/user-stories.md` — story 1 (onboarding), story 8 (creating a Routine), story 10 (Migraine tracker = Tracker entry), story 12 (Ingredient = Tracker variant), story 13 (Par-level list = List entry), story 23 (Project as nested list).
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — **required reading** for picker entries + defaults table.
