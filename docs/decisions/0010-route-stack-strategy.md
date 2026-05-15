---
id: 0010
title: Custom route stack vs. react-navigation
date: 2026-05-06
status: open
summary: "Whether to keep the hand-rolled `Route[]` stack in `App.tsx` (push/back/resetToRoot + Android BackHandler, fine for current 5-route graph) or migrate to `react-navigation` for deep links / transitions / shared headers / modal-as-stack; decision pending — none of those triggers in flight today."
key_locks:
  - "Status: open; decision pending — two options framed (A stay custom, B migrate to react-navigation)"
  - "Today's shipped state: custom `Route[]` stack in `App.tsx` with `push` / `back` / `resetToRoot` + Android `BackHandler`"
  - "Current 5-route graph: Dashboard, ItemDetail, ListDetail, EditItem, ManageNFCTags, RegisterTag"
  - "Trigger to formalize: any of deep linking, real slide transitions, shared headers across stacks, modal-as-stack semantics land"
open_specifics:
  - "Decision / Reasoning / Consequences sections all TBD until resolved"
  - "Option-B cost: bundle size, vendor lock to RN navigation patterns, rewrite of all current nav calls"
  - "Trigger watch: monitor new sprints introducing deep linking / transitions / modals"
revisit_at: deep-link-or-shared-header-needed
north_stars: [2]
---

## What's being decided

Whether to keep the hand-rolled `Route[]` stack in `App.tsx` or migrate to `react-navigation`.

## Why now

Migrated from backlog "Open design decisions" 2026-05-06. Trigger to formalize: any of these land — deep linking, real slide transitions, shared headers across stacked screens, modal-as-stack semantics. None of these are in flight today.

## Options considered

### A — Stay custom (today)

- App: `App.tsx` runs a `Route[]` stack with `push` / `back` / `resetToRoot` helpers and an Android `BackHandler`. Fine for the current 5-route graph.
- Data: no schema change.
- North star fit: NS-2 ✓ — earned complexity; stack is exactly what's needed.
- Tradeoff: any new nav requirement (deep link, transitions, shared headers) requires rebuilding pieces of `react-navigation` by hand.

### B — Migrate to react-navigation

- App: replace custom stack with `@react-navigation/native` + `@react-navigation/native-stack`. Get deep linking, transitions, modals, shared headers for free.
- Data: no schema change.
- North star fit: NS-2 ✗ at current scope — adds a heavy dependency for features we don't need yet.
- Tradeoff: bundle size. Vendor lock to RN navigation patterns. Rewrite of all current navigation calls (`push` / `back` / `resetToRoot`) into RN's pattern.

## Decision

Pending.

## Reasoning

TBD when resolved.

## Consequences

TBD when resolved.

## Notes

Current 5-route graph: Dashboard, ItemDetail, ListDetail, EditItem, ManageNFCTags, RegisterTag. Trigger watch: monitor any new sprint that introduces deep linking / transitions / modals.
