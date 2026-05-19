# Conversation handoff: xb-scheduling-impl

Wrapped: 2026-05-19 (temp)
Running doc: `docs/sessions/conversation-xb-scheduling-impl/running.md`

---

## What's done

- `/pm-sprint-start M1-S6.13` walked Steps 0-4.5. Step 5 (final TodoWrite + go gate) + Step 6 (handoff) deferred to fresh chat under Path A.
- Bundle 3 design hard-gate closed (initial abort 2026-05-18 → close 2026-05-19). 7 design files landed in `docs/design/project/`: `Time Picker.html` + `time-picker.jsx` (2026-05-18), `Recurrence Sub-pickers.html` + `recurrence-helpers.jsx` + `recurrence-screens.jsx`, `Multi-slot Routine.html` + `routine-slots.jsx` (2026-05-19).
- pd taxonomy collapse locked: `pd-start_date` → `pd-start_datetime`, `pd-end_date` → `pd-end_datetime`, NEW `pd-due_datetime`. Type changes `date` → `json_object`. Value shape `{at: ISO, token?: string}`.
- Slot grammar locked: `RuleObj.slots: Slot[]` discriminated union (`{kind:'specific', hhmm, reminder_offset_min?} | {kind:'anytime'}`). M1-S8 wires reminder offset.
- Design pattern locks: CQ-A Weekly B + Monthly B + Custom full-screen escape · CQ-B Display A stacked rows + Anytime C per-slot union · CQ-C uniform DateTimeRow tile across Event/Reminder/To-Do.
- Plan format locked: Path A (superpowers:writing-plans heavy). Plan save target: `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md`.
- Commit `fde6222` landed convo-lock + Bundle 3 close + pd taxonomy locks + 5 design files + `.gitignore` for `docs/design/_incoming/`.

## What's next

- Fresh chat: invoke `superpowers:writing-plans` w/ paste-ready brief from `running.md` `## Working artifact`. Generate bite-sized TDD plan.
- Plan must include: 5 new UI components + 3 lib helpers + mig 017 (pd taxonomy migration + data backfill) + 4 ADR amendments + app-wide pd-* audit + CreateItem rewire.
- Plan execution gate per CR8: dev-client APK on phone, manual smoke of amox 3x/day Routine before `/pm-sprint-wrap`.

## Files touched

- `docs/sessions/M1-S6.13-prep.md` — Bundle 3 gate-miss + close logs; Step 3+3.5 locks block.
- `docs/sessions/conversation-xb-scheduling-impl/running.md` — created (scaffold + State + Working artifact brief).
- `docs/design/README.md` — added 3 new design entry-points (Time Picker, Recurrence Sub-pickers, Multi-slot Routine).
- `docs/design/project/Time Picker.html` + `time-picker.jsx` (new).
- `docs/design/project/Recurrence Sub-pickers.html` + `recurrence-helpers.jsx` + `recurrence-screens.jsx` (new).
- `docs/design/project/Multi-slot Routine.html` + `routine-slots.jsx` (new).
- `.gitignore` — added `docs/design/_incoming/`.

## Files to read first (next agent)

1. `docs/sessions/conversation-xb-scheduling-impl/running.md` — `## Working artifact` block holds paste-ready re-entry brief.
2. `docs/sessions/M1-S6.13-prep.md` — full lock paper-trail (Resolution status + Step 3+3.5 locks).
3. `CLAUDE.md`, `CONTEXT.md` §4 + §7, `docs/NORTHSTAR.md` — standard re-reads per `/pm-sprint-start` skill.
4. `docs/decisions/0024-capture-surfaces-sequencing.md` — Xb scope key_lock #3.
5. `docs/decisions/0014-item-property-storage-architecture.md` — write-path contract R'.
6. `docs/decisions/0019-occurrence-as-item.md` — RuleObj fragment grammar (Slot[] amendment needed).
7. `docs/decisions/0018-notification-trigger-architecture.md` — pd-alert_at drop amendment needed.
8. Design files: `Time Picker.html` + `time-picker.jsx`, `Multi-slot Routine.html` + `routine-slots.jsx`, `Recurrence Sub-pickers.html` + `recurrence-screens.jsx` + `recurrence-helpers.jsx`.

## Key locked conventions / decisions

