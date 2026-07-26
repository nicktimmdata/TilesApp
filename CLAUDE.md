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

Project invariants. Pair with:

- **[CONTEXT.md](CONTEXT.md)** — architecture, schema, conventions (Critical Rule 1).
- **[docs/workflow.md](docs/workflow.md)** — operational rules + doc/skill catalog.
- **[docs/NORTHSTAR.md](docs/NORTHSTAR.md)** — six product values + tension tests.
- **`~/.claude/.../memory/`** — per-user preferences and feedback.

**Precedence when surfaces disagree:** CLAUDE.md > workflow.md > memory. CLAUDE.md is invariants; workflow.md is operational; memory is per-user. No content duplication across them — each owns its lane.

**Don't see what you need here?** Check workflow.md (how-we-work), CONTEXT.md (architecture), `/pm-help` (skill list), `/pm <question>` (placement router).

## Interaction style

User is a busy PM, often responding from phone or mid-multitask. Tune output for low-cognition skim:

- **Chunk by default.** Smallest useful unit per turn. Let user pull more. Default cap: ≤25 lines per response when iterating.
- **One theme per response.** Multiple sections / topics / questions in one turn = violation. If tempted to send a wall, send one piece and ask "next?" instead.
- **Prefix unavoidable long blocks** with a 2-line "how to approach" header — name structure, recommend reading order. Example: *"Long block. Part 1 = X, Part 2 = Y. Skim X, read Y, back to X. Questions at the end — answer those first."*
- **Caveman mode often active.** Drop articles/filler/pleasantries when on. Code/commits/security still written normal.
- **Don't narrate plans before acting.** Auto mode: act; one-line update at key moments. End-of-turn: one or two sentences, what changed + what's next.

(Backed by memory: `feedback_text_block_discipline.md`, `feedback_caveman_terse.md`.)

## Project Overview

Recurring-event tracker with stateful timers and tap-to-log mechanics. Full design rationale + data schema in [CONTEXT.md](CONTEXT.md); ER diagram + per-entity blurbs in [docs/data-model.md](docs/data-model.md).

## Current Status

