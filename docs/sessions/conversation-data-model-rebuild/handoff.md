# Conversation handoff: data-model-rebuild

Wrapped: 2026-05-16 (temp)
Running doc: `docs/sessions/conversation-data-model-rebuild/running.md`

---

## What's done

- Inventoried shipped state (3 migrations, 6 stale behaviors, no property_defs/templates/objects/derivations) vs prep-doc target.
- Brainstormed split via `superpowers:brainstorming`. Locked Approach B (foundation-first, 5 sprints S6.5-S6.9).
- Framework decisions locked: CR9 override (better-sqlite3 dev-dep), dogfood gap accepted, canary phased per handler.
- Spec written + committed `6e483ef`: `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`.

## What's next

- Invoke `superpowers:writing-plans` for S6.5 implementation plan (one plan per sprint; later sprints plan when prior wraps).
- Design doc import (`docs/design/`) deferred to S6.9 boundary — not before.

## Files touched

- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — new, committed.
- `docs/sessions/conversation-data-model-rebuild/running.md` — new, scaffold.
- `docs/sessions/conversation-data-model-rebuild/handoff.md` — this file.

## Files to read first (next agent)

1. `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — full sprint sequence + framework decisions.
2. `docs/sessions/M1-S6.5-prep.md` — source prep with migration sketches.
3. This running.md — State block.

## Key locked conventions / decisions

- Approach B: 5 foundation sprints (S6.5-S6.9), feature sprints S6.10+.
- Dogfood gap S6.6-S6.10 accepted; pre-launch so no users to lose.
- better-sqlite3 added as dev-dep in S6.5 for migration round-trip + rebuild canary.
- Rebuild canary phased: S6.6 field_set → S6.7 lifecycle:cloned/label/archive → S6.8 derivation re-resolve.
- Design doc import gated to S6.9 boundary.

## Out of scope (queued separate)

- UI rewires (S6.10+).
- 25-user-stories walk (absorbed into individual UI sprint scoping).
- `list` behavior seed (blocked on brainstorm-queue entry).
- Catalog tables `object_types` / `object_setting_defs` (M2+).

## Affected-files verification (Pillar 3)

N/A — no ADRs locked/amended this thread. Spec is in `docs/superpowers/specs/`, not under `docs/decisions/`. ADR amendments (dec-0016, dec-0018 for occurrence-correlation) are forward-planned to S6.7 dispatch, not this thread.

## Drift flags surfaced

None this thread — all per-sprint doc updates are described in spec but execute per-sprint, not now.

## Suggested startup prompt for new chat

> Resume `data-model-rebuild` conversation. Read `docs/sessions/conversation-data-model-rebuild/handoff.md` + spec at `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`. Invoke `superpowers:writing-plans` for the S6.5 implementation plan (schema foundation: prod renames, migrations 004+005, property_defs stub DAOs, better-sqlite3 dev-dep, migration round-trip tests).
