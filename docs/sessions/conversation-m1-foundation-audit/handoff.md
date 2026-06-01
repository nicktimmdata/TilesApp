# Conversation handoff: m1-foundation-audit

Wrapped: 2026-05-31 (temp)
Running doc: `docs/sessions/conversation-m1-foundation-audit/running.md`

---

## What's done

- Audited 7 load-bearing invariants of the data-model / event-sourcing foundation. Verdict: **foundation is engineering-sound + disciplined**; the quality collapse that got the prior dev fired is UI-layer + a "declare-done-without-verifying" habit, NOT the data model. Full report: `findings.md`.
- Cracks dispositioned: 🟠 `migration_018` made replay-safe + regression test (9/9 verified, `5afd3e6`); 🔴 materialization-unreachable-in-prod corrected + deferred + filed; 🟡 occurrence list-pollution bundled into that ticket; ⚪ goals rebuildability confirmed already-proven (rebuild-canary phase 3.5) + `CONTEXT.md`/`data-model.md` doc-drift corrected.
- Plan audit: the M1 plan isn't missing sprints — its ✓-done markers are inflated by built-but-unwired foundation (people, UI-objects, materialization — all consciously deferred). Only real in-flight gap = create/edit screens (S7.8).
- Culture fix landed: **CLAUDE.md CR15 "done = phone-smoked"** (`54e3457`).
- Dead-behaviors cleanup filed (backlog Needs-triage).

## What's next

- **#1: finish the create/edit screens (S7.8)** — runs in a FRESH window via `/pm-conversation-resume bottom-sheet-ux-pattern` (that handoff refreshed with a 5-item fix-list + mock-first / done-smoked gates).
- Then real M1 sprints as planned: S8 notifications → S9 export → S10 views, each phone-smoked before done.
- Freeze new foundation; parked over-build stays parked until dogfood proves need.
- Filed Build-when to pull when ready: "Wire recurrence materialization to the production tap path."

## Files touched

- `migrations/sqlite/migration_018_property_defs_ownership.sql` — idempotent / replay-safe.
- `src/db/__tests__/migration_018.test.ts` — +replay regression test.
- `src/db/tapDispatcher.ts` — KNOWN-GAP marker (materialization unreachable in prod).
- `CLAUDE.md` — CR15 done=phone-smoked.
- `CONTEXT.md` — :206 stale `recurring_habit` filter example → `scheduled`.
- `docs/data-model.md` — :496 materialization "built, NOT wired" + warning note.
- `docs/backlog.md` — materialization Build-when + dead-behaviors Needs-triage.
- `docs/sessions/conversation-m1-foundation-audit/{running,findings}.md` — audit record.
- `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md` — refreshed for S7.8 resume.

## Files to read first (next agent)

1. `docs/sessions/conversation-m1-foundation-audit/findings.md` — full audit + severity-ranked cracks.
2. `running.md` — State + Resolution block + M1 path.
3. `docs/backlog.md` — the 2 filed entries (materialization Build-when, dead-behaviors Needs-triage).

## Key locked conventions / decisions

- **CR15: "done" = phone-smoked.** Nothing done / committed-as-complete / sprint-wrapped until phone-verified. Passing tests ≠ works in the app.
- Foundation verdict: data model is sound; scrutinize the UI; don't trust ✓-markers without a smoke.
- Materialization is unreachable in prod (deferred, filed) — recurring taps log-on-parent today; no occurrences created.

## Out of scope (queued separate)

- Create/edit screen finish → `conversation-bottom-sheet-ux-pattern` (fresh window).
- S8–S10 → their own sprints.
- Dead-behavior removal → backlog Needs-triage.
- Materialization wiring → backlog Build-when.

## Affected-files verification (Pillar 3)

No ADRs locked / amended this thread — N/A.

## Drift flags surfaced

- `CLAUDE.md` Current Status — reads optimistic vs audit reality ("nowhere near dogfooding"); correction is `/pm-sprint-wrap` territory, not this thread.
- No `data-model.md` / `NORTHSTAR.md` / `decisions/` edits owed — `data-model.md` already corrected in-thread (`d839b91`).

## Suggested startup prompt for new chat

> Reopen `m1-foundation-audit` only to pull a filed Build-when into a sprint, or to act on the dead-behaviors Needs-triage. The audit + fixes are complete (see this handoff). The active follow-on work is the create/edit screens — resume THAT via `/pm-conversation-resume bottom-sheet-ux-pattern`, not this thread.
