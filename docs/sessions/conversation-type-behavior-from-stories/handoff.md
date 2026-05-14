# Conversation handoff: type-behavior-from-stories

Wrapped: 2026-05-11 (temp — supersedes 2026-05-07 temp wrap)
Running doc: `docs/sessions/conversation-type-behavior-from-stories/running.md`
Side-quest of: `docs/sessions/conversation-deepdive-item-types/running.md`
Child (wrapped permanent 2026-05-11): `docs/sessions/conversation-friday-logoff-deepdive/handoff.md`

---

## What's done (this resume session — 2026-05-11)

- **Walk resumed** at story 10 (paused 2026-05-07 to spin off friday-logoff-deepdive child; child wrapped permanent 2026-05-11).
- **Cross-cutting locks block added** to running doc `## State` summarizing dec-0013 seed (17 derivations) + dec-0014 B′ (accepted) + dec-0015 (3 primitives + intent) + dec-0016 (universal lineage) + M1-S6.5-prep delta.
- **Story 10 (Migraine) walked** in target format. Architecture impact = NONE. Per-event metadata resolved as `property_defs` w/ `cardinality=per_event` per dec-0014 B′. Module convention (story 25) is the registration carrier.
- **Major taxonomy reshape — dec-0017 drafted.** Surfaced during walk: dec-0015's 3-primitive split was scope-overstated as full taxonomy. Full picker = 8 entries (Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit). Reminder is UX-only entry (creates Note + alertable by default). Checklist NOT picker entry (= `pd-checklist` property on To-Do or nested To-Dos under List).
- **`loggable` dropped from behavior catalog** (dec-0017). Pass-through dispatch finding: tap-to-log mechanic dispatches to other behaviors (`completable` / `countable` / `per-log-fields`); no own primitive needed. `pd-tap` auto-emit gated by gesture-context (occurrence vs edit vs nav), NOT by behavior flag. 2-agent debate run (debate-loggable-defend.md + debate-loggable-drop.md) — user reframe resolved it; round 2 skipped.
- **`per-log-fields` new behavior** introduced (replaces `loggable` partial role): "advertises per-event capture form + `optional_properties` for trackers/habits." Routines do NOT carry it.
- **`countable` retained** as behavior (user override of prior "collapse to property" lean). Gates tap-to-count UI / count display / count-based reporting.
- **Final behavior catalog (8):** `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. No `loggable`.
- **Soft-count-target semantics locked:** `done` derivation flips on target hit, but item stays active (more logs welcome). ~~Hard bound = Cluster A `count-bounded` behavior (auto-archive).~~ **Amended 2026-05-12 per Window B story 20/21/22 reviews:** Hard bound contributes to `done` derivation (`done = complete OR windowClosed OR targetReached`); dashboard filters `WHERE NOT done`. No auto-archive lifecycle event fires on bound-met or completion — auto-archive collapses to view semantics. Manual archive (user-driven) still emits `lifecycle:archived`.
- **Matrix row 2 (Creating an item) rewritten** in `## Drafts` to reflect 8-entry picker + 8-behavior catalog + dec-0017 framing.
- **Parallel-walk handoff brief written** (`handoff-walk-resumed.md`) — full briefing for 2 agents to walk stories 11-26 split A=11-18, B=19-26, w/ Architecture-impact tags + locked target format.
- **Parallel walk executed** — both agents wrote sub-docs:
  - `walk-resumed-windowA.md` (stories 11-18)
  - `walk-resumed-windowB.md` (stories 19-26)
  - Pacing issue: both agents batched all 8 stories despite user mid-run preference for per-story check-ins. Files on disk; per-story review pending.

## What's next

1. **Per-story review of walk-resumed sub-docs.** User wants to walk findings 1-by-1 (story 11 → 26) for comment + reconciliation. Already-synthesized architecture-impact tally:
   - **NONE (9 stories):** 11, 14, 15, 16, 18, 22, 23, 25, 26.
   - **Catalog confirms (2):** 20 (date-bounded), 21 (count-bounded).
   - **NEW PROPERTY (2):** 13 (`stockable` collapse → `per-log-fields` + 3 pds — par_level, quantity, purchase_kind; M2 deferred), 24 (`pd-deadline_propagation` for story 9/24 mode split).
   - **OPEN (3):** 12 (ingredient + recurring-slot, M2+), 17 (per-instance override storage, shared w/ 19), 19 (per-instance override — 3 candidate primitives, lean = lifecycle events per Window A).
