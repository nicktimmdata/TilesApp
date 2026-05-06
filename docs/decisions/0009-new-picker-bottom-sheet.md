---
id: 0009
title: Replace native AlertDialog "+ New" picker with BottomSheet
date: 2026-05-06
status: open
revisit_at: picker-grows-past-3-options
north_stars: [3]
---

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

Pending.

## Reasoning

TBD when resolved.

## Consequences

TBD when resolved.

## Notes

Spec: `docs/design/project/menu-surfaces.jsx` BottomSheet primitive. Adjacent: `Alert.alert` for "+ New" picker stays in `App.tsx` until this lands.
