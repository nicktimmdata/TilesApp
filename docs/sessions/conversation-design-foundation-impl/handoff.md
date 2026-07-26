# Conversation handoff: design-foundation-impl

Wrapped: 2026-07-26 (permanent)
Running doc: `docs/sessions/conversation-design-foundation-impl/running.md`
Side-quest of: `conversation-design-rework-plan`

---

## What's done

- **M1-S6.12 Design Foundation SHIPPED 2026-05-18.** The navigation shell every future M1 screen renders inside: Direction C drawer + Landing 6-tile module-rail.
- 11 files added, 4 edited, `src/screens/Dashboard.tsx` deleted. 287/287 tests green (+7 new: `coMountRule` + `moduleNav` shape); tsc clean.
- Phone-smoked on device, including a status-bar regression fix (`paddingTop` via NavShell convention on Landing / ModulePlaceholder / DrawerSheet).
- All 7 Step-3 unknowns resolved and recorded in the running doc: Dashboard retired (#1), placeholder shape Option D (#2), practice widget → GlobalSettings dev section (#3), 6-entry drawer Modules (#4), PickerSheet lifted to App.tsx root (#5), Browse-modules noop-greyed (#6), no new tokens needed (#7).
- `docs/milestone-plan.md:26` carries the ✓ S6.12 entry; S6.13 (Xb) / S6.14 (Xc) renamed and re-scoped per dec-0024 Amendment 2026-05-18.

## What's next

- Nothing in this thread. The shell is the substrate for **M1-S6.15+ incremental design swaps** (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder — one surface per sprint), which run in their own sprints.
- Parent thread `design-rework-plan` remains the canonical home for design locks and is still temp-wrapped.

## Files touched

- `src/components/drawer/{DrawerSheet,IdentitySlot,DrawerSection,MyDashboardsSection,ModulesSection,FooterGearRow}.tsx` — drawer shell (6 new).
- `src/screens/Landing.tsx` + `src/components/landing/WidgetTile.tsx` — module-rail surface.
- `src/screens/ModulePlaceholder.tsx` — shared empty state for Pinned/Calendar/Inbox/Notes.
- `src/lib/moduleNav.ts` + `src/lib/landingTiles.ts` — canonical 6-module list + tile config.
- `App.tsx` — ROOT_ROUTE flipped dashboard→landing; module routes; drawer + picker co-mounted at root.
- `src/screens/GlobalSettings.tsx` — dev section w/ Practice-widget link.
- `src/screens/Dashboard.tsx` — DELETED.
- `docs/milestone-plan.md` — ✓ S6.12 entry; S6.13/S6.14 re-scope.

## Files to read first (next agent)

1. `docs/sessions/conversation-design-foundation-impl/running.md` — full plan + 7 locked answers.
2. `docs/sessions/M1-S6.12-prep.md` — Bundle §1-§5 resolutions.
3. `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-18 + key_lock #9.
4. `src/lib/moduleNav.ts` — the canonical module list any new surface must join.

## Key locked conventions / decisions

- **Landing is root.** `ROOT_ROUTE = landing`; Dashboard-as-landing is retired and the file is gone.
- **`moduleNav.ts` is the single source** for the 6-module set — drawer `ModulesSection` and `landingTiles` both read it. Adding a module means editing that one file.
- **Drawer + PickerSheet co-mount at App.tsx root**, drawer-open auto-dismisses picker via the `applyDrawerOpen` pure helper.
- **NavShell `paddingTop` convention** for status-bar clearance on any new root-level surface.
- **No `objects` / `object_settings` writes in M1** — single hardcoded Home per dec-0020 carve-out + CR14.

## Out of scope (queued separate)

- Module implementations for Pinned / Calendar / Inbox / Notes — placeholders only; land in S6.15+.
- Multi-dashboard create/save/switch + Saved Views drawer section → S10.
- `react-navigation` migration — dec-0010 trigger not fired.
- Settings sub-flow rewire; real M2 multi-user identity content.

## Affected-files verification (Pillar 3)

`dec-0024` — auditing only the entries this thread owns (Amendment 2026-05-18 design-foundation insert). Remaining manifest entries belong to the parent thread and the Xa/Xb/Xc sprints.

- ✅ `docs/milestone-plan.md#m1-sprint-slots` — landed (`docs/milestone-plan.md:26` ✓ S6.12 entry; `:27` S6.13/S6.14 shift).
- ✅ `docs/sessions/M1-S6.12-prep.md` — landed. REWRITE verified: header reads "M1-S6.12 — Design Foundation (Drawer + Landing) — prep".
- ✅ `docs/sessions/M1-S6.13-prep.md` — landed. RENAME-receive verified: "M1-S6.13 — Xb Scheduling".
- ✅ `docs/sessions/M1-S6.14-prep.md` — landed. RENAME-receive verified: "M1-S6.14 — Xc Quantity/Intent".

Totals: **4 landed / 0 missed / 0 partial.** Permanent-wrap gate clear.

Implementation spot-check: all 11 added files present on disk; `src/screens/Dashboard.tsx` confirmed absent.

## Drift flags surfaced

- **None blocking.** `docs/ui-map.md` already carries the new surfaces (`:18` Landing "root · 6-tile module-rail", `:37` Boot→Landing, `:39` FAB→picker, `:40` Today-tile row tap) — no drift.
- `docs/data-model.md` — no schema change this thread (UI-only).
- `docs/NORTHSTAR.md` — no tension; NS-3 (reusable/modular) is what `moduleNav.ts` centralization serves.

## Visuals

No staging files in `docs/design/handoff-drafts/` match this slug — the thread consumed canonical artifacts from `docs/design/project/` (`nav.jsx`, `drawer-variants.jsx`, `landing-modulerail.jsx`) rather than producing new renders. Nothing to triage.

Totals: 0 promoted / 0 kept / 0 deleted.

## Suggested startup prompt for new chat

> Thread is permanently closed — do not resume. The S6.12 design-foundation shell (Direction C drawer + Landing module-rail) is shipped and load-bearing. If you're building a new surface, read `src/lib/moduleNav.ts` first (canonical 6-module list) and follow the NavShell `paddingTop` convention. Incremental surface swaps live in M1-S6.15+ sprints; design locks live in the parent thread `conversation-design-rework-plan`.
