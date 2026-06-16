---
id: 0009
title: Replace native AlertDialog "+ New" picker with BottomSheet
date: 2026-05-06
status: accepted
summary: "Option B chosen — dashboard FAB '+ New' picker migrates from native Android AlertDialog (3-option hard cap) to custom RN BottomSheet primitive from design system. Trigger fired at S6.11 (Xa Foundation): dec-0017 8-entry picker exceeds AlertDialog 3-option cap. Xa ships v2 only (PickerV2Sheet, name-first grid w/ auto-pick heuristic) — variant pre-resolved 2026-05-18 in conversation-design-rework-plan (commit 79a8c7e) before dogfood window opened. v1 dense-list dropped."
key_locks:
  - "Option B — custom BottomSheet primitive from docs/design/project/menu-surfaces.jsx. AlertDialog dropped."
  - "Trigger fired 2026-05-18: dec-0017 8-entry picker exceeds AlertDialog 3-option cap."
  - "Xa ships v2 only (PickerV2Sheet, name-first 2-col grid w/ auto-pick heuristic, in picker-v2.jsx); v1 dense-list (PickerSheet in create-screens.jsx) dropped."
  - "Amendment 2026-05-18: variant pre-resolved to v2 in conversation-design-rework-plan (commit 79a8c7e) before dogfood window opened. dec-0024 open_specific 'in-flight landing-redesign supersedes 8-picker layout entirely' independently still open."
  - "App.tsx Alert.alert '+ New' code removed at Xa land."
  - "BottomSheet primitive port: backdrop tap-to-dismiss, gesture-to-dismiss, height calc."
open_specifics:
  - "Variant winner (v1 vs v2) — DEFERRED to dogfood-week-1 per dec-0024 open_specifics; v2 hardcoded as the only ported variant at Xa land 2026-05-18 (post-2026-05-18 Amendment) — dogfood may surface variant-A regret."
affected_files:
  - "App.tsx — remove Alert.alert '+ New' picker; mount BottomSheet picker"
  - "src/components/picker/ — new BottomSheet picker component, v2 only (name-first grid w/ auto-pick heuristic)"
  - "src/theme/tokens.ts — verify BottomSheet tokens present (R.xl, SHADOW.lg, T.overlay)"
