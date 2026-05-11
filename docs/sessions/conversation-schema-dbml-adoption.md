# Conversation: schema-dbml-adoption

Started: 2026-05-10
Last resumed: 2026-05-10
Parent: docs/sessions/conversation-snowflake-smoke-test-design.md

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

Parent thread resumes at parent's Track A (user-story walk) or Track B (S6.5 implementation plan) per `conversation-snowflake-smoke-test-design-handoff.md`.

---

## Parked

_(none)_

---

## Drafts

- **`docs/schema.dbml`** (NEW, 2026-05-10) — full proposed schema covering current production baseline (per `migrations/sqlite/migration_001..003`) + S6.5 shape (per dec-0014 §"Resolved refinements"). 13 tables: 10 current (items, behavior_types, item_memberships, goals, action_logs, label_types, labels, label_assignments, nfc_tags, views) + 2 S6.5 NEW (property_defs, item_properties) + action_logs reshaped (typed value cols, occurrence_id, created_at, event_type, payload renamed from metadata + scope-narrowed to lifecycle/status_change). Status notes inline. Awaiting user review + dbdiagram.io render check.
- **`docs/schema-implicit-refs.md`** (NEW, 2026-05-10) — companion Mermaid ER showing string-keyed couplings dbdiagram can't render (JSON-array contents, name-based lookups, polymorphic refs). 8 soft refs across items/behavior_types/property_defs/action_logs/label_assignments/views. Includes walked example (migraine item → loggable → effort). **Superseded by `data-model-proposed.md`** if that draft is accepted (content folded in). Delete on accept.
- **`docs/data-model-proposed.md`** (NEW, 2026-05-10) — parallel rewrite of `data-model.md` for review. Drops FK Mermaid (drift surface), points at `schema.dbml` for column truth, embeds implicit-refs Mermaid, adds `property_defs` + `item_properties` blurbs, updates `items` / `behavior_types` / `action_logs` blurbs for dec-0014 reshape, drops "Proposed schema changes" section (now inline `[note: 'PROPOSAL']` in schema.dbml). On accept: replace `data-model.md` + delete `schema-implicit-refs.md`.

---

## Held

_(none)_