2. **Synthesis after per-story review** — convergent findings lock into dec-0017 final + M1-S6.5-prep scope. Divergent rows = user-driven 1-2 turn reconciliation.
3. **Reconcile matrix in `## Drafts`** — rows 11-26 need rewrite per dec-0017 framing (Window A + B sub-docs are authoritative inputs).
4. **dec-0017 status `draft → accepted`** at walk-end synthesis.
5. **Canonical doc batch rewrite** post-synthesis (data-model.md §"User-facing primitives" 3→8; CONTEXT.md §4 same; ui-map.md creation-entries section; dec-0014 amendment for pd-tap gating clarification; dec-0015 amendment for scope-clean; data-model.md §4 behaviors catalog reshape; M1-S6.5-prep migration 006 reshape — drop `loggable`, add `per-log-fields`).
6. **Backlog adds** — M2+ voice-intent routing for Reminder; chronic-condition module spec (story 10 start/end primitive); module catalog (story 25); meal-plan module (story 12); shopping-mode + stockable surface (story 13).

## Files touched (this resume session)

- `docs/decisions/0017-user-facing-creation-taxonomy.md` — **NEW.** Draft. Drops `loggable`, adds `per-log-fields`, locks 8-entry picker + 8-behavior catalog.
- `docs/decisions/README.md` — index updated (0017 = draft, M1-S6.5).
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — cross-cutting locks block added to `## State`; matrix row 2 rewritten; matrix row 10 rewritten; walk-progress block updated.
- `docs/sessions/conversation-type-behavior-from-stories/handoff-walk-resumed.md` — **NEW.** Parallel-walk briefing.
- `docs/sessions/conversation-type-behavior-from-stories/debate-loggable-defend.md` — **NEW.** Agent A position paper (loggable survives).
- `docs/sessions/conversation-type-behavior-from-stories/debate-loggable-drop.md` — **NEW.** Agent B position paper (loggable drops).
- `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowA.md` — **NEW.** Stories 11-18 walked per locked target format.
- `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowB.md` — **NEW.** Stories 19-26 walked per locked target format.

## Files to read first (next agent)

