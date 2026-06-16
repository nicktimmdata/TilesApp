# Decisions

Architecture Decision Records (ADRs). **Per-ADR frontmatter IS the index** — no hand-maintained table.

## How to find a decision

Each ADR carries:
- `summary` — one sentence, what's locked (scope-honest)
- `key_locks: []` — sub-decisions the ADR body actually locks (one bullet per lock; no compressing multi-topic ADRs into title)
- `open_specifics: []` — carve-outs still soft (impl choices, deferred operations) — read this to know what's NOT yet pinned down
- `affected_files: []` — every canonical doc/section this ADR's locks require editing. Read by `/pm-conversation-wrap` verification gate; permanent-wrap blocks if targets unresolved. Drift-detection mechanism.
- `status`, `sprint`, `north_stars`, `supersedes`, etc.

Reader workflow = grep frontmatter → Read targeted ADR.

### Common grep recipes

```bash
# All locked sub-decisions across every ADR
grep -A20 "^key_locks:" docs/decisions/*.md

# One-line summary per ADR
grep -A1 "^summary:" docs/decisions/*.md

# Pending decisions
grep -l "^status: open" docs/decisions/*.md

# ADRs touching a topic (e.g. checklist)
grep -rl "checklist" docs/decisions/

# Open specifics across all ADRs (carve-outs still soft)
grep -A20 "^open_specifics:" docs/decisions/*.md

# Affected-files manifest across all ADRs (drift-detection feed)
grep -A20 "^affected_files:" docs/decisions/*.md

# ADRs that touch a specific canonical doc (drift target)
grep -l "data-model.md" docs/decisions/*.md

# ADRs touching a given north star
grep -l "north_stars: \[.*4.*\]" docs/decisions/*.md
```

Then `Read` the targeted ADR for full reasoning.

## Why no index table

Title alone can't capture multi-topic ADRs. e.g. dec-0014 ("Item property storage architecture") locks 11 sub-decisions spanning property storage, `action_logs` reshape, event_type vocab, `behavior_config` cache reframe, lineage columns, checklist shape, `pd-bound` drop, auto-archive collapse. A one-line title hides 10 of them.

Hand-maintained tables drift, lose nuance, or grow unreadable at scale. Frontmatter scans give honest signal without the maintenance tax. Agents grep cheap (~match lines into context, not full files). Humans grep too, or browse `*.md` directly — filename slug suggests topic.

## Writer

`/pm-decision-explore` creates new ADRs + manages status/frontmatter transitions. No README maintenance.

## Status vocabulary

- `draft` — direction emerging, not yet committed
- `open` — parked for later resolution; surfaces in `/pm-in-flight` Pending decisions
- `accepted` — locked. May still carry `open_specifics` (soft carve-outs); reader checks frontmatter
- `superseded` — replaced by later ADR (see `supersedes:` field on the new one)
- `deprecated` — no longer relevant; underlying feature dropped

## Reading an ADR (cheapest tier first)

- **Tier 0 — frontmatter scan:** grep `^summary:` / `^key_locks:` / `^open_specifics:`. Stop if a live lock answers it.
- **Tier 1 — head only:** `grep -n "HISTORY-BELOW"` the ADR → line N; then Read it with offset 1, limit N-1. Re-grep each read; never cache N.
- **Tier 2 — history:** Read from offset N (or hand the History section to a subagent) only for "why did this change".

## Two-zone format

Each ADR splits at `<!-- HISTORY-BELOW :: current state ends above this line -->`. Above = live current state (lean, rewritten in place). Below = `## History`, append-only. Writer: `/pm-decision-explore`.
