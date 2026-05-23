# Conversation handoff: ts-normalization-fix

Wrapped: 2026-05-23 (permanent)
Running doc: `docs/sessions/conversation-ts-normalization-fix/running.md`

---

## What's done

- App-wide timestamp audit completed via `cavecrew-investigator` — 5-bucket inventory (GEN / STORAGE / DAO writes / COMPARE / DISPLAY) confirms storage convention (CONTEXT.md §7 UTC ISO) is intact; bugs were at boundaries.
- Root cause identified: calendar-day arithmetic computed via `getUTC*` while `action_logs.actioned_at` is UTC instant — east-of-UTC user logging late-local-evening drifts into tomorrow's UTC day window → "missed today" + Calendar wrong cell.
- New `src/lib/dates.ts` introduces calendar-day layer (`localDayKey`, `localTodayKey`, `localDayStartIso`, `localDayEndIso`, `todayLocalMidnightISO`). Storage layer untouched.
- `src/derivations/lib/periodWindow.ts` rewritten — `windowBounds(asof, period)` returns UTC instants that bracket the user's LOCAL day/week/month.
- Display surfaces fixed: `GoalsCalendar.buildGrid` uses local getters; `GoalsBreakdown` replaces `.slice(0,10)` w/ `localDayKey()` for Calendar days[] + `formatPeriodLabel`.
- `GoalEditorSheet` band-aid removed — now imports canonical helper.
- Jest TZ pinned to UTC via `cross-env` in `npm test` script (Node caches TZ before `setupFiles` runs; `jest.setup.js` is defensive backstop only).
- 412/412 jest pass; tsc clean.

## What's next

- **Phone-smoke (CR8 gate)** carries forward as user-side validation outside this thread:
  1. Calendar grid day numbers match local month (May 1 upper-left, not Apr 30).
  2. Tap log late local-evening (>9pm) → goal shows met today, not missed.
  3. GoalEditor Starts row default = today's local date.
  4. Calendar ↔ Table view show identical day labels.
- If smoke surfaces regressions: open fresh `/pm-conversation-start ts-normalization-fix-followup` (don't reopen this one — permanent-wrapped).
- Drift flags below remain user-discretionary (CONTEXT.md §7 subsection + invariants.md candidate).

## Files touched

- `src/lib/dates.ts` (new) — calendar-day helpers.
- `src/lib/__tests__/dates.test.ts` (new) — helper coverage.
- `src/derivations/lib/periodWindow.ts` — local-aware windowBounds.
- `src/components/item/GoalsCalendar.tsx` — local getters in `buildGrid`.
- `src/screens/GoalsBreakdown.tsx` — `localDayKey()` for Calendar days[] + formatPeriodLabel.
- `src/components/forms/GoalEditorSheet.tsx` — removed band-aid; imports `todayLocalMidnightISO` from `src/lib/dates`.
- `jest.config.js` — added `setupFiles`.
- `jest.setup.js` (new) — TZ backstop + rationale comment.
- `package.json` — `test` script uses `cross-env TZ=UTC jest`; +1 devDep `cross-env`.

## Files to read first (next agent)

1. `docs/sessions/conversation-ts-normalization-fix/running.md` — convo state.
2. `src/lib/dates.ts` — canonical calendar-day API.
3. `src/derivations/lib/periodWindow.ts` — local-aware boundaries.
4. `docs/sessions/M1-S7.5-prep.md` "Phone-smoke results (2026-05-21, T7 gate)" — original symptom + user dogfood evidence.
5. `CONTEXT.md` §7 Implementation conventions — UTC ISO storage lock (unchanged).

## Key locked conventions / decisions

- **Storage layer unchanged.** All `_at` columns remain UTC ISO instants per CONTEXT.md §7 + mig_001 lock.
- **Calendar-day layer canonical via `src/lib/dates.ts`.** Any new "what day did this happen" / "what's today" / "iterate days in month" code must use these helpers. Direct `getUTC*` for day arithmetic is a regression.
- **`windowBounds` returns LOCAL day/week/month bounds expressed as UTC instants.** Downstream SQL `WHERE actioned_at >= ? AND actioned_at <= ?` continues to work — UTC instant vs UTC instant compare.
- **`quickPickResolve` + `DateTimePickerSheet` left untouched.** Moment-in-time intent; `setHours()+.toISOString()` is the correct pattern for "8pm tonight local" → UTC ISO.
- **Jest TZ pinned UTC via `cross-env`.** Tests stay deterministic + existing assertions remain valid (local == UTC under pin).

## Out of scope (queued separate)

- `pd-skip_reason` occurrence lookup (`currentStreak.readSkipReasonAt`) uses SQLite `datetime(?, '+1 day')` on `original_slot`. Works correctly when both sides are UTC instants of local-day boundaries. If `original_slot` is ever stored as a "fake-UTC local-midnight" value, this drifts. Not exercised in current code paths; flag for future occurrence-materialization work (M1-S8.1 T3 carry).
- TZ-specific unit test (non-UTC TZ) — not added; phone-smoke covers real-TZ validation. If a CI matrix wants to exercise local-aware bounds, spawn a separate jest run w/ `TZ=America/New_York`.
- `docs/dogfooding-log.md` could log the user smoke evidence ("10:30pm EDT log → tomorrow") as the historical incident that triggered this audit — defer to user.

## Visuals

None — no HTML mocks rendered in this thread (pure code/test work).

## Drift flags surfaced

- `CONTEXT.md §7 Implementation conventions` — could append a "Calendar-day layer" subsection noting `src/lib/dates.ts` is canonical for day/week/month bucketing while UTC ISO stays the storage lock. Soft amendment; ask before edit (CLAUDE.md is high-impact per ANNOUNCE-first rule).
- `docs/invariants.md` — candidate new invariant: "Calendar-day arithmetic uses local TZ via `src/lib/dates.ts`; raw `getUTC*` for day boundaries is a regression." Currently a soft lock; could graduate at `/pm-sprint-wrap` Pass C if it survives M1-S8 without contradiction.

## Suggested startup prompt for new chat

> Resuming `ts-normalization-fix` after phone-smoke. Read `docs/sessions/conversation-ts-normalization-fix/handoff.md` then running doc. If smoke passed: commit (subject `fix: local-TZ calendar-day arithmetic across goal surfaces`) + `/pm-conversation-wrap` permanent, then evaluate drift flags (CONTEXT.md §7 amendment + invariants.md candidate). If smoke failed: file findings in running doc `## Parked` + fix in this thread.
