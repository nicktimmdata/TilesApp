# Conversation handoff: schema-dbml-adoption

Wrapped: 2026-05-11 (permanent)
Running doc: `docs/sessions/conversation-schema-dbml-adoption/running.md`
Side-quest of: `conversation-snowflake-smoke-test-design`

---

## What's done

- **DBML adopted as canonical schema source**, folded into `docs/data-model.md` as a fenced ` ```dbml ` block alongside the Mermaid diagram (combined FK + implicit refs). One-file structure chosen to co-locate diffs and cut file sprawl. Production-current view: read past status notes inline (`S6.5 NEW` etc.) or `git show <sha>:docs/data-model.md`.
- **`docs/data-model.md` rewritten** (2026-05-11): header + maintenance contract + Mermaid (12 tables, FK + implicit refs combined) + DBML block (paste-ready into dbdiagram.io, status notes inline) + entity blurbs + Planned section.
- **Standalone drafts merged + deleted**: `docs/schema.dbml`, `docs/schema-implicit-refs.md`, `docs/data-model-proposed.md` — all folded into `data-model.md`.
- **`CONTEXT.md` §4 collapsed** (2026-05-11): replaced 10-line ASCII table inventory + 8 SQL DDL blocks with a single pointer at top of §4 to `docs/data-model.md`. All design rationale prose preserved (behavior merging, cycle detection, display-config waterfall, no-junction-table, why-behavior-on-every-row, why-source_list_id-optional, three-layer label pattern).
- **dec-0014 §"Resolved refinements" link insertion** (2026-05-11): items 1-4 (cardinality, action_logs reshape, behavior_config R′, recurs_with_parent) now reference `docs/data-model.md` for canonical schema shapes. Mechanical maintenance edit; no semantic change. Treated as inline impl maintenance (skill protocol's "should NOT fire" exception for non-decision body edits).
- **Sandbox-vs-production cross-check fixes folded into `data-model.md`**: T2 lineage cols (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) added as `S6.5 NEW`; `action_logs.behavior` made nullable per dec-0014 lifecycle-event semantics. Caught while diffing vs `sqlite-smoke/migrations/001_init.sql`.
- **Status-note convention locked inline**: `S6.5 NEW` / `S6.5 RESHAPED` / `S6.5 +col` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` / `PROPOSAL` / no-note=current-locked. Major architecture proposals get a separate file (e.g. `schema-proposed.dbml`); minor proposals stay inline. Git diff carries change history — no parallel "what changed" surface.

## What's next

Nothing in this thread. Downstream items below are independently tracked.

## Files touched

- `docs/data-model.md` — REWRITTEN; canonical schema source-of-truth.
- `CONTEXT.md` — §4 collapsed to pointer.
- `docs/decisions/0014-item-property-storage-architecture.md` — link insertions in §"Resolved refinements" items 1-4.
- `docs/schema.dbml` — created then merged+deleted into data-model.md.
- `docs/schema-implicit-refs.md` — created then merged+deleted.
- `docs/data-model-proposed.md` — created then merged+deleted.

## Files to read first (next agent)

1. `docs/data-model.md` — the canonical schema source-of-truth (Mermaid + DBML + entity blurbs).
2. `CONTEXT.md` §4 — pointer to data-model.md + design rationale prose.
3. `docs/decisions/0014-item-property-storage-architecture.md` §"Resolved refinements" — shape locks; now references data-model.md inline.
4. This handoff — context for why the file structure landed as one-file + status-notes inline.

## Key locked conventions / decisions

- **One-file structure for schema source-of-truth.** `docs/data-model.md` carries Mermaid + DBML + blurbs + maintenance contract. No standalone `schema.dbml`.
- **Status-note vocabulary on DBML rows**: `S6.5 NEW` / `S6.5 RESHAPED` / `S6.5 +col` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` / `PROPOSAL` / no-note=current-locked.
- **Maintenance contract**: `data-model.md` updated in same commit as each migration. Drift surface = one file, not three.
- **Major architecture proposals get separate file** (e.g. `schema-proposed.dbml`); minor proposals stay inline. Git diff carries the change history.

## Out of scope (queued separate)

- **Naming drift sandbox vs production** — sqlite-smoke baseline (`sqlite-smoke/migrations/001_init.sql`) uses Snowflake-aligned names: `behavior_types.schema_json` (avoids keyword), `app_views` (avoids VIEW keyword), `property_defs.allowed_values`. Production SQLite + current `data-model.md` DBML uses minimal names: `schema`, `views`, `allowed_values_json`. **Decision needed before Phase 3 cloud port:** align early (rename prod to match sandbox) vs stay minimal (rename at port time). Route via `/pm-decision-explore` when cloud port surfaces. Originally queued for parent thread (snowflake-smoke-test-design); parent also wrapping permanent — track as standalone decision-explore candidate.

## Drift flags surfaced

- `docs/decisions/` — naming-drift item (sandbox vs production schema names) needs framing as `status:open` ADR. Trigger: Phase 3 cloud port. Not opened now (out of scope; defer to dispatch).

## Suggested startup prompt for new chat

> Schema-dbml adoption complete (permanent wrap 2026-05-11). `docs/data-model.md` is the canonical schema source-of-truth — Mermaid + DBML + entity blurbs in one file, status-notes inline (`S6.5 NEW` etc.). Maintenance contract: update `data-model.md` in same commit as each migration. If you're working on M1-S6.5 migrations, also read `docs/decisions/0014-item-property-storage-architecture.md` §"Resolved refinements" and `docs/sessions/M1-S6.5-prep.md` "Post-smoke-test scope additions" section.
