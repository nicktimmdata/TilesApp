# Conversation: schema-dbml-adoption

Started: 2026-05-10
Last resumed: 2026-05-10
Parent: docs/sessions/conversation-snowflake-smoke-test-design/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Side-quest spun off from `snowflake-smoke-test-design` after the brainstorm wrap. Goal: adopt **DBML** ([dbml.dbdiagram.io](https://dbml.dbdiagram.io/docs/)) as the canonical schema source-of-truth and migrate existing schema documentation surfaces to point at it. Replaces the Mermaid ER currently in `docs/data-model.md` and the SQL DDL block in `CONTEXT.md §4`. Status annotations via `[note: '...']` per table/column let one file carry both current production schema AND proposed-but-not-merged shape.

**Why:** Current schema lives in three drift-prone places — Mermaid ER, CONTEXT.md SQL block, and dec-0014 prose. Single DBML file collapses to one source, version-controllable, renders visually at dbdiagram.io.

**Scope (narrow — confirmed at spin-off):**
1. Draft `docs/schema.dbml` covering current production baseline (per `migrations/sqlite/migration_001..003`) AND S6.5-proposed shape (per dec-0014 §"Resolved refinements"). Status annotations distinguish: `'S6.5 NEW'` / `'S6.5 RESHAPED'` / `'S6.5 +col'` / `'PROPOSAL'` / no-note=current-locked.
2. Rewrite `docs/data-model.md` — drop Mermaid ER (becomes drift surface), keep entity blurbs (plain-English purpose per table), point at `docs/schema.dbml` as schema source. Add maintenance contract: schema.dbml updated in same commit as each migration.
3. Update `CONTEXT.md §4` — collapse SQL-DDL block; link to `docs/schema.dbml` for column-level truth; keep design rationale prose intact.
4. Update `docs/decisions/0014-item-property-storage-architecture.md` §"Resolved refinements" — point schema-delta paragraphs at `docs/schema.dbml`; keep prose summary.
5. Cross-check `sqlite-smoke/migrations/001_init.sql` against current production SQLite baseline — flag any drift between sandbox and production.
6. ~~**Open Q to brainstorm at start:** single file with status notes inline (`schema.dbml`) vs separate `schema.dbml` + `schema-proposed.dbml` files.~~ **Resolved 2026-05-10:** single file w/ inline `[note: '...']` status tags (`S6.5 NEW` / `S6.5 RESHAPED` / `S6.5 +col` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` / `PROPOSAL` / no-note=current-locked). Major architecture proposals get separate file (e.g. `schema-proposed.dbml`); minor proposals stay inline. Git diff carries the change history — no parallel "what changed" surface.

**Out of scope (parent thread or other side-quests):**
- Writing actual S6.5 migration files (parent Track B).
- Updating views/derivations docs (dec-0013 work).
- Any DAO / UI code changes.

**Re-entry / wrap condition (all must hold):**
- `docs/schema.dbml` exists, lints cleanly, renders at dbdiagram.io.
- `docs/data-model.md` no longer carries Mermaid; points at schema.dbml.
- `CONTEXT.md §4` SQL DDL collapsed and links to schema.dbml.
- dec-0014 §schema paragraphs reference schema.dbml.

Parent thread resumes at parent's Track A (user-story walk) or Track B (S6.5 implementation plan) per `docs/sessions/conversation-snowflake-smoke-test-design/handoff.md`.

---

## Parked

- **dec-0014 §"Resolved refinements" prose update — needs `/pm-decision-explore` route.** Decision file header forbids hand-edit (skill manages frontmatter, status, README index). Pending change: insert references to `docs/data-model.md` in schema-delta paragraphs (item 1 cardinality, item 2 action_logs reshape, item 3 behavior_config invariant, item 4 recurs_with_parent). One-pass link insertion only — no semantic change. **Action:** open `/pm-decision-explore` on dec-0014 in a follow-up turn, or queue for parent thread.
- **Naming drift sandbox vs production — cross-pollinate decision.** sqlite-smoke baseline (`sqlite-smoke/migrations/001_init.sql`) deliberately uses Snowflake-aligned names: `behavior_types.schema_json` (avoids keyword), `app_views` (avoids VIEW keyword), `property_defs.allowed_values`. Production SQLite (and current `data-model.md` DBML) uses minimal names: `schema`, `views`, `allowed_values_json`. **Decision needed before Phase 3 cloud port:** align early (rename prod to match sandbox) vs stay minimal (rename at port time). Out of scope for this side-quest. Queue as decision-explore candidate.

---

## Drafts

- **`docs/schema.dbml`** (2026-05-10 → MERGED+DELETED 2026-05-11) — folded into `docs/data-model.md` as fenced ` ```dbml ` block.
- **`docs/schema-implicit-refs.md`** (2026-05-10 → MERGED+DELETED 2026-05-11) — folded into `docs/data-model.md` Mermaid (combined FK + implicit refs).
- **`docs/data-model-proposed.md`** (2026-05-10 → MERGED+DELETED 2026-05-11) — content merged into `docs/data-model.md`; standalone draft removed.
- **`docs/data-model.md`** (REWRITTEN 2026-05-11) — single source of truth: header + maintenance contract + Mermaid (combined FK + implicit refs, all 12 tables) + DBML block (paste-ready into dbdiagram, status notes inline) + entity blurbs + Planned section. Decision: one-file structure to keep diffs co-located + cut file sprawl. Production-current view: read past status notes inline (`S6.5 NEW` etc. = not yet shipped) or `git show <sha>:docs/data-model.md`.
- **`docs/data-model.md` cross-check fixes (2026-05-11)** — added items T2 lineage cols (`cloned_from_id`, `origin_id`, `is_template`, `tracking_depth`) as `S6.5 NEW`; made `action_logs.behavior` nullable (was `[not null]`) per dec-0014 lifecycle-event semantics. Caught while diffing vs `sqlite-smoke/migrations/001_init.sql`.
- **`CONTEXT.md` §4 collapse (2026-05-11)** — replaced 10-line ASCII table inventory + 8 SQL DDL blocks with single pointer at top of §4 to `docs/data-model.md`. All design rationale prose preserved (behavior merging, cycle detection, display-config waterfall, no-junction-table, why-behavior-on-every-row, why-source_list_id-optional, three-layer label pattern, etc.). Item subsection headings kept as anchors for the prose.

---

## Held

_(none)_
