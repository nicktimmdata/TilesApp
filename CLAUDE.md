# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.# DevOpsConnect

## PROJECT SPECIFIC GUIDELINES BELOW ##################

# TilesApp — Claude Code Instructions

## Project Overview
Recurring-event tracker with stateful timers and tap-to-log mechanics. See `CONTEXT.md` for the full design rationale, data schema, and milestone plan.

## Current Status
- **Setup complete** (2026-05-01) — toolchain installed and verified
- **M1-S1 → M1-S3 complete** (2026-05-02) — SQLite migrations + 001_init schema; items DAO + design tokens; dashboard + create-item form; tap-to-log with two-tap interaction model and `action_logs` write path
- **M1-S4 + M1-S4.5 complete** (2026-05-03) — NFC stub (register/scan via dev "Simulate scan", `nfc_tags` DAO with insert-or-rebind, `handleScan` discriminated `ScanResult`, `primaryBehavior` extracted to `src/lib/behavior.ts`); navigation shell (drawer + module-led nav, header ⋯ context menu, fullscreen Global Settings, context-aware FAB, `Route[]` history stack with Android back), Manage NFC tags screen
- **M1-S4.6 complete** (2026-05-03) — Live NFC via dev client + EAS Build (escalated from local Gradle after silent NDK-install failure). App-level scan funnel: `runScan` lifted to App.tsx with 5s same-UID confirm + alert flow for unbound/archived/orphan/no-behavior; `onTagDetected` dispatcher routes to `runScan` or RegisterTag prefilled-UID overwrite based on active route. Drawer-relocated `__DEV__` sim (4 UID rows under MODULES). `react-native-nfc-manager` foreground listener + cold-start `getLaunchTagEvent`. RegisterTag: edit-existing prefill (loads item + label via `getTagByUid`), scan-while-open conflict prompt, post-save toast. Custom Expo config plugin `plugins/withNfcIntentFilter.js` for NFC `TAG_DISCOVERED` intent filter (Expo's `intentFilters` shorthand mangles non-`android.intent.*` actions — verified via `dumpsys`). Cold-start build awaiting install + verification.
- **M1-S5 complete** (2026-05-03) — Lists. `item_memberships` DAO with `addMembership`/`removeMembership`/`listChildren`/`listParents`/`getParentIds`/`getChildIdSet`; pure-function cycle detection (`src/lib/cycleCheck.ts`) with 10 Jest unit tests; ListDetail screen (NavShell stacked mode, FAB→Modal picker single-pick, ⋯ menu→stage-then-commit remove mode with Cancel/Done bottom action bar, Android back cancels); ItemDetail bare placeholder with "Lists this item is in" cross-link; Dashboard `handleDetail` routes by behavior (list→ListDetail, else→ItemDetail). NavShell extended with `mode: 'view' | 'stacked'`. ContextMenu rows now auto-close on press. Jest setup minimal (ts-jest, no SQLite shim). `source_list_id` threaded on logs from inside ListDetail.
- **Next: M1-S6 (Labels)** — three-layer label system (`label_types` → `labels` → `label_assignments`); label management screen; chip component reused across surfaces.

## Tech Stack
- React Native + Expo (managed workflow, TypeScript)
- SQLite via `expo-sqlite` (no cloud, no Supabase in Phase 1)
- NFC via `react-native-nfc-manager` + custom config plugin `plugins/withNfcIntentFilter.js`
- Local notifications via `expo-notifications`
- Dev client: `expo-dev-client` (replaces Expo Go from M1-S4.6)
- Dev loop: dev-client APK on phone, Metro hot-reload over Wi-Fi (`npx expo start --dev-client`); EAS Build for APK rebuilds (escalation per CLAUDE.md)

## North Star

Six values to check product and data-model decisions against:
**Reusable & modular** · **Earn complexity** · **User mental model wins** · **State from events** · **Constraints in code** · **Local-first & dogfood-first**.
Full statements + tension tests in `docs/NORTHSTAR.md`. Read when invoking `/decision` or when an option may be in tension with one. Past decisions are recorded in `docs/decisions/` (queryable by `sprint:` frontmatter).

## Critical Rules
1. **Read `CONTEXT.md` at the start of every session.** It has the architectural principles (§3), the schema (§4), implementation conventions like FK pragma, ID generation, indexes (§7), and the dev plan (§8).
2. **Items are universal** — no separate tables for lists, habits, tasks. Everything is an `items` row with `behaviors[]`.
3. **Behaviors drive logic, labels drive display.** Never mix these.
4. **Everything is event-sourced through `action_logs`.** Current state is derived from the log, never by mutating a field.
5. **Migrations are append-only.** Never edit a migration after it's run. Add new numbered files.
6. **JSON in SQLite = TEXT columns.** `JSON.stringify` on write, `JSON.parse` on read.
7. **Stay inside Expo's managed workflow.** Only suggest ejecting or dev clients when a feature genuinely requires native code Expo Go can't run.
8. **One session = one working feature on the phone.** If scope is too big, cut it and ship what works.
9. **Tests for critical logic.** Pure-logic functions (cycle detection, behavior merging, goal resolution rules) get Jest unit tests against injected dependencies — no SQLite shim today. When DAO SQL behavior carries a real bug class (e.g., active-goal resolution windows), set up `better-sqlite3` or similar at that point, not before. Component tests deferred until a UI bug class demands them.
10. **Don't normalize behaviors into their own table yet.** Stay with `behaviors[]` + `behavior_config` JSON until a real query proves it's needed.
11. **"Where were we?"** — when asked, synthesize from `git log -10`, the Current Status block, recent decisions in `docs/decisions/`, and any active TodoWrite list. Don't fabricate state. If the synthesis is ambiguous, say so — better than guessing.
12. **Forward-plan notes** — when surfacing a note about a future sprint (e.g. "this lands in M1-S7"), append a one-liner to `docs/sessions/M{X}-S{Y}-prep.md` for that sprint. Create the file lazily if it doesn't exist. Announce the write in chat so the user can object.

## Milestone Plan (M1 Sessions)

This is the single source of truth for session ordering. NFC was moved up from its original sprint position so a second input source ships before list/label/goal layers depend on it.

| Session | Goal | Touches |
|---|---|---|
| **M1-S1** | Project skeleton + SQLite migration runner. Show "DB ready" on screen. | `migrations/sqlite/migration_001_init.sql`, `src/db/db.ts`, `src/db/migrate.ts` |
| **M1-S2** | Items DAO + create-item form + `behavior_types` seed. Item appears on dashboard. | `src/db/itemsDao.ts`, `src/screens/Dashboard.tsx`, `src/screens/CreateItem.tsx`, `migrations/sqlite/migration_002_seed_behavior_types.sql`, `src/lib/behavior.ts` |
| **M1-S3** | Tap-to-log. Write to `action_logs`, update card visually. | `src/db/actionLogsDao.ts`, `src/components/ItemRow.tsx`, `src/screens/Dashboard.tsx` |
| **M1-S4**   | NFC stub. Register tag screen, scan-to-log via dev "Simulate scan" trigger. Live NFC integration deferred to S4.6. | `src/lib/nfc.ts`, `src/db/nfcTagsDao.ts`, `src/screens/RegisterTag.tsx`, `src/lib/behavior.ts` |
| **M1-S4.5** | Navigation shell (drawer + module-led nav, header ⋯ context menu, fullscreen Global Settings, context-aware FAB) + Manage NFC tags screen + finish verifying register/scan/delete tag flows end-to-end. Per `docs/design/` v3 (Direction C). | `src/components/nav/*`, `src/screens/GlobalSettings.tsx`, `src/screens/ManageNFCTags.tsx`, App.tsx routing |
| **M1-S4.6** ✓ | Live NFC. `expo-dev-client` + `react-native-nfc-manager`, foreground + cold-start dispatch. Drops Expo Go. | `App.tsx`, `src/screens/RegisterTag.tsx`, `src/components/nav/Drawer.tsx`, `plugins/withNfcIntentFilter.js`, `app.json`, `eas.json` |
| **M1-S5** ✓ | Lists. Items with `list` behavior, memberships, cycle detection. | `src/db/membershipsDao.ts`, `src/lib/cycleCheck.ts` (+ test), `src/screens/ListDetail.tsx`, `src/screens/ItemDetail.tsx`, `src/components/nav/NavShell.tsx` (stacked mode) |
| **M1-S6** | Labels. Three-layer system end-to-end. | `src/db/labelsDao.ts`, label management screen, chip component |
| **M1-S7** | Goals. Daily goal on items, progress display, active-goal resolution. | `src/db/goalsDao.ts`, progress query, goals UI |
| **M1-S8** | Local notifications for `alertable` items. | `src/lib/notifications.ts` |
| **M1-S9** | JSON export of all tables. | `src/lib/export.ts` |

**Tests are per-session** (Critical Rule #9), not a separate milestone row. After M1-S9 ships, **stop and use the app for a week** — dogfooding notes drive M2 (see `CONTEXT.md` §8 closer + Milestone 2 sketch).

### Deferred / on-demand sessions

Not on the critical path; pull off the shelf when a trigger condition fires.

| Session | Goal | Trigger |
|---|---|---|
| **M1-S4.7** | NFC polish: install build #3 APK ([link](https://expo.dev/accounts/nicktimmdata/projects/TilesApp/builds/67832cdd-715b-4a9b-b1d0-1909c3e188d2)) and verify cold-start dispatch (Samsung NFC default-handler chooser may need user action); multi-binding redesign (split `nfc_tags` → `nfc_tags(id, tag_uid UNIQUE, label)` + `nfc_tag_bindings(id, tag_id, item_id, started_at, ended_at)`, lock UID on edit, ManageNFCTags row = one tag with N targets, RegisterTag becomes multi-select picker, `handleScan` loops over bindings); fix scan-conflict re-prompt (string-equal `prefilledUid` skip in RegisterTag's useEffect). | Cold-start: when ready to debug Samsung defaults. Multi-binding: when list/label/goal layers stress the 1:1 binding model, OR when user wants "one sticker triggers N items" UX. See CONTEXT.md §11 entries for full detail. |

### Dev-client build mode (M1-S4.6 onward)

S4.6 drops Expo Go for a local dev client (`npx expo run:android`). Subsequent sessions hot-reload JS; only native dep changes trigger rebuilds.

**Escalation trigger** (surface this at the start of every M1 session from S4.6 on, so the user remembers to watch for it): if local `expo run:android` fails twice in a row with errors that aren't an obvious one-line fix, switch to EAS Build (`eas build --profile development --platform android`) rather than dig further. Cloud builds are cheaper than a Gradle debugging spiral.

## Design

The visual design lives in `docs/design/` — Claude Design handoff bundles. The agreed layout direction is **dense rows** (v1+v2, 2026-05-02), with **D3 (mixed board)** ideas reserved for widgets and featured surfaces. Navigation is **Direction C — drawer + module-led nav** (v3, 2026-05-03).

### Source of truth
- `docs/design/README.md` — handoff instructions from Claude Design
- `docs/design/chats/chat1.md` — theming/dense-rows rationale; **read for layout decisions**
- `docs/design/chats/chat2.md` — navigation (Direction C) rationale; **read for nav decisions**
- `docs/design/project/tokens.js` — canonical token spec (web/CSS form)
- `src/theme/tokens.ts` — RN-compatible port of the tokens; **import from here in code**
- `docs/design/project/tiles-components.jsx`, `screens-v2.jsx` — web prototypes for layout; reference for *visual* output only, not for structure
- `docs/design/project/nav.jsx`, `menu-shared.jsx`, `menu-surfaces.jsx` — v3 nav prototypes (Drawer, ContextMenu, GlobalMenu, BottomSheet primitives)
- `docs/design/project/TilesApp Theming.html` — current canvas (v3, dense rows + nav). Archives: `v1.html`, `v2.html`, `TilesApp Menus (archive).html`

### System decisions (all locked)
- Cool slate-on-paper neutrals; both light and dark modes ship as tokens
- 6 behavior hues mapped 1:1 to `behavior_types`: teal=recurring_habit, indigo=list, amber=alertable, plum=scheduled, olive=countable, slate=checklist
- Type pairing: Inter Tight (UI) + JetBrains Mono (timers/counts/timestamps). Not yet bundled via `expo-font` — components fall back to system fonts until loaded
- 8pt grid for spacing, 8pt radii (gentle 8px corners on tiles)
- Family-ready: separate 5-color people palette kept distinct from behavior hues

### Interaction model — settled (2026-05-02)
Two-tap-to-act, with a visible armed state. No accidental writes.

- **Tap 1** (anywhere on a row/tile) — *arms* the row. An overlay appears showing two affordances: `(i)` on the left half, `(+)` on the right.
- **Tap 2 on left half** — open *full detail / dashboard view* for the item.
- **Tap 2 on right half** — log entry; row pulses with a soft-green success wash and the "Xm ago" label refreshes.
- **Long-press** (any state) — *quick details* peek (back-side stats).
- Armed state disarms on a 3s timeout, on a tap-elsewhere (another row or blank space), and is mutually exclusive across rows (arming row B disarms row A).
- NFC scans funnel through the same `logAction` as a right-half tap (S5).

**Destination surfaces are behavior-typed.** Both *quick details* (long-press) and *full detail* (left-half tap) render content shaped by the item's behaviors — a `recurring_habit` shows streak/frequency, a `scheduled` (date-timer) shows time-remaining, an `alertable` shows next-fire + ack history, etc. Each behavior contributes its own quick-stats and dashboard fragments. See `CONTEXT.md` §4 (`behavior_types`) — *Per-behavior UI surfaces*. Both surfaces are stubbed in S4 (Alert placeholder) and filled in per-behavior in later sessions.

### Working with designs
- Don't copy the prototype's HTML/CSS/JSX structure verbatim — match the visual output, rebuild as RN components
- Token values (colors, type, spacing, radii, shadows) are canonical; reference them via `src/theme/tokens.ts`
- The `docs/design/project/screens-v2.jsx` file is the v2 (dense rows) screens — Dashboard, Item Detail, Goal Editor, Create form, widget surfaces. Use it as the visual target for S3 and beyond.
