# M1 Competitive Research — Walkthrough Log

Walking through `M1-competitive-research.md` findings one bite at a time so user can react on mobile / out of pocket. Each bite is a single takeaway; user pushes back, accepts, or asks to capture; chat updates the relevant doc; move on.

**Source docs:**
- Research file: `docs/sessions/M1-competitive-research.md`
- Deepdive (parked discussions get appended): `docs/sessions/M1-deepdive-types.md`
- Backlog (tracker-modules entry): `docs/backlog.md`

---

## Status

| # | Bite | Status | Pushback / Captures |
|---|---|---|---|
| 1 | 9-type taxonomy validated | ✅ done | accepted; no edits |
| 2 | Type 5 (Logged Ad-Hoc) + Type 6 (Recurring Tracking) gap | ✅ done | "I do this in HabitNow" — added tracker-modules backlog entry; per-log metadata gap noted |
| 3 | Type 4 (Temporary Recurring) | ✅ done | **pushback** — not novel, TickTick handles fine; downgraded to "supported but unpolished" in research synthesis |
| 4 | Habit tracking — covered but badly | ✅ done | screenshots → HabitNow research added; have-to/want-to/neutral framing captured in deepdive; chore-support readiness captured in deepdive |
| 5 | Behaviors abstraction differentiation | ✅ done (user reread) | mutability vs HabitNow's sticky types is the differentiator |
| 6 | Pain: recurrence rigidity | ✅ done | **pushback** — "think smart not simple" if richer is just a parameter; user stories captured: complete-early setting, calendar clutter, pause/suspend (vacation, eat-clean cheat-day), backfill (excused vs not-excused miss), Apple Reminders dissection. New file `M1-user-stories-backlog.md`. New feedback memory `feedback_think_smart_not_simple.md` |
| 7 | Pain: subscription friction | ✅ done | user not focused on pricing right now; no captures |
| 8 | Pain: all-or-nothing sharing | ✅ done | **insight** — perms easier in TilesApp's uniform `items` model than in competitor bespoke-surface schemas; M2 family-mode entry added to `backlog.md` |
| 9 | Pain: habits force goals (TickTick) | ✅ done | strongest validation so far (user's HabitNow workaround); no new captures — covered by existing migraine story + motivation framing in deepdive + tracker modules in backlog |
| 10 | Pain: build-system-abandon (Notion) | ✅ done | accepted; covered by NS-9 candidate + tracker-modules backlog — no new captures |
| 11 | Pain: can't complete recurring early (Things) | ✅ done | accepted; covered by user-stories-backlog "Complete-recurring-early" (tap-anytime vs slot-bound) — no new captures |
| 12 | Win: Today / Anytime / Someday (Things) | ✅ done | forward-plan note added to `M1-S10-prep.md` — likely system-controlled tag (TickTick Inbox parallel); surface to user differently than user tags |
| 13 | Win: natural-language input (Todoist) | ✅ done | dropped — user only sees value in full-item NL creation, not date-only NL. No captures. |
| 14 | Win: per-person color (family) | ✅ done | queued for `/brainstorm-feature` — much bigger than per-person color; user surfaced TickTick-style top-level-org + hierarchy + tag/smart-tag color override pattern. Entry: "Per-person organization + hierarchy + color resolution" |
| 15 | Win: smart lists + tags (Apple) | ✅ done | queued for `/brainstorm-feature` — separate entry "Smart tags / tag groups — rule-based auto-assignment". Likely paired with Bite 14's brainstorm. |
| 16 | Win: kid agency loops (Hearth/Skylight) | ✅ done | accepted; chore primitives parked discussion already covers it. New brainstorm entry "Person / role assignment" added — user wants person decoupled from app user, with multiple role kinds. |
| 17 | Win: one-time purchase (Things/Cozyla) | ⏭️ skipped | pricing topic — user defers |
| 18 | Win: tap-to-log Groceries (Apple) | ✅ done | folded into new brainstorm entry "Quick views / custom dashboards — user-composed mini-apps". User has separate story in another chat. Auto-categorization piece overlaps with smart-tags brainstorm. |
| 19 | User stories: keep/partial/skip calls | ⏭️ skipped | meta-review redundant — most calls superseded by inline captures during walkthrough (per-person queued, NL dropped, recurrence flagged via feedback) |
| 20 | Open questions surfaced | ✅ done | 3 of 4 already routed (Today/Anytime/Someday → S10-prep; recurring early-completion → user-stories backlog; smart lists → brainstorm queue). Only "temporary recurring UX" still floats — already in deepdive parked. No new captures. |

---

## Captures made so far

- **`docs/backlog.md`** → new "Tracker modules — bundled view + per-log metadata + custom render" entry under build-when (before Custom views)
- **`docs/sessions/M1-S10-prep.md` Forward-plan notes** → Today / Anytime / Someday framing (system-controlled tag direction; TickTick Inbox parallel)
- **`docs/brainstorm-queue.md`** → 4 entries:
  - "Per-person organization + hierarchy + color resolution (TickTick-style)" — top-level-org label with master color, tag/smart-tag color overrides, hierarchical aggregation
  - "Smart tags / tag groups — rule-based auto-assignment" — text-match / label-combo / time / behavior rule grammar; likely paired with above
  - "Person / role assignment — assignee, subject, responsible party" — first-class `person` entity decoupled from app user; multiple role kinds; coupled with per-person-org
  - "Quick views / custom dashboards — user-composed mini-apps" — user assembles items/lists/trackers into custom mini-app surfaces; grid + nested tiles; community views
- **`docs/sessions/M1-deepdive-types.md` Parked discussions** → 5 new entries:
  1. Item motivation framing (have to / want to / neutral)
  2. Full chore support readiness — primitives plan
  3. Antibiotic example correction (two-layer: course + life-pattern) + behavior-conflict cases (date-bounded vs count-bounded vs either-bounded; scheduled vs due distinction; have-to/want-to ↔ due/goal mapping)
  4. Project = list of todos / mini-sprint plan (defer to user-stories.md when ready)
  5. NS-9 candidate: Progressive disclosure / cognitive load (NOT auto-added to NORTHSTAR.md)
- **`docs/sessions/M1-competitive-research.md`**:
  - HabitNow card added (Habit / Recurring Task / Task creation types; counter primitive confirmed; multi-tap encoding for severity validated)
  - Type 4 row downgraded from "novel gap" to "supported but unpolished"
  - HabitNow validation note added to "Validation of the 9-type taxonomy"
  - Type 6 + Type 7 coverage rows updated for HabitNow

---

## Post-walkthrough follow-ups

Things to discuss after Bite 20 wraps:

- **"Ideas" backlog (or maybe just backlog)** — meta-question: do we need a doc distinct from `brainstorm-queue.md` + `backlog.md` for raw ideas? Prompted by user wanting to discuss list-snapshot semantics (saving iterations of a list — e.g. shopping list state as of "when I arrived at the store"; in event-sourced model, it's a pointer that rebuilds state as of date). The snapshot concept itself is a brainstorm candidate; the meta-question is where loose "ideas" live.

---

## Resume from

**Walkthrough complete (2026-05-05).** All 20 bites resolved (1 skipped pricing, 1 skipped redundant meta-review). 4 brainstorm-queue entries seeded, multiple parked-discussion + forward-plan + backlog captures along the way.

Post-walkthrough follow-up still open: **"Ideas backlog" + workflow refactor** (see Post-walkthrough follow-ups section).

**For new chat resume:** read this file + `M1-competitive-research.md` + parked-discussions section of `M1-deepdive-types.md` + `M1-user-stories-backlog.md`. Then resume at Bite 10.
