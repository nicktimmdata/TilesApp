# Conversation handoff: ui-object-architecture

Wrapped: 2026-05-16 (temp — gated on ADR-0020 affected_files landing)
Running doc: `docs/sessions/conversation-ui-object-architecture/running.md`
Side-quest of: `conversation-brainstorm-status-drift-audit` (brainstorm #4 right-tap on list)

> **ADR-0020 ACCEPTED.** Concept locked as 2-table model. Fresh agent picks up to land the affected_files edits + draft implementation plan. Wrap demoted to temp because affected_files manifest is unlanded at write time.

---

## What's done

- **ADR-0020 written** (`docs/decisions/0020-ui-object-storage.md`) — accepted, 2-table (`objects` + `object_settings`) w/ hardcoded resolver precedence. No catalog tables in Phase 1.
- **Walked brainstorms #15 + #18** as missing-owner pressure tests. #15 (per-(dashboard × item) tile config) PASSED — genuinely homeless. #18 (per-person color resolution) mostly FAILED — existing slots (`labels.color`, `views.filter_config`/`display_config`) cover layers 1-3; only mode/scheme overlap reinforces #15. Net case narrowed to #15 + cascade-on-tap.
- **Ran cascade-on-tap scenario** (handoff pressure test #1). Scenarios A (default), B (item override), C (mode override), D (B+C conflict) all resolvable w/ 2-table + per-key `PRECEDENCE` const. Revealed that precedence direction varies per setting (`cascade_on_tap` item>mode; `color_theme` mode>item) — hardcoded const handles this cleanly.
- **Locked: `views` may absorb dashboard composition meta.** Objects/settings layer adds per-(view × item) override only; views are NOT replaced.
- **Locked: no catalog tables.** `object_types` + `object_setting_defs` deferred. User-defined = instances (modes/dashboards as `objects` rows), NOT setting keys. Setting key catalog stays dev-controlled.
- **Memory preserved:** `feedback_ui_config_ownership_frame.md` (prior session). Reframe rule "test natural owner first, not consolidation" applied throughout this walk.

## What's next

**Fresh agent: land ADR-0020's affected_files manifest + draft implementation plan.**

1. **Apply affected_files edits** (Pillar 3 unblock). 7 targets in ADR-0020 frontmatter. Announce-first for canonical docs (CLAUDE.md, NORTHSTAR.md, data-model.md, decisions/). Route through writer skills where applicable.
2. **Sprint placement.** ADR-0020 has `sprint: TBD (post-M1-S7)`. Pick a target sprint (likely M1-S8 or later). Add to `/pm-sprint-plan-add`.
3. **Implementation plan draft.** Tables migration (~50 LOC SQL), resolver fn + `PRECEDENCE` const (~30 LOC TS), tests (resolver scenarios A/B/C/D from this thread). Phase: migration → resolver → first consumer (cascade-on-tap on lists) → second consumer (dashboard tile override) — earn each step.
4. **Re-flip wrap to permanent** once affected_files manifest is all-landed.

## Files touched

- `docs/decisions/0020-ui-object-storage.md` — NEW ADR, accepted status, 2-table lock.
- `docs/sessions/conversation-ui-object-architecture/running.md` — `Last resumed: 2026-05-16` stamp.
- `docs/sessions/conversation-ui-object-architecture/handoff.md` — this file (replaces prior temp-wrap handoff).

## Files to read first (next agent)

1. `docs/decisions/0020-ui-object-storage.md` — the lock. Read frontmatter (key_locks, affected_files, open_specifics) + body Decision + Reasoning + Consequences.
2. `docs/sessions/conversation-ui-object-architecture/running.md` — original framing + 3 paths considered. Provides the journey if affected_files anchoring is unclear.
3. `docs/decisions/0014-item-property-storage-architecture.md` — parallel pattern. ADR-0020 explicitly references this; reader needs to understand the asymmetry (no catalogs in 0020).
4. `docs/invariants.md` — inv-001 (event-sourcing). NS-4 carve-out language needed.
5. `docs/data-model.md` — `views` table shape (line ~296), `items.behavior_config`, `item_memberships.display_config`, `templates`. Adjacent slots `objects` will sit next to.
6. `docs/NORTHSTAR.md` — NS-4 ("state from events") tension qualifier needed.
7. `docs/brainstorm-queue.md` — entries #4 (cascade-on-tap), #15 (quick views/dashboards), #18 (per-person org + color). Status update: promoted-w/-dependency-on-0020.

## Key locked conventions / decisions

- **2-table model is canonical.** `objects(id, type, name, user_id, ...)` + `object_settings(key, value, item_id?, object_id?, ...)`. No catalogs.
- **Resolver in code.** Per-setting `PRECEDENCE` const carries the scope walk. Most-specific-first, first hit wins.
- **NS-4 carve-out.** `objects` + `object_settings` are direct-mutation, NOT event-sourced.
- **Views + templates do NOT collapse into objects.** Preserved from prior session.
- **`views` absorbs dashboard composition meta.** Objects/settings adds per-(view × item) override layer only.
- **User-defined = instances, not keys.** Setting key catalog dev-controlled; defer setting_defs to M2+ if user-extensibility lands.

## Out of scope (queued separate)

- Per-user vs per-device `object_settings` split — cloud-sync territory; ADR-0020 `open_specifics`.
- `items.behavior_config` bulk migration — case-by-case only; ADR-0020 `open_specifics`.
- `pd-ui-*` family deprecation decision — coexistence until first conflict; ADR-0020 `open_specifics`.
- Sprint placement — `/pm-sprint-plan-add` post-decision.

## Affected-files verification (Pillar 3)

ADR-0020 manifest at temp-wrap time. All targets UNLANDED (ADR just drafted).

`dec-0020`:
- ❌ `docs/data-model.md#entities` — missed. Needs `objects` + `object_settings` entity blurbs + Mermaid ER + DBML.
- ❌ `docs/invariants.md` — missed. Needs inv-001 carve-out OR new inv-NNN for objects-graph.
- ❌ `docs/NORTHSTAR.md#ns-4` — missed. Needs "UI prefs out-of-scope" qualifier OR footnote referencing ADR-0020.
- ❌ `CLAUDE.md` — missed. Needs Critical Rule re UI artifacts as `objects`, not `items`.
- ❌ `docs/decisions/0014-item-property-storage-architecture.md` — missed. Needs note re parallel-pattern relationship.
- ❌ `docs/brainstorm-queue.md` — missed. Needs status update on entries #4, #15, #18 (promoted w/ ADR-0020 dependency).
- ❌ `docs/sessions/M{X}-S{Y}-prep.md` — pending sprint placement decision.

**Totals: 0 landed / 7 missed / 0 partial.** Permanent-wrap blocked. Demoted to temp. Resume queue = all 7 entries above.

## Drift flags surfaced

None beyond ADR-0020 manifest. All concerns covered by affected_files entries.

## Suggested startup prompt for new chat

> Resume `conversation-ui-object-architecture`. ADR-0020 (`docs/decisions/0020-ui-object-storage.md`) is accepted: 2-table `objects` + `object_settings`, no catalogs, hardcoded resolver precedence. Affected_files manifest has 7 unlanded targets — land them (announce-first for CLAUDE.md / NORTHSTAR.md / data-model.md / 0014 amendment), then draft implementation plan (migration → resolver + PRECEDENCE const → first consumer: cascade-on-tap on lists). Once manifest is all-landed, re-flip wrap to permanent.
