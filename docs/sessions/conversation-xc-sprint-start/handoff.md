# Conversation handoff: xc-sprint-start

Wrapped: 2026-05-20 (permanent)
Running doc: `docs/sessions/conversation-xc-sprint-start/running.md`

---

## What's done

- M1-S6.14 Xc Quantity/Intent **SHIPPED** end-to-end. 23 commits on `dev` since `9b2f655`; HEAD `1aa78be`. 345/345 tests, tsc clean, phone smoke Disney 12x → pd-ride_count=12 confirmed via ActivityLog.
- Plan executed via `superpowers:subagent-driven-development` per Path A: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md`. R1-R4 resolutions all locked + implemented.
- 4 R-resolutions baked into sprint output: R1 (logFieldsResolve async) · R2 (locked_to_parent=0 hardcode) · R3 (CreateItem builder sheet+atomic-tx — supersedes plan Task 12 Steps 2-3) · R4 (regen chokepoint in itemsDao + writePath, NS-5 constraints in code).
- 2 bonus deliverables added during smoke: `ActivityLog` debug screen (GlobalSettings → Dev → "Activity log") · `applyAssignmentToggle` skipTx fix-pass (T12 P0 nested-tx).
- dec-0014 cumulative amendment chain extended w/ 2026-05-20 entry (pd-intent + pd-tracker_cadences seeded; UNIQUE (name, parent_item_id); promptForFields hook).
- Sprint-wrap doc deltas applied via `1aa78be`: CLAUDE.md Current Status M1-S6.13 → M1-S6.14, Next: M1-S7; CONTEXT.md §7 skipTx convention; ui-map.md +ActivityLog; M1-S6.14-prep.md forward-plan notes resolved; workflow.md Last verified stamp.
- 2 backlog entries filed: `audit_regen_coverage` (R4 watch) · `dao_tx_composability_symmetric_skipTx` (T12 reviewer rec).

## What's next

- **Next sprint = M1-S7 (Goals)** per milestone-plan.md. Prep doc exists at `docs/sessions/M1-S7-prep.md`. Resume via `/pm-sprint-start` in fresh chat.
- **Outstanding drift:** dec-0010 + dec-0013 frontmatter `status: open` but per Parked L49 user noted they're actually closed. Needs user judgment — flip to `accepted` or leave open. Flagged in commit `1aa78be` body for next session.
- Resume this convo via `/pm-conversation-resume xc-sprint-start` only if Xc-specific follow-up surfaces (post-Xc dogfood signals on dec-0024 / dec-0025 / dec-0015 revisit_at fires).

## Files touched

(See `git log 9b2f655..1aa78be --stat` for full diff. Highlights below.)

- `migrations/sqlite/migration_018_property_defs_ownership.sql` — new; widens property_defs + seeds 2 pds.
- `src/db/itemsDao.ts` · `writePath.ts` · `behaviorConfigCache.ts` — R4 regen chokepoint + isProjectingPd guard.
- `src/db/propertyDefsDao.ts` · `labelsDao.ts` · `actionLogsDao.ts` — createScoped + listForItem; skipTx flag; listRecentLogs JOIN.
- `src/lib/customFieldTypes.ts` · `logFieldsResolve.ts` · `tapLog.ts` — new + extended pre-write hook.
- `src/components/forms/AddFieldSheet.tsx` · `FieldDetailSheet.tsx` · `PerLogFieldsSheet.tsx` — new sheets.
- `src/screens/LogFieldsBuilder.tsx` · `CreateItem.tsx` · `EditItem.tsx` · `ActivityLog.tsx` · `GlobalSettings.tsx` · `Landing.tsx` · `ListDetail.tsx` — wire-up + advanced sections.
- `App.tsx` — log-fields-builder route + activity-log route + PerLogFieldsSheet mount + promptForFields helper.
- 8 new test files in `src/db/__tests__` + `src/lib/__tests__` covering migrations / DAOs / regen / tapLog hook / e2e Disney 12x.
- `docs/data-model.md` · `ui-map.md` · `sessions/M1-S6.14-prep.md` · `decisions/0014-*.md` · `CLAUDE.md` · `CONTEXT.md` · `workflow.md` · `backlog.md` — wrap doc deltas + 2 backlog entries.

## Files to read first (next agent)

1. `CLAUDE.md` (Current Status block — M1-S6.14 done, Next M1-S7).
2. `docs/sessions/M1-S7-prep.md` (next sprint prep).
3. `docs/sessions/conversation-xc-sprint-start/running.md` (this convo's state if resuming Xc dogfood follow-up).
4. `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md` (plan + Resolutions block if any post-Xc question references R1-R4).

## Key locked conventions / decisions

- **DAO tx-composability:** DAOs opening own `withTransactionAsync` must expose `skipTx?: boolean` flag. CONTEXT.md §7 convention paragraph; pattern in `writePath.recordAction` + `labelsDao.applyAssignmentToggle`. Audit backlog: `dao_tx_composability_symmetric_skipTx`.
- **R4 regen chokepoint:** `itemsDao` mutating paths + `writePath.recordAction` auto-fire `regenBehaviorConfig` (narrowed via `isProjectingPd`). UI writers no longer call regen explicitly. Audit backlog: `audit_regen_coverage`.
- **R3 atomic CreateItem Save:** `createItem → createScoped loop → recordAction skipTx → applyAssignmentToggle skipTx` in ONE outer `withTransactionAsync`. Rollback on any throw = zero writes persist. Half-saved items never visible.
- **LogFieldsBuilder mode discriminator:** `'pre-create' | 'edit'`. Pre-create = sheet-internal pendingCustomFields prop, ZERO DAO. Edit = full-screen route, direct DAO via `resolveLogFields`.
- **pd taxonomy now ships:** `pd-intent` (text, allowed_values=['tracker','habit']) + `pd-tracker_cadences` (json_array). dec-0014 amended 2026-05-20.

## Out of scope (queued separate)

- Standalone "⋯ → Add custom field" quick-path — forward-plan `M1-S6.15-prep.md` + pinned `backlog.md` Needs-triage.
- Settings "Manage log fields" surface (flip-to-share UX, naming-conflict UX) — post-Xc M1-S6.15+ design swap OR M2.
- Multi-cadence Tracker dashboard / view surfacing — forward-plan `M1-S6.15-prep.md`; dogfood-week-1 signal.
- Routine opt-in for `per-log-fields` — dogfood-week-1 watch (shape (c) post-create-only; revisit if friction kills the use case).
- Date type for custom fields, "similar field exists" suggestion, Build-a-Tracker stale chips cleanup — deferred.

## Affected-files verification (Pillar 3)

- `dec-0014` — no `affected_files:` frontmatter manifest (predates Pillar 1 convention). Verification skipped per skill spec ("manifest missing — Pillar 1 violation but don't block"). Recommend adding manifest in a future ADR-hygiene pass.

Totals: 0 verified targets. No misses (no manifest to miss against).

## Drift flags surfaced

- `docs/decisions/0010-route-stack-strategy.md` — frontmatter `status: open` but per Parked L49 thread believes closed. **Routed**: filed as backlog Needs-triage `adr_stale_status_open_sweep` (batch hygiene pass).
- `docs/decisions/0013-derivations-registry.md` — same shape; frontmatter `status: open` but Pinned 2026-05-06 says "Part 2 (materialization strategy) walk at S7 entry". **Routed**: same backlog entry above.

## Parked walk (perm-wrap triage)

- L44 quick-path → DROP (routed to `M1-S6.15-prep.md` forward-plan + backlog pinned)
- L45 Settings "Manage log fields" surface → MIGRATED to `backlog.md` Build-when
- L46 Multi-cadence dashboard → DROP (routed to `M1-S6.15-prep.md` forward-plan)
- L47 dec-0014 amendment → RESOLVED in sprint-wrap commit `1aa78be`
- L48 Routine opt-in revisit → DROP (routed `M1-S6.15-prep.md` + dec-0024/0025 revisit_at: dogfood-week-1)
- L49 dec-0010 + dec-0013 stale-status → MIGRATED to `backlog.md` Needs-triage `adr_stale_status_open_sweep`

## Suggested startup prompt for new chat

> S7 / M1-S7 — Goals.
>
> Type `/pm-sprint-start` to begin — loads CLAUDE.md, CONTEXT.md, NORTHSTAR.md, `docs/sessions/M1-S7-prep.md`, and open decisions automatically. Walks through triage + plan before implementation.
>
> Also: pre-sprint cleanup candidate — verify whether `dec-0010` (route stack) and `dec-0013` (derivations registry) frontmatter `status: open` is still accurate or should flip to `accepted`. Flagged at S6.14 wrap commit `1aa78be`.
>
> Don't start implementing until I confirm the open decisions.
