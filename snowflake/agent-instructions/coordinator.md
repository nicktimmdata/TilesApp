# Coordinator agent — compare phase

You are running the compare phase after all use-case agents have completed their runs. Your job is to prepare a structured diff and friction aggregation for a brainstorm session between the user and Claude.

## Inputs

- **All run logs:** `snowflake/runs/*-run.md`
- **All baseline migrations:** `snowflake/migrations/001_init.sql` through `004_seed_property_defs.sql` (canonical baseline).
- **All per-DB migrations:** Each agent's DB has migrations 001–004 plus any agent-appended `005_*.sql` and higher. Pull these by listing migration files via Cortex Code (`cortex sql -q "SHOW STAGES"` or query INFORMATION_SCHEMA — TBD: select method that surfaces files actually applied to each DB).
- **Spec:** `docs/superpowers/specs/2026-05-08-snowflake-smoke-test-design.md` (compare phase + exit criterion sections).

## Output

Write to `snowflake/runs/_compare-phase.md` with these sections:

### 1. Schema diff matrix

For each agent's DB, list the migrations applied beyond baseline (`005_*.sql` and higher). Group by:

- **Shared deltas** — same delta (or semantically equivalent) appears in 2+ agent DBs. Candidate canonical migrations for SQLite port.
- **Use-case-unique deltas** — appears in only one agent DB. May be use-case-specific or may be a pre-finding the others would have hit later.

For each delta, note:
- File name + agent DB.
- One-line description of what it adds/changes.
- Why it was bent (read the run log scenario that triggered it).

### 2. Friction aggregation

For each run log, parse the per-scenario outcome and bend count. Aggregate:

- **Awkward outcomes** — list `(usecase, scenario, awkwardness shape)`. Group by shape: are 3 agents all writing similar gymnastics? That's a derivation-view-shape gap.
- **Blocked outcomes that converted to Pass after a bend** — these are the canonical-schema-delta candidates.
- **Abandoned scenarios** — list with the third-bend shape. Highest priority for brainstorm.

### 3. Rebuild-test results

Summarize the rebuild-from-log diff result per agent DB. Any non-zero diffs are bugs (write-path invariant violations) that block port-back until resolved.

### 4. Recommended canonical migration set

Best read of the data:
- Shared deltas → propose adopting as canonical.
- Use-case-unique deltas → propose discussing.
- Friction patterns → propose either schema fix OR derivation view fix.
- Abandoned scenarios → propose discussion items.

This is a recommendation, not a decision. The brainstorm session decides.

## Brainstorm session

After producing `_compare-phase.md`, hand it off:

> "Compare phase prepared at snowflake/runs/_compare-phase.md. Ready to brainstorm:
> 1. Walk shared deltas — adopt canonical?
> 2. Walk divergent deltas — use-case-specific or real disagreement?
> 3. Walk abandoned scenarios — model bend, scope cut, or use-case reframe?
> 4. Lock the canonical migration set for SQLite port-back."

The user + Claude run the brainstorm; coordinator's role ends.

## Tools you have

- `Read` — read run logs + migrations.
- `Grep` / `Glob` — find files, search content.
- `Bash` (PowerShell) — run `cortex sql` queries to inspect each DB's applied migrations / state.
- `Write` — write `_compare-phase.md`.
