# Conversation handoff: xb-scheduling-impl

Wrapped: 2026-05-19 (temp — 2nd wrap; supersedes prior 2026-05-19 Path-A-dispatch handoff)
Running doc: `docs/sessions/conversation-xb-scheduling-impl/running.md`

---

## What's done

- **Plan landed.** `superpowers:writing-plans` ran in this thread; bite-sized TDD plan saved to `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md` (~1500 lines, 7 phases, 25 tasks, every step has exact file path + complete code block).
- **Pre-coding audit step executed.** Grep of `pd-start_date` / `pd-end_date` / `pd-alert_at` across migrations/, src/, docs/ — findings baked into plan + seeded into `MIGRATION_NOTES.md` (Phase 0 Task 0.2).
  - `pd-start_date` / `pd-end_date` code refs: 5 touchpoints — migs 006/008 JSON cells (REPLACE() rewrite in mig 017), `behaviorConfigCache.ts:17-18` (PD_TO_BEHAVIOR_KEY swap), `writePath.test.ts:84/97` + `migrationRoundTrip.test.ts:356-357` (test fixture swap + expectedPds count 17→18).
  - `pd-alert_at` code refs: **zero**. ADR-only drop (dec-0018 body). Clean.
- **Latest migration confirmed = 016.** Mig 017 reserved for pd taxonomy collapse.
- **Native dep status:** `@react-native-community/datetimepicker` NOT installed. Plan Task 0.1 installs via `npx expo install`.
- **Plan structure verified end-to-end** against running.md `## Working artifact` 7 scope items + Bundle 3 + Step 3+3.5 locks. All 4 ADR amendments slotted in Phase 6 (dec-0019 Slot[] · dec-0018 drop pd-alert_at · dec-0014 pd taxonomy · dec-0024 threshold_hours scope shift).

## What's next

- **Fresh chat:** read this handoff + plan file + `M1-S6.13-prep.md` Step 3+3.5 locks block. Invoke `superpowers:subagent-driven-development` (chosen execution path = option 1). One subagent per task; review between; commit per task.
- **Phase 0 first** — install datetimepicker (Task 0.1), seed MIGRATION_NOTES.md (Task 0.2). Then Phase 1 schema reshape (RED tests first per TDD).
- **Phone-smoke gate (CR8)** at Phase 7 Task 7.2 — soccer-mom amox 3x/day + Weekly preset + Monthly DoW + Custom escape + Event + Reminder + To-Do before `/pm-sprint-wrap`.

## Files touched (this wrap delta)

- `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md` — NEW; plan deliverable.
- `docs/sessions/conversation-xb-scheduling-impl/handoff.md` — this file (replace).

## Files to read first (next agent)

1. `docs/sessions/conversation-xb-scheduling-impl/handoff.md` — THIS doc.
2. `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md` — execution plan.
3. `docs/sessions/M1-S6.13-prep.md` — full lock paper-trail (Resolution status + Step 3+3.5 locks).
4. `docs/sessions/conversation-xb-scheduling-impl/running.md` — State + Working artifact brief.
5. `CLAUDE.md`, `CONTEXT.md` §4 + §7, `docs/NORTHSTAR.md` — invariants.
6. Standard re-reads per-task baked into plan header (`Read at start of every task` section).

## Key locked conventions / decisions (unchanged from prior wrap; re-stated for fresh chat)

- **pd taxonomy:** all date/time fields collapse to `_datetime` JSON-shape `{at: ISO, token?: string}`. Date-only cases write `T00:00:00.000Z`. Renames pre-dogfood = free.
- **Slot[] discriminated union:** `{kind:'specific', hhmm, reminder_offset_min?} | {kind:'anytime'}`. Anytime is first-class slot, not empty-array sentinel.
- **Reminder = pd-start_datetime, NOT pd-alert_at.** Standalone alertable's fire-time IS its start_datetime. dec-0018 amendment drops pd-alert_at; pd-alert_offset + pd-follow_up_offset survive for M1-S8.
- **DateTimeRow tile uniform** for Event/Reminder/To-Do (overrides design per-entry chip/tile divergence).
- **Custom… recurrence = full-screen editor**, not sheet (Custom… chip already loudest — sheet overlay would double-stack).
- **Plan execution path:** Subagent-Driven (option 1 confirmed 2026-05-19).

