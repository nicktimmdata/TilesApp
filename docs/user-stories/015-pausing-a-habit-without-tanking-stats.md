---
id: US-015
title: Pausing a habit without tanking stats
date: 2026-05-14
status: shaped
related_to:
  - dec-0014
  - dec-0017
  - US-016
---

# Pausing a habit without tanking stats

A user wants streaks and completion rates to stay honest when life intervenes. Two flavors: a temporary vacation-style pause (no logging expected during the window, auto-resumes after) and built-in pattern exceptions (eat clean Mon–Sat, Sunday is a planned cheat day and shouldn't count as a miss). After the fact, a missed day can also be marked excused (sick, traveled).

## Child stories

- **Vacation pause.** Time-bounded suspension; auto-resumes when window passes.
- **Pattern exception baked into recurrence.** "Daily except Sunday" — Sunday isn't a miss, it's a non-day.
- **Excused miss after the fact.** Mark a past missed day excused (illness, travel) so streak survives.
- **Pause indefinitely.** Manual pause + manual resume when return date is unknown.

## Paths

### Path: Pause during vacation
**Path Goal:** Suspend "Take vitamins" Mon–Fri while traveling, stats stay clean.

Item Detail → ⋯ → Pause → pick window: start/end dates → Save → row dimmed during window, "Paused — resumes Sat" badge, no miss recorded → window ends → row resumes normal behavior.

---

### Path: Bake an exception into recurrence
**Path Goal:** Set "Eat clean" daily except Sunday so Sunday doesn't count as a miss.

"+" FAB or Edit → recurrence: Daily → exception: Sunday → Save → Sunday shows as non-day on history; streak math skips it.

---

### Path: Mark a past day excused
**Path Goal:** Retroactively excuse a sick day so the streak survives.

Item Detail → history strip → tap missed day → "Mark excused" → optional reason → Save → day re-renders excused; streak recomputes.

---

### Path: Pause indefinitely
**Path Goal:** Stop tracking a habit without deleting it.

Item Detail → ⋯ → Pause → "Indefinite" → Save → row dimmed; Resume from the same menu when ready.

---

**Gaps surfaced:**
1. Pause primitive — time-bounded vs. indefinite. Field on item or new event type in `action_logs`?
2. Recurrence with exceptions — RRULE-style EXDATE on weekday, single date, or both.
3. Excused-miss flag — a day with no log needs to be distinguishable from "not expected today."
4. Streak math respects pause + exception + excused — three inputs.
5. History-strip rendering: hit / miss / excused / non-day / paused — five states.

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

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
- Lean: `is_system` column on items (parallels existing items-side-table patterns like `templates` from [ADR 0019](../decisions/0019-occurrence-as-item.md)) OR `pd-visibility` per-item property.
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
