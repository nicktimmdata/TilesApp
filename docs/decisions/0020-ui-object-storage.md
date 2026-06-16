---
id: 0020
title: UI Object Storage — objects + object_settings
date: 2026-05-16
status: accepted
summary: Add 2 tables (`objects`, `object_settings`) as the home for per-(surface × item) UI override storage; resolver is code-driven w/ hardcoded per-setting precedence.
key_locks:
  - "New tables `objects(id, type, name, user_id, ...)` + `object_settings(key, value_text|value_num|value_json, item_id?, object_id?, ...)`. NULLable item_id + object_id carry scope (item-level override, object-level override, or both)."
  - "No catalog tables. `objects.type` is free-text (`'dashboard' | 'mode' | 'scheme' | ...`) — convention only, mirrors `items.behaviors[]`. Setting keys are dev-controlled, registered in code."
  - "Resolver carries policy. Per-key precedence chain in a `PRECEDENCE` const (e.g. `cascade_on_tap: ['item','mode','dashboard','default']`). First hit wins. Most-specific-first walk."
  - "NS-4 carve-out: `objects` + `object_settings` are direct-mutation, NOT event-sourced through `action_logs`. UI prefs do not need replayable history; wipe-and-rebuild from app defaults is acceptable."
  - "Views + templates do NOT collapse into objects. Named-purpose tables stay (NS-3 user mental model)."
  - "`views.display_config` may absorb dashboard composition meta (panel list, grid model) via `scope_type='dashboard'`. Objects/settings layer adds per-(view × item) override only; views are NOT replaced."
open_specifics:
  - "Per-user vs per-device split of `object_settings` — cloud-sync territory; revisit when sync work lands."
  - "Existing `items.behavior_config` keys migration — only if a specific key (e.g. `cascade_on_tap`) is genuinely surface-side; one-off migrations as keys are identified, not bulk."
  - "~~Foreign-key on `object_settings.item_id` → `items.id` and `object_settings.object_id` → `objects.id`: cascade-delete on parent removal, or null + GC pass?~~ **RESOLVED 2026-05-17 (S6.9 dispatch)** → ON DELETE CASCADE on BOTH FKs. Hard-delete of items OR objects atomically removes dependent overrides. Soft-delete (`is_archived=1`) does NOT fire FK (overrides persist for archived items; re-unarchive restores). Shipped in migration_012 + tested in `src/db/__tests__/migration_012.test.ts` (5/5 tests cover both CASCADE paths + the soft-delete-preserves case). Rationale: object_settings are dec-0020 inv-001 carve-out (not event-sourced; wipe-and-rebuild OK); matches `item_memberships.parent_id` ON DELETE CASCADE precedent."
  - "~~`pd-ui-*` family convention deprecation: revisit only if `object_settings` proves to cover every case `pd-ui-*` was reserved for. Coexistence allowed until first conflict surfaces.~~ **RESOLVED 2026-05-17 (S6.9 dispatch)** → kept; three-tier coexistence locked (tier 1 = in-memory React default at zero cost; tier 2 = `pd-ui-*` property_def → `item_properties` for item-scope event-sourced persistence; tier 3 = `object_settings` row for object-scope or per-(object × item) direct-mutation per inv-001 carve-out). No pre-locked binary trigger for promotion; per-setting resolver rules written as use cases occur (parallels `PRECEDENCE` const pattern in `src/lib/uiSettingsResolver.ts`)."
affected_files:
  - "docs/data-model.md#entities — add `objects` + `object_settings` entity blurbs; update Mermaid ER + DBML w/ both tables"
  - "docs/invariants.md — amend inv-001 (event-sourcing) w/ explicit carve-out for `objects` + `object_settings` (or add new inv-NNN if cleaner)"
  - "docs/NORTHSTAR.md#ns-4 — add 'UI prefs out-of-scope' qualifier to NS-4 tension test (or footnote referencing this ADR)"
  - "CLAUDE.md — add Critical Rule: UI artifacts (surfaces, modes, arrangements) are `objects`, not `items`; don't bleed across"
  - "docs/decisions/0014-item-property-storage-architecture.md — note relationship: parallel-but-not-collapsed pattern; `object_settings` mirrors `item_properties` shape, separate domain"
  - "docs/brainstorm-queue.md — entries #4 (cascade-on-tap), #15 (quick views/dashboards), #18 (per-person org + color): status update — promoted, dependency on this ADR"
  - "docs/sessions/M1-S6.5-prep.md — Forward-plan note added 2026-05-16; dec-0020 lands as a carve-out child sprint when S6.5 picked up"
