# Conversation handoff: friday-logoff-deepdive

Wrapped: 2026-05-11 (permanent)
Running doc: `docs/sessions/conversation-friday-logoff-deepdive/running.md`
Side-quest of: `conversation-type-behavior-from-stories` (story 9 fork — 4-category walk)

---

## What's done

- **All 8 tensions closed.** T1 superseded by dec-0014 (checklist as `pd-checklist`); T2 locked into dec-0016 (universal pointer lineage); T7 closed (origin_id aggregate query); T3, T4, T5, T6, T8 walked and locked (loose direction) on 2026-05-11.
- **dec-0016 born.** New ADR for item lineage architecture (`cloned_from_id`, `origin_id` carry-forward, `is_template` w/ uncertainty noted, `tracking_depth` — semantics now resolved as form-richness control). Locks templates / cloning / recurrence into one pointer-based mechanism w/ lazy materialization. Status: accepted, sprint M1-S6.5, revisit post-S6.5.
- **dec-0013 seed expanded.** From 11 to 17 derivations + 1 parameterized view. Split `agedOut` → `windowClosed` (failure-mode, gates on NOT archived AND NOT complete) + `targetReached` (success-mode). Added `listCompletionState` + `listCompletionRate` + `v_list_completion_by_label`. Added `parentActiveOn` + `effectiveOccurrences` (T6 bounds helpers).
- **CSV gap analysis (Friday deep dive, 22 rows) maps cleanly.** All rows route to existing architecture w/ no new behaviors required.
- **Cross-cutting locks transferred** to parent thread `synthesis-paired.md` §"Friday-logoff deepdive locks (2026-05-11)" — 13 items consolidated for rollup to `conversation-deepdive-item-types`.
- **Canonical doc reconcile complete.** 6 files updated across 2 batch commits: dec-0013, dec-0016, data-model.md (lt-scope addition), ui-map.md (List Detail expandable toggle for internal members), backlog.md (4 new entries from out-of-scope tail + Independent-mode item), M1-S6.5-prep.md (derivation views section + 4 new use-case conventions + migration 009 row).

## What's next

- **Nothing in this thread.** Permanent wrap; no resume planned.
- **Downstream consumers** of the work:
  - Parent thread `conversation-type-behavior-from-stories` resumes 4-category walk at story 10 (synthesis-paired story-9 row + Two propagation modes table already updated 2026-05-08; cross-cutting locks consolidated 2026-05-11).
  - M1-S6.5 sprint dispatch reads from canonical docs (dec-0013 seed, dec-0014, dec-0016, M1-S6.5-prep) — no round-trip through this conversation needed.
  - Backlog entries surface via `/pm-in-flight` at sprint-start scans.
- **Open Qs left as in-draft backlog inside running.md** (not routed out; will surface later if needed): pre-tap vs post-tap capture UX; `pd-note` promotion vs `action_logs.payload.note`; per_event derivation promotion threshold; custom-fields UX surface; per-occurrence editing surface for backfill.

## Files touched

