# Conversation handoff: property-inheritance-model

Wrapped: 2026-05-15 (temp)
Running doc: `docs/sessions/conversation-property-inheritance-model/running.md`
Side-quest of: brainstorm-status-drift-audit

---

## What's done

- Framed the 4-state distinction (never-set / opted-out / inherited / explicit) for child×pd inheritable properties.
- Rejected source-marker pattern (`pd-{key}_source` field per pd) — user explicit: collapses 4 states → 2.
- Proposed event-sourced direction (NS-4): `field_set` → explicit; `lifecycle:opt_out_inherit` payload.pd_id → opted out; absence + parent context → never-set OR inherited.
- Walked multi-level scenario (grandchild → child → parent): recursive walk per level, opt-out shadows down.
- Surfaced end_date vs due_date semantic conflation. Lists have **due_date** (deadline w/ ceiling constraint), not **end_date** (series terminus, used by `date-bounded` behavior).

## What's next

**Superseded by YAGNI lock from another thread (cite TBD):** no direct property inheritance until YAGNI invalidated. Items carry own values explicitly. Bounds enforced at write time vs direct parent only (e.g. child due_date ≤ parent due_date). No recursive read walk, no `v_effective_property` inheritance lookup needed for now.

If YAGNI invalidates (a story surfaces where bounds-at-write-time is insufficient and real inheritance lookup becomes load-bearing), resume w/ event-sourced direction as starting point — it survived the 4-state and multi-level walks before being shelved.

## Files touched

- `docs/sessions/conversation-property-inheritance-model/running.md` — scaffolded w/ 4-state model + event-sourced direction
- `docs/sessions/conversation-brainstorm-status-drift-audit/running.md` — added `Children:` linkage line

## Files to read first (next agent — if YAGNI invalidates)

1. This handoff (`handoff.md`)
2. Running doc (`running.md`) — full 4-state walk + event-sourced direction
3. The OTHER thread's YAGNI lock cite (when located)
4. `docs/sessions/M1-S6.5-prep.md:121` — `v_effective_property` derivation queued (read helper that would implement the walk)
5. `docs/decisions/0013-derivations-registry.md` — read-helper registry

## Key locked conventions / decisions

- Source-marker pattern is OUT (user lock, this thread). Collapses state space; doesn't capture user-intent distinctions.
- Lists have **due_date** (deadline propagating ceiling), not **end_date** (series terminus). Distinct properties. Conflated in current mig 008 seed.
- Multi-level inheritance, if/when implemented, uses recursive walk w/ opt-out shadowing down — confirmed via worked Annual → Q1 → Milestone example in running doc.

## Out of scope (queued separate)

- Bounds enforcement at write time (child value ≤ parent value) — this IS the load-bearing rule per YAGNI lock; lives in parent thread (`brainstorm-status-drift-audit` #3 List behavior Tier 2 work).
- `pd-deadline_propagation` shape lock — moot under YAGNI; if invalidated, becomes load-bearing again.

## Affected-files verification (Pillar 3)

No ADRs locked or amended during this thread. Manifest audit N/A.

## Drift flags surfaced

- `docs/sessions/M1-S6.5-prep.md:99` — mig 008 seeds `pd-end_date` but no explicit `pd-due_date`. Semantic conflation flagged but not addressed. If lists need `pd-due_date` as a separate pd (per end_date vs due_date distinction surfaced here), mig 008 may need split. Not in any ADR manifest — fresh-surfaced drift.

## Suggested startup prompt for new chat

> Resuming `property-inheritance-model` — superseded by YAGNI lock (no direct property inheritance until invalidated). Read `handoff.md` + `running.md` to recover the 4-state model + event-sourced direction. Resume only if a story has surfaced where bounds-at-write-time is insufficient and real inheritance lookup is load-bearing.
