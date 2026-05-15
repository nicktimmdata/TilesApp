# Design Handoff Draft — Calendar Views

**Status:** Draft for commissioning Claude Design pass.
**Source convo:** `docs/sessions/conversation-claude-design-executions/running.md`
**Coverage:** Stories 6 (item detail history), 8 (recurring routines), 9 (monthly-nth), 16 (backfilling past logs), 17 (apply-to picker for recurring edits), plus any story that asks "when did this happen / when does it next happen." ~6-8 stories direct.
**Stability:** schema LOCKED — `action_logs.actioned_at` is the single time anchor (T5 lock #3 per story 16); `is_backfilled` derived from `actioned_at < created_at`. Recurrence schema (dec-0011 capture surface, schedule columns) locked.

---

## What we're commissioning

A design for **calendar surfaces** in the app:
1. **Month grid** — cross-item monthly view; what happened / what's scheduled, per day. Tap into a day to see detail.
2. **Per-item history strip / month detail** — the Item Detail tile (bundle 02) shows last-30-days; this commissions the full-month and longer-range variant.
3. **Backfill interactions** — tap-and-hold a past day → "Add log here" flow (story 16).
4. **Apply-to picker** — when editing a recurring item, pick scope: just this one / this and future / all (story 17).

End-state target: user can answer "what happened this month?" and "what's coming up?" from one navigable calendar; can backfill any past day; can edit a single recurring occurrence cleanly.

## User mental model

Two calendar surfaces, two contexts:

1. **Global calendar (module-level).** "What's happening across everything." Reached from drawer module entry (Direction C). Cross-item — shows all scheduled items + past logs on the date axis.
2. **Per-item calendar (Item Detail).** "What's the history of *this* one." Reached from Item Detail tile expand. Single-item across time.

Both share visual language; just scoped differently.

## Surface contents

### Global month view (calendar module)

- Standard month grid (7 cols × 5-6 rows). Day cells.
- Day cell content:
  - Date number (top-left).
  - Stack of mini-chips for items hitting that day (max 3 visible; "+N" if more).
  - Color cue per behavior hue (teal=routine, plum=scheduled, etc.) on chips.
  - Past-day cell w/ logs = filled cue (subtle background); future-day cell w/ scheduled = light border / dotted cue.
- Navigation: arrows (prev / next month), tap month header → year picker.
- Today highlighted.
- Tap day cell → day detail sheet (list of items hit that day or scheduled).
- Tap-and-hold past day cell → "Add log here" picker (which item? backfill flow per story 16).

### Day detail sheet

Bottom-sheet or full-screen, reached from day cell tap.

- Date header.
- "Logged" section: items w/ logs on this date, each row = mini-tile w/ time + label.
- "Scheduled" section (future): items scheduled but not yet logged.
- "Missed" section (past, scheduled item w/ no log): item + "backfill" CTA.
- Tap row → Item Detail for that item.
- "+ Log here" CTA → backfill picker (which item to log against this date).

### Per-item history (Item Detail extension)

The bundle 02 Past Logs / History Strip tiles cover the *summary*. This bundle defines the **expanded full-month** view when user taps "see all" on those tiles.

- Single-item month grid, same visual as global month view but filtered to one item.
- Cell content: log dot (hit), miss cue (open circle), paused cue (— diagonal), non-day cue (greyed). Per dec-0011 4-state model: `hit | miss | paused | non-day`.
- Tap cell → that day's log detail (timestamp, captured fields, backfilled-on marker if `actioned_at < created_at`).
- Tap-and-hold past cell → "Add log here" backfill (story 16 path).
- Range picker: month / quarter / year toggle.

### Backfill flow (story 16 path)

Triggered from:
- Tap-and-hold past day cell on global calendar → pick item from list → confirm.
- Tap-and-hold past day cell on per-item calendar → straight to log form for that item + that date.

UX:
- Date is pre-filled (the held cell). Time picker optional (defaults to "earlier today" / day midpoint).
- Capture form same as live-log form (if item has `per-log-fields`, fields show).
- Save → writes `action_log` row w/ `actioned_at` = held date, `created_at` = now. Backfill is derived from `actioned_at < created_at` (no separate flag).
- Confirmation: cell updates immediately; toast "Backfilled to {date}."

### Apply-to picker (story 17)

When editing a recurring item (e.g., change time of weekly meeting, rename a routine, reschedule a single occurrence):

Three-button choice surface, common-pattern w/ standard calendar apps:
- **This event only** — applies to the single occurrence.
- **This and future** — splits the recurrence at this date.
- **All events** — applies to the whole series.

UX:
- Surfaces as bottom-sheet or modal on Save attempt of recurring item edit.
- Plain copy per option ("Just Friday, March 6" / "From Friday on" / "Every Friday, past and future").
- Cancel option returns to edit form.

(Schema for splitting recurrence series is implementation detail — design assumes the three options work and renders the picker. Backend handles the split.)

## Locked architecture this design can rely on

- **Single time anchor.** `action_logs.actioned_at` is THE timestamp. Backfilled logs have `actioned_at` in the past; `created_at` is when entered. No `is_backfilled` column (T5 lock #3 per story 16).
- **History state model (dec-0011 / story 16).** Per-item per-day resolves to one of 4 states: `hit | miss | paused | non-day`. Excused = paused.
- **Recurrence model.** Scheduled items have recurrence config (frequency, anchor day, end_date if `date-bounded`). Month-view derives "scheduled on this day" from recurrence + window check.
- **Pause windows** (Interruption Event = Calendar Event w/ `scheduled` + `pd-pause_scope`). Calendar must visually show paused state. (Story 11 / dec-0012.)
- **System rows hidden.** Per story 16: pause/resume system rows don't show on main calendar. (Audit-only.)
- **Behavior hues** for chip coloring per `docs/design/README.md` (teal=routine, indigo=list, amber=alertable, plum=scheduled, olive=countable, slate=checklist).
- **Tokens + dense rows direction** — `src/theme/tokens.ts`.
- **Direction C nav.** Calendar = module entry in drawer.

## Open Qs for design agent (small — fold into design pass)

1. **Density of day cell.** Phone-sized month grid is tight. How many item chips fit per cell? 3 max + "+N"? Or stack-bars only (color stripes, no labels)? Lean: 2-3 chips + "+N" indicator.
2. **Color coding** — by behavior hue (mixed-color calendar) or by item-assigned color (per-item identity)? Lean: behavior hue (consistent w/ rest of app).
3. **Today indicator.** Outline ring vs filled cue vs corner badge. Lean: outline ring.
4. **Past-vs-future visual distinction.** Past month muted, future month full color? Or same? Lean: subtle past-month dim.
5. **Tap-and-hold discoverability.** How do users learn backfill = tap-and-hold? Lean: one-time tooltip on first cell tap-and-hold approach; or info-icon on month header.
6. **Day detail surface.** Bottom-sheet (modal, dismissable) vs push (full screen). Lean: bottom-sheet — preserves calendar context.
7. **Per-item calendar entry point.** From Item Detail, expand from a tile, OR dedicated "Calendar" entry in item's ⋯ menu? Lean: tile-expand (Past Logs or History Strip → "See full calendar").
8. **Apply-to picker copy.** "This event only" / "This and future" / "All events" — standard. Or custom-phrased to match the app's voice?
9. **Range views beyond month.** Year heatmap (GitHub-style contribution grid) — useful for habits w/ daily logging. M1 or defer? Lean: defer to M2 unless quick design call says it's cheap.
10. **Empty-state copy.** Month w/ no logs / no scheduled items — what does it say?

## Out of scope for this bundle

- Gantt view (M2).
- Year heatmap (likely M2 unless cheap).
- Filter / saved views on calendar (M1-S10 own bundle).
- Editing recurrence rules deeply (the form itself is part of EditItem bundle — apply-to picker is the *surface that opens* on save; not the recurrence editor).
- Module-specific calendar overlays (M2+).
- Multi-profile / family-member calendars (M2+).
- Cross-device sync conflicts (Phase 2+).

## Deliverables expected

- HTML/CSS/JS prototype of:
  - **Global month view** — 3 states: month w/ varied activity, mostly-empty month, dense month w/ many items per day.
  - **Day detail sheet** — w/ logged + scheduled + missed sections.
  - **Per-item calendar** — single-item month w/ mixed states (hit / miss / paused / non-day).
  - **Backfill flow** — held cell → item picker → log form w/ date pre-filled.
  - **Apply-to picker** — three-button surface.
- Light + dark mode renders of month view + day detail.
- Token references from `src/theme/tokens.ts`.

## Stories to read for context (for design agent)

- `docs/user-stories.md` — story 6 (drilling into item), story 8 (creating a Routine), story 9 (monthly-nth recurrence), story 11 (pausing a habit / Interruption Event), story 16 (backfilling past logs — **required reading**), story 17 (apply-to picker — **required reading**).
- `docs/decisions/0011-capture-surface-parity.md` — 4-state day model (`hit | miss | paused | non-day`).
- `docs/decisions/0012-pause-resume-primitive-shape.md` — Interruption Event shape; pause windows render on calendar.
