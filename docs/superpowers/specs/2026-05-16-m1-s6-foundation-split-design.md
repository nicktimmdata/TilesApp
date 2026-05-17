# M1-S6 Foundation Split — Sprint Sequence Design

**Status:** draft — pending user review
**Date:** 2026-05-16
**Source prep doc:** `docs/sessions/M1-S6.5-prep.md`
**Decision context:** ADRs 0013, 0014, 0016, 0017, 0018, 0019, 0020, 0021
**Brainstorm:** session 2026-05-16 (this doc is the output)

## Why this exists

M1-S6.5 prep doc landed ~10 migrations + 5 new tables + full action_logs rewrite + materialization handler + derivations registry scaffold + UI object storage carve-out — ~6 months of design churn since M1-S6 close (2026-05-04). Single sprint impractical. This doc splits S6.5 into a foundation-first sequence (S6.5 → S6.9) of small, testable, dependency-ordered slices.

## Approach summary

**Foundation-first.** S6.5-S6.9 = pure schema + DAO + tests + derivations + UI-object storage. No user-facing UI rewires. Each sprint:

- Compiles
- Migrates clean (better-sqlite3 round-trip green)
- Passes tests (rebuild canary green for handlers in scope)
- Leaves test harness runnable (dev-client may not run end-to-end until S6.10+)

Feature sprints (S6.10+) consume the foundation: Notes-as-property, tap-to-log, recurrence UI, etc. Design doc import (`docs/design/`) deferred to S6.9 boundary — element sequencing (+New picker, settings menu, item-detail) decided then.

## Framework decisions

### Test infra escalation (CR9 override)

CR9 = "Jest unit only, no SQLite shim today." S6.6 rebuild_from_logs canary needs full migration replay + cache rebuild + diff. Pure Jest can't do that. The canary IS the "real bug class" carve-out CR9 anticipates.

**Decision:** add `better-sqlite3` as dev-dep in S6.5. Migration round-trip + canary live there. Production stays on `expo-sqlite`. Mirrors `sqlite-smoke/` sandbox approach.

### Dogfood gap (CR8 conflict, accepted)

Foundation-first means action_logs cuts over in S6.6. App likely won't run end-to-end until UI rewires land in S6.10+. ~4-sprint dogfood pause.

**Decision:** accept gap. Pre-launch per prep doc line 100 ("no data preservation") — no production users to lose. Sole dogfooder (user) accepts foundation-period pause.

**Alternative rejected:** dual-write window (keep old paths alive S6.6-S6.9, cutover at S6.10). +30% DAO surface complexity per sprint; doubles write callsite count; postpones canary signal until cutover. Not worth it pre-launch.

### Rebuild canary phasing

Not all-at-once. Phased per handler:

- S6.6: `field_set` handler (uniform upsert into item_properties cache)
- S6.7: + `lifecycle:cloned` (3 modes: use-template, duplicate, materialize_occurrence)
- S6.7: + `lifecycle:label_assigned`, `lifecycle:archived`
- S6.8: + derivation re-resolution from rebuilt cache

Each sprint passes only when its handler set canary green.

## Per-sprint scope

### S6.5 — Schema foundation (low risk)

