# Conversation handoff: data-model-rebuild

Wrapped: 2026-05-16 (temp — updated post-S6.6-plan-amendment)
Running doc: `docs/sessions/conversation-data-model-rebuild/running.md`

---

## State as of last handoff write

S6.5 shipped (commit `78fe34c`). S6.6 plan locked + amended (commit `03c0ce5`). S6.6 implementation NOT yet run.

This thread's brainstorm produced spec `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` (commit `6e483ef`) covering S6.5-S6.9 foundation split. Subsequent coverage audit found **19 gap items** missed by both the spec and the original prep doc; 5 absorbed into S6.6 plan, **12 remain for S6.7-S6.9** — these are the inputs to the next brainstorm session.

## Next chat task

**Run a fresh brainstorm session to reset the S6.7-S6.9 plan.** Goal: amend the foundation-split spec (or write a successor) so S6.7/S6.8/S6.9 each carry the gap items they own. Output target: amended `2026-05-16-m1-s6-foundation-split-design.md` OR new spec dated post-S6.6-ship.

**Pre-conditions:** S6.6 must be **shipped + wrapped** before this brainstorm fires. If S6.6 is still in flight, abort and resume after `/pm-sprint-wrap`. Sequence: implement S6.6 → `/pm-sprint-wrap` → `/pm-conversation-resume data-model-rebuild` → run brainstorm.

## 12 gap items to incorporate (NOT touching S6.6 — S6.7+ only)

### Bucket 1 — Derivation views dropped from S6.8 first citizens (7)

All 7 need an S6.8 home OR explicit "defer w/ list behavior" note:

- `v_cycle_window` (Friday handoff addition)
- `v_soft_due_hint` (Friday handoff addition)
- `v_window_closed` (T5 walk — replaces deprecated `v_aged_out`)
- `v_target_reached` (T5 walk — count-bounded success-mode)
- `v_list_completion_state` (T8 walk)
- `v_list_completion_rate` (T8 walk)
- `v_list_completion_by_label` (T8 walk — story-9 analytics)

Source: M1-S6.5-prep.md lines 120-128.

### Bucket 2 — Use-case conventions affecting S6.7 (3 unabsorbed + 1 partial)

S6.7 lineage/materialization handler must encode these invariants:

- **Cascade-on-delete = delete-forward** (calendar pattern, locked 2026-05-14). Past occurrences preserved; future virtual + materialized stop. Hard-delete UI prompts "delete past too?" / "preserve stats?" — UI is S6.10+ but invariant lands w/ handler.
- **Cascade-at-write for ancestor edits** (T4 #6 + T6 walks). Archive / deadline / count-target / complete-mark cascades from ancestor down to descendants w/ user-confirmation prompts. After cascade, descendants carry own correct state.
- **Multi-kid lineage split via `origin_id`** (amox S8). `kid_name` = display property, not partition key. "All kid 1 antibiotic history" = `WHERE origin_id='tpl-antibiotic'` — affects dashboard query patterns + lineage handler.
- **`pd-ui-*` family convention** — partial coverage. S6.6 plan accepts the write-path side (no seed; in-memory React default). S6.9 object_settings boundary needs explicit treatment — when does a `pd-ui-*` graduate to seeded? when does it land in `object_settings`?

Source: M1-S6.5-prep.md lines 142, 144, 149, 152.

### Bucket 3 — Open planning questions (3)

Unresolved post-S6.5:

- **User-facing types doc home** — `ui-map.md` section vs new `docs/design/item-types.md`. Source: prep line 51, line 67.
- **ADR-for-taxonomy resolution** — extend dec-0013 vs new ADR. dec-0017 already exists for user-facing creation taxonomy — need to lock relationship. Source: prep line 67.
- **`countable` collapse decision** — deferred "surfaces during code walk." Source: prep line 137.

Note: `behavior_config` key cardinality audit (originally Bucket 3 item 4) was absorbed into S6.6 plan Task 7a — already covered.

## Files to read first (next agent)

1. **`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design-review-notes.md`** — pre-existing review notes on the split spec. Caught ~14 of the 19 gap items; reading this FIRST grounds the brainstorm in prior critique.
2. `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — current split spec (target for amendment).
3. `docs/sessions/M1-S6.5-prep.md` — original prep doc; section "Use-case-locked conventions to codify" (lines 141-153) + "Derivation views" (lines 116-130) are the source of truth for missed items.
4. `docs/sessions/M1-S6.8-prep.md` — already carries one forward-plan note (backfill cycle-attribution).
5. `docs/sessions/M1-S6.6-prep.md` — S6.6 scope; shipped status confirms gap-item ownership boundary (S6.6 items already absorbed = excluded).
6. `docs/superpowers/plans/2026-05-16-m1-s6-6-action-logs-rewrite.md` — S6.6 plan with "## Amendments 2026-05-16" appendix listing what was absorbed.
7. This handoff + `running.md`.

## Key locked conventions / decisions (carry-forward)

- Approach B foundation-first: 5 sprints S6.5-S6.9, feature sprints S6.10+.
- Dogfood gap S6.6-S6.10 accepted; pre-launch, no users to lose.
- `better-sqlite3` dev-dep landed in S6.5 for migration round-trip + canary.
- Rebuild canary phased: field_set (S6.6) → lifecycle (S6.7) → derivation re-resolve (S6.8).
- Design doc import (`docs/design/`) gated to S6.9 boundary.
- `pm-sprint-start` is the per-sprint plan skill (not `superpowers:writing-plans`) — project-tailored, walks open decisions + scope-creep gate.
- 5 S6.6 amendments already absorbed: cycle_skipped payload, lifecycle:archived user-initiated only, actioned_at≠created_at round-trip, behavior_config key cardinality audit (Task 7a).

## Out of scope (queued separate)

- UI rewires (S6.10+).
- 25-user-stories walk — absorbed into individual UI sprint scoping.
- `list` behavior seed (blocked on brainstorm-queue entry).
- Catalog tables `object_types` / `object_setting_defs` (M2+).
- M1-S7 (Goals) — resumes after foundation phase closes.

## Affected-files verification (Pillar 3)

N/A — no ADRs locked/amended this thread. dec-0016 + dec-0018 amendments forward-planned to S6.7 dispatch via `/pm-decision-explore`.

## Drift flags surfaced

- The split spec at `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` is now incomplete (12 gap items unaddressed for S6.7-S6.9). Brainstorm should produce either an amendment or a successor spec.

## Suggested startup prompt for new chat (post-S6.6 ship)

> Resume `data-model-rebuild` conversation. S6.6 is shipped and wrapped. Read `docs/sessions/conversation-data-model-rebuild/handoff.md` to load the 12 gap items, then read the design-review-notes file FIRST (cited as item #1 in handoff's "Files to read first"). Invoke `superpowers:brainstorming` to reset the S6.7-S6.9 plan: incorporate the 12 gaps (7 derivation views, 3+1 conventions for S6.7, 3 open planning Qs), amend or supersede `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`. Output: cleaner foundation-split spec ready for `/pm-sprint-start M1-S6.7`.
