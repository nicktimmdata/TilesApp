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
| Carve-out at dispatch | **Materialization handler architecture** — queue location (per-origin vs global), idempotency check mechanism (event-log scan vs in-memory map). Pick via `/pm-decision-explore` before code lands |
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
- S6.7: materialization handler architecture (queue scope, idempotency check mechanism)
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