- **pd taxonomy:** all date/time fields collapse to `_datetime` JSON-shape `{at: ISO, token?: string}`. Date-only cases (date-bounded item windows, Goals) write `T00:00:00Z` time. Renames pre-dogfood = essentially free.
- **Slot[] discriminated union:** `{kind:'specific'|'anytime'}`. Anytime is a first-class slot, not an empty-array sentinel.
- **Reminder = pd-start_datetime, NOT pd-alert_at.** Standalone alertable item's fire-time IS its start_datetime. dec-0018 amendment drops pd-alert_at; pd-alert_offset (recurrence-based) + pd-follow_up_offset (event-relative) survive for M1-S8.
- **DateTimeRow tile uniform** for Event/Reminder/To-Do (overrides design's per-entry chip/tile divergence).
- **Custom… recurrence = full-screen editor, not sheet** (design lock — sheet overlay makes recurrence chip loudest thing).

## Out of scope (queued separate)

- `threshold_hours` num input — Xc/S6.14+ (dec-0024 Amendment queued).
- List add-members at-create — forward-plan note carries from S6.11; re-evaluate end-of-Xb or Xc.
- `pd-alert_offset` + `pd-follow_up_offset` writes — M1-S8 per dec-0018.
- Notification scheduling consumer of pd-start_datetime — M1-S8.
- Materialization on save — S6.14+; Xb writes pd-recurrence only.
- `generateOccurrences` monthly + custom slot generation — per dec-0013 S6.8 Q1 lock.
- Tracker reset-cadence DB write — Xc.

## Affected-files verification (Pillar 3)

**Not applicable to this temp wrap.** 4 ADR amendments queued during this thread are NOT yet written (paper-trail lands alongside Xb implementation commits in fresh chat). No `affected_files: []` manifest to audit on unwritten amendments.

When ADR amendments land in the fresh chat:
- `dec-0019` Amendment — `affected_files` must include `docs/decisions/0019-occurrence-as-item.md` (own body) + `docs/decisions/0013-derivations-registry.md` (if effectiveOccurrences signature changes) + `src/derivations/effectiveOccurrences.ts` (slot reading change) + any test fixtures.
- `dec-0018` Amendment — `affected_files` must include own body + reference in `CONTEXT.md` §4 if pd-alert_at mentioned.
- `dec-0014` + `data-model.md` update — `affected_files` must include `docs/decisions/0014-*.md` body + `docs/data-model.md` pd table + `CONTEXT.md` §4 schema rationale.
- `dec-0024` Amendment — `affected_files` must include own body + `docs/sessions/M1-S6.13-prep.md` + `docs/sessions/M1-S6.14-prep.md` (threshold_hours moves to Xc).

## Drift flags surfaced

Canonical docs requiring update once Xb code lands (NOT auto-edited; surfaced for fresh-chat plan):

- `docs/data-model.md` — pd table needs `_datetime` collapse + json_object type + Slot[] grammar.
- `docs/decisions/0019-occurrence-as-item.md` — Slot[] discriminated union amendment.
- `docs/decisions/0018-notification-trigger-architecture.md` — drop pd-alert_at amendment.
- `docs/decisions/0014-item-property-storage-architecture.md` — pd taxonomy + JSON-shape note.
- `docs/decisions/0024-capture-surfaces-sequencing.md` — threshold_hours scope shift Xb→S6.14+ amendment.
- `docs/sessions/M1-S6.14-prep.md` — forward-plan add: threshold_hours + tracker reset-cadence carryover.
- `docs/ui-map.md` — new Xb surfaces (Routine multi-slot list, SlotEditor sheet, Weekly/Monthly sub-pickers, Custom… full-screen) once landed.
- `CLAUDE.md` Current Status — update at sprint wrap.
- `docs/backlog.md` — List add-members at-create note still in flight (S6.11 carryover).

No NORTHSTAR.md tension surfaced. No new invariant graduates.

## Suggested startup prompt for new chat

> Resume M1-S6.13 (Xb Scheduling) via Path A. Read `docs/sessions/conversation-xb-scheduling-impl/handoff.md` + `running.md` (`## Working artifact` brief) + `M1-S6.13-prep.md` (Step 3+3.5 locks block). Then invoke `superpowers:writing-plans` to generate bite-sized TDD plan at `docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md`. Don't litigate locks — they're sealed. Start by audit step (grep pd-start_date / pd-end_date / pd-alert_at refs) before any code lands.
