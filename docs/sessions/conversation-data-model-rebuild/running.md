# Conversation: data-model-rebuild

Started: 2026-05-16

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Splitting M1-S6.5 prep (~10 migrations, 5 new tables, action_logs rewrite, materialization handler, derivations scaffold, UI object storage) into 5 child sprints S6.5-S6.9. Foundation-first approach (Approach B) locked: pure schema/DAO/derivations/object-storage; no UI rewires until S6.10+. Dogfood gap S6.6-S6.10 accepted. Better-sqlite3 added as CR9 override for rebuild canary. Rebuild canary phased per handler (field_set in S6.6 → cloned/label/archive in S6.7 → derivation re-resolve in S6.8). Design doc import (`docs/design/`) deferred to S6.9 boundary.

**Output:** `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` (committed `6e483ef`). Spec covers framework decisions + per-sprint scope tables (S6.5-S6.9) + cross-sprint conventions + risks + carve-outs.

**Next:** invoke `superpowers:writing-plans` to produce S6.5 implementation plan. One plan per sprint; later sprints plan when prior wraps.

**Skills invoked this thread:** `superpowers:brainstorming` (complete, spec landed).

---

## Parked

_(none)_

---

## Drafts

_(none — all design content lives in spec at `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`)_

---

## Working artifact

_(spec is the artifact; this conversation doc is process-only)_

---

## Held

_(none)_
