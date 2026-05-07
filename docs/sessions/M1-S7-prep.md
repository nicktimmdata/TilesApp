# M1-S7 (Goals) — sprint prep

## Before this sprint

**M1-S6.5 (type/behavior cleanup) must land first.** See
[M1-S6.5-prep.md](M1-S6.5-prep.md). S6.5 reshapes behaviors
(`loggable` rename, `completable` add, `checklist` kill), scaffolds
the derivations registry (decision 0013), and updates schemas + canonical
docs. Goals work in S7 builds on the revised foundation.

Source deepdive corpus: [M1-deepdive-types.md](M1-deepdive-types.md),
[conversation-deepdive-item-types.md](conversation-deepdive-item-types.md).

Do not start S7 implementation until S6.5 wraps.

## Forward-plan notes

- [2026-05-05] Candidate NS-9: Progressive disclosure / cognitive load. When EditItem behavior-management UI lands (likely M1-S7+ or M2), escalate via `/pm-decision-explore` to lock either as a new NS-9 or as a strong implementation guideline. Source: `docs/sessions/M1-deepdive-types.md` parked. Tension test: "We need to expose this so users can configure it." Valid when daily flow needs it; invalid when it's a power-user knob.
- [2026-05-06] Derivations registry pattern — open decision `docs/decisions/0013-derivations-registry.md`. Walk at S7 entry via `/pm-decision-explore` to confirm registry shape (Option A pure-functions default, Option D promotion path) and lock convention (`src/derivations/{name}.ts`). Goals work in S7 introduces 4+ new derivations (`currentPeriodCount`, `goalMet`, `goalProgressPct`, `goalsOverdue`) — these become the first registry citizens. Open sub-questions for the walk: promotion threshold (50ms? 100ms?), declarative vs programmatic registration, union vs intersection semantics for `appliesTo: BehaviorName[]`. Source: `docs/sessions/conversation-deepdive-item-types.md`.

## Scope

TBD — pending deep-dive outcome.
