# M1-S10 (Views & filtering) — sprint prep

## Scope

Views and filtering on the dashboard / module surfaces, plus an
in-app **widget-preview submenu**. Plan: TBD.

Slotted after S7-S9 deliberately: goals + notifications generate
the predicates worth filtering on (unmet goals, unreviewed
notifications, upcoming reminders). Designing views before those
predicates exist would be guessing.

### Widget preview submenu

A widget is essentially a compact saved view, so the views system
gives the data shape and a "Widgets" submenu just renders each at
its target dimensions in-app. Purpose: dogfood widget *content and
interaction* (what's on it, tap targets, glance density) without
doing the OS-level native work yet.

Pairs with Android split-screen / Samsung pop-up view to fake
"widget on home screen" feel during dogfooding — no app changes
needed for that, Expo apps are resizeable by default.

Real OS-level Android widgets are deferred to M2 — let dogfooding
define the MVP. See backlog entry "Native OS-level widgets".

## Before this sprint

- S7 (Goals), S8.1 (Notification infra), S8.2 (Reminder UX), S9 (Export) shipped.
- Type/behavior deep-dive resolved — view taxonomy depends on the
  user-facing "what is a thing here" answer.
- Dogfooding pain points from S7-S9 noted; let them drive which
  views are load-bearing vs nice-to-have.

## Open questions to bring in

- Per-module views vs global views vs both?
- Saved filters / "smart lists" — do labels (S6) already cover
  this, or is something new needed?
- Where does sort live (per-view, global preference, both)?

## Forward-plan notes

- **Today / Anytime / Someday framing (Things 3 win)** — surfaced
  during M1 competitive research walkthrough Bite 12 (2026-05-05).
  Things 3's most-praised mental model: 3 views split active work
  cleanly. "Someday" parking lot specifically called out as
  psychological release.
  - Likely implementation: **system-controlled tag**, surfaced to
    user differently than user tags. Not a new behavior or schema
    column.
  - TickTick parallel: "Inbox" (uncategorized) + sublists, with
    per-view show/hide control on which lists feed the view. Same
    rough shape as what TilesApp would do — system tag = inbox/
    someday/parked, user controls which surface in each view.
  - Decision to make in S10 planning: which "sacred" buckets are
    system-tag-driven (Today, Someday, Inbox) vs which are
    derived-from-data (overdue, due-this-week).
