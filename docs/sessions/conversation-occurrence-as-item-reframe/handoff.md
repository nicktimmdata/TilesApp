# Conversation handoff: occurrence-as-item-reframe

Wrapped: 2026-05-15 (permanent — supersedes 2026-05-14 temp wraps; session 5)
Running doc: `docs/sessions/conversation-occurrence-as-item-reframe/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

**Sessions 1-4 (2026-05-13/14):** Locked occurrence-as-items-row model. ADR 0019 opened + accepted (23 key_locks, 9 open_specifics). Path B+C templates hybrid, materialize_occurrence inheritance, tap-matching ±10% window, UNIQUE constraint, cascade-on-delete default, templates.clone_count rules, `items.original_slot` column, dec-0012 pause/resume = lifecycle events (Option A locked), `isPaused` derivation added. **data-model.md sweep COMPLETE (21 deltas A→E applied).**

**Session 5 (2026-05-15) — this wrap:**

- **data-model.md second-check pass** — verified all 21 deltas A→E coherent against ADR 0019 key_locks + dec-0014/0016/0013/0012 amendment frontmatter.
- **4 critical drift issues caught + fixed in data-model.md:**
  - L45-46 walked example `loggable` → `per-log-fields` (dec-0017 lock #5).
  - L223 `action_logs.behavior` example `recurring_habit` → `per-log-fields`.
  - L228 action_logs DBML Note extended w/ dec-0014 Amendment 2026-05-14 + dec-0012 lock + ADR 0019 storage unification refs.
  - **External:** M1-S6.5-prep.md migration 008 row had `[regular, template, occurrence]` enum drift (Path B+C drops template kind value); `pd-tap` mis-classified as cross-kind (should be `[occurrence]`-only); trailing "Path B template lean" conditional stale.
- **M1-S6.5-prep.md drift fixes:** L99 migration 008 row (template-drop + pd-tap relocate + Path B lean drop); L14 "Migration 005 PENDING" → "LOCKED to {regular, occurrence}"; L111 `lifecycle:set_template` strikethrough flipped from PENDING → DROPPED 2026-05-14.
- **CONTEXT.md §4 drift fix:** L238 `cardinality=per_item` → `allowed_kinds=[regular]` + ADR 0019 cite.
- **user-stories drift fixes:**
  - US-015 L80 (pausing-a-habit) `is_template` parallel → `templates` side-table parallel + ADR 0019 cite. (Handoff originally said "story 5 L829" — story split refactor shifted line nums; actual location was US-015.)
  - US-027 L26 + L43 (follow-up-data) `cardinality` → "default vs per-item override" reframing. (Handoff originally said "story 18 L1475/L1492" — actual location was US-027.)
- **ui-map.md drift fixes:**
  - L95 `history` module trigger `loggable` → `action_logs` entries + dec-0017 lock #5 cite (bonus catch — wasn't in original handoff).
  - L96 `ghost future cycles` → `virtual future occurrences` + ADR 0019 cite + session-2 lock A materialization refinement.
- **L89 (ListDetail child-visibility) reviewed + skipped** — handoff wording vague ("needs reword post-locks"); current text references list-member Scope=internal labels, no conflict w/ ADR 0019 lock #18 (item_memberships orthogonal). No edit needed.

## What's next

**Not in this thread anymore — explicitly deferred:**

1. **M1-S7-prep.md gates check** — pending; review after S6.5 locks settle. Forward-plan item.
2. **dec-0018 amendment** (`target_occurrence_id` reframe) — defer to M1-S8 dispatch when dec-0018 itself flips accepted.
3. **H3 perf smoke-test** — child-overlay calendar query at M1 scale; pre-code-phase only.
4. **H6 walk** ("this and future" × materialized occurrence) — story 19 scope-3; separate conversation thread.
5. **H4 streak semantics w/ skip** — S7 streak spec per dec-0013.
6. **dec-0008 NFC binding cardinality** — open, M1-S4.7 revisit.
7. **Auto-promote-on-Nth-clone for templates** — dogfood.
8. **Tap-matching threshold per behavior** — dogfood.
9. **Cascade-on-delete type-specific overrides** — behavior catalog walk.
10. **Brainstorm-queue entry "Notes as behavior — primitive vs property"** — pinned 2026-05-14, side-quest of session 2 unifying frame. Not started.

## Files touched

**Session 5 (2026-05-15) additions to session-1-4 list:**

- `docs/data-model.md` — 3 fixes (L45-46, L223, L228).
- `docs/sessions/M1-S6.5-prep.md` — 3 fixes (L99 migration 008, L14 LOCKED stamp, L111 set_template DROPPED).
- `CONTEXT.md` — L238 cardinality → allowed_kinds.
- `docs/user-stories/015-pausing-a-habit-without-tanking-stats.md` — L80 parallel reference refresh.
- `docs/user-stories/027-follow-up-data-on-a-logged-event.md` — L26 + L43 cardinality reframe.
- `docs/ui-map.md` — L95 loggable + L96 ghost → virtual.
- `docs/sessions/conversation-occurrence-as-item-reframe/running.md` — Last resumed stamp.
- `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md` — this file (replaces 2026-05-14 temp).

**Cumulative (sessions 1-5):**

- `docs/decisions/0019-occurrence-as-item.md` — NEW ADR, accepted; 23 key_locks, 9 open_specifics.
- `docs/decisions/0014-item-property-storage-architecture.md` — Amendment 2026-05-14 (cardinality drop, payload extension, storage unification, pd-logged_at collapse).
- `docs/decisions/0016-item-lineage-architecture.md` — Amendment 2026-05-14 (kind enum, materialize_occurrence, lineage dual-purpose, items.original_slot).
- `docs/decisions/0013-derivations-registry.md` — Amendment 2026-05-14 (3 derivation extensions + isPaused 18th seed).
- `docs/decisions/0012-pause-resume-primitive-shape.md` — status open → accepted; Option A locked.
- `docs/brainstorm-queue.md` — "Occurrence-level scheduling exceptions" → promoted-to-decision; "Notes as behavior" NEW pinned entry.

## Files to read first (next agent / next chat)

1. **This handoff** — session 5 final outcome.
2. **`docs/decisions/0019-occurrence-as-item.md`** — locked architecture, 23 key_locks.
3. **`docs/data-model.md`** — primary schema consolidation surface; second-check VERIFIED 2026-05-15.
4. **`docs/sessions/M1-S6.5-prep.md`** — migrations 004 / 005 / 007 / 008 / 010 shape, NOW coherent w/ ADR 0019.
5. **`docs/sessions/conversation-occurrence-as-item-reframe/running.md`** — full session state.

## Key locked conventions / decisions

(Full list in ADR 0019 frontmatter + dec-0012 frontmatter. Highlights:)

- **Each occurrence = own items row** (`kind='occurrence'`, `origin_id=def`). DAO-identical to single-event item. Lazy materialization on first occurrence-bound write at create.
- **kind enum LOCKED to `{regular, occurrence}`** (Path B+C hybrid). Template intent migrates to `templates` side table — kind=template value DROPPED.
- **`property_defs.cardinality` DROPPED entirely** → `allowed_kinds` + `defaulted_active_kinds` JSON cols.
- **Storage unification:** ALL field_set values land in `item_properties` cache; `action_logs` = pure event/audit stream.
- **`items.original_slot TEXT`** — frozen rule-slot at materialization; NULL for kind=regular, NOT NULL for kind=occurrence; UNIQUE partial index `(origin_id, original_slot) WHERE kind='occurrence'` race-safety.
- **Pause/resume = lifecycle events** (dec-0012 Option A): `event_type='lifecycle'`, `payload.action ∈ {pause_start, pause_end}`. Zero schema impact.
- **Tap-matching: ±10% recurrence-interval window** w/ NEXT-future fallback + matched-occurrence UX toast.
- **Cascade-on-delete default = delete-forward** (calendar pattern); past preserved.
- **templates.clone_count** incremented on user-initiated `use-template` + `duplicate` only; NOT on `materialize_occurrence`.
- **3 distinct time fields:** `pd-scheduled_at` (planned), `pd-actioned_at` (real-world), `action_logs.created_at` (canonical "when user hit log button"); `pd-logged_at` NOT seeded.
- **data-model.md is consolidation point** for ADR 0019 + amendments. Schema reads land here, not scattered ADRs.

## Out of scope (queued separate)

- **Notes as behavior — primitive vs property** — brainstorm-queue entry pinned 2026-05-14.
- **dec-0018 amendment** (`target_occurrence_id` reframe) — M1-S8 dispatch.
- **H6 walk** ("this and future" × materialized occurrence) — story 19 scope-3, separate thread.
- **H3 perf smoke-test** — pre-code-phase.
- **H4 streak semantics w/ skip** — S7 streak spec.
- **dec-0008 NFC binding cardinality** — M1-S4.7.
- **Auto-promote-on-Nth-clone for templates** — dogfood.
- **Tap-matching threshold per behavior** — dogfood.
- **Cascade-on-delete type-specific overrides** — behavior catalog walk.
- **Conversation `adr-status-accepted-principles`** — parent dependency for ADR 0019 framing; acknowledged side-quest.

## Drift flags surfaced

(All session-4 drift items propagated this session; remaining open items are scope-deferred, not drift-pending:)

- `docs/sessions/M1-S7-prep.md` — gates check pending; review after S6.5 locks settle. Forward-plan item, not drift.
- `docs/decisions/0018-notification-trigger-architecture.md` — small amendment pending at M1-S8 dispatch (`target_occurrence_id` correlation reframe). Tracked in ADR 0019 §open_specifics.
- **No active drift remaining from ADR 0019 + amendments.** Sweep + propagation complete across data-model.md, CONTEXT.md, M1-S6.5-prep.md, user-stories (US-015, US-027), ui-map.md.

## Suggested startup prompt for new chat

> Conversation `occurrence-as-item-reframe` is PERMANENTLY WRAPPED as of 2026-05-15 (5 sessions, ADR 0019 accepted + propagated). Architecture is locked — do NOT re-open. If you need ADR 0019 context, read `docs/decisions/0019-occurrence-as-item.md` (23 key_locks) + `docs/data-model.md` (schema consolidation point, verified 2026-05-15). Open follow-ups (separate threads): H6 "this and future" walk, dec-0018 amendment at M1-S8, "Notes as behavior" brainstorm-queue entry. For S6.5 implementation: read `docs/sessions/M1-S6.5-prep.md` migrations 004 / 005 / 007 / 008 / 010.
