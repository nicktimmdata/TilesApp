# Conversation handoff: m1-foundation-audit

Wrapped: 2026-07-26 (permanent)
Running doc: `docs/sessions/conversation-m1-foundation-audit/running.md`

---

## What's done

- Audited 7 load-bearing invariants of the data-model / event-sourcing foundation. Verdict: **foundation is engineering-sound + disciplined**; the quality regression is UI-layer + a "declare-done-without-verifying" habit, NOT the data model. Full report: `findings.md`.
- Cracks dispositioned: 🟠 `migration_018` made replay-safe + regression test (9/9 verified, `5afd3e6`); 🔴 materialization-unreachable-in-prod corrected + deferred + filed; 🟡 occurrence list-pollution bundled into that ticket; ⚪ goals rebuildability confirmed already-proven (rebuild-canary phase 3.5) + `CONTEXT.md` / `data-model.md` doc-drift corrected.
- Plan audit: the M1 plan isn't missing sprints — its ✓-done markers are inflated by built-but-unwired foundation (people, UI-objects, materialization — all consciously deferred). Only real in-flight gap = create/edit screens (S7.8).
- Culture fix landed: **CLAUDE.md CR15 "done = phone-smoked"** (`54e3457`).
- Dead-behaviors cleanup filed (backlog Needs-triage).
- **2026-07-26 (close-out):** materialization wiring forward-planned to **M1-S8.2** (Reminder UX) — S8.1 fires reminders off the recurrence rule and needs no occurrence rows; per-slot reminders ("remind me at the *noon* dose") do. Backlog Build-when entry kept as the detail pointer, stamped `**Slotted:** M1-S8.2`.

## What's next

Nothing owed by this thread. Downstream owners:

- **Create/edit screens (S7.8)** — `/pm-conversation-resume bottom-sheet-ux-pattern` (that handoff carries a 5-item fix-list + mock-first / done-smoked gates).
- **Materialization wiring** — pulled automatically at `/pm-sprint-start M1-S8.2` via the prep doc.
- **Dead behaviors** — sits in backlog Needs-triage until `/pm-backlog-explore` decides delete-vs-wire. No trigger; nothing blocked.
- **Freeze new foundation** — parked over-build (people, UI-objects) stays parked until dogfood proves need.

## Files touched

- `migrations/sqlite/migration_018_property_defs_ownership.sql` — idempotent / replay-safe.
- `src/db/__tests__/migration_018.test.ts` — +replay regression test.
- `src/db/tapDispatcher.ts` — KNOWN-GAP marker (materialization unreachable in prod).
- `CLAUDE.md` — CR15 done=phone-smoked.
- `CONTEXT.md` — :206 stale `recurring_habit` filter example → `scheduled`.
- `docs/data-model.md` — :496 materialization "built, NOT wired" + warning note.
- `docs/backlog.md` — materialization Build-when (+ `Slotted: M1-S8.2` stamp) + dead-behaviors Needs-triage.
- `docs/sessions/M1-S8.2-prep.md` — forward-plan note for the materialization wiring.
- `docs/sessions/conversation-m1-foundation-audit/{running,findings}.md` — audit record.
- `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md` — refreshed for S7.8 resume.

## Files to read first (next agent)

1. `docs/sessions/conversation-m1-foundation-audit/findings.md` — full audit + severity-ranked cracks.
2. `running.md` — State + Resolution block + M1 path.
3. `docs/sessions/M1-S8.2-prep.md` — where the materialization work now lives.
4. `docs/backlog.md` — the 2 filed entries (materialization Build-when, dead-behaviors Needs-triage).

## Key locked conventions / decisions

- **CR15: "done" = phone-smoked.** Nothing done / committed-as-complete / sprint-wrapped until phone-verified. Passing tests ≠ works in the app.
- Foundation verdict: data model is sound; scrutinize the UI; don't trust ✓-markers without a smoke.
- Materialization is unreachable in prod (deferred, slotted M1-S8.2) — recurring taps log-on-parent today; no occurrences created.

## Out of scope (queued separate)

- Create/edit screen finish → `conversation-bottom-sheet-ux-pattern` (fresh window).
- S8.1 notifications / S9 export / S10 views → their own sprints.
- Dead-behavior removal → backlog Needs-triage.
- Materialization wiring → `M1-S8.2-prep.md` forward-plan note (detail in backlog Build-when).

## Affected-files verification (Pillar 3)

No ADRs locked / amended this thread — N/A. Totals: `0 landed / 0 missed / 0 partial`. Permanent-wrap gate clear.

## Drift flags surfaced

- `CLAUDE.md` Current Status — still reads "Last completed: M1-S7.5 … 2026-05-23" and its optimistic dogfood framing; doesn't reflect the audit verdict ("nowhere near dogfooding") or CR15. Correction is `/pm-sprint-wrap` territory, not this thread. **Not auto-edited** (announce-first doc).
- No `data-model.md` / `NORTHSTAR.md` / `decisions/` edits owed — `data-model.md` already corrected in-thread (`d839b91`).

## Visuals

No staging files matched this slug (`docs/design/handoff-drafts/*foundation*` empty). Totals: `0 promoted / 0 kept / 0 deleted`.

## Suggested startup prompt for new chat

> `m1-foundation-audit` is permanently closed — audit done, all cracks dispositioned, materialization wiring forward-planned into `M1-S8.2-prep.md`. Don't reopen it; read `findings.md` if you need the foundation verdict. Active work is the create/edit screens: `/pm-conversation-resume bottom-sheet-ux-pattern`.
