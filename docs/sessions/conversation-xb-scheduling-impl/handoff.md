# Conversation handoff: xb-scheduling-impl

Wrapped: 2026-05-19 (permanent)
Running doc: `docs/sessions/conversation-xb-scheduling-impl/running.md`

---

## What's done

- **M1-S6.13 (Xb Scheduling) shipped.** 25 commits since `5f4205a`. 306/306 tests green, tsc clean, phone smoke passed on dev-client APK build `34790750`.
- **Schema reshape via mig 017.** `pd-start_date` + `pd-end_date` (`type=date`) collapse to `pd-start_datetime` + `pd-end_datetime` (`json_object` `{at, token?}`). New `pd-due_datetime` for To-Do deadline. Backfill UPDATEs on `action_logs` + `item_properties`; REPLACE() rewrites `behavior_types` JSON arrays; old pds DELETEd.
- **`RuleObj.slots` reshape.** `string[]` → `Slot[]` discriminated union (`{kind:'specific', hhmm, reminder_offset_min?} | {kind:'anytime'}`). `generateOccurrences` filters `kind='specific'` before emit.
- **5 new UI components.** `SlotEditorSheet` · `DateTimePickerSheet` · `WeeklySubPicker` · `MonthlySubPicker` · `CustomRecurrenceScreen`. Plus 3 pure helpers w/ Jest cases: `timeBuckets`, `quickPickResolve`, `recurrenceBuild`.
- **CreateItem rewires.** All 4 entries (Routine multi-slot Display A + Event/Reminder/To-Do native datetime picker + Reminder/To-Do quick-pick chips). `handleSave` writes pd-* via `writePath.recordAction`.
- **App.tsx stack-render convention.** Entire route stack stays mounted; non-top routes use `display:'none'`. Surfaced as required pattern at Phase 7.2 smoke (fixed CustomRecurrenceScreen state-loss bug). Convention landed in `CONTEXT.md §7`.
- **4 ADR amendments paper-trailed.** dec-0019 Slot[] · dec-0018 drop pd-alert_at · dec-0014 pd taxonomy + json_object datetime · dec-0024 threshold_hours scope shift Xb→Xc.
- **2 polish items queued.** `itemsDaoClone:208` suite-mode flakiness (test pollution from mig 017) + CustomRecurrenceScreen NumRow tap-target + safe-area overlap. Both in `docs/backlog.md` Needs-triage.

## What's next

M1-S6.14 (Xc Quantity/Intent) — `pd-intent` 2-radio + `count_target` num + checklist textarea + per-log-fields bottom-sheet + `threshold_hours` num input (per dec-0024 Amendment 2026-05-19) + custom-field definition UI on Tracker creation per dec-0025. M1-S7 (Goals) follows Xc.

## Files touched

(25 commits — full list via `git log --oneline 5f4205a..HEAD`.)

Headlines:
- `migrations/sqlite/migration_017_pd_datetime_collapse.sql` (new)
- `src/types/index.ts`, `src/db/behaviorConfigCache.ts`, `src/db/__tests__/{writePath,migrationRoundTrip,testDbHelper}.test.ts`, `src/db/migrate.ts`
- `src/lib/{timeBuckets,quickPickResolve,recurrenceBuild}.ts` + tests
- `src/derivations/lib/generateOccurrences.ts` + `effectiveOccurrences.ts` + tests + `perf-bench.test.ts`
- `src/components/forms/{SlotEditorSheet,DateTimePickerSheet,WeeklySubPicker,MonthlySubPicker}.tsx`
- `src/screens/{CustomRecurrenceScreen,CreateItem}.tsx`
- `App.tsx` (custom-recurrence route + full-stack render)
- `docs/decisions/{0019,0018,0014,0024}-*.md` (Amendment 2026-05-19 blocks)
- `docs/data-model.md`, `docs/ui-map.md`, `docs/backlog.md`, `MIGRATION_NOTES.md`, `CLAUDE.md`, `CONTEXT.md`, `docs/workflow.md`
- `docs/sessions/M1-S6.14-prep.md` (forward-plan note for threshold_hours)

## Files to read first (next agent)

