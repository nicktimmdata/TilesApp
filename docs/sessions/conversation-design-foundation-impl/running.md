# Conversation: design-foundation-impl

Started: 2026-05-18
Last resumed: 2026-05-18
Parent: ../conversation-design-rework-plan/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Sprint:** M1-S6.12 — Design Foundation (Drawer Direction C + Landing module-rail).
**Spawn reason:** `design-rework-plan` thread locked the contracts (Direction C drawer + 6-tile landing module-rail + identity slot + footer gear + co-mount semantics + dec-0024 Amendment 2026-05-18 design-foundation insert). This child carries the **RN port impl** — narrower, sprint-cadence, non-design work. Parent stays the canonical design-locks home.
**Status:** SHIPPED 2026-05-18. 11 files added + 4 edits + Dashboard.tsx deleted; 287/287 tests green (+7 new: coMountRule + moduleNav shape); tsc clean; phone smoke OK after status-bar regression fix (paddingTop on Landing/ModulePlaceholder/DrawerSheet per NavShell convention). Sprint wrap: `/pm-sprint-wrap M1-S6.12`.

### Plan locked (from `/pm-sprint-start M1-S6.12` Step 4)

**Goal:** Ship the navigation shell every future M1 screen renders inside. Drawer w/ identity slot + "Home" + Modules list + footer gear. Landing replaces Dashboard-as-landing with 6-tile module-rail (Pinned · Today · Calendar · Inbox · Notes · Lists). Future capture forms (Xb/Xc) plug into this shell.

**Files to add (11):**

- `src/components/drawer/DrawerSheet.tsx` — slide-in left, dimmed backdrop, tap-outside + edge-swipe + back-button dismiss, auto-dismiss picker on open per prep §5.
- `src/components/drawer/IdentitySlot.tsx` — hardcoded "You" + "Local" + "v0.1" per prep §4.
- `src/components/drawer/DrawerSection.tsx` — labeled section wrapper.
- `src/components/drawer/MyDashboardsSection.tsx` — single "Home" row per prep §3.
- `src/components/drawer/ModulesSection.tsx` — 6-entry module nav (matches landing-rail set).
- `src/components/drawer/FooterGearRow.tsx` — ⚙ Settings row + greyed "Browse modules" row.
- `src/screens/Landing.tsx` — 6-tile module-rail surface; FAB → PickerSheet.
- `src/components/landing/WidgetTile.tsx` — header + 3-4 row preview + onHeaderTap + onRowTap.
- `src/screens/ModulePlaceholder.tsx` — empty-state "Module coming S6.15+" (reused for Pinned/Calendar/Inbox/Notes).
- `src/lib/landingTiles.ts` — 6-tile config (id, name, hue, glyph, preview source).
- `src/lib/moduleNav.ts` — canonical 6-entry Module[] shared by drawer ModulesSection + landingTiles.

**Files to edit (4):**

