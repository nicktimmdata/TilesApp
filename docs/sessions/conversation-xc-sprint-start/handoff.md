# Conversation handoff: xc-sprint-start

Wrapped: 2026-05-20 (temp — thread continues into `superpowers:writing-plans` subagent)
Running doc: `docs/sessions/conversation-xc-sprint-start/running.md`

---

## What's done

- **M1-S6.14 (Xc Quantity/Intent) sprint-start triage complete.** Step 1 (context load) + Step 2 (open decisions + dec-0025 open_specifics walk) + Step 3 (code plan sketch) + Step 4 (grep unknowns) all closed. Step 3.5 (design map) folded into Step 1 Bundle 4 readout. Step 4.5 picks Path A (writing-plans).
- **3 ADR amendments landed** (2026-05-19):
  - `dec-0024` Amendment — Xc reframe: `pd-intent` inferred from Xa entry (no 2-radio at create); custom-field UI scope broadens Tracker → Routine/Tracker/Habit; standalone `⋯ → Add custom field` quick-path forward-planned post-Xc.
  - `dec-0015` Amendment — pd-intent creation-time UX affirmation: open_specific "Creation-time UX for intent picker" resolved (entry-pick at create + EditItem 2-radio for flip).
  - `dec-0025` Amendment — Xc dispatch: type picker LOCKED to 5 types (scale/num/text/multi-tag/yes-no per Build-a-Tracker v2); flip-to-share UX = Settings post-Xc; 3 open_specifics deferred to dogfood-week-1 with explicit default leans.
- **Light decision in M1-S6.14-prep:** `pd-tracker_cadences` shape locked (json_array text, CommaListRow at create + EditItem advanced, distinct from `pd-cadence`). Formal `dec-0014` amendment lands at `/pm-sprint-wrap` Pass A.
- **Light decision in M1-S6.14-prep:** Routine opt-in for `per-log-fields` = shape (c) (no opt-in at create; EditItem post-create only). Dogfood-week-1 revisit coordinated with standalone `⋯ → Add custom field` forward-plan.
- **Backlog pinned + forward-plan filed:** Standalone `⋯ → Add custom field` quick-path post-Xc surface added to `docs/backlog.md` Needs-triage (pinned) + forward-plan note in `docs/sessions/M1-S6.15-prep.md` (lazy-created with sprint-slot context + 3 forward-plan notes).
- **Step 4 grep validated plan shape:** mig_017 last → Xc uses mig_018; `propertyDefsDao.ts` at `src/db/` (not `src/db/dao/`); tap "4th branch" = pre-write hook in `tapLog.ts`, not dispatcher branch; `pickerPresets` already carries `intent` on tracker/habit (Xa stubbed in-memory; Xc plumbs save handler); `behaviorConfigCache.PD_TO_BEHAVIOR_KEY` needs +2 entries.

## What's next

Dispatch `superpowers:writing-plans` with this handoff + Step 3 plan sketch (in `running.md` `## Working artifact`) + amended ADRs as spec input. Plan save target: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md`. Writing-plans owns handoff to subagent-driven-development or executing-plans from there; `/pm-sprint-start` exits at Path A invocation per Step 4.5.

## Files touched

- `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-19 (Xc reframe) + 2 new key_locks + 3 new affected_files entries
- `docs/decisions/0015-intent-routine-tracker-habit-split.md` — Amendment 2026-05-19 (pd-intent affirmation) + open_specific resolution
- `docs/decisions/0025-custom-field-storage.md` — Amendment 2026-05-19 (type picker + flip-to-share) + 2 new key_locks + open_specifics updated (2 RESOLVED, 3 DEFERRED w/ defaults)
- `docs/backlog.md` — Needs-triage TOP: pinned "Standalone ⋯ → Add custom field quick-path"
- `docs/sessions/M1-S6.15-prep.md` — LAZY-CREATED with sprint-slot context + 3 forward-plan notes
- `docs/sessions/M1-S6.14-prep.md` — Resolution status block w/ 6 entries (Routine opt-in, dec-0025 dispositions, dec-0024 Xc reframe, dec-0015 affirmation, standalone quick-path forward-plan, pd-tracker_cadences light decision)
- `docs/sessions/conversation-xc-sprint-start/running.md` — convo doc (retro-open, full State + Working artifact)