sprint: M1-S6.11
revisit_at: dogfood-week-1
north_stars: [3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

## What's being decided

Whether to migrate the dashboard FAB's "+ New" picker from a native Android `AlertDialog` to the design system's `BottomSheet` primitive.

## Why now

Migrated from backlog "Open design decisions" 2026-05-06. Trigger to formalize: when the picker grows past 3 options (Android `AlertDialog` hard-caps at 3), OR when the back-button quirk recurs.

## Options considered

### A — Stay native AlertDialog (today)

- App: dashboard FAB opens "New item / Register NFC tag / Cancel". Works today.
- Data: no schema change.
- North star fit: NS-3 — works fine for 2-option case; back-button behavior is inconsistent (M1-S4.5 needed explicit `cancelable: true`).
- Tradeoff: hard 3-option cap. When a third "+ New" surface lands (e.g. + dashboard, + view), can't extend.

### B — Modal-based BottomSheet (design's primitive)

- App: FAB opens custom RN BottomSheet matching design system. Spec in `docs/design/project/menu-surfaces.jsx`.
- Data: no schema change.
- North star fit: NS-3 ✓ — bottom sheet is the design system's standard menu surface; consistent with future menus.
- Tradeoff: implementation cost. Need backdrop tap-to-dismiss, gesture-to-dismiss, height calc.

## Decision

**Option B.** Migrate dashboard FAB "+ New" picker from native Android `AlertDialog` to custom RN BottomSheet primitive (`docs/design/project/menu-surfaces.jsx`). Xa Foundation (M1-S6.11) ships **v2 only**:

- **v2** — name-first 2-col grid, user types name → auto-pick heuristic highlights matching card (`PickerV2Sheet` + `PickerCardV2` in `picker-v2.jsx`).

v1 dense-list (`PickerSheet` + `PickerRow` in `create-screens.jsx`) considered + dropped (see History 2026-05-18).

## Reasoning

Trigger fired at S6.11 dispatch: dec-0017 locks an 8-entry picker (Note / To-Do / Reminder / Calendar Event / Routine / Tracker / Habit / List). AlertDialog hard-caps at 3 options on Android. Option A is no longer viable.

NS-3 (user mental model wins) is the deciding factor: BottomSheet is the design system's standard menu surface across all menu canvases (`docs/design/project/menu-surfaces.jsx` + `Settings Drawer.html` + `Pin and Checklist.html`). Keeping the picker on AlertDialog would create a one-off menu surface that doesn't match the rest of the app. BottomSheet primitive cost (backdrop tap-to-dismiss, gesture-to-dismiss, height calc) is one-time and pays for itself across every subsequent menu surface.

v2 is locked on UX grounds: name-first input + auto-pick heuristic + compositional blurbs teach the "preset, not category" mental model better than v1's list shape. v1 was dropped without a dogfood comparison (see History 2026-05-18). The dec-0024 landing-redesign open_specific stays open independently.

## Consequences

**Commits to:**
- BottomSheet primitive port from `docs/design/project/menu-surfaces.jsx` into RN component layer (probably `src/components/BottomSheet.tsx` + picker compositions in `src/components/picker/`).
- Removal of `Alert.alert` "+ New" picker code in `App.tsx`.
- v2 picker (PickerV2Sheet) is the sole shipped variant at Xa land — no variant toggle.

**Forecloses:**
- AlertDialog as menu surface anywhere in the app.
- v1 dense-list picker as a future ship candidate (dropped; can be re-litigated only by superseding ADR).

**Leaves open:**
- Whether v2's auto-pick heuristic (`autoPickFor` in `picker-v2.jsx`) ships as-is, gets trained on real input, or graduates to its own derivation.
- Whether the picker stays a sheet or graduates to a full-screen landing per the in-flight landing-redesign question (`dec-0024` open_specifics, revisit dogfood-week-1).

## Notes

- Spec lives at `docs/design/project/menu-surfaces.jsx` (BottomSheet primitive) + `docs/design/project/picker-v2.jsx` (v2 PickerV2Sheet, sole shipped variant). v1 PickerSheet still defined in `docs/design/project/create-screens.jsx` for archival reference; not wired.
- Related: dec-0017 (8-entry picker locks); dec-0024 (capture-surfaces sequencing — Xa Foundation owns the picker ship); dec-0014 + dec-0023 (write-path + materialization handler — downstream of the picker, unchanged by this resolution).
- Sprint resolution: `docs/sessions/M1-S6.11-prep.md` Resolution status entry 2026-05-18.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### Original framing — 2026-05-06

Original framing called for two variants to ship under a dogfood-week-1 toggle, since the landing-redesign question (`dec-0024` open_specifics) couldn't be answered without real signal on picker shape. This was short-circuited by the 2026-05-18 amendment below.

### Amendment — 2026-05-18

Variant choice pre-resolved to **v2 only** (PickerV2Sheet) in `docs/sessions/conversation-design-rework-plan/running.md` (commit `79a8c7e`). User selected v2 on UX merit during design-rework convo before dogfood window opened, eliminating the planned dogfood-week-1 A/B. Rationale: v2's name-first input + auto-pick heuristic + compositional blurbs ("Reminder = note + alert", "Habit = tracker + goal") teach the "8 entries share underlying item, pick = preset" mental model better than v1's flat row list — aligns with NS-3 (user mental model wins).

Frontmatter consequences: `open_specifics` entry for "v1 vs v2 variant selection" removed (resolved); `key_locks` updated to reflect v2-only ship + amendment provenance; `affected_files` `src/components/picker/` entry updated to "v2 only" instead of "two variants".

Independence: the dec-0024 open_specific "Whether in-flight landing-redesign supersedes 8-picker layout entirely" is a different question (does the picker live behind a new landing or stay on the dashboard FAB) and remains unresolved.

### Amendment — 2026-05-18 (BottomSheet primitive shipped)

BottomSheet primitive ship shape resolved at Xa land: `src/components/BottomSheet.tsx` uses RN `Modal` (transparent + slide animation + Android `onRequestClose` for hardware back) with `Pressable` backdrop tap-to-dismiss + sheet view at flex-end. Border-top radius defaults to `radius.xl` (16) per design; callers can override (PickerSheet uses default). `shadow.lg` + `colors.{light,dark}.overlay` consumed unchanged from `src/theme/tokens.ts`. Gesture-to-dismiss (swipe) NOT implemented — backdrop tap + hardware back cover the dismiss surface; swipe-down deferred until a usability gap surfaces. PickerSheet composes inside (`docs/design/project/picker-v2.jsx` → `src/components/picker/PickerSheet.tsx`) supplying grabber + header + name input + 2-col grid of PickerCards + Register-NFC footer link.

Frontmatter consequence: `open_specifics` "BottomSheet primitive ship shape" entry removed (resolved). The remaining `open_specifics` entry tracks variant-A regret signal during dogfood-week-1 (v2-only ship may surface friction not visible during pre-resolution UX merit assessment).
