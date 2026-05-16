# Conversation handoff: ui-object-architecture

Wrapped: 2026-05-16 (permanent)
Running doc: `docs/sessions/conversation-ui-object-architecture/running.md`
Side-quest of: `conversation-brainstorm-status-drift-audit` (brainstorm #4 right-tap on list)

> **ADR-0020 ACCEPTED + AFFECTED_FILES LANDED.** Concept locked as 2-table model (`objects` + `object_settings`). All 7 manifest targets edited 2026-05-16. Implementation plan deferred to whichever child sprint of M1-S6.5 picks up dec-0020.

---

## What's done

- **ADR-0020 written** (`docs/decisions/0020-ui-object-storage.md`) — accepted, 2-table (`objects` + `object_settings`) w/ hardcoded resolver precedence. No catalog tables in Phase 1. Sprint frontmatter updated 2026-05-16: parked at M1-S6.5 placeholder (S6.5 carves into child sprints when picked up).
- **Walked brainstorms #15 + #18** as missing-owner pressure tests. #15 (per-(dashboard × item) tile config) PASSED — genuinely homeless. #18 (per-person color resolution) mostly FAILED — existing slots (`labels.color`, `views.filter_config`/`display_config`) cover layers 1-3; only mode/scheme overlap reinforces #15. Net case narrowed to #15 + cascade-on-tap.
- **Ran cascade-on-tap scenario** (handoff pressure test #1). Scenarios A (default), B (item override), C (mode override), D (B+C conflict) all resolvable w/ 2-table + per-key `PRECEDENCE` const. Revealed that precedence direction varies per setting (`cascade_on_tap` item>mode; `color_theme` mode>item) — hardcoded const handles this cleanly.
- **Locked: `views` may absorb dashboard composition meta.** Objects/settings layer adds per-(view × item) override only; views are NOT replaced.
- **Locked: no catalog tables.** `object_types` + `object_setting_defs` deferred. User-defined = instances (modes/dashboards as `objects` rows), NOT setting keys. Setting key catalog stays dev-controlled.
- **Landed all 7 affected_files entries 2026-05-16** — verification map below all `✅`.
- **Memory preserved:** `feedback_ui_config_ownership_frame.md` (prior session). Reframe rule "test natural owner first, not consolidation" applied throughout this walk.

## What's next

dec-0020 implementation work is parked under M1-S6.5. When S6.5 picks up:

1. **Migration:** 2 new tables + 2 indexes (~50 LOC SQL, append-only per CR5).
2. **Resolver:** `resolveSetting(key, item_id, active_objects)` fn + `PRECEDENCE` const (~30 LOC TS). Lives in `src/services/ui-objects/` or similar (path TBD at impl).
3. **Tests:** scenarios A/B/C/D from running.md walk. Jest unit tests w/ injected dependencies (per CR9).
4. **First consumer:** brainstorm #4 cascade-on-tap on lists. Wires resolver into the right-half-tap dispatcher.
5. **Second consumer:** per-(dashboard × item) tile config (gates on brainstorm #15 graduating to ADR).

No further conversation-doc activity needed unless a downstream consumer surfaces a new lock that amends dec-0020.

## Files touched

- `docs/decisions/0020-ui-object-storage.md` — NEW ADR, accepted, 2-table lock. Sprint frontmatter updated 2026-05-16 (TBD → M1-S6.5 placeholder).
- `docs/data-model.md` — Mermaid ER added 2 relations (objects → object_settings, items → object_settings); DBML block added 2 tables; Entities §UI Objects block added.
- `docs/invariants.md` — inv-001 carve-out for `objects` + `object_settings`.
- `docs/NORTHSTAR.md` — NS-4 scope qualifier (UI prefs out-of-scope).
- `CLAUDE.md` — new Critical Rule 14 (UI artifacts as `objects`, not `items`).
- `docs/decisions/0014-item-property-storage-architecture.md` — Notes section: parallel-pattern reference to dec-0020.
- `docs/brainstorm-queue.md` — status updates on entries: right-tap-on-list (#4) → `promoted`; quick views/dashboards (#15) → `promoted`; per-person org + color (#18) → `partially-promoted`.
- `docs/sessions/M1-S6.5-prep.md` — Forward-plan note added 2026-05-16.
- `docs/sessions/conversation-ui-object-architecture/running.md` — `Last resumed: 2026-05-16` stamp.
- `docs/sessions/conversation-ui-object-architecture/handoff.md` — this file (permanent wrap).

## Files to read first (next agent — implementation pickup)

1. `docs/decisions/0020-ui-object-storage.md` — the lock. Read frontmatter (key_locks, affected_files, open_specifics) + body Decision + Reasoning + Consequences.
2. `docs/sessions/conversation-ui-object-architecture/running.md` — original framing + 3 paths considered + scenario walks. Provides the journey if implementation question lands on something this thread already resolved.
3. `docs/decisions/0014-item-property-storage-architecture.md` — parallel pattern. ADR-0020 explicitly references; reader needs to understand the asymmetry (no catalogs in 0020, event-sourced ≠ direct-mutation).
4. `docs/invariants.md` inv-001 carve-out — the NS-4 exemption is canonical here.
5. `docs/data-model.md` — `objects` + `object_settings` shape (DBML block + entity blurbs).
6. `docs/sessions/M1-S6.5-prep.md` — sprint placement note (2026-05-16 entry).

## Key locked conventions / decisions

- **2-table model is canonical.** `objects(id, type, name, user_id, ...)` + `object_settings(key, value, item_id?, object_id?, ...)`. No catalogs.
- **Resolver in code.** Per-setting `PRECEDENCE` const carries the scope walk. Most-specific-first, first hit wins.
- **NS-4 carve-out.** `objects` + `object_settings` are direct-mutation, NOT event-sourced. Codified in inv-001 + NS-4 scope qualifier + CR-14.
- **Views + templates do NOT collapse into objects.** Preserved from prior session.
- **`views` absorbs dashboard composition meta.** Objects/settings adds per-(view × item) override layer only.
- **User-defined = instances, not keys.** Setting key catalog dev-controlled; defer setting_defs to M2+ if user-extensibility lands.

## Out of scope (queued separate)

- Per-user vs per-device `object_settings` split — cloud-sync territory; ADR-0020 `open_specifics`.
- `items.behavior_config` bulk migration — case-by-case only; ADR-0020 `open_specifics`.
- `pd-ui-*` family deprecation decision — coexistence until first conflict; ADR-0020 `open_specifics`.
- FK cascade-vs-null on `object_settings.item_id` / `object_id` — defer to migration writing; ADR-0020 `open_specifics`.

## Affected-files verification (Pillar 3)

ADR-0020 manifest re-grep 2026-05-16 after edits:

`dec-0020`:
- ✅ `docs/data-model.md` — landed. Mermaid relations + DBML `objects` + `object_settings` blocks + Entities §UI Objects.
- ✅ `docs/invariants.md` — landed. inv-001 carve-out paragraph.
- ✅ `docs/NORTHSTAR.md` — landed. NS-4 §Scope qualifier referencing dec-0020 + inv-001.
- ✅ `CLAUDE.md` — landed. Critical Rule 14 added below CR-13.
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` — landed. Notes section 2026-05-16 entry: parallel-pattern note.
- ✅ `docs/brainstorm-queue.md` — landed. Status update on #4, #15, #18 (promoted / promoted / partially-promoted).
- ✅ `docs/sessions/M1-S6.5-prep.md` — landed. 2026-05-16 Forward-plan note.

**Totals: 7 landed / 0 missed / 0 partial.** Permanent-wrap unblocked.

## Drift flags surfaced

None. All canonical-doc concerns covered by affected_files manifest.

## Suggested startup prompt for new chat (if needed)

> Implementation of dec-0020 (`docs/decisions/0020-ui-object-storage.md`) is parked under M1-S6.5. When S6.5 picks up, this is one of the carve-out child sprints. Implementation plan in handoff.md "What's next" — migration → resolver + PRECEDENCE const → cascade-on-tap consumer. Run TDD per CR9 (Jest unit tests against injected deps; no SQLite shim needed for resolver logic).
