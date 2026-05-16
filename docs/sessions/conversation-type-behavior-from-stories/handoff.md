# Conversation handoff: type-behavior-from-stories

Wrapped: 2026-05-15 (permanent — supersedes 2026-05-11 temp wrap)
Running doc: `docs/sessions/conversation-type-behavior-from-stories/running.md`
Side-quest of: `docs/sessions/conversation-deepdive-item-types/running.md`
Children (all permanent-wrapped):
- `conversation-friday-logoff-deepdive/handoff.md` (2026-05-11)
- `conversation-workflow-refinements/handoff.md` (2026-05-14)
- `conversation-adr-status-accepted-principles/handoff.md` (2026-05-14)
- `conversation-claude-design-executions/handoff.md` (2026-05-14)

---

## What's done

- **Matrix walk complete** — stories 1-26 walked + locked (rows in running.md `## Drafts`; per-story locks consolidated via `review-windowA.md` 11-18 + `handoff-walk-resumed-windowB.md` 19-26, both COMPLETE 2026-05-12).
- **dec-0017 accepted 2026-05-15** — 8-entry user-facing creation picker (Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit) + 8-behavior catalog reshape (drop `loggable`, add `per-log-fields`).
- **dec-0014 Amendment 2026-05-15** — `pd-tap` auto-emit gate clarified as gesture-context (NOT a behavior flag on the item). Closes the loop after `loggable` drop.
- **dec-0015 Amendment 2026-05-15** — scope-cleaned as recurring-event intent split (NOT full primitive taxonomy); `loggable + per-log fields` gate phrase re-reads as `per-log-fields behavior present`. 2 resolved open_specifics retired.
- **Canonical docs caught up** — data-model.md §"User-facing creation picker" (3 → 8 entries); CONTEXT.md §4 (same rewrite + 5 stale-example fixes for `recurring_habit` / `loggable` refs); ui-map.md Create Item screen (8-picker inline section + composition extensions table + tap-to-log gesture-context note).
- **dec-0017 affected_files manifest cleanup** — dec-0013 entry dropped (over-stated; dec-0013 Amendment 2026-05-14 already aligned).
- **dec-0019 reconciliation applied** — running.md cross-cutting locks #1 + #3 + #5 amended; matrix rows 2, 9, 10, 19, 23, 25 patched (cardinality → allowed_kinds; is_template → kind+templates side-table; story 19 lock SUPERSEDED by occurrence-as-item Shape X).
- **6 Needs-triage backlog entries added** — chores module preset, meal-plan module, shopping-mode + stockable, multi-day backfill week-grid UI, initial detailed tracker reporting, kiosk mode. Each links to source user story; all blocked on user-story triage before Build-when shape locks.
- **2 over-promoted handoff candidates dropped** — cross-project Gantt + doctor-readable export (no user-story-side commitment; speculative downstreams).

## What's next

Nothing on this thread. S6.5 implementation phase consumes outputs (migration 006 reshape + 008 seed catalog + `src/derivations/` scaffold). Backlog entries surface naturally at sprint-start scans; refine via `/pm-backlog-explore` against the source user story when each comes up.

## Files touched (this resume session — 2026-05-15)

- `docs/sessions/conversation-type-behavior-from-stories/running.md` — drift reconciliation per dec-0019 (cross-cutting locks + matrix patches). Commit `2a6ebf7`.
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — status `draft → accepted` + Notes addendum + affected_files manifest cleanup. Commits `e78561a` + `0d4e316`.
- `docs/decisions/0014-item-property-storage-architecture.md` — Amendment 2026-05-15 (pd-tap = gesture-context gate). Commit `0d194f4`.
- `docs/decisions/0015-intent-routine-tracker-habit-split.md` — Amendment 2026-05-15 (scope-clean + gate phrase rename). Commit `97e3bc3`.
- `docs/data-model.md` — §"User-facing primitives (routine / tracker / habit)" → §"User-facing creation picker (8 entries)" rewrite. Commit `1173ac7`.
- `CONTEXT.md` — §4 rewrite to 8-entry picker + 5 stale-example fixes (L37 behaviors list, L102-108 `items` row example, L116-117 UI surfaces, L153 action_logs row). Commit `e187060`.
- `docs/ui-map.md` — Create Item screen blurb expanded w/ 8-picker inline section + tap-to-log gesture-context note. Commit `7c21f2c`.
- `docs/backlog.md` — 6 Needs-triage entries added across 6 commits (`b7962e5`, `42426ce`, `20a5a91`, `03b2340`, `eff25c1`); 1 demote (chores Build-when → Needs-triage in `b7962e5`).

