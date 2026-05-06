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
Recurring-event tracker with stateful timers and tap-to-log mechanics. See `CONTEXT.md` for the full design rationale and data schema (with prose); see [docs/data-model.md](docs/data-model.md) for an at-a-glance ER diagram and per-entity blurbs.

## Current Status
- **Last completed:** M1-S6 (Labels) — 2026-05-04.
- **Next:** M1-S7 (Goals) — plan TBD.
- **Sprint history:** `git log --oneline --grep='^S[0-9]'` for the per-sprint commits.
- **Full milestone plan:** [docs/milestone-plan.md](docs/milestone-plan.md).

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
Full statements + tension tests in `docs/NORTHSTAR.md`. Read when invoking `/pm-decision-explore` or when an option may be in tension with one. Past decisions are recorded in `docs/decisions/` (queryable by `sprint:` frontmatter; index at `docs/decisions/README.md`).

## Workflow conventions

Operational workflow lives in **[docs/workflow.md](docs/workflow.md)** — the full doc + skill catalog, routing tables, and conversation/sprint lifecycle rules. CLAUDE.md (this file) holds the *invariants*; workflow.md holds the *operational rules*; memory holds *per-user preferences*. No content duplication across the three. When workflow.md and CLAUDE.md disagree, CLAUDE.md wins.

**Standing behavior rules** (B1–B4):

- **B1. Triage placement proactively.** When a thought / friction / idea / decision surfaces, decide where it goes (brainstorm-queue / backlog / forward-plan / decision / drop), write it, announce. Don't ask "where should this go?" User redirects if wrong. **Confidence floor:** if <70% sure, default to brainstorm-queue `idea` type (cheapest container). **Announce-first** for high-impact docs (CLAUDE.md, NORTHSTAR.md, decisions/, data-model.md) — confirm before writing. Everything else: write-then-announce.
- **B2. Drafts go to files, not chat.** When proposing edits to a doc, write the draft directly to the target file (or to the active conversation's `## Drafts` section if iteratively shaping). Announce path + diff range. Don't paste prose blocks asking "look good?" Exception: trivial 1–3 line single-file edits with no semantic risk may stay in chat. Speculative concept exploration ("what if we added X?") stays in chat until shape is real.
- **B3. Open a conversation handoff doc at the start of any non-trivial thread.** Threshold: ≥2 doc edits expected, OR >1 chat session, OR >1 skill invocation. Run `/pm-conversation-start {slug}` — kebab-case topic. Resume across chats with `/pm-conversation-resume {slug}`. Wrap with `/pm-conversation-wrap`.
- **B4. Skills are the sole writers to `docs/in-flight.md`.** Don't hand-edit. Skills maintain the 5 sections (Active conversations · Pending decisions · Active brainstorms · Forward-plan watch · Open story queues).

**Bloat discipline.** This file (CLAUDE.md) holds invariants only. Operational detail goes to workflow.md. Per-user preference goes to memory. Don't restate rules across surfaces — point. CLAUDE.md additions need to clear the bar of *every-session must-load*.

**Quick reference:** `/pm-help` prints the PM skill list. `/pm <free-form question>` routes when placement is unclear.

## Critical Rules
1. **Read `CONTEXT.md` at the start of every session.** It has the architectural principles (§3), the schema (§4), implementation conventions like FK pragma, ID generation, indexes (§7), and the dev-plan strategy / M2-M3+ outlook (§8). Sprint sequencing lives in [docs/milestone-plan.md](docs/milestone-plan.md).
2. **Items are universal** — no separate tables for lists, habits, tasks. Everything is an `items` row with `behaviors[]`.
3. **Behaviors drive logic, labels drive display.** Never mix these.
4. **Everything is event-sourced through `action_logs`.** Current state is derived from the log, never by mutating a field.
5. **Migrations are append-only.** Never edit a migration after it's run. Add new numbered files.
6. **JSON in SQLite = TEXT columns.** `JSON.stringify` on write, `JSON.parse` on read.
7. **Stay inside Expo's managed workflow.** Only suggest ejecting or dev clients when a feature genuinely requires native code Expo Go can't run.
8. **One session = one working feature on the phone.** If scope is too big, cut it and ship what works.
9. **Tests for critical logic.** Pure-logic functions (cycle detection, behavior merging, goal resolution rules) get Jest unit tests against injected dependencies — no SQLite shim today. When DAO SQL behavior carries a real bug class (e.g., active-goal resolution windows), set up `better-sqlite3` or similar at that point, not before. Component tests deferred until a UI bug class demands them.
10. **Don't normalize behaviors into their own table yet.** Stay with `behaviors[]` + `behavior_config` JSON until a real query proves it's needed.
11. **"Where were we?"** — when asked, synthesize from `git log -10`, the Current Status block, the structural docs ([docs/milestone-plan.md](docs/milestone-plan.md), [docs/data-model.md](docs/data-model.md), [docs/ui-map.md](docs/ui-map.md), [docs/backlog.md](docs/backlog.md), [docs/in-flight.md](docs/in-flight.md)), open decisions in `docs/decisions/`, active conversation handoffs (`docs/sessions/conversation-*-handoff.md`), and any active TodoWrite list. Don't fabricate state. If the synthesis is ambiguous, say so — better than guessing.
12. **Forward-plan notes** — when surfacing a note about a future sprint (e.g. "this lands in M1-S7"), invoke `/pm-sprint-plan-add` to append to `docs/sessions/M{X}-S{Y}-prep.md` and mirror to `docs/in-flight.md` Forward-plan watch. Lazy-creates the prep doc. Announce the write so the user can object. Don't ask "where should this go?" — pick the sprint, write, accept redirection.
13. **Backlog scan at sprint start** — read `docs/backlog.md` and surface entries whose **Trigger** line matches what the sprint is about to touch. If an entry's trigger fires and the choice has north-star tension or cascading dependencies, escalate to `/pm-decision-explore`; otherwise just include it in the sprint plan.
14. **Dev-client build escalation.** If `npx expo run:android` fails twice in a row with errors that aren't an obvious one-line fix, switch to `eas build --profile development --platform android` rather than dig further. Cloud builds are cheaper than a Gradle debugging spiral. (User memory: `dev_client_build_escalation.md`.)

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

### Interaction model
Two-tap-to-act with a visible armed state; long-press = quick-details peek; NFC scans = right-half tap. Destination surfaces are behavior-typed. Full spec in [decision 0003](docs/decisions/0003-interaction-model.md).

### Working with designs
- Don't copy the prototype's HTML/CSS/JSX structure verbatim — match the visual output, rebuild as RN components
- Token values (colors, type, spacing, radii, shadows) are canonical; reference them via `src/theme/tokens.ts`
- The `docs/design/project/screens-v2.jsx` file is the v2 (dense rows) screens — Dashboard, Item Detail, Goal Editor, Create form, widget surfaces. Use it as the visual target for S3 and beyond.
