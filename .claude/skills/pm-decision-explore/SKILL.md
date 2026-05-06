---
name: pm-decision-explore
description: Use when a real fork-in-the-road appears — either you (Claude) detect one mid-conversation, or the user invokes /pm-decision-explore. Walk through framing in product-owner language, list options with tradeoffs and north-star fit, recommend one, wait for the user's confirmation, then record the outcome — heavy decisions get a full ADR file in docs/decisions/ (status:open if deferred, status:accepted if resolved in-walk), light decisions get a one-liner in the current sprint's prep doc. Auto-maintains decisions/README.md index. Trigger only when an option is in tension with a north star (see docs/NORTHSTAR.md), the choice has cascading dependencies, or it affects the data model or user mental model. When none of these apply, skip the skill — just decide and move on. The decisions log is a corpus of choices that shaped the product, not a journal of every choice.
---

# /pm-decision-explore protocol

When a real decision point appears, follow this protocol. Output is one of:

- A short Markdown file in `docs/decisions/NNNN-<slug>.md` (heavy)
- A one-line entry in the current sprint's prep doc (light)

## When to fire

Fire when **any** of these is true:

1. **Touches a north star** — see `docs/NORTHSTAR.md`. At least one option
   is in tension with a tension test, or the choice clarifies how a north
   star applies.
2. **Has cascading dependencies** — other features depend on the call;
   reversing later would touch many places.
3. **Affects the data model or user mental model** — a new table, a new
   user-facing concept, or a renaming the user would notice.

If **none** are true → don't fire. Just pick and move on.

## Step 1 — Frame

State, in product-owner language (no code jargon, translate to user/product
terms):

- **What's being decided** — one sentence.
- **Why now** — what triggered this (a feature, a bug, a discussion).
- **North stars in play** — list any from `docs/NORTHSTAR.md` that touch
  this. If none, double-check whether this decision really warrants the
  skill.

## Step 2 — Options

At least two. For each:

- **Label** — A, B, C is fine, or a short noun.
- **App** — what the user sees / experiences.
- **Data** — what changes structurally in code or schema.
- **North star fit** — alignment or tension with the in-play principles.
- **Tradeoff** — one line on what you give up.

## Step 3 — Recommend

Pick one. State it in one line with the main reason. Be willing to defend
or change when challenged.

## Step 4 — Wait

Do not implement. Do not write files yet. Hold until the user confirms or
redirects.

## Step 5 — Detect weight + record

Decisions come in two weights. Pick one before writing.

### Heavy (full ADR)

Use when **any** of these is true:

- The decision affects multiple files or introduces a new pattern.
- The choice has cascading dependencies (other decisions hang off it).
- Reasoning is non-obvious enough that a one-liner would lose nuance.
- The decision is parked as `status: open` (always heavy — open decisions
  need full framing for later resolution).

Output: `docs/decisions/NNNN-<slug>.md` using the template below. Find the
highest existing NNNN, add 1.

### Light (one-liner in sprint prep doc)

Use when **all** of these are true:

- The decision affects a single file or small surface.
- Reasoning fits in 10–15 words.
- No cascading dependencies.
- Resolved (not parked open).

Output: append to `docs/sessions/M{X}-S{Y}-prep.md` (current sprint) under
a `## Light decisions / implementation notes` section. Format:

```
- YYYY-MM-DD: <one-line decision> — <one-line reason>.
```

Create the prep doc lazily if it doesn't exist (per the lazy prep-doc
pattern in CLAUDE.md).

If unsure: announce the weight call before writing ("calling this light
because X — note will land in prep doc"). User can override either way.

If no current sprint context exists (rare), treat as heavy.

### Status values (heavy only)

- `accepted` — resolved.
- `open` — parked for later resolution.
- `superseded` — replaced by a later decision. Set `supersedes: NNNN` on the new
  file and update this one's status to `superseded`.
- `deprecated` — no longer relevant; not replaced by a new decision (e.g. the underlying feature was dropped).

### `revisit_at` (optional, heavy only)

When the decision should be re-surfaced for review (e.g. `M1-S7`,
`post-M1-S6`, `dogfood-week-1`, `M2`). Used by `/pm-sprint-wrap` to query
decisions worth revisiting at the end of a sprint or after dogfooding.

## Heavy decision file template

```markdown
---
id: NNNN
title: <short noun phrase>
date: YYYY-MM-DD
status: open | accepted | superseded | deprecated
sprint: M1-SX  (introduced in / most relevant to; optional)
revisit_at: M1-SX | post-M1-SX | dogfood-week-X | M2  (optional)
supersedes: NNNN  (optional)
north_stars: [1, 3]  (which numbered NS principles applied; empty array if none)
---

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter, status transitions, and the README index. Direct edits drift the corpus.

## What's being decided
One sentence.

## Why now
What triggered this.

## Options considered

### A — <label>
- App: <what the user sees>
- Data: <what changes structurally>
- North star fit: <alignment or tension>
- Tradeoff: <one line>

### B — <label>
(same shape)

## Decision
What was picked, in one line. (Omit or write "Pending" if status is open.)

## Reasoning
2–3 sentences max. Reference north stars by number when they were the
deciding factor.

## Consequences
What this commits to. What it forecloses. What it leaves open.

## Notes
Optional — links to related discussion, follow-up decisions, etc.
```

## Auto-maintain `docs/decisions/README.md` index

After writing a heavy decision file, update `docs/decisions/README.md` so the index stays current. Index format (table):

```markdown
# Decisions index

| ID | Title | Sprint | Status | NS tags |
|---|---|---|---|---|
| 0001 | Labels are developer-only | M1-S6 | accepted | NS-3 |
| 0002 | ... | ... | ... | ... |
```

On every heavy write:
- New decision → append a row.
- Status change (`accepted` → `superseded` / `deprecated`) → update the row.
- `supersedes: NNNN` set → update the superseded entry's status.

If `decisions/README.md` doesn't exist, create it with the table header and the new row.

### `status: open` is the canonical signal

If a decision lands in `status: open`, the decision file's frontmatter IS the signal. `/pm-in-flight` Pending decisions section is derived from `docs/decisions/*.md` files with `status: open` at read time. No separate index write.

When the status flips to `accepted` / `superseded` / `deprecated`, the decision automatically drops out of the Pending decisions section because the source criterion no longer matches.

## Recall

When the user references a past decision in conversation, grep
`docs/decisions/` for the relevant file and link it. The README index is the fast-path lookup; per-file frontmatter (`sprint:`, `status:`, `supersedes:`) is the fine-grained query surface.

## When this skill should NOT fire

- The choice is reversible in a few lines and touches no north star.
- The user has already stated a preference and just wants execution.
- The "decision" is really an implementation question (variable names, file
  layout, helper extraction) — handle inline, don't bloat the corpus.
- Multiple sub-decisions cascade from one root decision — record the root,
  not every leaf.