- **Last completed:** M1-S7.5 (Goals follow-up half-sprint — shipped 2026-05-21 via `/pm-sprint-start` Path B + `/pm-sprint-wrap`: ItemHistory full-screen route — per-item `action_logs` feed w/ color-bullet rows + All/Logs/Edits/Lifecycle filter chips + tap-expand JSON modal + Show-internals toggle + cap-200 + Load-older pagination; ItemDetail ⋯ menu — migrated single `Edit` action into 2-entry ContextMenu (Edit, View history) via existing `src/components/nav/ContextMenu.tsx`; Backfillable goals — `GoalEditorSheet.tsx` Starts row promoted to top-level (out of MoreOptions) + today-default via new `src/lib/dates.ts` `todayLocalMidnightISO()` helper (local YYYY-MM-DD + UTC midnight suffix, band-aid for wider date-norm audit); ADR `revisit_at` bumps (dec-0014/0016 → M2-dogfood, dec-0017 → post-M1-S8, dec-0019 → M1-S8.1); 4 S7 mocks graduated to `docs/design/project/`; ItemDetail theme fix — hardcoded `colors.light` swapped to `useColorScheme()` to match GoalProgressChip / GoalsTile / GoalsCalendar. **Deferred to M1-S8.1:** T3 `quickaction_skip_materialize_on_demand` (`pd-skip_reason` occurrence-only; materialize-on-demand subsystem needed). **P0 follow-up:** wider date-normalization audit (Calendar / Table / attendancePct / actioned_at UTC drift — user smoke evidence: 10:30pm EDT logs land in tomorrow's UTC window). 401/401 jest standalone (intermittent suite-pollution carries from S7); tsc clean; phone-smoke 3/4 PASS w/ Step 3 narrow fix landed via JSX golden-path checklist. — 2026-05-23.
- **Next:** M1-S8.1 (Notification infrastructure — `expo-notifications` permission flow + `alertable` items scheduling/cancel/fire; T3 `quickaction_skip_materialize_on_demand` wiring carries forward; date-normalization audit thread runs in parallel as own convo).
- **Sprint history:** `git log --oneline --grep='^S[0-9]'`.
- **Full milestone plan:** [docs/milestone-plan.md](docs/milestone-plan.md).

(Updated by `/pm-sprint-wrap` on every sprint close.)

## Tech Stack

- React Native + Expo (managed workflow, TypeScript)
- SQLite via `expo-sqlite` (no cloud, no Supabase in Phase 1)
- NFC via `react-native-nfc-manager` + custom config plugin `plugins/withNfcIntentFilter.js`
- Local notifications via `expo-notifications`
- Dev client: `expo-dev-client` (replaces Expo Go from M1-S4.6)
- Dev loop: dev-client APK on phone, Metro hot-reload over Wi-Fi (`npx expo start --dev-client`); EAS Build for APK rebuilds (escalation per Critical Rule 13)

## North Star

Six values to check product and data-model decisions against:
**Reusable & modular** · **Earn complexity** · **User mental model wins** · **State from events** · **Constraints in code** · **Local-first & dogfood-first**.

Full statements + tension tests in [docs/NORTHSTAR.md](docs/NORTHSTAR.md). Past decisions in `docs/decisions/` (per-ADR frontmatter `summary` / `key_locks` / `open_specifics` = index; `docs/decisions/README.md` has grep recipes).

## Workflow conventions

Operational rules + full skill catalog in **[docs/workflow.md](docs/workflow.md)**. Standing rules below — detail lives once, in workflow.md "Rules of engagement":

- **Triage proactively.** When a thought / friction / idea / decision surfaces, decide where it goes (brainstorm-queue / backlog / forward-plan / decision / drop), write it, announce. Don't ask "where does this go?" User redirects if wrong. Confidence floor <70% → default to brainstorm-queue `idea`. **Announce-first** for high-impact docs (this file, NORTHSTAR.md, decisions/, data-model.md) — confirm before writing. Everything else: write-then-announce.
- **Drafts to files, not chat.** When proposing edits to a doc, write the draft directly to the target file (or to `## Drafts` of the active conversation doc if iteratively shaping). Announce path + diff range. Trivial 1-3 line edits may stay in chat. Speculative concept exploration stays in chat until shape is real.
- **Conversation doc on non-trivial threads.** Open `/pm-conversation-start {slug}` reactively the moment you notice a thread has crossed the threshold without a doc — 2nd doc edit on a topic, OR 2nd skill invocation on a topic, OR a thread spanning >1 chat session. Retro-open is fine — the State block catches up. **Prefer `/pm-conversation-resume {slug}`** when a related handoff already exists and the new work continues that thread. Wrap with `/pm-conversation-wrap` — **default temp**; permanent only when the user explicitly says the thread is done permanently.
- **Read the doc header before writing.** Canonical docs (`docs/decisions/*`, `docs/backlog.md`, `docs/brainstorm-queue.md`, `docs/user-stories/README.md` + per-story files, `docs/dogfooding-log.md`, `docs/sessions/conversation-*/running.md`, `docs/sessions/M*-S*-prep.md`) name their writer skill at the top in a `**Writers:**` block. If a skill is named, route through it — direct Edit/Write drifts format, misses back-links, misses index updates.
- **Invariants gate.** Before surfacing any question, option, or proposal, scan `docs/invariants.md`. Contradicts → reject silently w/ cite (don't add to backlog / brainstorm / decisions). Resolved → answer inline w/ cite. Genuinely new → surface and route normally. Escape hatch: user explicitly says "file anyway" / "this probes invariant N". Source: `docs/invariants.md` (per-entry Trigger / Verdict / Cite / Example kill).

(The "don't ask where this goes" half of *Triage proactively* applies to *workflow placement* of surfaced ideas. Section 1's "ask when unclear" still applies to *code/spec ambiguity*. Different domains.)

**Bloat discipline.** This file holds invariants only. Operational detail → workflow.md. Per-user pref → memory. Additions need to clear "every-session must-load" bar.

## Critical Rules

1. **Read [CONTEXT.md](CONTEXT.md) at the start of every session.** Architectural principles (§3), schema (§4), implementation conventions (§7), dev-plan strategy (§8). Sprint sequencing in [docs/milestone-plan.md](docs/milestone-plan.md).
2. **Items are universal** — no separate tables for lists, habits, tasks. Everything is an `items` row with `behaviors[]`.
3. **Behaviors drive logic, labels drive display.** Never mix these.
4. **Everything is event-sourced through `action_logs`.** Current state is derived from the log, never by mutating a field.
5. **Migrations are append-only.** Never edit a migration after it's run. Add new numbered files.
6. **JSON in SQLite = TEXT columns.** `JSON.stringify` on write, `JSON.parse` on read.
7. **Stay inside Expo's managed workflow.** Only suggest ejecting or dev clients when a feature genuinely requires native code Expo Go can't run.
8. **One session = one working feature on the phone.** If scope is too big, cut it and ship what works.
9. **Tests for critical logic.** Pure-logic functions (cycle detection, behavior merging, goal resolution rules) get Jest unit tests against injected dependencies — no SQLite shim today. When DAO SQL behavior carries a real bug class (e.g., active-goal resolution windows), set up `better-sqlite3` or similar at that point, not before. Component tests deferred until a UI bug class demands them.
10. **Don't normalize behaviors into their own table yet.** Stay with `behaviors[]` + `behavior_config` JSON until a real query proves it's needed.
11. **"Where were we?"** — synthesize from `git log -10`, the Current Status block, structural docs ([docs/milestone-plan.md](docs/milestone-plan.md), [docs/data-model.md](docs/data-model.md), [docs/ui-map.md](docs/ui-map.md), [docs/backlog.md](docs/backlog.md)), `/pm-in-flight` (active-state index), open decisions in `docs/decisions/`, active conversation handoffs (`docs/sessions/conversation-*/handoff.md`), and any active TaskCreate list. Don't fabricate. If ambiguous, say so.
12. **Forward-plan notes** → `/pm-sprint-plan-add` (writes prep doc; lazy-creates). `/pm-in-flight` derives Forward-plan watch from prep docs at read time — no separate index to update.
13. **Dev-client build escalation.** If `npx expo run:android` fails twice in a row with errors that aren't an obvious one-line fix, switch to `eas build --profile development --platform android` rather than dig further. Cloud builds are cheaper than a Gradle debugging spiral. (User memory: `dev_client_build_escalation.md`.)
14. **UI artifacts (surfaces, modes, arrangements) are `objects`, not `items`.** Dashboards, modes, schemes, widgets = rows in `objects` with free-text `type`. Items are "things in user's life"; objects are "the app's arrangements of those things." Per-(surface × item) UI overrides live in `object_settings` with NULLable scope cols. `objects` + `object_settings` are direct-mutation, NOT event-sourced ([dec-0020](docs/decisions/0020-ui-object-storage.md) NS-4 carve-out; see [docs/invariants.md](docs/invariants.md) inv-001 carve-out). Setting keys are dev-controlled and registered in a resolver-side `PRECEDENCE` const; no catalog tables in Phase 1.

15. **"Done" = phone-smoked, not "impl complete."** Nothing is marked done / committed-as-complete / `/pm-sprint-wrap`'d until verified working on the device. Passing tests ≠ works in the app; "impl complete, smoke owed" is not done. (Sharpens CR8; learned the hard way in the 2026-05-31 foundation audit.)
16. **2-strikes debugging** — after 2 failed fixes for the same bug with no confirmed root cause, stop iterating. Spawn a fresh-context subagent to isolate root cause before making further edits.
17. **Confirm target before building** — before implementing a feature, state the target file/component/location. If placement is ambiguous, ask one clarifying question before proceeding.

## Design

Visual design lives in `docs/design/` (Claude Design handoff bundles). **File inventory, system decisions, working-with-designs guidance:** [docs/design/README.md](docs/design/README.md).

Locked direction: **dense rows** layout (v1+v2), **Direction C** navigation (drawer + module-led). Tokens canonical via `src/theme/tokens.ts`. Interaction model: two-tap-to-act, long-press = quick-details, NFC = right-half tap ([decision 0003](docs/decisions/0003-interaction-model.md)).