- `App.tsx` — flip ROOT_ROUTE dashboard→landing; remove dashboard route; add 'pinned'/'today'/'calendar'/'inbox'/'notes' module routes (4 → ModulePlaceholder; Today behavior per locked answer #1); add drawerOpen state; mount DrawerSheet + PickerSheet at root layer; wire ☰ → drawer open from Landing header.
- `src/screens/Dashboard.tsx` — **DELETE** (file removed per locked answer #1).
- `src/screens/GlobalSettings.tsx` — add dev section: "Practice widget" link to existing widget-stub route (per locked answer #3).
- `docs/design/project/CLAUDE.md` — 1-line disambig note for "module-rail" term (already in §6 — verify).

### Locked answers (from Step 3 Unknowns)

- **#1 Dashboard.tsx role:** RETIRED. Tap-to-log moves to Today landing-tile row taps. Lists module preserves list-tap path. Items beyond today reachable via Lists. User: "Will make new if needed."
- **#2 Module placeholder shape:** Option D — empty-state screen "Module coming in S6.15+" reused for Pinned/Calendar/Inbox/Notes.
- **#3 Practice-widget destination:** GlobalSettings dev section (user OK either drawer-bottom or GlobalSettings; user note: "i dont think either impacts actual UI experience for user for dogfooding").
- **#4 Drawer Modules section content:** 6 entries matching landing-rail (Pinned · Today · Calendar · Inbox · Notes · Lists). Today + Pinned added to drawer Modules section (prep §3 originally said 4 — user clarified "likely meant to be included").
- **#5 PickerSheet ownership:** Option A — lift PickerSheet to App.tsx root. Drawer-open dismisses picker via shared ref. Cleaner co-mount per prep §5.
- **#6 Browse modules row:** noop + greyed in M1.
- **#7 Tokens:** verified — `colors.light` has teal/indigo/amber/plum/olive/slate. No new token needed.

### Open decisions triaged

- dec-0007 archive-ux, dec-0008 nfc-binding, dec-0010 route-stack-strategy, dec-0011 capture-surface-parity, dec-0013 derivations-registry, dec-0018 notifications: none blocking. dec-0010 marginal — drawer = overlay (like BottomSheet), not new route; landing reuses Route[] stack. Defer.

### Won't-do this sprint

- Multi-dashboard create/save/switch (S10).
- Saved Views drawer section (S10).
- Real M2 multi-user identity content.
- Module-screen implementations for Pinned/Calendar/Inbox/Notes (placeholder only).
- `objects` / `object_settings` DB writes (M1 single hardcoded Home per dec-0020 carve-out + CR14).
- Settings sub-flow rewire (footer ⚙ links existing GlobalSettings route).
- ItemDetail / Calendar / Notes design swaps (S6.15+).
- `react-navigation` migration (dec-0010 trigger not fired).
- "All items" surface replacing Dashboard tile-list — deferred. Tap-to-log via Today tile + Lists module.

### Sprint test (NS-3 / NS-6, from prep doc)

Dogfood new shell on-device — drawer opens/closes from every screen; module-rail lands user on each module surface; identity slot displays correctly. No regressions on Xa picker (BottomSheet stays ad-hoc; picker continues to mount on Landing FAB). Shell stability gate: no flicker / wrong-z-index / overlay leaks when drawer + bottom-sheet co-mount.

### Re-read at start of implementation chat

Standard:
1. `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md`, `docs/invariants.md`
2. This file (`docs/sessions/conversation-design-foundation-impl/running.md`) — full plan + locked answers
3. `docs/sessions/M1-S6.12-prep.md` — Bundle §1-§5 resolutions (drawer body Option C, identity-slot content, co-mount semantics)

Decisions:
4. `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-18 design-foundation insert + key_lock #9
5. `docs/decisions/0009-new-picker-bottom-sheet.md` — picker BottomSheet posture (already shipped Xa)
6. `docs/decisions/0020-ui-object-storage.md` — UI artifacts as objects (CR14; M1 hardcoded, no writes)

Design canvases:
7. `docs/design/project/CLAUDE.md` — design-system rules (geometric glyphs only, hue map, module-rail disambig §6)
8. `docs/design/project/nav.jsx` — Direction C drawer canonical (DirC + ModuleNav)
9. `docs/design/project/drawer-variants.jsx` — refinement #1 (identity slot) + #3 (footer gear); `DrawerRefined` chrome
10. `docs/design/project/landing-modulerail.jsx` — `ModuleRailLanding` + `WidgetTile` + `allTiles` 6-tile array (lines 394-401)
11. `src/theme/tokens.ts` — hues confirmed present
12. `src/App.tsx` current state — route stack pattern, BackHandler wiring
13. Xa outcomes (S6.11 commit `9be844b`) — picker BottomSheet + form chrome for drawer co-mount design

### TodoWrite tasks

Will be created at top of implementation chat per `/pm-sprint-start` Step 5. Shape (locked here for re-derivation):

1. Add `src/lib/moduleNav.ts` (canonical 6-module list).
2. Add `src/lib/landingTiles.ts` (6-tile config + preview sources).
3. Add `src/components/drawer/DrawerSection.tsx`.
4. Add `src/components/drawer/IdentitySlot.tsx`.
5. Add `src/components/drawer/MyDashboardsSection.tsx`.
6. Add `src/components/drawer/ModulesSection.tsx`.
7. Add `src/components/drawer/FooterGearRow.tsx`.
8. Add `src/components/drawer/DrawerSheet.tsx` (gesture + animation + co-mount auto-dismiss).
9. Add `src/screens/ModulePlaceholder.tsx`.
10. Add `src/components/landing/WidgetTile.tsx`.
11. Add `src/screens/Landing.tsx` (6 tiles + FAB + ☰).
12. Edit `App.tsx` — flip ROOT_ROUTE, add module routes, mount Drawer+Picker at root.
13. Edit `src/screens/GlobalSettings.tsx` — add dev "Practice widget" link.
14. Delete `src/screens/Dashboard.tsx`.
15. Tests: drawer co-mount auto-dismiss; module nav constant shape.
16. Typecheck (`tsc`) + Jest green.
17. Phone smoke per CR8 (drawer opens from Landing; module routes reachable; picker still works from FAB; tap-to-log via Today tile).
18. `/pm-sprint-wrap M1-S6.12`.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
