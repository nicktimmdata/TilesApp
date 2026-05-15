---
name: pm-user-story-add
description: Add narrative user story. Triggers: "/pm-user-story-add", "add a user story", "draft a user story for X".
---

# /pm-user-story-add format

Add a new entry to `docs/user-stories/`. One file per story, frontmatter-tagged, indexed in `docs/user-stories/README.md`. Locked through workshop iteration; do not re-litigate the shape mid-draft.

## When to fire

- User says: "add a user story", "draft a user story for X", "let's do a story for Y", "story for [feature]".
- User invokes `/pm-user-story-add`.
- User describes a scenario and asks to capture it ("can we save this as a story").

## Default: short and to the point

**Draft short on the first pass, not long.** Match the density of existing entries in `docs/user-stories/` (e.g., `010-migraine-tracking-and-reporting.md`). Specifically:

- **Narrative:** one paragraph, 2-3 sentences. State what the user wants. No backstory, no scene-setting, no "they've tried other apps."
- **Child stories:** one line each. Bold lead, brief elaboration. No multi-sentence bullets.
- **Path Goal:** one short sentence.
- **Path body:** one arrow chain. Slightly wordier than `Open → tap → Save` is OK; multi-sentence is not.
- **Inline gap flags:** `*(X: TBD.)*` — flag and move on, don't expand.

If the user later asks for *more* detail, expand. Default is terse.

## Voice and tone

- **General user.** "A user wants to…" — not "I want to…", not personas with names or backstory.
- **Factual.** No "they've abandoned previous apps", "Sarah, a marketing manager…", or other narrative color. State what the user wants to do.

## File shape

Path: `docs/user-stories/NNN-{slug}.md` (3-digit zero-padded ID, kebab-case slug from title).

```markdown
---
id: US-NNN
title: {Title}
date: YYYY-MM-DD
status: new
---

# {Title}

{One short paragraph — what the user wants. No backstory.}

## Child stories

- **{Fork or related sub-story}.** One-line elaboration.
- **{Another fork}.** One-line elaboration.

## Paths

### Path: {Short name}
**Path Goal:** {What this specific path accomplishes — one line.}

{Compact arrow chain: Open X → tap Y → type Z → Save → result.}

---

### Path: {Next path}
**Path Goal:** {…}

{arrow chain}
```

**Skip the `## Child stories` block entirely if there are no forks.** Don't include an empty heading.

## Frontmatter

**Required at create:** `id`, `title`, `date`, `status`.

**Default status:** `new`. Promote to `shaped` / `planned` / `held` / `resolved` later via `/pm-user-story-explore`.

**Conditional (added when status warrants):**
- `sprint: M{X}-S{N}` — required when `status: planned`.
- `held_for: <reason>` — required when `status: held` (e.g., `M2-needs-people-primitive`, `awaiting-decision-NNNN`).
- `resolution: shipped | dropped | superseded` — required when `status: resolved`.

**Optional:** `related_to:` — list mixing `dec-NNNN` (decisions), `M{X}-S{N}` (sprints), `US-NNN` (other stories). Surface cross-refs cited in prose.

## Compute next NNN

1. `ls docs/user-stories/` — find highest `NNN-*.md`.
2. Next = highest + 1, zero-padded to 3 digits.
3. ID = `US-NNN`.

## Update README index

After file write, append a row to the `## Index` table in `docs/user-stories/README.md`:

```
| [US-NNN](NNN-{slug}.md) | {Title} | {status} | {sprint or —} | {1-line note or —} |
```

Keep rows ordered by ID.

## Conventions

- **Compact arrow notation for paths.** `Open dashboard → tap "+" FAB → type "Foo" → Save → row appears`. Slightly wordier OK, full prose not.
- **Horizontal-rule separator (`---`) between path entries** within `## Paths`. Visually groups each path as a self-contained block.
- **Path Goal is mandatory** on every path. Single bold line, sentence form.
- **Mark gaps inline with parenthetical italics.** `*(Severity capture: TBD.)*` or `*(Correlation UI: not in M1.)*`. Don't expand; flag and move on.
- **Optional gaps inventory** at end of a story when ≥3 gaps surface — numbered list, one-liner each.

## Workflow

1. **Workshop in chat first.** Show draft (narrative + child stories + paths). Get sign-off before touching the file.
2. **Start short.** Don't over-write the first draft. Use existing entries as the density target.
3. **Trim further on feedback.** "Too detailed" / "less verbose" → halve word count, don't argue.
4. **Compute NNN + slug** from title.
5. **Write file** to `docs/user-stories/NNN-{slug}.md` with frontmatter (`status: new` default).
6. **Update README index** — append row to `## Index` table.
7. **Don't north-star check during drafting.** Stories surface gaps; `/pm-decision-explore` evaluates north-star tension. Different concerns.

## What NOT to do

- Persona narratives ("Sarah is a marketing manager who…").
- Origin-story framing ("they've tried other apps and gotten frustrated").
- Multi-paragraph narratives or paths.
- Multi-sentence child-story bullets.
- Committing to fill gaps. Stories surface them; that's enough.
- North-star checks during story drafting.
- Backend internals in paths. UX only — what user sees, taps, reads.
- Empty `## Child stories` section. Drop the heading if no forks.
- Auto-promote past `status: new` at create. Promotion is `/pm-user-story-explore` territory.

## Example: minimal new story (no forks)

```markdown
---
id: US-033
title: Exporting data
date: 2026-05-14
status: new
---

# Exporting data

A user wants a portable JSON snapshot of their database — for backup, migration to a future cloud version, or because it's their data.

## Paths

### Path: Export to JSON
**Path Goal:** Get a JSON file of the full local database.

Drawer → Global Settings → Export Data → tap Export → JSON snapshot generated → system share sheet opens → save file or send.
```

## Example: rich story (with forks + gaps inventory)

See `docs/user-stories/010-migraine-tracking-and-reporting.md` for the full pattern: short narrative, multiple child stories, multiple paths with TBD inline flags, and a gaps-inventory list at the end.
