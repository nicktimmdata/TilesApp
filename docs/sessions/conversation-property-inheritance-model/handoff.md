# Conversation handoff: property-inheritance-model

Wrapped: 2026-05-15 (temp, second wrap — supersedes prior handoff)
Running doc: `docs/sessions/conversation-property-inheritance-model/running.md`
Side-quest of: `brainstorm-status-drift-audit`

---

## What's done

- **Loose lock 2026-05-15: no list-axis (`item_memberships`) inheritance in M1.** Parent-list properties surface via render-time join, not stored child copy.
- **Axis split established (durable framing):** `origin_id` axis (template→clone, recurring→occurrence) keeps inheritance; `item_memberships` axis does not.
- **4-state per-pd model dropped** — collapses to 2-state (NULL vs explicit), already covered by `item_properties` NULL semantics. No `lifecycle:opt_out_inherit` event.
- **`pd-deadline_propagation` pd dropped** from S6.5 mig 008 scope — no propagation primitive needed.
- **Brainstorm-queue :238 + :239 closed** by this lock; :258 cite filled in (was "TBD").
- **S6.5-prep narrowed:** `v_effective_property` scope = `origin_id` walk only; `v_property_in_scope` dropped (revisit if axis-2 case surfaces).
- **No lessons doc retained** — reasoning frame (4-state model, opt-out event) built on assumption this lock kills. Fresh brainstorm starts from axis split if axis-2 case ever surfaces.

## What's next

- **At S6.5 sprint kick:** amend dec-0013 derivations registry row for `v_effective_property` (narrow scope to `origin_id` walk). Deferred per "implementation may carve exception" looseness — handle as `/pm-decision-explore` amendment when sprint executes.
- Resume parent `brainstorm-status-drift-audit` thread (Tier 1 item now closed; check other tiers).

## Files touched

- `docs/sessions/conversation-property-inheritance-model/running.md` — State block replaced w/ loose lock + axis split (commit `ff4558e`).
- `docs/sessions/M1-S6.5-prep.md:121-122` — `v_effective_property` narrowed, `v_property_in_scope` struck.
- `docs/brainstorm-queue.md:238-239` — closed by lock. `:258` cite filled in (was "TBD from another thread").

## Files to read first (next agent)

1. `docs/sessions/conversation-property-inheritance-model/running.md` — full lock state + axis split.
2. `docs/sessions/conversation-brainstorm-status-drift-audit/running.md` — parent thread.
3. `docs/brainstorm-queue.md` lines 238-239 + 256-258 — closure cites.
4. `docs/sessions/M1-S6.5-prep.md` lines 120-128 — narrowed derivation scope.

## Key locked conventions / decisions

- **Two inheritance axes; only `origin_id` axis is live.** `item_memberships` axis has no storage inheritance.
- **Filter-expand UX pattern** replaces stored-inherit: filter on parent → expand to children. No copy of parent props onto child rows.
- **Nested-recurrence bounds = `parentActiveOn` filter, NOT inheritance** (dec-0013 already locked).
- **Loose lock w/ escape hatch:** S6.5 implementation may carve exception per specific case, document inline + surface for re-explore.

## Out of scope (queued separate)

- dec-0013 amendment for `v_effective_property` scope narrowing — defer to S6.5 sprint kick.
- Generic per-pd inheritance machinery (4-state model, opt-out event) — closed; reopen only if axis-2 case surfaces.
- Parent thread (`brainstorm-status-drift-audit`) other tiers — separate resume.
- `pd-end_date` vs `pd-due_date` semantic conflation (surfaced in prior wrap) — still open; lives in parent thread.

## Affected-files verification (Pillar 3)

No ADR locked or amended in this thread. Working artifacts touched were convo doc + sprint prep + brainstorm-queue only. dec-0013 amendment deferred to sprint kick per "out of scope" above.

`N/A — 0 ADRs in scope, 0 manifests to verify.`

## Drift flags surfaced

- `docs/decisions/0013-derivations-registry.md` — row 145 (`v_effective_property`) and amendment block (2026-05-14) reference membership-tree walk; needs narrowing to `origin_id` walk only. **Deferred to sprint kick per user; not done in this thread.**
- `docs/decisions/0014-item-property-storage-architecture.md` — no direct change needed; `pd-deadline_propagation` was never seeded as system pd, so no retraction required. Confirm at sprint kick.
- `docs/data-model.md` — no schema change. `item_memberships` shape unchanged; no propagation column proposed in this thread.
- `docs/NORTHSTAR.md` — no NS tension; lock aligns w/ NS-2 (earn complexity) + NS-4 (state from events — render-time join is event-derived).
- `docs/sessions/M1-S6.5-prep.md:99` — prior-handoff drift flag (mig 008 `pd-end_date` vs `pd-due_date`) carried forward; not addressed in this thread.

## Suggested startup prompt for new chat

> Resume `property-inheritance-model` (temp-wrapped 2026-05-15, second wrap). Side-quest of `brainstorm-status-drift-audit`. Loose lock: no list-axis inheritance in M1; `origin_id` axis kept. Open follow-up = dec-0013 amendment narrowing `v_effective_property` scope at S6.5 sprint kick. See `docs/sessions/conversation-property-inheritance-model/handoff.md`.
