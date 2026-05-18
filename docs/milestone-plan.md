# Milestone Plan

Source of truth for sprint ordering and status. Per-sprint detail (files, decisions, code plan) lives in `docs/sessions/M{X}-S{Y}-prep.md` — accumulates pre-sprint via `/pm-sprint-plan-add`, read-locked by `/pm-sprint-start` when sprint opens.

When a sprint completes, `/pm-sprint-wrap` flips its marker from in-progress to ✓ here.

## M1 — local-first Phase 1

Each session ships one working feature on the phone. NFC moved earlier than originally planned so a second input source ships before list/label/goal layers depend on it.

- ✓ **M1-S1** — Project skeleton + SQLite migration runner.
- ✓ **M1-S2** — Items DAO + create-item form.
- ✓ **M1-S3** — Tap-to-log.
- ✓ **M1-S4** — NFC stub.
- ✓ **M1-S4.5** — Navigation shell + Manage NFC tags.
- ✓ **M1-S4.6** — Live NFC (drops Expo Go).
- ✓ **M1-S5** — Lists.
- ✓ **M1-S6** — Labels (Tags / Priority / Status + EditItem + QuickActionSheet).
- ✓ **M1-S6.5** — Schema foundation (migrations 004+005, B′ tables, items lineage cols/CHECK, DAO stubs, better-sqlite3 dev-dep). 1st sprint of **M1-S6.5+ foundation phase** per [2026-05-16 foundation-split spec](superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md). Plan: [2026-05-16-m1-s6-5-schema-foundation.md](superpowers/plans/2026-05-16-m1-s6-5-schema-foundation.md). Source prep: [M1-S6.5-prep.md](sessions/M1-S6.5-prep.md).
- ✓ **M1-S6.6** — action_logs rewrite + DAO uniform write path (migrations 006/007/008, writePath.recordAction, behaviorConfigCache regen, rebuild canary phase 1). 2nd sprint of M1-S6.5+ foundation phase. Dogfood gap begins (bare-tap callsites stubbed; re-wire S6.10+). Plan: [2026-05-16-m1-s6-6-action-logs-rewrite.md](superpowers/plans/2026-05-16-m1-s6-6-action-logs-rewrite.md). Source prep: [M1-S6.6-prep.md](sessions/M1-S6.6-prep.md).
- ✓ **M1-S6.7** — Lineage + materialization handler + tap dispatcher (migrations 008b/010/011, templatesDao, itemsDao.clone 3 modes + transaction atomicity via skipTx, materializationHandler dec-0023 LOCKED architecture w/ 10-call race-safety storm test, tapDispatcher 3-branch precedence-ordered, cascadeDelete + cascadeEdit APIs, rebuild canary phase 2). 3rd sprint of M1-S6.5+ foundation phase. Mid-sprint ADR amendments: dec-0014 (dispatcher cite + ±3% window correction), dec-0016 (cascade API locks), dec-0018 (target_item_id reframe). Plan: [2026-05-17-m1-s6-7-lineage-materialization.md](superpowers/plans/2026-05-17-m1-s6-7-lineage-materialization.md). Source prep: [M1-S6.7-prep.md](sessions/M1-S6.7-prep.md).
- ✓ **M1-S6.8** — Derivations scaffold + first views (`src/derivations/` registry, 7 first citizens: lastLogged, done (partial), effectiveConfig, effectiveProperty, parentActiveOn, effectiveOccurrences, periodCount; lib/generateOccurrences slot generator daily+weekly; appliesUnion helper; programmatic catalog; perf-bench informational (1.32ms p95); rebuild canary phase 3). 4th sprint of M1-S6.5+ foundation phase. dec-0013 Q1/Q2/Q3/Q4 sprint-start locks amended. Plan: [2026-05-17-m1-s6-8-derivations-scaffold.md](superpowers/plans/2026-05-17-m1-s6-8-derivations-scaffold.md). Source prep: [M1-S6.8-prep.md](sessions/M1-S6.8-prep.md).
- ✓ **M1-S6.9** — UI object storage + label additions + people primitive identity-only (4 migrations: 009 lt-scope label seed, 012 objects+object_settings (dec-0020; CASCADE on hard-delete only), 013 people+item_people + 6-role CHECK + person-self seed (dec-0022), 014 pd-complete seed type=number; 4 DAOs `peopleDao`/`itemPeopleDao`/`objectsDao`/`objectSettingsDao` + `uiSettingsResolver` PRECEDENCE walker; 6 new TS types; data-model.md synced; dec-0022 accepted; dec-0020 FK-cascade + pd-ui-* coexistence open_specifics resolved). 5th sprint of M1-S6.5+ foundation phase. Plan: [2026-05-17-m1-s6-9-ui-objects-labels-people.md](superpowers/plans/2026-05-17-m1-s6-9-ui-objects-labels-people.md). Source prep: [M1-S6.9-prep.md](sessions/M1-S6.9-prep.md).
- ✓ **M1-S6.10** — F1 archiveItem cascade DAO surface (`{also_archive: ID[]}` flat list, atomic via withTransactionAsync — dec-0016 Amendment 2026-05-17), F2 `appliesTo` shape-union variant (`appliesUnion`→`appliesGate`; bare array = union, `{all:[]}` = intersection — dec-0013 Amendment 2026-05-17), F3 mig_015 widens `pd-tap` + `pd-actioned_at` `allowed_kinds` to `[regular,occurrence]` (fixes tapDispatcher 3-branch read-bug), F5 Practice Organizer dogfood seed (mig_016 — 1 widget object + 1 list + 7 members + 10 object_settings + pd-checklist log) + `WidgetStubScreen` validates `uiSettingsResolver` chain on-device. T12 tap-to-log re-wire (`src/lib/tapLog.ts` centralizes Dashboard / ListDetail / NFC paths — closes S6.6 stub TODOs). 248/248 tests green; tsc clean; F4 phone-test gate passed. 6th sprint of M1-S6.5+ foundation phase. Source prep: [M1-S6.10-prep.md](sessions/M1-S6.10-prep.md).
- ✓ **M1-S6.11** — Xa Foundation: 8-entry picker (BottomSheet, v2 layout per dec-0009) + 5 form-row primitives (TextRow, TextAreaRow, DateTimeRow, NumRow, RadioRow, CommaListRow) + form chrome (FormShell, FormHeader, FormBody, SaveBar, FieldLabel, MoreOptions, Chip, ChipRow) + CreateItem refactor (entryId-routed; per-entry layouts; behavior preset seeded from `src/lib/pickerPresets.ts`; behavior preview chip row). Dashboard FAB swapped Alert.alert → PickerSheet via BottomSheet primitive. 7th sprint of M1-S6.5+ foundation phase. Rich-row state (recurrence/cadence/target/deadline/etc.) is in-memory only — DB wires land Xb/Xc per dec-0024. 280/280 tests green; tsc clean. Source prep: [M1-S6.11-prep.md](sessions/M1-S6.11-prep.md).
- **M1-S6.5+ (foundation phase)** — continuation sprints land UI rewire + capture-surfaces buildout + design-foundation insert. Sprint count TBD (decided as each sprint ships). Next: **M1-S6.12** (Design Foundation: Drawer Direction C + identity slot + footer gear; Landing module-rail — inserted per [dec-0024](decisions/0024-capture-surfaces-sequencing.md) Amendment 2026-05-18) → **M1-S6.13** (Xb Scheduling: recurrence/slot/datetime/deadline/threshold — shifted from S6.12) → **M1-S6.14** (Xc Quantity/Intent: pd-intent/count_target/checklist/per-log-fields sheet/custom-field def UI per dec-0025 — shifted from S6.13). Capture sequence per [dec-0024](decisions/0024-capture-surfaces-sequencing.md) (Shape F + Amendment 2026-05-18 design-foundation insert). Then **M1-S6.15+** — incremental design swaps (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder) one surface per sprint, reusing S6.12 shell. Prep docs: [M1-S6.12-prep.md](sessions/M1-S6.12-prep.md), [M1-S6.13-prep.md](sessions/M1-S6.13-prep.md), [M1-S6.14-prep.md](sessions/M1-S6.14-prep.md).
- **M1-S7** — Goals. Plan: TBD (depends on M1-S6.14 (Xc) closing first — Goals derivations consume `pd-intent` + `count_target` which Xc captures; per [dec-0024](decisions/0024-capture-surfaces-sequencing.md) key_lock #6. Slot slides 1 right per Amendment 2026-05-18 design-foundation insert).
- **M1-S8.1** — Notification infrastructure (`expo-notifications` wired to `alertable`).
- **M1-S8.2** — Reminder UX (attach reminders to items; depends on deep-dive for modeling).
- **M1-S9** — JSON export.
- **M1-S10** — Views & filtering. Slotted after S7-S9 because goals + notifications generate the predicates worth filtering on (unmet goals, unreviewed notifications, upcoming reminders). Designing views before they exist would be guessing at the surface area.

After M1-S10: stop, dogfood for a week. M2 priorities come from real pain, not planning. M2 / M3+ narrative lives in `CONTEXT.md` §8.

## Deferred / on-demand

Off the critical path; pulled when a trigger fires. Detail and trigger conditions live in [backlog.md](backlog.md).

- **M1-S4.7** — NFC polish (cold-start dispatch verification + multi-binding redesign + scan-conflict re-prompt).

---

*Update when sprints complete (✓), when scope shifts, or when a new sprint is added. Per-sprint detail belongs in `docs/sessions/M{X}-S{Y}-prep.md`, not here.*
