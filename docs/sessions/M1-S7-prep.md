# M1-S7 (Goals) — sprint prep

## Before this sprint

**M1-S6.5+ foundation phase must close first.** What was originally
scoped as M1-S6.5 ("type/behavior cleanup") split into a multi-sprint
foundation phase (S6.5 → S6.?, count TBD) per the
[2026-05-16 foundation-split spec](../superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md).
Phase reshapes behaviors, ships B′ tables (`property_defs` + `item_properties`),
rewrites `action_logs`, lands materialization handler + derivations registry,
adds UI object storage. Source prep: [M1-S6.5-prep.md](M1-S6.5-prep.md).
Goals work in S7 builds on the closed foundation.

Source deepdive corpus: [M1-deepdive-types.md](M1-deepdive-types.md),
[conversation-deepdive-item-types/running.md](conversation-deepdive-item-types/running.md).

Do not start S7 implementation until M1-S6.5+ foundation phase wraps.

## Forward-plan notes

- [2026-05-05] Candidate NS-9: Progressive disclosure / cognitive load. When EditItem behavior-management UI lands (likely M1-S7+ or M2), escalate via `/pm-decision-explore` to lock either as a new NS-9 or as a strong implementation guideline. Source: `docs/sessions/M1-deepdive-types.md` parked. Tension test: "We need to expose this so users can configure it." Valid when daily flow needs it; invalid when it's a power-user knob.
- [2026-05-06] Derivations registry pattern — open decision `docs/decisions/0013-derivations-registry.md`. Walk at S7 entry via `/pm-decision-explore` to confirm registry shape (Option A pure-functions default, Option D promotion path) and lock convention (`src/derivations/{name}.ts`). Goals work in S7 introduces 4+ new derivations (`currentPeriodCount`, `goalMet`, `goalProgressPct`, `goalsOverdue`) — these become the first registry citizens. Open sub-questions for the walk: promotion threshold (50ms? 100ms?), declarative vs programmatic registration, union vs intersection semantics for `appliesTo: BehaviorName[]`. Source: `docs/sessions/conversation-deepdive-item-types/running.md`.
- [2026-05-11] Goals story framing across intents — per ADR 0015 goals attach to both `intent=tracker` and `intent=habit`. Decide whether Goal Editor surface + goal-meeting copy stay generic ("daily target on an item") or specialize per-intent ("daily target on a habit" w/ streak chrome; "daily target on a tracker" w/ progress meter, no streak). User-stories.md L1318 currently uses generic "on an item" framing. Habit-only features per ADR 0015: streaks, accountability nudges, progress-to-target. Tracker w/ goal renders progress + deadline only. Source: `docs/sessions/conversation-habit-routine-tracker/handoff.md` drift flags.
- [2026-05-16] Negative habits — does `goals.direction='lower'` cover the UX, or do "reduce X" habits need distinct surfaces (inverted progress meter, "days since last" counter, no streak)? Decide at Goal Editor design time. Source: `docs/sessions/conversation-deepdive-item-types/running.md` open Q5; original framing in `docs/sessions/M1-deepdive-types.md:207`.
- [2026-05-16] Trigger-based habits as alternative goal-type — habit goal evaluated against trigger event rather than time period ("when I get home → exercise" vs "3x/week"). Apple Reminders precedent: location-trigger + person-trigger ("when I message X"). Not in M1-S7 scope (per `M1-competitive-research.md:466` routed M3), but flag during Goals architecture so primitive shape (goal evaluation model, `appliesTo` predicate, derivation contract) doesn't foreclose. Implementation would need trigger-detection mechanism: geofence / contact-action hook / generic event-bus listener. Source: `docs/sessions/M1-deepdive-types.md:41` framing; `docs/sessions/M1-competitive-research.md:334,466` precedent + routing.

## Scope

TBD — pending deep-dive outcome.
