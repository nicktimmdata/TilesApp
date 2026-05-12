# Parallel-walk handoff (resumed walk, 2026-05-11)

Brief for the two parallel agents picking up the 4-category review walk after story 10.

---

## Scope

Walk user-stories 11-26 (16 stories) in target format, **two agents in parallel**, range-split. Story 10 (Migraine tracking) done in chat on resume; stories 1-9 done in prior chat session (chat-only, re-derivable from `synthesis-paired.md`). Stories 1-9 NOT in scope of this resumed walk.

**Walk purpose:** populate the 4-category catalog (Type / Behaviors / Properties / Derivations) for M1-S6.5 type/behavior cleanup. Output feeds: `data-model.md` §"User-facing primitives" + §4 (behaviors catalog), `ui-map.md` creation surfaces, dec-0013 derivations registry (transition `open → accepted` at walk end), dec-0017 draft (this conversation's main deliverable), `behavior_types` seed migration (S6.5 phase 2).

---

## Required reading (in order)

1. **This handoff doc.**
2. **`docs/sessions/conversation-type-behavior-from-stories/running.md`** — read `## State` cross-cutting locks block (since-2026-05-07 section) and walk-progress block.
3. **`docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md`** — per-story convergent/divergent/lean reconciliation. Source of truth for each story row.
4. **`docs/decisions/0017-user-facing-creation-taxonomy.md`** — **DRAFT, locks in flight.** Drops `loggable`, adds `per-log-fields`, full 8-entry picker. Apply this framing throughout the walk.
5. **`docs/decisions/0013-derivations-registry.md`** — 17-derivation seed catalog. Reference for the `Derivations` column.
6. **`docs/decisions/0014-item-property-storage-architecture.md`** — B′ storage model (`property_defs` + `item_properties` + `behavior_types.required_properties` + `optional_properties`). `pd-tap` auto-emit gating clarified to gesture-context, not behavior-flag (per dec-0017).
7. **`docs/decisions/0015-intent-routine-tracker-habit-split.md`** — scope-clean per dec-0017: recurring-event intent split, NOT full primitive taxonomy.
8. **`docs/decisions/0016-item-lineage-architecture.md`** — universal pointer lineage (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`).
9. **`docs/sessions/M1-S6.5-prep.md`** — sprint scope + migration sketches.
10. **`docs/user-stories.md`** — story source (read the H2 block for whatever story you're walking).
11. **`docs/data-model.md`** §"User-facing primitives" + §4 (current catalog state — will be rewritten at walk end).

---

## Cross-cutting locks (apply to every row)

These came from the resume on 2026-05-11. They override prior anchors in synthesis-paired.md where they conflict.

1. **`loggable` is dropped.** Tap-to-log mechanic is pass-through dispatch — gesture handler resolves over composed behaviors (`completable`, `countable`, `per-log-fields`, etc.). `pd-tap` auto-emit gated by gesture-context (occurrence vs edit vs nav), NOT by behavior flag.
2. **`per-log-fields` is the new behavior** (formerly carried partly by `loggable`). Declares: this item advertises per-event capture form + `optional_properties` for trackers/habits. Tightly scoped. Routines do NOT carry it (history works via `action_logs` query on any item).
3. **8-entry user-facing picker:** Note, To-Do, Calendar Event, List, Reminder, Routine, Tracker, Habit. Reminder is UX-only (creates Note + alertable by default). Checklist = `pd-checklist` property on a To-Do, NOT a picker entry.
4. **dec-0014 B′ active.** Property storage = `property_defs` + `item_properties`. Per-event metadata = `cardinality=per_event` in `property_defs`, queried directly via `action_logs.value_*` typed cols. Per-item config = `cardinality=per_item`, cached in `item_properties`.
5. **dec-0016 lineage active.** `cloned_from_id`, `origin_id` (carry-forward), `is_template`, `tracking_depth` on `items` table. Recurrence behavior-driven (`list + scheduled.recurrence` = clone-per-cycle; `scheduled.recurrence` alone = log-per-occurrence). Cross-clone aggregates via `WHERE id = X OR origin_id = X`.
6. **dec-0013 first-citizens (S6.5):** `lastLogged`, `done`, `windowClosed`, `targetReached`, `effectiveConfig`, `effectiveProperty`, `propertyInScope`, `parentActiveOn`, `effectiveOccurrences`. Deferred S7: `periodCount`, `goalMet`, `cycleWindow`, `softDueHint`, `defaultVsExplicitRate`, `listCompletionState`, `listCompletionRate`.
7. **action_logs.event_type ∈ {field_set, lifecycle, status_change}.** Pause/excused/skip/clone = `lifecycle` w/ payload (`payload.action ∈ {pause_start, pause_end, excused, cycle_skipped, cloned, set_template, label_assigned, archived}`).
8. **Three end-states mutually exclusive:** `complete`, `archived`, `windowClosed`. Dashboard hides all three.
9. **`countable` survives as behavior.** Gates: tap-to-count UI, count display on tile, count-based reporting. Orthogonal to `per-log-fields`. Composition partner for Cluster A bounds (`count-bounded`). Default scope = lifetime (forever); period reset via `scheduled.recurrence`; hard bound via `count-bounded` / `date-bounded`.
10. **Cluster A behaviors locked:** `date-bounded`, `count-bounded` — separate composable behaviors, NOT flags on `completable`. Target values = `pd-count_target`, `pd-end_date` property_defs (per dec-0014 R′).

Final behavior catalog (8 behaviors): `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. **No `loggable`.**

---

## Range assignment

| Agent | Stories | Output path |
|---|---|---|
| **Window A** | 11-18 (8 stories: chores, meal plan, grocery, scheduled-early, pause, backfill, multi-slot, custom-recurrence) | `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowA.md` |
| **Window B** | 19-26 (8 stories: edit-instance-vs-series, date-bounded, count-bounded, time-and-count, lifetime, project, modules, per-log-metadata) | `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowB.md` |

**Per dogfood lessons (running.md `## State`):** each agent writes to OWN sub-doc only. No shared matrix. No deleting opponent's parallel evidence. Synthesis is a separate sequential step after both finish.

---

## Output format per story (locked)

```
## N. Story name

**One-line story description** — what + key paths.

**Synthesized:** terse summary of paired-synthesis row finding (what's locked, what's open).

- **Type (user-facing primitive):** Note / To-Do / Calendar Event / List / Reminder / Routine / Tracker / Habit / composition. Cite picker entry from dec-0017.
- **Behaviors:** specific behaviors from final 8-behavior catalog. Cite composition reasoning.
- **Properties (property_defs, dec-0014 B′):** list per_item and per_event property_defs. Format: `pd-{name}` (cardinality=per_item|per_event, type, validation if non-obvious).
- **Derivations (dec-0013 seed):** which seeded derivations apply (`lastLogged`, `done`, etc.); which need new entries; which defer to S7+.
- **S6.5 work:** specific items for prep doc / migrations / behavior_types seed / derivation lib. Or "no S6.5 work" if story is M2+.
- **Architecture impact:** one of `NONE` / `NEW BEHAVIOR` / `NEW PROPERTY` / `NEW MIGRATION` / `OPEN`. Tag explicitly. NONE means composition + existing primitives cover it. OPEN means a genuinely-undecided primitive surfaced.
- **Open Qs:** numbered, terse. Park to backlog or surface at synthesis. Don't lean unilaterally — flag as TBD.
```

Reference completed example: **story 10** in chat history (per resume on 2026-05-11) — it walked Tracker + Habit composition, applied dec-0017 framing, surfaced 3 open Qs (start/end pairing primitive, mood field type, backfill UX).

---

## Architecture-impact tagging

Each story gets one tag. Use these specifically:

- **NONE** — composition + existing primitives + already-seeded property_defs cover the story fully. Most stories should land here after dec-0014/0015/0016/0017 absorbed the big primitives.
- **NEW BEHAVIOR** — story genuinely needs a behavior not in the 8-catalog. Should be rare; flag for synthesis review.
- **NEW PROPERTY** — story needs a new system property_def (`pd-*`) beyond what's already seeded in M1-S6.5-prep migration 008. Likely candidates: meal-plan-slot, par-stock, ingredient links.
- **NEW MIGRATION** — story needs schema work beyond migrations 004-009 already sketched. Probably none if dec-0014/0016 absorbed everything.
- **OPEN** — story surfaces a genuinely-undecided primitive (e.g., start/end pairing in story 10, per-instance override shape in stories 17/19). Park to backlog or decision queue.

---

## Anti-patterns (per dogfood lessons)

Don't:
- Write to a shared matrix. Each agent writes ONLY to own sub-doc.
- Lean unilaterally on open Qs. If only one walk surfaces an opinion, label "data points on each side" or "TBD" — don't claim consensus.
- Reach for "lean" without two parallel walks agreeing. Synthesis is sequential; until then, single-walk leans are unilateral calls.
- Delete the opponent's evidence even if redundant. Convergence IS the signal.
- Edit other files. Walk output goes to the assigned sub-doc only. Drift flags surface at synthesis.

Do:
- Reference dec-0017 framing on every row.
- Tag Architecture impact explicitly per row.
- Surface NEW BEHAVIOR / NEW PROPERTY / NEW MIGRATION / OPEN findings prominently — these drive S6.5 scope.
- Cite synthesis-paired row when you align (most rows will).
- Note where dec-0017 framing materially changes the synthesis-paired row (e.g., story 13 `stockable` collapse — re-evaluate under dec-0017 picker + behavior catalog).

---

## Synthesis plan (post-walk)

When both agents finish:

1. User reads both sub-docs side-by-side (10-15min).
2. Architecture-impact tags get tallied — flag every NEW BEHAVIOR / NEW MIGRATION / OPEN finding for user review.
3. Convergent rows lock into dec-0017 final + M1-S6.5-prep scope.
4. Divergent rows get user-driven reconciliation (1-2 turns each).
5. Open Qs route to backlog (`/pm-backlog-add`) or decision queue.
6. dec-0017 status flips `draft → accepted` at synthesis end.
7. Canonical doc rewrites (data-model.md, CONTEXT.md, ui-map.md) land as one batch commit.

---

## Pointers

- Walk progress + dogfood lessons: `running.md` `## State`.
- Round-1 loggable debate: `debate-loggable-defend.md` + `debate-loggable-drop.md` (read for context on why `loggable` was dropped — don't re-litigate).
- Story 10 chat-history reference for target-format example.
- Prior walks (consolidated matrix, Window B's three sub-walks): `running.md` `## Drafts` + `walk-windowA.md` / `walk-windowB.md` / `walk-windowC.md` / `synthesis*.md`. These are pre-dec-0017 — apply dec-0017 framing on top of their findings.
