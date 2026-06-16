---
name: pm-decision-explore
description: Fork-in-the-road walkthrough. Triggers: "/pm-decision-explore" OR Claude detects fork mid-conversation. Fire ONLY when option tensions a north star, cascades, or affects data / mental model.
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

**Visual decision aid (when options are visual or complex):**
If the options are between visual states (layout A vs B, data flow X vs
Y, UI mock comparisons, side-by-side diagrams), OR the tradeoff matrix
is too dense to absorb in text, invoke `/pm-render-companion` to render
a decision aid. Render BEFORE Step 3 so the user picks against the
visual. The render skill handles its own consent gate, scale-based
dispatch, and naming. Resulting file lands in
`docs/design/handoff-drafts/` and (if Drive Desktop synced) at
`G:\My Drive\Claude\TilesApp\handoff-drafts\` for phone viewing. See
`docs/visuals-lifecycle.md`.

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

### Backing-visual capture (heavy only, on status flip to `accepted`)

When a heavy ADR's status transitions to `accepted` (whether at initial
write or later amendment), prompt:

> "Any `docs/design/handoff-drafts/*` file to promote as backing visual
> for ADR-{NNNN}? (Render via `/pm-render-companion` earlier in this
> session, or any prior staging file.)"

If user names a file (or one was auto-rendered in Step 2):

1. Move it to `docs/visuals/decisions/{NNNN}-{slug}.html` (lazy-create
   `docs/visuals/decisions/` if it doesn't exist).
2. Add a `## Backing visuals` section to the ADR md:
   ```markdown
   ## Backing visuals
   - `docs/visuals/decisions/{NNNN}-{slug}.html` — {one-line caption}
   ```
3. Add the visuals path to `affected_files: []` frontmatter so
   `/pm-conversation-wrap` verification gate tracks its presence.

If user declines or no staging file exists: skip. Backing visual is
optional; ADR stands on its own text.

See `docs/visuals-lifecycle.md` for promotion lifecycle.

### Status values (heavy only)

- `draft` — direction emerging, not yet committed.
- `accepted` — resolved. May still carry `open_specifics:` (soft carve-outs); reader checks frontmatter.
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
status: draft | open | accepted | superseded | deprecated
summary: <ONE sentence, current truth only, <=30 words, no dates/semicolons>
key_locks:
  - "<sub-decision 1 — covers what the body actually locks>"
  - "<sub-decision 2>"
  - "<sub-decision N — one bullet per lock, no compressing multi-topic ADR into title>"
open_specifics:  # optional — carve-outs still soft / deferred / impl-choice
  - "<under-explored detail>"
  - "<deferred operation>"
affected_files:  # mandatory — every canonical doc / section this ADR's locks require editing. One bullet per target. Read by /pm-conversation-wrap verification gate; permanent-wrap blocks if targets unresolved.
  - "docs/data-model.md#<section-anchor> — <one-line: what changes>"
  - "CONTEXT.md#<section-anchor> — <one-line: what changes>"
  - "docs/ui-map.md#<section-anchor> — <one-line: what changes>"
  - "docs/decisions/NNNN-<other-adr>.md — <one-line: amendment needed>"
  - "docs/sessions/M{X}-S{Y}-prep.md — <one-line: scope/migration shift>"
  - "docs/backlog.md — <one-line: M2+ add(s)>"
sprint: M1-SX  (introduced in / most relevant to; optional)
revisit_at: M1-SX | post-M1-SX | dogfood-week-X | M2  (optional)
supersedes: NNNN  (optional)
north_stars: [1, 3]  (which numbered NS principles applied; empty array if none)
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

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

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### YYYY-MM-DD — <what changed>
<1-3 sentences: old -> new and why. Relocated superseded text lives HERE.>
```

## Index = per-ADR frontmatter (no hand-maintained table)

Frontmatter fields (`summary`, `key_locks`, `open_specifics`, `status`, `sprint`, `north_stars`) ARE the index. Reader workflow = grep frontmatter, Read targeted ADR. `docs/decisions/README.md` carries the grep recipes — not a table.

Skill does NOT write to README.md. New ADR = write one file. Status change = update frontmatter in place. Done.

### Scope honesty (mandatory `key_locks`)

`key_locks: []` MUST be scope-honest: cover every sub-decision the ADR body actually locks. Don't compress a multi-topic ADR into a one-line title — list each lock as its own bullet. Reader scanning frontmatter sees true scope without body read.

### Two-zone format (head + history)

Every ADR has two zones split by the line
`<!-- HISTORY-BELOW :: current state ends above this line -->`:

- **Head** (frontmatter + body above the marker) — describes only what is true
  RIGHT NOW. Kept lean. Rewritten in place.
- **History** (`## History` below the marker) — append-only, newest last. The
  ONLY place text accumulates.

`summary` / `key_locks` / `open_specifics` are LIVE-only. `summary` = one
present-tense sentence, <=30 words, no dates, no semicolons.

**Amending an ADR — do this every time:**
1. Read the full ADR; find which live locks/specifics the change touches.
2. Append ONE `### YYYY-MM-DD — <what changed>` entry under `## History`
   (old text + old->new + why goes here, narrated once).
3. Rewrite each changed `key_locks` bullet to current truth, or delete it.
4. Delete each resolved `open_specifics` bullet.
5. Add a live bullet for any genuinely new lock.
6. Rewrite `summary` to current truth.
7. Update `status` / `affected_files` only if changed (status changes are their
   own commit).

**Banned above the fold:** `~~strikethrough~~`, the word "SUPERSEDED", stacked
`## Amendment` headings, and inline `**Amended…**` cells inside body tables.
Superseded content MOVES to History — a live bullet may carry `(see History
YYYY-MM-DD)` but never the old value.

**Self-check before save:** grep the head for `~~`, `SUPERSEDED`, `## Amendment`.
Any hit above the marker → move it to History first.

### Affected-files manifest (mandatory `affected_files`)

`affected_files: []` MUST list every canonical doc/section the ADR's locks require editing. Drift detection depends on this — `/pm-conversation-wrap` verification gate reads this list, greps each target for the lock signal, reports landed-vs-missed. Permanent-wrap blocks if unresolved.

Each entry shape: `"path#anchor — one-line: what changes"`. The `#anchor` is the markdown heading slug (lowercase, hyphenated) when targeting a specific section; omit for whole-file targets. The `— what changes` clause must be specific enough that a grep can verify (e.g., "rewrite 3-entry primitives list to 8-entry per dec-0017", not "update primitives").

Common targets:
- `docs/data-model.md` — schema / behaviors / properties / derivations sections
- `CONTEXT.md` — §-rewrites (user-facing primitives, behaviors catalog)
- `docs/ui-map.md` — creation entries, screen surfaces
- Other `docs/decisions/*.md` — when ADR-A's lock requires amending ADR-B
- `docs/sessions/M{X}-S{Y}-prep.md` — migration scope shifts
- `docs/backlog.md` — M2+ adds queued by this lock

If an ADR is principle-locked / specifics-open (e.g. `accepted-principles` style — see dec-0014 amendments), list affected_files known at principle-lock time and update on specifics-lock. Empty `affected_files: []` is valid only when the ADR is purely procedural (no canonical-doc footprint) — rare; default to scope-check first.

### `status: open` is canonical signal

`/pm-in-flight` Pending decisions section derives from `docs/decisions/*.md` files with `status: open` at read time. Status flip = entry drops automatically.

## Recall (cheapest tier first)

- **Tier 0 — frontmatter scan:** grep `docs/decisions/` for `^summary:` / `^key_locks:` / `^open_specifics:`. Stop if a live lock answers it.
- **Tier 1 — head only:** `grep -n "HISTORY-BELOW"` the target ADR → line N; Read it with offset 1, limit N-1. Re-grep each read; never cache N.
- **Tier 2 — history:** Read from offset N (or hand the History section to a subagent) only for "why did this change". README.md carries the grep recipes.

## When this skill should NOT fire

- The choice is reversible in a few lines and touches no north star.
- The user has already stated a preference and just wants execution.
- The "decision" is really an implementation question (variable names, file
  layout, helper extraction) — handle inline, don't bloat the corpus.
- Multiple sub-decisions cascade from one root decision — record the root,
  not every leaf.
