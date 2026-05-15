# Conversation handoff: adr-status-accepted-principles

Wrapped: 2026-05-14 (permanent — supersedes 2026-05-14 temp wrap)
Running doc: `docs/sessions/conversation-adr-status-accepted-principles/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

- **Verdict locked 2026-05-13: no new ADR status.** Root cause was index format, not vocab. Three-part fix:
  - `docs/decisions/README.md` rewritten as prompt + grep recipes (no hand-maintained table).
  - ADR frontmatter refined with three new fields: `summary:` (one-sentence lock), `key_locks: []` (scope-honest bullet per sub-decision), `open_specifics: []` (soft carve-outs).
  - `/pm-decision-explore` skill updated — drops README maintenance, writes new fields, status values gained `draft`.
- **dec-0014 backfilled 2026-05-13 as canonical exemplar** (11 key_locks, 8 open_specifics).
- **All 17 remaining ADRs backfilled 2026-05-14** via 4 parallel agents. All 18 ADRs now carry `summary` + `key_locks` + `open_specifics`. Status=open ADRs (0007-0010, 0018) captured framed options as key_locks; Decision/Reasoning TBD landed in open_specifics. Spot-check counts in running.md "Open follow-up" section.
- **Workflow.md + CLAUDE.md ref updates** (4 line edits in workflow.md, 1 in CLAUDE.md line 121) — point to new README + frontmatter pattern.
- **Other ADRs flagged for "retro-flip"** (dec-0013, 0014, 0015, 0016, 0017) — resolved by `open_specifics:` field; no flip needed.

## What's next

- Use `open_specifics:` on future ADRs to mark soft carve-outs at write time. No new status vocab.
- Resync `/pm-decision-explore` skill is the single writer for ADR frontmatter — don't hand-edit summary / key_locks / open_specifics.
- Future grep recipes go in `docs/decisions/README.md` (prompt section), not in any maintained table.

## Files touched

- `.claude/skills/pm-decision-explore/SKILL.md` — template + drop README-maintenance + recall + added `draft` status value.
- `docs/decisions/README.md` — rewritten as prompt + grep recipes.
- `docs/workflow.md` — 4 line edits (doc table, escalation, find-an-ADR, skill matrix).
- `CLAUDE.md` — line 121 ref update.
- `docs/decisions/0001-0018` — all 18 ADRs backfilled with `summary` / `key_locks` / `open_specifics` frontmatter fields.

## Files to read first (next agent)

1. `docs/decisions/README.md` — current prompt + grep recipes.
2. `.claude/skills/pm-decision-explore/SKILL.md` — frontmatter writer + status transitions.
3. Any ADR (e.g. `docs/decisions/0014-item-property-storage-architecture.md`) — exemplar shape for summary / key_locks / open_specifics.

## Key locked conventions / decisions

- **Per-ADR frontmatter IS the index.** README is a prompt, not a table.
- **`summary:` field** — one sentence, what's locked, mandatory.
- **`key_locks: []` field** — bullets per sub-decision the body actually locks. Scope-honest. Mandatory.
- **`open_specifics: []` field** — soft carve-outs (impl choices, deferred ops, name-arrays today). Solves "ADR locked principles but specifics are open" drift without adding status vocab.
- **`/pm-decision-explore` is sole writer** for these three fields + status transitions. Direct edits drift the corpus.
- **Status vocab unchanged:** `draft` / `accepted` / `open` / `superseded`.

## Out of scope (queued separate)

- **dec-0014 2-channel `event_type` collapse downstream audit (6 files)** — **DROPPED per user 2026-05-14.** Parent convo `type-behavior-from-stories` synthesis will catch it on its own wrap (D5 + synthesis-prep already in flight). No backlog/forward-plan entry. Affected files: data-model.md / M1-S6.5-prep.md / type-behavior running.md + handoff-walk-resumed-windowB.md + synthesis-prep.md / smoke-test artifacts.

## Drift flags surfaced

_(none — verdict was internal-to-decisions/skills; no downstream docs need updates beyond what was already executed)_

## Suggested startup prompt for new chat

> ADR-status side-quest is permanently closed. Verdict: per-ADR frontmatter (`summary` / `key_locks` / `open_specifics`) replaces the maintained index. `/pm-decision-explore` is sole writer. If a future ADR feels "principles-locked but specifics-open," use `open_specifics:` field — no new status. Handoff: `docs/sessions/conversation-adr-status-accepted-principles/handoff.md`.
