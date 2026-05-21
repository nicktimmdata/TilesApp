---
id: 0010
title: Custom route stack vs. react-navigation
date: 2026-05-06
status: open
summary: "Whether to keep the hand-rolled `Route[]` stack in `App.tsx` (push/back/resetToRoot + Android BackHandler, fine for current 5-route graph) or migrate to `react-navigation` for deep links / transitions / shared headers / modal-as-stack; decision pending — none of those triggers in flight today. Amended 2026-05-20: framing clarified — original A/B options (custom vs react-navigation) were too tech-binary; real gap = current stack works for today's 5-route graph, future flexibility (deep-link/transitions/shared-headers/modal-as-stack) needs more capability, specific tech path (react-navigation / expo-router / hand-extension / hybrid) NOT pre-chosen. Status stays open until trigger fires."
key_locks:
  - "Status: open; decision pending — two options framed (A stay custom, B migrate to react-navigation)"
  - "Today's shipped state: custom `Route[]` stack in `App.tsx` with `push` / `back` / `resetToRoot` + Android `BackHandler`"
  - "Current 5-route graph: Dashboard, ItemDetail, ListDetail, EditItem, ManageNFCTags, RegisterTag"
  - "Trigger to formalize: any of deep linking, real slide transitions, shared headers across stacks, modal-as-stack semantics land"
  - "2026-05-20 reframe: original A/B options were too tech-binary (B committed specifically to react-navigation). Reframe: flexibility need CONFIRMED; tech path (react-navigation / expo-router / hand-extension / hybrid) NOT pre-chosen; pick at trigger-fire time. Status stays open until trigger fires. Deliverable side tracked via backlog Build-when 'Stack rework — flexible navigation.'"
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

## Amendment 2026-05-20 — clarification on framing

Surfaced during M1-S7 sprint-start stale-status sweep walk. Original A/B options (custom stack vs react-navigation) read as a binary tech pick, but the actual gap is more general:

- **Today** — custom `Route[]` stack in `App.tsx` works for current 5-route graph; mount-preservation pattern locked via CONTEXT.md §7 (2026-05-19, all routes mounted w/ `display: 'none'` for non-top per state-preservation requirement uncovered by S6.13 Phase 7.2 phone smoke).
- **Future** — when any flexibility-trigger fires (deep linking, real slide transitions, shared headers across stacked screens, modal-as-stack semantics), we know we need more capability than the hand-rolled stack provides. Path candidates at trigger time: extending custom stack by hand, adopting `@react-navigation/native`, adopting `expo-router`, or a hybrid approach. Specific tech to be picked then, not now.
- **NOT pre-chosen** — original Option B's lock to react-navigation specifically was tighter than the actual decision needs. Reframe: "migrate to better flexibility when triggered, tech TBD at that time."

**Status stays `open`** — flexibility-trigger has not fired (no deep-link / transitions / shared-headers / modal-as-stack in M1 plan as of S7 entry). When trigger fires, walk options + lock tech path at that point.

**Deliverable split.** Backlog Build-when entry "Stack rework — flexible navigation" carries the *deliverable* side (when trigger fires, build the rework). This ADR carries the *tech-pick* side (which path). Both stay open until trigger fires.

**Out of scope of this amendment** (separately tracked):

- Specific tech evaluation (react-navigation vs expo-router vs hand-extend) — defer to trigger-fire walk.
- Other status:open ADRs from the 2026-05-20 stale-status sweep — confirmed genuinely open (triggers un-fired); no writes needed.