1. `CLAUDE.md` — Current Status block flipped to M1-S6.13 complete / M1-S6.14 next.
2. `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-19 (threshold_hours in Xc).
3. `docs/sessions/M1-S6.14-prep.md` — Xc scope + forward-plan note for threshold_hours.
4. `MIGRATION_NOTES.md` — known suite baseline (`itemsDaoClone:208` flaky) + Phase 1/6 receipts.
5. `docs/backlog.md` Needs-triage — 2 polish items added this sprint.

## Key locked conventions / decisions

- **pd taxonomy:** all date/time pds use `json_object` value shape `{at: ISO 8601 UTC, token?: string}`. Date-only contexts write `T00:00:00.000Z`. Per dec-0014 Amendment 2026-05-19.
- **Slot grammar:** discriminated union; `anytime` is first-class (no occurrence emission). Per dec-0019 Amendment 2026-05-19.
- **Reminder fire-time = pd-start_datetime.** `pd-alert_at` dropped entirely (never implemented). Per dec-0018 Amendment 2026-05-19.
- **quickPickResolve uses local time** for absolute tokens (`tonight`/`tomorrow`/`today`/`this-week`) — `setHours()` not `Date.UTC()`. Offsets (`in15`/`in1h`) are tz-invariant.
- **App.tsx renders entire stack.** Non-top routes via `display:'none'`. State preservation pattern; locked in `CONTEXT.md §7` (commit `5357b96`).
- **DateTimeRow uniform** for Event/Reminder/To-Do (per Phase 7.2 smoke — no per-entry divergence).
- **threshold_hours** moved Xb→Xc. NumRow primitive ready, EditItem alertable section carries. Per dec-0024 Amendment 2026-05-19.

## Out of scope (queued separate)

Mirrors prior wrap — all carried as written, plus 2 new entries:

- `threshold_hours` num input → Xc/S6.14+ (dec-0024 Amendment).
- `pd-alert_offset` + `pd-follow_up_offset` writes → M1-S8 per dec-0018.
- Notification scheduling consumer → M1-S8.
- Materialization-on-save → S6.14+; Xb writes pd-recurrence only.
- `generateOccurrences` monthly + custom slot gen → per dec-0013 S6.8 Q1 lock.
- Tracker reset-cadence DB write → Xc.
- **NEW: `itemsDaoClone:208` test pollution fix** → backlog Needs-triage (test-harness fragility, not product bug; ~30-60 min).
- **NEW: CustomRecurrenceScreen polish** (NumRow `+/-` tap-target width + safe-area / status-bar overlap) → backlog Needs-triage.

## Affected-files verification (Pillar 3)

- **`dec-0019`** — no `affected_files:` manifest in frontmatter. Pillar 1 violation (predates manifest convention). Not a wrap gate; flag for backlog cleanup.
- **`dec-0018`** — no `affected_files:` manifest. Pillar 1 violation; backlog cleanup.
- **`dec-0014`** — no `affected_files:` manifest. Pillar 1 violation; backlog cleanup.
- **`dec-0024`** — has `affected_files:` manifest (9 entries, all from prior Xa/Xb scope-shift amendments). The 2026-05-19 amendment (threshold_hours scope shift) did NOT add new manifest entries. Plan Task 6.4 acknowledged this explicitly. Bodies landed:
  - ✅ `docs/sessions/M1-S6.13-prep.md` — already updated pre-sprint (threshold_hours drop from Xb scope).
  - ✅ `docs/sessions/M1-S6.14-prep.md` — forward-plan note added (Phase 6 Task 6.4 Step 2).

Totals: `2 landed / 0 missed / 0 partial` for dec-0024 amendment body. Three other ADRs have no manifest to audit. **Wrap NOT blocked** — all body changes landed for the one manifest in scope.

## Drift flags surfaced

All canonical-doc updates from this sprint were either part of Phase 6 (planned) or Step 3 of sprint-wrap (CLAUDE.md, workflow.md, CONTEXT.md §7). No residual drift.

No NORTHSTAR.md tension surfaced. No new invariants graduate. No new ADR opens (the four amended ADRs all stay in their prior status: dec-0014/0019/0024 stay `accepted`; dec-0018 stays `open` per M1-S8 dispatch gate).

## Suggested startup prompt for new chat

> M1-S6.14 (Xc Quantity/Intent) — sprint-start. Type `/pm-sprint-start` to load CLAUDE.md, CONTEXT.md, NORTHSTAR.md, `docs/sessions/M1-S6.14-prep.md`, and open decisions. Walk through triage + code plan before any implementation. Critical rules: #1 (read docs), #8 (one feature). Don't start implementing until I confirm scope locks.
