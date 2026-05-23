# CODING AGENTS: READ THIS FIRST

This is a **handoff bundle** from Claude Design (claude.ai/design).

A user mocked up designs in HTML/CSS/JS using an AI design tool, then exported this bundle so a coding agent can implement the designs for real.

## What you should do — IMPORTANT

**Read the chat transcripts first.** There are 4 chat transcript(s) in `tilesapp/chats/`. The transcripts show the full back-and-forth between the user and the design assistant — they tell you **what the user actually wants** and **where they landed** after iterating. Don't skip them. The final HTML files are the output, but the chat is where the intent lives.

**Read `tilesapp/project/TilesApp Theming.html` in full.** The user had this file open when they triggered the handoff, so it's almost certainly the primary design they want built. Read it top to bottom — don't skim. Then **follow its imports**: open every file it pulls in (shared components, CSS, scripts) so you understand how the pieces fit together before you start implementing.

**If anything is ambiguous, ask the user to confirm before you start implementing.** It's much cheaper to clarify scope up front than to build the wrong thing.

## About the design files

The design medium is **HTML/CSS/JS** — these are prototypes, not production code. Your job is to **recreate them pixel-perfectly** in whatever technology makes sense for the target codebase (React, Vue, native, whatever fits). Match the visual output; don't copy the prototype's internal structure unless it happens to fit.

**Don't render these files in a browser or take screenshots unless the user asks you to.** Everything you need — dimensions, colors, layout rules — is spelled out in the source. Read the HTML and CSS directly; a screenshot won't tell you anything they don't.

## Bundle contents

- `tilesapp/README.md` — this file
- `tilesapp/chats/` — conversation transcripts (read these!)
- `tilesapp/project/` — the `TilesApp` project files (HTML prototypes, assets, components)

---

# TilesApp design — file inventory + locked decisions

The agreed layout direction is **dense rows** (v1+v2, 2026-05-02), with **D3 (mixed board)** ideas reserved for widgets and featured surfaces. Navigation is **Direction C — drawer + module-led nav** (v3, 2026-05-03).

## Source of truth

- `docs/design/README.md` (this file) — handoff instructions from Claude Design.
- `docs/design/chats/chat1.md` — theming/dense-rows rationale; **read for layout decisions**.
- `docs/design/chats/chat2.md` — navigation (Direction C) rationale; **read for nav decisions**.
- `docs/design/project/tokens.js` — canonical token spec (web/CSS form).
- `src/theme/tokens.ts` — RN-compatible port of the tokens; **import from here in code**.
- `docs/design/project/tiles-components.jsx`, `screens-v2.jsx` — web prototypes for layout; reference for *visual* output only, not for structure.
- `docs/design/project/nav.jsx`, `menu-shared.jsx`, `menu-surfaces.jsx` — v3 nav prototypes (Drawer, ContextMenu, GlobalMenu, BottomSheet primitives).
- `docs/design/project/TilesApp Theming.html` — current canvas (v3, dense rows + nav). Archives: `v1.html`, `v2.html`, `TilesApp Menus (archive).html`.
- `docs/design/project/Time Picker.html` + `time-picker.jsx` — HH:MM slot-picker variants (A Stepper / B Wheel / C Keypad / D Hybrid bucket+precise / E Inline). Bundle 3 close 2026-05-18 for S6.13 Xb scheduling. **Superseded by Multi-slot Routine.html slot editor for Routine use; retained for Reminder/Event single-time pickers.**
- `docs/design/project/Recurrence Sub-pickers.html` + `recurrence-screens.jsx` + `recurrence-helpers.jsx` — Weekly/Monthly sub-picker variants + Custom escape. Locks 2026-05-19: Weekly B (presets + per-day overrides) + Monthly B (segmented dom/dow) + Custom full-screen editor.
- `docs/design/project/Multi-slot Routine.html` + `routine-slots.jsx` — Multi-slot routine display + Anytime semantics + Slot editor sheet (HybridSheet successor). Locks 2026-05-19: Display A (stacked rows) + Anytime C (per-slot null union) + Slot editor sheet.
- `docs/design/project/s7-goal-editor-sheet.html` — Goal editor BottomSheet shape (Target / Period / Direction / Starts / MoreOptions w/ Ends / Excused mode / Name). M1-S7 ship state; promoted to project on M1-S7.5 sprint open. **M1-S7.5 amendment:** Starts row promoted out of MoreOptions to top-level + today-default for new goals (backfillable goals primitive).
- `docs/design/project/s7-goals-breakdown.html` — Per-goal breakdown screen w/ Calendar / Table view toggle. M1-S7 ship state.
- `docs/design/project/s7-goals-calendar.html` — Calendar view within GoalsBreakdown (per-period met/unmet grid). M1-S7 ship state.
- `docs/design/project/s7-itemdetail-goals.html` — ItemDetail screen w/ GoalProgressChip header + GoalsTile body + cycle indicator + ⋯ menu (M1-S7.5 adds View history entry).

## System decisions (all locked)

- Cool slate-on-paper neutrals; both light and dark modes ship as tokens.
- 6 behavior hues mapped 1:1 to `behavior_types`: teal=recurring_habit, indigo=list, amber=alertable, plum=scheduled, olive=countable, slate=checklist. (Behavior identifiers, not user-facing primitives. User-facing primitives — routine / tracker / habit — are composed from these per CONTEXT.md §4.)
- Type pairing: Inter Tight (UI) + JetBrains Mono (timers/counts/timestamps). Not yet bundled via `expo-font` — components fall back to system fonts until loaded.
- 8pt grid for spacing, 8pt radii (gentle 8px corners on tiles).
- Family-ready: separate 5-color people palette kept distinct from behavior hues.

## Interaction model

Two-tap-to-act with a visible armed state; long-press = quick-details peek; NFC scans = right-half tap. Destination surfaces are behavior-typed. Full spec in [decision 0003](../decisions/0003-interaction-model.md).

## Working with designs

- Don't copy the prototype's HTML/CSS/JSX structure verbatim — match the visual output, rebuild as RN components.
- Token values (colors, type, spacing, radii, shadows) are canonical; reference them via `src/theme/tokens.ts`.
- The `docs/design/project/screens-v2.jsx` file is the v2 (dense rows) screens — Dashboard, Item Detail, Goal Editor, Create form, widget surfaces. Use it as the visual target for S3 and beyond.
