# Handoff — ADR frontmatter cleanup (TilesApp)

**For:** an agent working inside this repo (`TilesApp`).
**Mission:** trim the bloated YAML frontmatter on all 26 ADRs to the lean two-zone
shape. **Frontmatter only — do not touch the body.**

## Background (what already happened)

The ADRs were converted to a **two-zone format**: a lean live "head" above a fold
marker, and an append-only `## History` below it. The fold marker is the literal:

```
<!-- HISTORY-BELOW :: current state ends above this line -->
```

That conversion was **body-only** — the YAML frontmatter (between the first two
`---` lines) was left byte-identical on purpose, to protect the `affected_files`
wrap-gate and the `supersedes:` graph. So the **body is already clean, but the
frontmatter is still bloated**: multi-paragraph `summary:`, `key_locks` with inline
`SUPERSEDED`, `open_specifics` full of `~~strikethrough~~ … RESOLVED` bullets.

This pass finishes the job. **It is the mirror image of the last one: this time the
frontmatter changes and the body stays byte-identical.**

## The only 3 editable keys

Edit **only** `summary`, `key_locks`, `open_specifics`. Target shapes:

### `summary:`
- ONE present-tense sentence describing what is true **right now**.
- ≤30 words. No dates. No semicolons. No "Amended…" / "SUPERSEDED" / "PENDING".
- Rewrite from scratch. Do not compress the old blob clause-by-clause — read the
  clean head + History, then state the current decision in one line.
- Example (0013): the ~400-word blob becomes something like
  `"Derived item state uses a per-derivation registry (pure compute, programmatic
  registration); pure-registry default with per-derivation promotion as the perf
  escape hatch."`

### `key_locks:`
- LIVE locks only — one bullet per sub-decision that is **currently true**.
- A still-rejected option IS current truth ("Option B rejected") → keep it, phrased
  clean.
- Delete any bullet that a later bullet supersedes (keep the winner, drop the loser).
- Strip inline `SUPERSEDED`, amendment dates, and "**Amended 2026-…**" framing from
  the survivors. State the current value plainly.
- A survivor may carry a back-pointer `(see History YYYY-MM-DD)` but **never** the
  old value, never `~~strike~~`, never "SUPERSEDED — see below".

### `open_specifics:`
- LIVE carve-outs only — things still genuinely soft/unpinned.
- **Delete every resolved bullet** (`~~…~~ — RESOLVED …`). The resolution narrative
  is already in the body History; the frontmatter must not repeat it.
- Keep only bullets with no resolution attached.

## Do NOT touch (hard invariant)

- **The body** — everything from the closing frontmatter `---` onward, including the
  HOW-TO-READ comment, all `##` sections, the fold marker, and `## History`. Must be
  **byte-identical** to `HEAD` after your edit.
- These frontmatter keys, **byte-identical**: `id`, `title`, `date`, `status`,
  `affected_files`, `revisit_at`, `supersedes`, `north_stars`, `sprint` (and any
  other key that is not one of the three above).
- Never change decision *content*. You are relocating/removing dead phrasing and
  rewriting the live summary — not re-deriving decisions. When unsure whether a lock
  is dead, **keep it**.

## Per-file safety check (do this before deleting anything)

For each dead clause you remove from `summary` / `key_locks` / `open_specifics`:
confirm its narrative already exists in the body `## History`. If a removed clause
carries a **unique rationale** not captured below the fold, append a one-line
`### YYYY-MM-DD — <what changed>` entry to `## History` first (that body edit is
allowed **only** to preserve otherwise-lost detail). If it's already in History,
just delete it. Never leave a dangling "see below/above" pointer.

## Verification gate (run per file before committing)

```bash
f="docs/decisions/0013-derivations-registry.md"   # loop over each

# 1. Body byte-identical to HEAD (everything from the 2nd '---' onward)
fmend=$(grep -n '^---$' "$f" | sed -n 2p | cut -d: -f1)
diff <(git show "HEAD:$f" | tail -n +"$fmend") <(tail -n +"$fmend" "$f")
#   -> MUST be empty. Non-empty = you edited the body. Revert.

# 2. summary is one lean line, no banned tokens
grep -n '^summary:' "$f"
#   -> eyeball: single line, <=30 words, no ';', no date, no 'Amended|SUPERSEDED|PENDING'

# 3. No dead-state tokens anywhere in frontmatter head
sed -n "1,${fmend}p" "$f" | grep -nE '~~|SUPERSEDED|RESOLVED 20|Amended 20'
#   -> MUST be empty.

# 4. YAML still parses (if a linter is available) / frontmatter fences intact
grep -c '^---$' "$f"   # -> exactly 2
```

All four clean → commit. Any fail → fix before moving on.

## Commit convention

One commit per file (or a small batch), frontmatter-only, e.g.:

```
docs(adr): lean frontmatter on 0013 (two-zone cleanup)
```

Keeps `git log -p <file>` showing a clean frontmatter-only diff. **Do not push** —
leave commits local for the human to review and push.

## Scope — 26 files

`docs/decisions/0001-*.md` through `0026-*.md` (note: there is no `0000` work —
that's the template; leave it). Worst offenders: **0013** (poster child, ~400-word
summary + 25 key_locks), **0014**, and any file whose `summary` spans multiple
sentences or contains "Amended".

Many ADRs are already lean (short summary, few locks) — those are near-noops; just
confirm the gate passes and move on.

## Going parallel (optional)

These files are independent. You can fan out one subagent per file (or per small
batch), each handed **this document** as its contract, each **edit-only (no git)**.
Then run the verification gate + per-file commits sequentially in the controller to
avoid a git-index race. That's how the body pass was done.