- `docs/sessions/conversation-friday-logoff-deepdive/running.md` — full T1+T2 lock detail; CSV mapping table; T3-T8 walks each with 4-category mapping + verdicts; net session deltas.
- `docs/sessions/conversation-friday-logoff-deepdive/handoff.md` — this file (rewrites prior temp-wrap).
- `docs/decisions/0016-item-lineage-architecture.md` — created (T2 lock, dec-0016).
- `docs/decisions/0013-derivations-registry.md` — Initial registry seed catalog + Notes timestamps.
- `docs/decisions/0014-item-property-storage-architecture.md` — pre-existing; this thread references heavily but didn't author.
- `docs/decisions/README.md` — index updated for dec-0016.
- `docs/data-model.md` — `label_types` §"Labels (the three-layer pattern)" notes lt-scope S6.5 addition.
- `docs/ui-map.md` — Modules table (checklist + ghost-cycle calendar), L114 supersede note, List Detail propagation/internal-members notes.
- `docs/backlog.md` — 4 Needs-triage + 1 Build-when entries (multi-checklist, promote-bullet-to-real-item, suggestions/data-quality nudges, Independent-mode item, template-promotion clone dialog).
- `docs/sessions/M1-S6.5-prep.md` — Derivation views section reflects dec-0013 changes; 4 new use-case conventions; migration 009 for lt-scope seed.
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — story 9 row updated w/ post-fork resolution; State block child line stamped wrapped-permanent.
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` — Story 9 entry + Two propagation modes table updated; new "Friday-logoff deepdive locks" sub-section under §Cross-cutting w/ 13 consolidated items.
- `user_inputs/FridayDeepDive.csv` — read-only source for CSV gap analysis.

## Files to read first (next agent)

This handoff is the entry point. The full corpus this thread produced lives in canonical homes — no need to round-trip through the conversation doc unless excavating reasoning:

1. **This handoff** — terse summary.
2. `docs/decisions/0016-item-lineage-architecture.md` — T2 lock canonical home.
3. `docs/decisions/0013-derivations-registry.md` §"Initial registry seed" — full derivation catalog including T5/T6/T8 additions.
4. `docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md` §"Friday-logoff deepdive locks" — 13-item rollup w/ pointers back to original walks.
5. `docs/sessions/M1-S6.5-prep.md` — sprint dispatch reads from here; reflects all conventions to codify.
6. `docs/sessions/conversation-friday-logoff-deepdive/running.md` — only if you need original walk reasoning; otherwise canonical homes are authoritative.

## Key locked conventions / decisions

(Full detail in synthesis-paired §"Friday-logoff deepdive locks" + per-walk sections of running.md.)

- **Lineage primitives (dec-0016):** `items.cloned_from_id`, `items.origin_id` (carry-forward), `items.is_template`, `items.tracking_depth`. Templates / cloning / recurrence collapse to one mechanism. Lazy materialization on user touch.
- **Property fallback on read:** clone reads null fields from `origin_id` (1 hop) per dec-0014 + dec-0016.
- **Two clone modes via `payload.mode`:** `use-template` (inherit nulls) vs `duplicate` (independent). Both write `lifecycle:cloned` per dec-0014 invariant.
- **Recurrence behavior-driven (no flag):** `list + scheduled.recurrence` → clone-per-cycle (heavy container); `scheduled.recurrence` alone → log-per-occurrence (lightweight). Same lazy principle, different artifact based on what state the item carries per-cycle.
- **Three end-states mutually exclusive:** `complete`, `archived`, `windowClosed`. `windowClosed` gates on NOT archived AND NOT complete for clean analytics.
- **Backfill via `event_at` credits the cycle containing event_at,** even if closed. Stats refresh retroactively.
- **`tracking_depth` = form-richness control,** NOT write-path bypass. dec-0014 invariant preserved.
- **Internal-members-via-Scope-label architectural pivot:** `lt-scope` label_axis (`internal` / `external`) on members; `behavior_config.list.child_visibility` is the cascade-default driver, NOT the filter mechanism.
- **Cascade-at-write for ancestor edits:** archive / deadline edit / count-target edit / complete-mark propagate down to descendants w/ user-confirmation prompts. Read paths stay direct-parent-only.
- **Nested item bounds enforcement via `effectiveOccurrences` helper:** consolidates pure rule generator + `parentActiveOn` filter; consumers can't forget the parent-bounds step. Multi-level depth handled by write-time cascade, NOT chain walk at read.
- **Checklist = property (dec-0014):** `pd-checklist` json_array. Not a behavior. Multi-checklist deferred.

## Out of scope (queued separate)

- **Multiple checklists per item** — backlog Needs-triage.
- **Promote checklist bullet to real item** — backlog Needs-triage.
- **Suggestions / data-quality nudges (CSV 4.1)** — backlog Needs-triage.
- **Template-promotion clone dialog (CSV 5.2)** — backlog Build-when (trigger: clone affordance lands as user-facing UI, likely M1-S6.5).
- **Independent-mode item (opt-out from parent cascade)** — backlog Needs-triage.
- **Pre-tap vs post-tap capture UX** — left as in-draft open Q in running.md T3 walk.
- **Promote `action_logs.payload.note` to `pd-note`** — left as in-draft open Q in running.md T3 walk; light-decision candidate at S6.5 dispatch.
- **Per_event derivation promotion threshold** — left as in-draft open Q in running.md T3 walk; append to dec-0013 Open Sub-Questions next reconcile.
- **Custom fields UX surface (dec-0014 B′ unlocks)** — already in S6.5-prep "Open at sprint dispatch."
- **Per-occurrence editing surface (story-16 backfill)** — left as in-draft open Q; flag in synthesis-paired §"Open questions still genuinely TBD" alongside story-16.
- **Story 9 deadline-propagation mode UX call** — still genuinely TBD per synthesis-paired §"Open questions"; differentiator collapsed to either explicit `behavior_config.list.deadline_propagation` key or derive-from-composition; user call.

## Drift flags surfaced

All drift landed across 3 commits today (2b96b1c initial drift reconcile + 16f9fc7 walk-in-running.md + 2c58208 canonical-doc reconcile). No outstanding drift. Per check at wrap time:

- `docs/data-model.md` — current (lineage cols + `cardinality` + `item_properties` + `pd-checklist` seed + lt-scope note all present).
- `docs/decisions/0013-derivations-registry.md` — current (seed catalog includes all 17 derivations + 1 view; Notes log 2026-05-11 updates).
- `docs/decisions/0016-item-lineage-architecture.md` — current (created today; Leaves-open items resolved; labels-cascade Consequences note in).
- `docs/decisions/README.md` — current (0016 indexed).
- `docs/ui-map.md` — current (checklist module + ghost-cycle calendar + List Detail propagation + internal-members toggle notes all in).
- `docs/backlog.md` — current (5 new entries from this thread).
- `docs/sessions/M1-S6.5-prep.md` — current (derivation views section reflects splits + additions; 4 new conventions to codify; migration 009 row).
- `docs/sessions/conversation-type-behavior-from-stories/running.md` + `synthesis-paired.md` — current (story 9 row + Two propagation modes table + Friday-logoff locks sub-section all in).
- `docs/NORTHSTAR.md` — NS-1 (reuse) + NS-2 (earn) + NS-4 (state from events) reinforced by every walk; no update required.

## Suggested startup prompt for new chat

> This thread (`friday-logoff-deepdive`) is permanently wrapped — all 8 tensions closed, architecture landed in canonical docs. Don't resume here. If picking up downstream: (a) parent thread `conversation-type-behavior-from-stories` resumes 4-category walk at story 10 — read synthesis-paired.md §"Friday-logoff deepdive locks" first for cross-cutting context; (b) M1-S6.5 sprint dispatch reads from dec-0013 / dec-0014 / dec-0016 / M1-S6.5-prep — no round-trip through this conversation needed; (c) backlog entries (5 new from this thread) surface via `/pm-in-flight` at sprint-start.