## Files to read first (next agent)

1. `docs/sessions/conversation-xc-sprint-start/running.md` — full state + locked Step 3 plan sketch in `## Working artifact` (writing-plans spec input).
2. `docs/sessions/conversation-xc-sprint-start/handoff.md` — this file.
3. `docs/sessions/M1-S6.14-prep.md` — sprint scope + Resolution status.
4. `docs/decisions/0024-capture-surfaces-sequencing.md` Amendment 2026-05-19 (Xc reframe section) + key_locks #10 + #11.
5. `docs/decisions/0025-custom-field-storage.md` Amendment 2026-05-19 (Xc dispatch section) + key_locks #8 + #9.
6. `docs/decisions/0015-intent-routine-tracker-habit-split.md` Amendment 2026-05-19 (pd-intent creation-time UX affirmation).
7. `CLAUDE.md` Current Status + Critical Rules #1, #8, #10.
8. `CONTEXT.md` §3 (architectural principles) + §4 (data schema, esp. `property_defs` + behaviors) + §7 (implementation conventions).
9. `src/db/propertyDefsDao.ts` — current stub (S6.5); Xc extends.
10. `src/lib/tapLog.ts` + `src/db/tapDispatcher.ts` — 3-branch precedence; Xc adds pre-write hook in tapLog.
11. `src/lib/pickerPresets.ts` — intent already wired in-memory on tracker/habit entries.
12. `src/db/behaviorConfigCache.ts` — PD_TO_BEHAVIOR_KEY map; Xc adds 2 entries.
13. `src/db/writePath.ts` — `recordAction` contract; field_set path supports Xc as-is.
14. `migrations/sqlite/migration_008_seed_pd_regular.sql` — reference shape for mig_018 pd seeds.

## Key locked conventions / decisions

- **`pd-intent` UX:** inferred from Xa entry choice (no 2-radio in CreateItem). EditItem advanced renders 2-radio for flip post-create. Per dec-0024 Amendment 2026-05-19 + dec-0015 Amendment 2026-05-19.
- **Custom-field UI scope:** Routine + Tracker + Habit creation flows. Backend universal (any per-log-fields item) per dec-0025. UI gated to R/T/H for Xc dogfood scope.
- **Type picker = 5 types in Xc:** scale / number / text / multi-tag / yes-no per Build-a-Tracker.html v2 FIELD_TYPES. Date deferred. Per dec-0025 key_lock #8.
- **Flip-to-share UX:** Settings "Manage log fields" surface, ships POST-Xc. Xc creates `locked_to_parent=true` only. Per dec-0025 key_lock #9.
- **`pd-tracker_cadences`** (NEW pd): json_array of text, CommaListRow primitive (Xa) at CreateItem T/H + EditItem advanced. Distinct from `pd-cadence` (scheduled.cadence). Multi-cadence Tracker support per user 2026-05-20.
- **Routine opt-in:** shape (c) — no surface at create; user opts in via EditItem post-create. Per M1-S6.14-prep Resolution status 2026-05-20.
- **Tap "4th branch":** pre-write prompt hook in `tapLog.ts`, NOT a new dispatcher branch. Per dec-0024 key_lock #7. Triggered when dispatch.behavior=per-log-fields AND target has tracked_properties non-empty.
- **Migration 018 shape:** ALTER property_defs (+parent_item_id, +locked_to_parent), seed pd-intent + pd-tracker_cadences, UPDATE bt-per-log-fields optional_properties, recreate UNIQUE constraint (name → (name, parent_item_id)) via copy-and-swap pattern (SQLite limitation).

## Out of scope (queued separate)

