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
- **Setup is complete** (2026-05-01) — all toolchain installed and verified
- **Next step: M1-S1** — Project skeleton + SQLite migration runner
- No code has been written yet beyond the default Expo template

## Tech Stack
- React Native + Expo (managed workflow, TypeScript)
- SQLite via `expo-sqlite` (no cloud, no Supabase in Phase 1)
- NFC via `react-native-nfc-manager`
- Local notifications via `expo-notifications`
- Dev loop: Expo Go on physical Android phone over Wi-Fi

## Critical Rules
1. **Read `CONTEXT.md` at the start of every session.** It has the architectural principles (§3), the schema (§4), implementation conventions like FK pragma, ID generation, indexes (§7), and the dev plan (§8).
2. **Items are universal** — no separate tables for lists, habits, tasks. Everything is an `items` row with `behaviors[]`.
3. **Behaviors drive logic, labels drive display.** Never mix these.
4. **Everything is event-sourced through `action_logs`.** Current state is derived from the log, never by mutating a field.
5. **Migrations are append-only.** Never edit a migration after it's run. Add new numbered files.
6. **JSON in SQLite = TEXT columns.** `JSON.stringify` on write, `JSON.parse` on read.
7. **Stay inside Expo's managed workflow.** Only suggest ejecting or dev clients when a feature genuinely requires native code Expo Go can't run.
8. **One session = one working feature on the phone.** If scope is too big, cut it and ship what works.
9. **Tests before integrations.** Write Jest tests against in-memory SQLite for data layer logic (especially goals and active-goal resolution).
10. **Don't normalize behaviors into their own table yet.** Stay with `behaviors[]` + `behavior_config` JSON until a real query proves it's needed.

## Milestone Plan (M1 Sessions)
| Session | Goal |
|---|---|
| **M1-S1** | Project skeleton + SQLite migration runner. Show "DB ready" on screen. |
| **M1-S2** | Seed behaviors + create-item form. Item appears on dashboard. |
| **M1-S3** | Tap-to-log. Write to `action_logs`, update card visually. |
| **M1-S4** | NFC. Register tag, scan-to-log (second input channel before adding org layers). |
| **M1-S5** | Lists. Items with `list` behavior, memberships, cycle detection. |
| **M1-S6** | Labels. Three-layer system end-to-end. |
| **M1-S7** | Goals. Daily goal on items, progress display, active-goal resolution. |
| **M1-S8** | Local notifications for `alertable` items. |
| **M1-S9** | JSON export of all tables. |