1. **This handoff doc.**
2. **`docs/decisions/0017-user-facing-creation-taxonomy.md`** — central deliverable; framing for everything downstream.
3. **`running.md`** — cross-cutting locks block in `## State` (#7 = dec-0017 in-flight summary); matrix in `## Drafts`.
4. **`walk-resumed-windowA.md` + `walk-resumed-windowB.md`** — 16 story rows for per-story review.
5. **`handoff-walk-resumed.md`** — briefing context.
6. **`debate-loggable-defend.md` + `debate-loggable-drop.md`** — context for `loggable` drop. Do NOT re-litigate.
7. **`docs/decisions/0013-*.md` / `0014-*.md` / `0015-*.md` / `0016-*.md`** — already-locked architecture per dec-0017's cross-cutting locks.

## Key locked conventions / decisions (this resume session)

- **8-entry user-facing picker:** Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit. Reminder = UX route (creates Note + `alertable` by default; voice-intent routing M2+).
- **Behavior catalog post-reshape (8):** `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. **`loggable` dropped.**
- **`pd-tap` auto-emit gate = gesture-context** (occurrence vs edit vs nav), NOT behavior flag. dec-0014 amendment pending.
- **`per-log-fields` registration role:** carries `optional_properties` for trackers/habits + advertises per-event capture form. Module install (story 25) seeds property_defs against this behavior.
- **dec-0015 scope-clean:** recurring-event intent split, NOT full primitive taxonomy. Amendment pending.
- **Soft-count semantics:** target-reached flips `done` derivation but item stays active; hard archive = Cluster A `count-bounded` behavior.
- **Checklist composition-only:** `pd-checklist` property on To-Do OR formal nested To-Dos under List. Never own picker entry.
- **Reminder always lives as child of host item.** Default host = Note; voice-intent may route to To-Do/Event later.

## Out of scope (queued separate)

- **M2+ backlog candidates** (route via `/pm-backlog-add` after walk-end synthesis):
  - Voice-intent routing for Reminder picker (`+ Reminder` voice phrase → host-type classifier)
  - Chronic-condition module spec (story 10 start/end pairing primitive — paired lifecycle events or `interval` behavior — defer)
  - Module catalog + install flow (story 25 — M1 ships modules hand-configured)
  - Meal-plan module (story 12 — ingredient primitive + recurring-slot)
  - Shopping-mode + stockable surface (story 13 — par-list UX)
  - Multi-day backfill week-grid UI (story 16)
  - Correlation / heatmap / 90-day report (story 10)
  - People/assignee primitive (story 11)
  - Reward / star aggregate-trigger (story 11)
  - Kiosk mode + widget surface (story 11)
  - Multi-user / profile primitive (story 11)
  - Cross-project rollup + Gantt rendering (story 24)
  - Doctor-readable export (story 10)
- **Open Qs to resolve at walk-end synthesis (3 OPEN-tagged stories):**
  - Story 12 — ingredient primitive shape; recurring-slot data-shape
  - Story 17 — per-instance override storage primitive (shared w/ 19)
  - Story 19 — per-instance override storage (3 candidate primitives, lean = lifecycle events per Window A)
- **M1-S6.5 implementation phase** — consumes this conversation's outputs (dec-0017 lock + matrix → canonical homes + behavior_types reshape migration + `src/derivations/` scaffold).

## Drift flags surfaced

- **`docs/data-model.md`** — §"User-facing primitives" rewrite 3 → 8 entries; §4 behaviors catalog: drop `loggable` row, add `per-log-fields` row; T2 lineage cols note unchanged.
- **`CONTEXT.md`** — §4 "User-facing primitives" rewrite 3 → 8; behaviors list reshape (8 behaviors post-drop-loggable); Critical Rule 3 "behaviors drive logic" unchanged but examples may need refresh.
- **`docs/ui-map.md`** — NEW creation-entries section (8 picker entries + composition extensions table); existing row-render branch (`list` = nav vs arm) holds.
- **`docs/decisions/0013-*.md`** — `lastLogged` / `periodCount` / `goalMet` `appliesTo` field no longer references `loggable` — universal or wrap as `isTrackable` derivation. Amend at walk-end.
- **`docs/decisions/0014-*.md`** — amendment: `pd-tap` auto-emit gate is gesture-context, not behavior flag (currently reads "DAO auto-emits one `field_set` row on `pd-tap` for every user occurrence-action" — clarify "user occurrence-action" = gesture-classified, not behavior-classified).
- **`docs/decisions/0015-*.md`** — amendment: scope-clean as "recurring-event intent split." Remove implication of full primitive taxonomy. Replace "items with `loggable + per-log fields`" gate with "items with `per-log-fields` behavior."
- **`docs/sessions/M1-S6.5-prep.md`** — migration 006 reshape: drop `loggable` INSERT row, add `per-log-fields` INSERT row; `behavior_types.optional_properties` registration target for `per-log-fields`; behavior-catalog reshape section reflect 8 behaviors.
- **`docs/backlog.md`** — M2+ items listed above (route via `/pm-backlog-add` post-synthesis).
- **`docs/NORTHSTAR.md`** — no clear tension. dec-0017's drop-loggable aligns NS-1 (one job per behavior) + NS-2 (don't carry redundant primitive) + NS-3 (user mental model — 8 entries match user nouns).

## Suggested startup prompt for new chat

> Resume `type-behavior-from-stories`. Read handoff + dec-0017 draft + walk-resumed-windowA.md + walk-resumed-windowB.md. We're mid per-story review of stories 11-26 (Window A + B sub-docs written batched 2026-05-11; user wants 1-by-1 review for comment). Start at story 11 (`walk-resumed-windowA.md` § 11) — present terse summary, get user comment, move to 12. After all 16 reviewed: reconcile divergent findings, route OPEN-tagged stories (12, 17, 19) to backlog or decisions/, flip dec-0017 to `accepted`, then batch canonical doc rewrites per drift flags in this handoff.