- **Standalone "⋯ → Add custom field" quick-path** — `docs/backlog.md` Needs-triage (pinned) + `docs/sessions/M1-S6.15-prep.md` forward-plan note. Sooner-than-later priority post-Xc.
- **Settings "Manage log fields" surface** (flip-to-share UI + naming-conflict UX) — post-Xc, M1-S6.15+ design swap or M2. Carries dec-0025 deferred open_specifics #4.
- **Multi-cadence Tracker dashboard / view surfacing** (consumers of `pd-tracker_cadences`) — forward-plan in `docs/sessions/M1-S6.15-prep.md`. Wait for dogfood-week-1 signal.
- **`dec-0014` amendment formalizing pd-intent + pd-tracker_cadences in pd taxonomy** — lands at `/pm-sprint-wrap` Pass A canonical-doc updates.
- **dec-0010 + dec-0013 stale-status** (closed in practice; frontmatter still `status: open`) — flag for `/pm-sprint-wrap` Pass C drift sweep.
- **Build-a-Tracker stale behavior chips** (`recurring_habit` etc. in design files) — visual port faithful; label drift cleanup post-Xc.
- **Date type for custom fields** — deferred until use case earns it.
- **"Similar field exists" suggestion** at custom-field creation — skip v1 per dec-0025 deferred open_specific #5.
- **dec-0025 deferred open_specifics:** parent-item lifecycle (default: survive), naming-conflict at flip (default: block at flip-time), similar-field suggestion (skip v1). All revisit_at: dogfood-week-1.

## Affected-files verification (Pillar 3)

`dec-0024` Amendment 2026-05-19 — 3 new affected_files entries:
- ✅ `docs/decisions/0015-intent-routine-tracker-habit-split.md` — landed (Amendment 2026-05-19 section + open_specific strikethrough)
- ✅ `docs/backlog.md` — landed (Needs-triage TOP entry "Standalone ⋯ → Add custom field quick-path surface", pinned 2026-05-19)
- ✅ `docs/sessions/M1-S6.15-prep.md` — landed (lazy-created + forward-plan note [2026-05-19])

`dec-0025` Amendment 2026-05-19 — no new affected_files entries (body-only updates + key_locks add).

`dec-0015` Amendment 2026-05-19 — no new affected_files entries (open_specific resolution + Amendment block only).

Totals: **3 landed / 0 missed / 0 partial**. Temp wrap unblocked.

ADRs without `affected_files` manifest from this thread: none — all amended ADRs had pre-existing manifests or amendments added entries.

## Drift flags surfaced

- `docs/data-model.md` — pd-intent + pd-tracker_cadences seeds + property_defs cols (parent_item_id + locked_to_parent) need updates when mig_018 lands. Route through `/pm-sprint-wrap` Pass A canonical-doc updates.
- `docs/ui-map.md` — LogFieldsBuilder + PerLogFieldsSheet + AddFieldSheet + FieldDetailSheet surfaces need entries when Xc ships. Sprint-wrap Pass A.
- `docs/decisions/0014-item-property-storage-architecture.md` — formal amendment for pd-intent + pd-tracker_cadences pd taxonomy entries. Light decision now in M1-S6.14-prep; formalize at sprint-wrap.
- `CONTEXT.md` §4 (data schema) — pd taxonomy seeded-list line (~line 174) needs update to include pd-intent + pd-tracker_cadences. Sprint-wrap Pass A.

## Suggested startup prompt for new chat

> M1-S6.14 (Xc Quantity/Intent) — code-plan dispatch. Read `docs/sessions/conversation-xc-sprint-start/running.md` first (Step 3 plan sketch in `## Working artifact`). Then this handoff. Then invoke `superpowers:writing-plans` with the plan sketch + amended ADRs (dec-0024 + dec-0025 + dec-0015 Amendments 2026-05-19) + light decisions (`pd-tracker_cadences` shape, Routine opt-in shape (c)) + Step 4 grep findings as spec input. Plan save target: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md`. Don't re-litigate scope — locks are final. Critical rules: #1 (read docs), #8 (one feature on phone), #10 (no behavior table yet).
