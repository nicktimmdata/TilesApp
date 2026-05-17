# M1-S6 Foundation Split — review notes

**Target spec:** `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`
**Source prep doc:** `docs/sessions/M1-S6.5-prep.md` (snapshot used: commit `6e483ef~1`)
**Author of notes:** Claude Code (main thread) — 2026-05-16, post-S6.5 wrap
**Context:** User flagged concern that prep-doc items may not have been fully carried into split spec. These notes are *possible* gaps surfaced by line-by-line cross-check. Each item *might* have been considered and intentionally dropped, deferred, or absorbed implicitly into a sprint scope without naming. Reviewer agent should verify each against conversation handoffs + sprint scoping rationale before deciding whether to backfill, defer to M1-S6.X+, or confirm as intentional omission.

---

## Clear omissions (named in prep, not located in split spec)

1. **User-facing creation surfaces.** Prep doc §"Output catalog" Output #1 of 4: "User-facing types → `ui-map.md` section OR new `docs/design/item-types.md`" covering `+ Note / + To-Do / + Event / + Tracked Item / + Habit` taxonomy per dec-0017. No sprint carve-out names a target doc or sprint. Possible: absorbed into "S6.10+ UI rewires" (split spec §Outside scope mentions `+New picker`), but the *taxonomy doc itself* (separate from UI rewires) has no home.

2. **ADR-for-taxonomy decision.** Prep doc line 67 §"Open at planning entry": "Whether ADR for taxonomy is decision 0013 extended or a separate ADR." Split spec S6.8 says "`dec-0013` status → accepted (registry shape locked)" but does not resolve whether taxonomy (separate concern from derivations registry) gets folded into 0013 or a new ADR. Possible: implicit "new ADR" since dec-0017 already exists for user-facing creation taxonomy — but unstated.

3. **`countable` collapse decision.** Prep doc line 137 §"Behavior catalog reshape": "`countable` collapse decision deferred — surfaces during code walk." Split spec S6.6 seeds 7 behaviors including `countable` without addressing the collapse question. Possible: spec author judged it resolved (no collapse), but not stated.

4. **DAO refactor strategy.** Prep doc line 159 §"Open at sprint dispatch": "DAO refactor strategy: in-place rewrite of `src/dao/*` vs side-by-side new module then cutover." Split spec S6.6 §"DAO boundary rules" assigns ownership per sprint but does not state in-place vs side-by-side. Possible: implicit in-place (since stubs already landed in S6.5 as direct edits to existing dao dir), but not declared.

5. **Cardinality migration for `behavior_config` keys.** Prep doc line 161 §"Open at sprint dispatch": "Cardinality migration for existing `behavior_config` keys: which keys are PER_ITEM, which are immutable rules." Split spec S6.6 mentions "behavior_config R′ regen-from-properties helper" but does not enumerate per-key cardinality classification. Possible: subsumed under R′ regen logic, but the *classification step* (per-key audit) has no surface.

6. **Derivation views named in prep but absent from S6.8 "first citizens" list:**
   - `v_cycle_window` (Friday handoff addition, prep line 120)
   - `v_soft_due_hint` (Friday handoff addition, prep line 120)
   - `v_window_closed` (T5 walk supersedes `v_aged_out`, prep line 121)
   - `v_target_reached` (T5 walk count-bounded success-mode, prep line 121)
   - `v_list_completion_state` (T8 walk 2026-05-11, prep line 126)
   - `v_list_completion_rate` (T8 walk 2026-05-11, prep line 127)
   - `v_list_completion_by_label` (T8 walk 2026-05-11, prep line 128)

   Split S6.8 names only `v_done` / `v_last_logged` / `v_effective_property` / `v_effective_config` / `v_effective_occurrences` / `v_parent_active_on` / `v_period_count`. Possible: rest deferred to S7 (Goals) since they relate to bounded items + lists — but no explicit "deferred to S7" line in split spec.

## Soft omissions — "Use-case-locked conventions"

Prep doc §"Use-case-locked conventions" lines 141-153 enumerates 13 conventions. Split spec carries 5 of 13 implicitly (S6.7: three clone modes, tap-matching ±10%, internal members via Scope label; S6.8: `effectiveOccurrences` helper). The 8 below have no surface in split spec — possible they're considered convention-level guidance that doesn't need sprint scoping, but worth verifying:

7. **Skip-a-weekend lifecycle event shape** (weekend S9 walk): `event_type='lifecycle'`, `payload.action='cycle_skipped'`, `payload.reason_category ∈ {holiday, vacation, other}`. Affects S6.6 action_logs payload validation.
8. **Cascade-on-delete = delete-forward default** (calendar pattern, locked 2026-05-14). Affects S6.7 lineage handler delete path.
9. **Three end-states mutually exclusive** (T5 walk): `complete` / `archived` / `windowClosed`. Affects S6.8 `v_done` rewrite + dashboard filter.
10. **Backfilled-marker = cycle-relative** (Window A story 16 review 2026-05-12). Affects S6.6 backfill write-path semantics.
11. **`pd-ui-*` family naming convention** (Window B story 23 review 2026-05-12): UI-state pds follow `pd-ui-*` family; default = in-memory React state; seed only when persistence needed. Affects S6.9 object-settings boundary (which UI state lives in objects vs pd-ui-* vs in-memory).
12. **Backfill via `event_at` credits the cycle containing the event** (T5 walk). Affects S6.6 action_logs `actioned_at` vs `created_at` semantics + S6.8 `v_period_count` window math.
13. **Cascade-at-write for ancestor edits** (T4 #6 + T6 walks). Affects S6.7 lineage handler write-path (archive, deadline edit, count-target edit, complete-mark cascade).
14. **Multi-kid lineage split via `origin_id`** (amox S8): kid_name = display property, not partition key. Affects S6.7 lineage handler + dashboard query patterns.

## Explicit drop — flag for reviewer

15. **25-user-story walk gate.** Prep doc §"Pre-sprint walk" + §"Gating events" line 74: "Walk must complete before code lands (per S6.5 entry rule)." Split spec §"Outside scope (S6.10+)" line: "25-user-stories walk validation (originally planned mid-S6.5 prep; absorbed into individual UI sprint scoping)." Split spec made this call. User did not explicitly confirm — flagging for reviewer to verify whether the absorption is sufficient or whether the walk should land as a S6.10 prerequisite.

---

## Reviewer instructions

For each item above:
- **Verify** against prep doc (commit `6e483ef~1:docs/sessions/M1-S6.5-prep.md`) + relevant conversation handoffs (`docs/sessions/conversation-*/handoff.md` for sources cited) that the item was named in scoping.
- **Decide:** (a) backfill into appropriate sprint scope in target spec, (b) confirm as intentional omission with one-line rationale, or (c) defer to M1-S6.X+ with explicit named target sprint.
- **Output:** per-item verdict block — `### Item N — verdict: [backfill | confirmed-omit | defer-to-SX]` + rationale + (if backfill) proposed insertion point in target spec.