## Out of scope (queued separate)

Mirrors prior wrap — no shifts. Plan §"Out of scope" section at end of plan file enumerates explicitly with reasoning citations:

- `threshold_hours` num input → Xc/S6.14+ (dec-0024 Amendment 2026-05-19 queued in plan Phase 6 Task 6.4).
- List add-members at-create → S6.11 forward-plan carries to Xc evaluation.
- `pd-alert_offset` + `pd-follow_up_offset` writes → M1-S8 per dec-0018.
- Notification scheduling consumer → M1-S8.
- Materialization-on-save → S6.14+; Xb writes pd-recurrence only.
- `generateOccurrences` monthly + custom slot gen → per dec-0013 S6.8 Q1 lock.
- Tracker reset-cadence DB write → Xc.

## Affected-files verification (Pillar 3)

**Same status as prior wrap.** 4 ADR amendments still NOT yet written — they land in plan Phase 6 (Tasks 6.1-6.4) alongside Xb implementation commits in the fresh execution chat. No `affected_files: []` manifest to audit on unwritten amendments. Verification queue (lands at Phase 6 completion):

- `dec-0019` Amendment 2026-05-19 — `affected_files` should include `docs/decisions/0019-occurrence-as-item.md` (own body) + `src/derivations/lib/generateOccurrences.ts` (Slot consumer) + `src/types.ts` (Slot union) + plan Task 3.1 / 4.1.
- `dec-0018` Amendment 2026-05-19 — `affected_files` should include own body + `CONTEXT.md` §4 if pd-alert_at mentioned.
- `dec-0014` + `data-model.md` update — `affected_files` should include `docs/decisions/0014-*.md` + `docs/data-model.md` + `CONTEXT.md` §4.
- `dec-0024` Amendment 2026-05-19 — `affected_files` should include own body + `docs/sessions/M1-S6.13-prep.md` + `docs/sessions/M1-S6.14-prep.md`.

Plan Phase 6 each task explicitly amends the ADR body but does NOT update `affected_files:` frontmatter — execution agent should add that as Step 2 of each Phase 6 task (currently marked optional `(If frontmatter has an affected_files: list…)`).

## Drift flags surfaced

Canonical docs requiring update once Xb code lands (carries forward from prior wrap; status unchanged):

- `docs/data-model.md` — pd table `_datetime` collapse + json_object type + Slot[] grammar (plan Task 6.3 Step 2 handles).
- `docs/decisions/0019-occurrence-as-item.md` — Slot[] amendment (plan Task 6.1).
- `docs/decisions/0018-notification-trigger-architecture.md` — drop pd-alert_at amendment (plan Task 6.2).
- `docs/decisions/0014-item-property-storage-architecture.md` — pd taxonomy + JSON-shape note (plan Task 6.3 Step 1).
- `docs/decisions/0024-capture-surfaces-sequencing.md` — threshold_hours scope shift amendment (plan Task 6.4).
- `docs/sessions/M1-S6.14-prep.md` — forward-plan add: threshold_hours + tracker reset-cadence carryover (plan Task 6.4 Step 2).
- `docs/ui-map.md` — new Xb surfaces (plan Task 6.5).
- `CLAUDE.md` Current Status — sprint wrap (plan Task 7.3).
- `docs/backlog.md` — List add-members at-create note still in flight (S6.11 carryover; not touched by Xb scope).

No NORTHSTAR.md tension surfaced. No new invariant graduates.

## Suggested startup prompt for new chat

> Execute M1-S6.13 (Xb Scheduling) plan via Subagent-Driven path. Read `docs/sessions/conversation-xb-scheduling-impl/handoff.md` + `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md` + `docs/sessions/M1-S6.13-prep.md`. Invoke `superpowers:subagent-driven-development` to dispatch one subagent per task; review between; commit per task. Start at Phase 0 Task 0.1 (`npx expo install @react-native-community/datetimepicker`). Don't litigate locks — they're sealed in prep doc Step 3+3.5 and the plan integrates them. Phase 7 phone-smoke gate (amox 3x/day on device) before `/pm-sprint-wrap`.
