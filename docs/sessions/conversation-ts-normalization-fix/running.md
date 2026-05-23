# Conversation: ts-normalization-fix

Started: 2026-05-21

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Retro-open after audit complete + fix scope locked. Triggered by S7.5 phone-smoke FAIL #3 (Step 3 backfillable goals showed wrong day; user reported "Calendar and Table dont line up"). Investigator inventoried every timestamp surface (`cavecrew-investigator` run completed). Findings:

**Storage = fine** (CONTEXT.md §7 + mig_001 lock UTC ISO; 13/13 DAO writes comply via `new Date().toISOString()`).

**4 fix sites + 1 helper:**
1. `src/lib/dates.ts` (new) — `localMidnightISO()`, `localDateOf(iso)`, `formatLocalDay(iso)`. Bans `setHours()+toISOString()` pattern by replacing the use sites.
2. `src/components/forms/GoalEditorSheet.tsx:46-50` — already band-aided. Replace inline `todayLocalMidnightISO` w/ helper import.
3. `src/lib/quickPickResolve.ts:35-37` — replace `setHours()+.toISOString()` w/ helper.
4. `src/components/forms/DateTimePickerSheet.tsx:33,85` — same.
5. `src/components/item/GoalsCalendar.tsx:110-121` — replace `getUTCFullYear/getUTCMonth/getUTCDate` w/ local getters via helper. Day labels match user's local day.

**Decision:** keep `goal.starts_at` as ISO column (no migration). Semantic convention = "local midnight ISO of user's calendar day". Helper enforces. Audit derivations (`goalMet`, `currentStreak`, `attendancePct`, `periodWindow`) confirm they don't break under this convention (string-compare on UTC ISO works regardless of TZ slant since all writes share the convention).

**Test plan:** Jest unit tests on helpers (pure functions, fast). Phone-smoke on Goals surfaces (Calendar/Table align, no date drift, today-pick correct).

**Status:** about to implement.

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