| Field | Content |
|---|---|
| Migrations | Prod renames (`behavior_types.schema → schema_json`, `views → app_views`, `property_defs.allowed_values_json → allowed_values` — note: property_defs table itself doesn't exist yet, so rename applies inside its CREATE in migration 004); 004 (property_defs + item_properties tables, empty); 005 (items: +`kind` enum, +`cloned_from_id`, +`origin_id`, +`original_slot`, +`tracking_depth`, 3 indexes, CHECK kind/original_slot pairing) |
| DAO | Stub `propertyDefsDao.ts` CRUD; stub `itemPropertiesDao.ts` (read-only); itemsDao read-aware of new cols (no write changes); add `better-sqlite3` dev-dep + scripts |
| Tests | Migration round-trip (apply forward, schema diff vs expected); CHECK constraint kill cases (insert kind='occurrence' w/ NULL original_slot → reject); index existence asserts |
| Doc updates | `data-model.md` DBML synced w/ shipped state; `CONTEXT.md §4` schema section refresh |
| Deliverable | Schema present + empty; old 6 behaviors + old action_logs still functional |
| Risk | Low — pure additive; no DAO cutover |

### S6.6 — action_logs rewrite + DAO uniform write path (medium-high risk)

| Field | Content |
|---|---|
| Migrations | 006 (behavior_types: DROP recurring_habit + checklist, +required_properties/optional_properties cols, reseed 7 behaviors — `list` blocked on brainstorm-queue entry); 007 (action_logs DROP+CREATE: event_type enum {field_set, lifecycle}, occurrence_id, property_def_id FK, value_text/num/date/json cols, payload TEXT); 008-regular (regular-kind property_defs only: pd-notes, pd-checklist, pd-recurs_with_parent, pd-recurrence, pd-cadence, pd-start_date, pd-end_date, pd-late_threshold_min, pd-early_threshold_min, pd-count_target, pd-tracked_properties, pd-is_adhoc, pd-auto_extension_rule, pd-tracker_color) |
| DAO | Uniform write path: every action mints `occurrence_id` uuid, writes N field_set rows incl `pd-tap`; rewire `actionLogsDao` + `itemsDao` log-write callsites; `item_properties` cache upsert on every field_set; `behavior_config` R′ regen-from-properties helper at boot/on-demand |
| Tests | Write/read round-trip per pd type (text/num/date/json); rebuild canary phase 1 (field_set handler — drop cache, replay logs, diff zero); behavior_config regen round-trip |
| Doc updates | `data-model.md` behavior catalog 7-seeded (note `list` blocked); `dec-0014` Resolved refinements re-cited inline |
| Deliverable | "I did this" action → canonical event row(s); cache rebuildable from logs |
| Risk | Medium-High. Largest DAO surface change. **Dogfood gap begins here** |

### S6.7 — Lineage + materialization handler (highest risk)

| Field | Content |
|---|---|
| Migrations | 008-occurrence (occurrence-only property_defs: pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color, pd-tap occurrence side); 010 (templates side table + idx_templates_last_cloned) |
| DAO | **Materialization handler** — race-safety queue keyed `(origin_id, rule_id, slot)`; sequential processing per JS event-loop; `lifecycle:cloned` writer (3 modes: use-template, duplicate, materialize_occurrence — payload.mode + payload.rule_id + payload.original_slot); `templatesDao` (promote/demote, clone_count bump on use-template + duplicate only — NOT on materialize_occurrence); tap-matching ±10% recurrence-interval window logic |
| Tests | Materialization race (two stacked rules same slot → 2 child rows, no UNIQUE collision since dropped 2026-05-16); idempotency (replay materialize → no duplicate); rebuild canary phase 2 (lifecycle:cloned 3 modes + lifecycle:label_assigned + lifecycle:archived); template promote/demote round-trip; tap-matching window boundary cases |
| Doc updates | `dec-0019` status check (already accepted; verify amendments cited); `dec-0016` amendment for `target_occurrence_id` reframe via `/pm-decision-explore`; `dec-0018` amendment same |
| Carve-out at dispatch | **RESOLVED 2026-05-17 per [dec-0023](../../decisions/0023-materialization-handler-arch.md)** — global Promise-chain queue + stateless event-log idempotency scan keyed `(origin_id, rule_id, original_slot)`. No open Q at S6.7 dispatch. |
| Deliverable | Occurrences materializable; template clone flow works at DAO layer; 3 clone modes round-trip via rebuild canary |
| Risk | High — concurrency-adjacent logic; race-safety entirely app-layer (UNIQUE index dropped per fragment grammar lock 2026-05-16) |

### S6.8 — Derivations scaffold + first views (medium risk)

| Field | Content |
|---|---|
| Migrations | None — derivations are code, not SQL views (per dec-0013 registry shape) |
| Code | `src/derivations/` dir: `types.ts`, `index.ts`, `context.ts`; first citizens: `v_done` (rewritten to read via v_effective_property chain — closes silent-miss risk), `v_last_logged`, `v_effective_property` (origin_id walk only per 2026-05-15 narrow lock — membership-tree walk dropped), `v_effective_config`, `v_effective_occurrences` (rule generator + parentActiveOn filter), `v_parent_active_on`, `v_period_count` (Monday-of-week bug fix: replace `date(d, 'weekday 1', '-7 days')` with `date(d, '-' || ((cast(strftime('%w', d) as int) + 6) % 7) || ' days')`) |
| Tests | Per-derivation pure-logic Jest (no SQLite); rebuild canary phase 3 (re-resolve derivations from rebuilt cache, diff snapshot); `v_period_count` boundary cases (Sunday/Monday flip); `v_effective_property` 1-hop origin_id fallback case |
| Doc updates | `dec-0013` status → accepted (registry shape locked); `data-model.md §derivations` table refreshed |
| Deliverable | Derivation registry callable; "is this item done?" / "when last logged?" answerable from new event shape |
| Risk | Medium — multiple derivations land same sprint; v_effective_property scope was narrowed 2026-05-15 — verify no orphaned consumers expect old membership-walk shape |

### S6.9 — UI object storage + label additions (low risk)

| Field | Content |
|---|---|
| Migrations | 009 (lt-scope label_type + internal/external labels — powers `behavior_config.list.child_visibility` cascade per dec-0016); dec-0020 (CREATE objects + object_settings tables + indexes — ~50 LOC SQL) |
| Code | Resolver fn + `PRECEDENCE` const (dev-controlled setting keys); ~30 LOC TS per ADR 0020 estimate |
| Tests | Resolver scenarios A/B/C/D from `conversation-ui-object-architecture` handoff; lt-scope assignment round-trip; PRECEDENCE order asserts |
| Doc updates | `dec-0020` status check (NS-4 carve-out already landed 2026-05-16 in invariants + NORTHSTAR + CLAUDE.md); `data-model.md` objects/object_settings entity blurbs |
| Carve-out at dispatch | Catalog tables (`object_types`, `object_setting_defs`) deferred to M2+ per dec-0020 — confirm no early consumer needs them |
| Deliverable | UI artifact storage available for S6.10+ consumers (first: brainstorm #4 cascade-on-tap on lists); Scope label powers list child-visibility cascade |
| Risk | Low — isolated from domain rewrite (NS-4 carve-out per inv-001 carve-out); landed last so feature sprints can start consuming |

## Cross-sprint conventions

### Migration filenames and append-only discipline (CR5)

- Numbering continues from existing: 004, 005, 006, 007, 008, 009, 010
- One sprint may land multiple migration files
- Never edit a migration after commit — additions become new numbered files
- Filename pattern: `migration_NNN_<purpose>.sql`
- Migration 008 split between S6.6 (regular pds) and S6.7 (occurrence pds): split as `008a_seed_pd_regular.sql` + `008b_seed_pd_occurrence.sql`, OR renumber occurrence-only to `011_seed_pd_occurrence.sql`. Decide at S6.6 plan dispatch.

### DAO boundary rules

- Each sprint owns specific DAO files end-to-end:
  - S6.5: `propertyDefsDao.ts` (stub), `itemPropertiesDao.ts` (read-only stub)
  - S6.6: `actionLogsDao.ts` (rewrite), `itemsDao.ts` (write-path rewire)
  - S6.7: `materializationHandler.ts` (new), `templatesDao.ts` (new), `itemsDao.ts` (clone modes)
  - S6.8: `src/derivations/` dir + per-derivation files
  - S6.9: `objectsDao.ts` (new), `objectSettingsDao.ts` (new), `objectResolver.ts` (new)
- Cross-sprint dependencies use stable interfaces — the sprint that owns the surface defines its contract; consumers in later sprints respect it

### Doc updates per sprint

Every sprint MUST close with:

- `data-model.md` DBML + entity blurb refresh (Critical Rule 1 maintenance)
- ADR status checks (any ADR cited needs status validated; amendments via `/pm-decision-explore`)
- `M1-S6.X-prep.md` doc rolled forward / archived after sprint wraps (git log captures decisions)
- `milestone-plan.md` Current Status block updated via `/pm-sprint-wrap`

### Test gates per sprint

Sprint marked complete only when:

- All migrations apply forward on clean DB (better-sqlite3 round-trip)
- DAO surface tests pass for files touched this sprint
- Rebuild canary green for handlers in this sprint's scope
- No regressions in prior-sprint canary scope

### Conversation handoff between sprints

End of each sprint: write handoff to `docs/sessions/M1-S6.X-handoff.md` (or via `/pm-conversation-wrap` if conversation doc opened). Next sprint plan reads handoff before scoping.

## Risks + open carve-outs

### Risks

| Risk | Sprint | Mitigation |
|---|---|---|
| Migration 008 split ambiguity | S6.6/S6.7 | Decide split convention at S6.6 plan time (008a/b vs 008+011). Document in sprint prep. |
| Dogfood gap stretches if any foundation sprint blocks | S6.6+ | Soft cap at ~1 week per sprint; if blocked, surface to user, consider dual-write fallback for that sprint only |
| Materialization handler design under-specified | S6.7 | Carve-out at dispatch — pick queue location + idempotency check via `/pm-decision-explore` before code lands |
| Behavior `list` blocked on brainstorm | S6.6 | Seed 7 behaviors; `list` lands in later sprint or M2 once brainstorm-queue entry resolves |
| `pd-recurrence` json_array shape new (2026-05-16 fragment grammar lock) | S6.6 | Validate shape strictly in DAO write path; canary covers single-rule case `[{rule}]` round-trip + multi-rule stacked case |
| v_effective_property narrowed scope orphans old callers | S6.8 | Grep for membership-tree walk callsites at S6.8 plan time; none expected (narrow happened pre-build) but verify |

### Open carve-outs (deferred to sprint dispatch)

- S6.6: migration 008 split (single file vs 008a+008b vs 008+011)
- ~~S6.7: materialization handler architecture (queue scope, idempotency check mechanism)~~ RESOLVED 2026-05-17 per dec-0023 (global queue + event-log scan)
- S6.7: `dec-0016` + `dec-0018` amendments (small) for occurrence-correlation reframe — lands via `/pm-decision-explore`
- S6.9: object catalog tables (`object_types`, `object_setting_defs`) — confirm M2+ defer holds at sprint plan time

### Outside scope (S6.10+)

- UI rewires (Notes-as-property surface, tap-to-log, recurrence UI, +New picker, settings menu, item-detail)
- Design doc import from `docs/design/`
- 25-user-stories walk validation (originally planned mid-S6.5 prep; absorbed into individual UI sprint scoping)
- Brainstorm-queue items unblocking `list` behavior
- `dec-0017` user-facing creation taxonomy surfacing in UI

## Pointers

- Source prep doc: `docs/sessions/M1-S6.5-prep.md`
- ADRs: 0013 (derivations), 0014 (item/property storage), 0016 (lineage), 0017 (creation taxonomy), 0018 (notifications), 0019 (occurrence-as-item), 0020 (UI object storage), 0021 (notes-as-property)
- Invariants: `docs/invariants.md` (inv-001 + dec-0020 carve-out, inv-002, inv-003)
- Sandbox sql: `sqlite-smoke/migrations/`, `sqlite-smoke/queries/`
- Source conversation handoffs:
  - `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md`
  - `docs/sessions/conversation-schedule-fragment-grammar/`
  - `docs/sessions/conversation-ui-object-architecture/handoff.md`
  - `docs/sessions/conversation-snowflake-smoke-test-design/handoff.md`
  - `docs/sessions/conversation-deepdive-item-types/running.md`

## Next step

After user review of this spec → invoke `superpowers:writing-plans` to produce S6.5 implementation plan first (one plan per sprint; later sprints plan when prior wraps).

---

## Amendments 2026-05-17

Reconciled against `user_inputs/ReworkNotes.txt` (19 gap items) and `2026-05-16-m1-s6-foundation-split-design-review-notes.md`. 5 items absorbed into S6.6 plan `§Amendments 2026-05-16` (shipped commit `a974912`). Remaining 14 items + 1 new scope-add (People primitive) land here per-sprint. Source brainstorm: `docs/sessions/conversation-data-model-rebuild/running.md` (resume 2026-05-17).

### S6.7 amendment — lineage handler invariants (2 items)

Additions to existing S6.7 row (no scope reduction).

**DAO additions:**

- Cascade-on-delete = delete-forward (locked 2026-05-14 per `M1-S6.5-prep.md` line 144). Handler API: `deleteItem(id, {past: keep|drop, stats: preserve|drop})`. Defaults: past=keep, future virtual+materialized stop, soft-delete = parent archived. UI prompts deferred to S6.10+ consumer.
- Cascade-at-write for ancestor edits (locked 2026-05-11 per `M1-S6.5-prep.md` line 152; T4 #6 + T6 walks). Handler API: `editAncestor(id, change, {cascade: true|false|prompt})`. Edits cascading: archive, deadline, count-target, complete-mark. After cascade, descendants carry own correct state (no chain-walk reads). UI prompts deferred to S6.10+.

**Tests added:** cascade-delete-forward round-trip; cascade-at-write descendant-state-correct.

**Doc updates added:** `dec-0016` amendment cites these 2 invariants (small, via `/pm-decision-explore` at S6.7 dispatch).

**Not added (out of scope, justification):**

- Multi-kid lineage split via `origin_id` (ReworkNotes Bucket 2 item) — already locked in `dec-0016` key_locks: *"cloned_from_id + origin_id lineage cols DUAL-PURPOSE ... WHERE kind='occurrence' AND origin_id=X"*. Restating in S6.7 = noise.

### S6.8 amendment — derivation views + M2 doc-hook (4 views + 2 view-coverage assertions + 1 doc-hook)

Additions to existing S6.8 first-citizens list.

**Code additions:**

- `v_cycle_window(item_id, anchor_date)` — cycle boundaries for scheduled items. Driver for backfilled-marker cycle-relative semantic (`M1-S6.5-prep.md` line 148) + `v_period_count` window math.
- `v_soft_due_hint(item_id)` — soft due / nudge hint output (no hard deadline). Friday handoff addition; consumer = dashboard hint chips (S6.10+ UI).
- `v_window_closed(item_id)` — aged-out gate: NOT archived AND NOT complete AND past cycle window. T5 walk supersedes deprecated `v_aged_out`.
- `v_target_reached(item_id)` — count-bounded success: tally >= target. T5 walk count-bounded success-mode.

**v_done enum-coverage assert (existing view, scope amendment):** flip on `complete OR windowClosed OR targetReached` per `M1-S6.5-prep.md` line 147. Tests cover all 3 paths individually + mutual exclusivity.

**Backfill cycle-attribution math (existing test, scope confirmation):** consumes `v_cycle_window`; backfill credits cycle containing `actioned_at` even if cycle closed. Write-path semantic already shipped via S6.6 plan `§Amendments 2026-05-16` items 3+4; S6.8 adds the join.

**Tests added:** cycle-window boundary cases (week start, month start); backfill credits past closed cycle round-trip (write `actioned_at` in past, `v_period_count` for that cycle increments); `v_target_reached` at exact target + over-target; `v_done` 3-path coverage.

**Doc-hook (NEW M2 forward-compat):** lock `action_logs.user_id` semantic = ACTOR in `data-model.md` action_logs blurb. Cross-table asymmetry (`items.user_id` = owner) accepted, noted inline. ~2 lines. Rationale: subagent assessment 2026-05-17 (`delegating-isolated-decisions` single mode) found this is the only non-doc rework cost of deferring assignee model to M2+.

**Deferred (not added, blocked dependency):**

- `v_list_completion_state`, `v_list_completion_rate`, `v_list_completion_by_label` (ReworkNotes Bucket 1 items) — blocked on brainstorm-queue list-behavior entry. Surface during S6.8 plan dispatch as "defer with list" w/ explicit unblock cite.

### S6.9 amendment — People primitive + open-Q resolutions (1 scope-add + 3 open-Q resolutions + 2 carve-outs)

Scope ADD beyond original S6.9 row. People primitive is new (was M2+ in original spec).

**Migrations added:**

- `migration_011_people.sql` — `people` + `item_people` tables + role enum CHECK + 'self' seed. Full SQL shape in `docs/sessions/conversation-data-model-rebuild/running.md` ## Drafts block.

**Code added:**

- `peopleDao` (CRUD: create/list/update/delete; default-self lookup)
- `itemPeopleDao` (assign/unassign/queryByRole/queryByItem)
- ~40 LOC TS.

**Role taxonomy (locked 2026-05-17, 2-axis 6-role enum, multi-row encoding):**

- Permission axis (4): `owner`, `editor`, `logger`, `viewer`
- Semantic axis (2): `subject`, `actor` (`target` collapsed into `subject` — no counter-example found)

One person, multiple rows → multiple roles per item.

**Tests added:** people CRUD round-trip; `item_people` role-enum CHECK kills; multi-role round-trip (one person, all 6 roles); default-self seed asserted post-migration.

**Doc updates added:**

- `data-model.md`: `people` + `item_people` entity blurbs w/ NS-4 carve-out cite (identity tables = direct-mutation like `objects`/`object_settings`, NOT event-sourced in M1; M2 may revisit if person-merge / person-rename audit becomes need)
- `docs/backlog.md` "People primitive" entry → status shift "M1-S6.9 identity-only landed; permissions+UI = M2"
- `docs/brainstorm-queue.md` "Person/role assignment" entry → status `resolved` w/ outcome cite

**Open Q resolutions (locked 2026-05-17):**

- **Q-A (user-facing types doc home):** new `docs/design/item-types.md`. NOT `ui-map.md` (taxonomy ≠ screen-tree; NS-3 product-owner-facing). Creation: pre-S6.10 needed → may land in S6.9 boundary, else S6.10+ via consumer-carryover audit gate.
- **Q-B (ADR for taxonomy):** no new ADR — `dec-0017` already owns user-facing taxonomy. Amend `dec-0017` when next user-facing type lands.
- **Q-C (countable collapse):** stay distinct from `count-bounded`. `countable` = tap-to-log adds tally, no target; `count-bounded` = tally w/ target → completion. Two real use cases (user confirmed via `AskUserQuestion` 2026-05-17).

**Carve-outs at dispatch:**

- People-primitive ADR shape — extend `dec-0017` OR new ADR `dec-0022 people-primitive` covering identity + role taxonomy + M2 boundary. Decide via `/pm-decision-explore` at S6.9 sprint start.
- `pd-ui-*` graduation rule (ReworkNotes Bucket 2 item, partial coverage) — three-tier rule: in-memory React state default → seeded `pd-ui-*` property_def on persistence need → `object_settings` entry on cross-item/cross-surface need. Lock at S6.9 dispatch.

**Out of scope (still M2+):**

- Permission enforcement logic (role declaration only at M1)
- Person-management UI / role-assignment UI
- Smart-default UX (permission-axis assignment suggests semantic-axis)
- Backfill from US-010/US-011 label-string workarounds (M1 ships zero workaround data since no UI consumer)
- ACL table (if needed M2 family-mode) — coexists w/ people, no conflict

**Risk shift:** S6.9 was LOW (UI object storage + lt-scope only); now LOW-MEDIUM with people add. Still low because new tables = no existing consumer touched; ~1 day work overhead.

### S6.10+ consumer carry-over GATE

Original spec `§Outside scope (S6.10+)` remains accurate. 8 consumer-side carry-overs surfaced by this amendment require placement before S6.10 scope locks:

1. Cascade-on-delete UI prompts (consumes S6.7 handler API)
2. Cascade-at-write UI prompts (consumes S6.7 handler API)
3. 3 end-states dashboard filter `WHERE NOT (complete OR archived OR windowClosed)` (consumes S6.8 `v_done` enum coverage)
4. `v_soft_due_hint` UI consumer (hint chips on dashboard)
5. `v_window_closed` + `v_target_reached` display ("why is this done?" item-detail indicator)
6. Backfilled-marker UI indicator on log row (consumes S6.6 signal + S6.8 math)
7. `docs/design/item-types.md` creation (Q-A locked taxonomy doc home)
8. `pd-ui-*` graduation rule per-sprint application (consumes S6.9 carve-out rule)

**Gate:** `M1-S6.10-prep.md` carries the audit-brainstorm gate forward-plan note (2026-05-17). Audit must run BEFORE `/pm-sprint-start M1-S6.10` locks scope. Output: per-carryover sprint placement table + dependency graph (which carryover blocks which UI sprint). Raw materials list in `M1-S6.10-prep.md`.

**Audit Pass 1 landed 2026-05-17 cont.:** see `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md`. Outcome: 8 new candidate carry-overs walked → 8 ADD + 2 DEFER (1 split into a/b). Phase split locked: S6.10 = foundation top-up + phone reset (4 items); S6.11+ = UI sprints (16 carry-overs across 6 buckets). Foundation gap surfaced: `archiveItem({cascade})` handler missing → S6.10 F1. Pass 2 (per-row placement + dep graph) pending fresh chat via `/pm-conversation-resume data-model-rebuild`.

### Materials touched (this amendment)

- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — this file, `§Amendments 2026-05-17` (this section)
- `docs/sessions/conversation-data-model-rebuild/running.md` — State block + Drafts block (People primitive full shape)
- `docs/sessions/M1-S6.9-prep.md` — lazy-created with People primitive + carve-outs + Q-A note
- `docs/sessions/M1-S6.10-prep.md` — lazy-created with consumer-carryover audit gate
- `docs/sessions/M1-S6.8-prep.md` — already carries cycle-attribution forward-plan note from 2026-05-16; S6.8 amendment additions land at sprint-start

### Subagent assessments (this amendment)

- 2026-05-17 `delegating-isolated-decisions` (single mode, general-purpose): assessed defer-risk of owner/permission/target concepts for M2. Verdict: defer-safe overall; one doc-hook (`action_logs.user_id` semantic = actor) baked into S6.8. Triggered the People-primitive M1 rethink — user flagged certain multi-user future flips NS-2 earn-complexity rationale; verdict cited in running.md and S6.9 amendment above.