sprint: M1-S6.5 (parked at S6.5 placeholder; S6.5 will be carved into many child sprints when picked up — dec-0020 lands as one carve-out)
revisit_at: post-first-dogfood-use
north_stars: [1, 2, 3, 4]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

Where settings that vary by surface (dashboard, mode, widget, view) AND by item live, when `items.behavior_config`, `views.display_config`, and the `pd-ui-*` property-def family don't cleanly own them.

## Why now

Surfaced from drift-audit walk of brainstorm #4 (right-tap on list — log-only vs cascade-children). Question expanded: "does it make sense for these to spawn a new UI Object table and properties so these can be stored separate from item properties?" Walk of brainstorm #15 (quick views / custom dashboards) confirmed at least one genuinely missing owner: per-(dashboard × item) tile config. Without a home, every surface that wants per-item override spawns its own single-purpose table (`dashboard_tile_configs`, `widget_configs`, `mode_overrides`, ...). One primitive collapses N.

## Options considered

### A — 4-table (full mirror of dec-0014)
- App: invisible to user. Internal architecture.
- Data: `object_types` catalog + `object_setting_defs` catalog + `objects` + `object_settings`. Catalogs typed + seeded.
- North star fit: NS-1 maximum reuse (mirrors `property_defs` + `item_properties` exactly). NS-2 tension — 4 tables before first concrete use.
- Tradeoff: heaviest upfront cost; pays off only if setting keys become user-extensible.

### B — 3-table (drop `object_types` only)
- App: invisible.
- Data: `objects` + `object_settings` + `object_setting_defs`. Setting keys still data-driven; object kinds string-tagged.
- North star fit: middle. Loses dec-0014 mirror symmetry on type-catalog side.
- Tradeoff: still carries a catalog table for setting keys that are dev-controlled anyway.

### C — 2-table (objects + object_settings)
- App: invisible.
- Data: 2 tables only. Setting keys + precedence chain hardcoded in resolver. Object kinds = free-text `objects.type`.
- North star fit: NS-2 strongest — earn complexity by lightest landing. NS-1 still met (same shape applied to surfaces). NS-3 clean (objects ≠ items). NS-4 carve-out needed (direct-mutation).
- Tradeoff: setting catalog lives in code; adding a setting requires touching resolver, not just inserting a row.

## Decision

**C — 2-table model.** `objects` + `object_settings`. Resolver in code; no catalog tables.

## Reasoning

NS-2 (earn complexity): catalog tables earn rent only when keys are user-extensible. Setting keys here are dev-controlled and bounded (~10–30). Hardcoded `PRECEDENCE` table is honest for that scope. NS-1 still satisfied — 2-table shape mirrors the `(parent_id, key, value)` slot pattern from `item_properties`, just with a polymorphic scope. NS-3 holds — `objects` is the category for surfaces/arrangements ("things the app does w/ items"), `items` stays "things in user's life." NS-4 tension resolved via carve-out (see Consequences). Per-key precedence varies (`cascade_on_tap` item beats mode; `color_theme` mode beats item) — code-side `PRECEDENCE` const handles this w/o another table.

## Consequences

**Commits:**
- 2 tables added to schema, ~50 LOC migration.
- Resolver fn + `PRECEDENCE` const (~30 LOC) becomes the single read path for any UI setting w/ surface variance.
- Invariant carve-out: `objects` + `object_settings` are explicit exceptions to event-sourcing (inv-001).
- CLAUDE.md Critical Rule: UI artifacts (surfaces, modes, arrangements) are `objects`, not `items`. Don't bleed across.

**Forecloses:**
- User-defined setting *keys* in Phase 1 (would need setting_defs table). User-defined *instances* (modes, dashboards) supported via `objects` rows.
- Bulk migration of `items.behavior_config` into `object_settings` — case-by-case only.

**Leaves open:**
- Per-user vs per-device `object_settings` (cloud-sync question).
- Whether `pd-ui-*` family eventually deprecates or coexists.
- Sprint placement.

## Notes

Source thread: `docs/sessions/conversation-ui-object-architecture/`. Strongest argument + 3 counter-arguments preserved in handoff. Original 4-table proposal narrowed to 2-table after walk of brainstorms #15 + #18 confirmed missing-owner real but bounded, and confirmation that user-defined = instances (modes/dashboards), not setting keys.

Related ADRs:
- 0014 (item-property-storage): parallel pattern; `object_settings` mirrors `item_properties` shape in a separate domain.
- 0001/0002/0004 (labels): label color resolution overlaps; smart-tag rule output stays in `views`-like primitive, not `object_settings`.
- 0017 (user-facing-creation-taxonomy): `objects.type` values may surface in creation UI for power-user "new dashboard / new mode" flows; not in M1.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