## Files to read first (next agent)

This thread is permanently wrapped. If picking up implementation work that consumes its outputs:

1. **This handoff doc.**
2. **`docs/decisions/0017-user-facing-creation-taxonomy.md`** — central deliverable; 8-picker + 8-behavior catalog locked.
3. **`docs/sessions/M1-S6.5-prep.md`** — migration 006 (behaviors_reshape) + 008 (seed catalog) consume dec-0017 + dec-0014/0015/0016/0019 amendments.
4. **`docs/data-model.md`** — schema + behaviors catalog + user-facing primitives picker (one-stop reference for S6.5 dev).
5. **`docs/decisions/0019-occurrence-as-item.md`** — heavy reframe of per-occurrence data primitive; impacts story 19 + matrix row 19 (superseded W-B per_event pds).
6. **`running.md`** — matrix in `## Drafts` (rows 1-26 authoritative per-story locks); State block cross-cutting locks (10 numbered locks + sub-locks 8a-8g).

## Key locked conventions / decisions

- **8-entry user-facing picker** (dec-0017): Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit. Reminder = UX route (creates Note + `alertable` by default; voice-intent routing to To-Do/Event/Routine = M2+).
- **8-behavior catalog post-reshape** (dec-0017): `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. `loggable` + `recurring_habit` + `checklist` DROPPED.
- **`pd-tap` auto-emit gate = gesture-context** (dec-0014 Amendment 2026-05-15) — gesture handler classifies user action as occurrence vs edit vs nav; NOT a behavior flag on the item.
- **Routine / Tracker / Habit = recurring-event intent split** (dec-0015 Amendment 2026-05-15) — NOT full primitive taxonomy. `pd-intent` (`tracker` XOR `habit`) only meaningful on items w/ `per-log-fields` behavior present.
- **Module storage = template extension** (dec-0017 lock 8c + dec-0019) — modules = `templates` side-table INSERT against an `items` row w/ pre-wired behaviors[] + per-event `pd-*` property_defs; install = `lifecycle:cloned mode=use-template`. Net new for M1: zero (migraine ships hand-configured).
- **Story 19 per-instance overrides** — SUPERSEDED by dec-0019 (occurrence-as-item Shape X). W-B's 3 per_event pds (`pd-occurrence_skip` / `pd-occurrence_note` / `pd-occurrence_actioned_at`) DROPPED; replaced by materialized occurrence-item w/ `is_archived` (skip) + `pd-notes` (note, cross-kind) + `pd-scheduled_at` (time-shift, cross-kind).
- **Tile-occurrence 1:1** (lock 8d, strengthened by dec-0019) — visible tile = one materialized occurrence-item, NOT one rule-slot. Slot-resolution dissolves at tap-time.
- **`property_defs.cardinality` DROPPED** (dec-0014 Amendment 2026-05-14, per dec-0019) — replaced by `allowed_kinds JSON` + `defaulted_active_kinds JSON`. Same pd reusable across kinds (e.g. `pd-notes` single def, NS-1 win).
- **`items.is_template` DROPPED** (dec-0016 amended, per dec-0019) — replaced by `items.kind` enum `{regular, occurrence}` + `templates` side-table. `lifecycle:cloned.mode` gains 3rd value `materialize_occurrence`.
- **Auto-archive collapses to view semantics** (dec-0014 Amendment 2026-05-12) — `done` derivation flips on `complete OR windowClosed OR targetReached`; dashboard filter `WHERE NOT done` hides. Manual archive still emits `lifecycle:archived`; auto-emit dropped.
- **`pd-ui-*` family** (lock 8b) — per-item UI state goes in `pd-ui-*` property_defs w/ `allowed_kinds=[regular]`. Prevents scatter (CONTEXT.md §7 convention).

## Out of scope (queued separate)

- **dec-0017 open_specifics (2 remaining, both M2+ deferred-by-design):** Reminder voice-intent routing (note vs to-do vs event); Module-install convention (story 25 — feeding `per-log-fields.optional_properties` from module catalog).
- **6 Needs-triage backlog entries** — each needs user-story triage before `/pm-backlog-explore` promotion to Build-when:
  - Chores / family-task tracker module preset (US-011)
  - Meal-plan module (US-012, ingredient primitive open Q)
  - Shopping-mode UX + stockable surface (US-013)
  - Multi-day backfill week-grid UI (US-016)
  - Initial detailed tracker reporting — correlation / heatmap / period (US-010 + US-026 + US-028)
  - Kiosk mode / family-display surface (US-011)
- **List-behavior brainstorm gate** (S6.5 GATE lock 8a) — `behavior_types[list]` seed BLOCKED on brainstorm-queue entry "List behavior — full management surface" (Window B story 24 review). Run `/pm-brainstorm-explore "list-behavior-full-management"` before locking list seed in migration 006.
- **H6 walk** (dec-0019 open_specific) — "this and future" series-split × materialized occurrence interplay (story 19 scope). Deferred to next dec-0019 follow-up convo.
- **dec-0018 amendment** for `target_occurrence_id` correlation reframe — deferred to M1-S8 notification dispatch sprint.

## Affected-files verification (Pillar 3)

`dec-0017` affected_files manifest (7 targets):
- ✅ `docs/data-model.md#user-facing-primitives` — landed (L315 "User-facing creation picker (8 entries)"; L321-323 8-entry table)
- ✅ `docs/data-model.md#4-behaviors` — landed (`per-log-fields` references at L45-46, L66, L223, L321+; `loggable` dropped per dec-0017 cited)
- ✅ `CONTEXT.md#4-user-facing-primitives` — landed (L88 "User-facing creation picker (8 entries)"; L107 8-behavior catalog "no recurring_habit + no checklist + no loggable")
- ✅ `docs/ui-map.md#creation-entries` — landed (L77 "8-entry picker"; L79 picker entry table)
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` — landed (L213 "Amendment 2026-05-15 — pd-tap auto-emit gate clarified as gesture-context")
- ✅ `docs/decisions/0015-intent-routine-tracker-habit-split.md` — landed (L100 "Amendment 2026-05-15 — scope-clean as recurring-event intent split + gate phrase rename")
- ✅ `docs/sessions/M1-S6.5-prep.md` — landed (L25, L97, L134 reference 8-behavior catalog per dec-0017; `loggable` dropped)

**Totals: 7 landed / 0 missed / 0 partial.**

`dec-0014` Amendment 2026-05-15: no new affected_files (manifest already covers gesture-handler downstream; mechanical change in code, not schema).
`dec-0015` Amendment 2026-05-15: no new affected_files (phrasing-only amendment; no canonical-doc footprint beyond the body re-read).

## Drift flags surfaced

_(none outstanding — all canonical-doc edits caught up via this wrap.)_

## Suggested startup prompt for new chat

> Conversation `type-behavior-from-stories` is permanent-wrapped (2026-05-15). dec-0017 accepted; dec-0014/0015 amended; canonical docs caught up; 6 Needs-triage backlog entries linked to source user stories. If picking up S6.5 implementation, point at `/pm-sprint-start M1-S6.5`. If refining one of the 6 Needs-triage entries, route via `/pm-backlog-explore` against the source user story. Otherwise, no resume needed.
