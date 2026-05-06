---
name: pm-user-story-add
description: Use when drafting or adding entries to docs/user-stories.md — TilesApp's narrative user-stories doc. Trigger on "add a user story", "draft a user story for X", "let's do a story for Y", "/pm-user-story-add", or when the user describes a scenario and asks to capture it as a story. Format is fixed: title (H2), one-paragraph factual narrative (no persona backstory), optional child-stories bullets, then paths (H4) each with a bold Path Goal line and a compact arrow chain. Horizontal-rule separators between paths. General-user voice. Default to short and to the point. Stories surface gaps; do NOT commit to fill them.
---

# /pm-user-story-add format

Format spec for entries in `docs/user-stories.md`. Locked through workshop iteration; do not re-litigate the shape mid-draft.

## When to fire

- User says: "add a user story", "draft a user story for X", "let's do a story for Y", "story for [feature]".
- User invokes `/pm-user-story-add`.
- User describes a scenario and asks to capture it ("can we save this as a story").
- Adding to or editing `docs/user-stories.md`.

## Default: short and to the point

**Draft short on the first pass, not long.** Match the density of the existing entries in `docs/user-stories.md` (e.g. the "Migraine tracking and reporting" story). Specifically:

- **Narrative:** one paragraph, 2-3 sentences. State what the user wants. No backstory, no scene-setting, no "they've tried other apps."
- **Child stories:** one line each. Bold lead, brief elaboration. No multi-sentence bullets.
- **Path Goal:** one short sentence.
- **Path body:** one arrow chain. Slightly wordier than `Open → tap → Save` is OK; multi-sentence is not.
- **Inline gap flags:** `*(X: TBD.)*` — flag and move on, don't expand.

If the user later asks for *more* detail, expand. Default is terse.

## Voice and tone

- **General user.** "A user wants to…" — not "I want to…", not personas with names or backstory.
- **Factual.** No "they've abandoned previous apps", "Sarah, a marketing manager…", or other narrative color. State what the user wants to do.

## Story shape

```markdown
## {Title}

{Optional: **Pinned:** YYYY-MM-DD — directly under title if user explicitly pins at create. Pin surfaces story in /pm-in-flight Pinned section. Orthogonal to maturity tag (when format extension lands).}

{One short paragraph — what the user wants. No backstory.}

### Child stories

- **{Fork or related sub-story}.** One-line elaboration.
- **{Another fork}.** One-line elaboration.

### Paths

#### Path: {Short name}
**Path Goal:** {What this specific path accomplishes — one line.}

{Compact arrow chain: Open X → tap Y → type Z → Save → result.}

---

#### Path: {Next path}
**Path Goal:** {…}

{arrow chain}
```

**Skip the `### Child stories` block entirely if there are no forks.** Don't include an empty heading.

## Conventions

- **Compact arrow notation for paths.** `Open dashboard → tap "+" FAB → type "Foo" → Save → row appears`. Slightly wordier OK, full prose not.
- **Horizontal-rule separator (`---`) between path entries** within each story's Paths section. Visually groups each path as a self-contained block.
- **Path Goal is mandatory** on every path. Single bold line, sentence form.
- **Mark planned features.** `*(planned — M1-S7)*` on story title or `*(M1-S8)*` inline on a step.
- **Mark gaps with parenthetical italics.** `*(Severity capture: TBD.)*` or `*(Correlation UI: not in M1.)*`. Don't expand; flag and move on.
- **Optional gaps inventory** at end of a story when ≥3 gaps surface — numbered list, one-liner each.
- **Top-level `---` between stories.**

## Workflow

1. **Workshop in chat first.** Show draft (narrative + child stories + paths). Get sign-off before touching the file.
2. **Start short.** Don't over-write the first draft. Use existing entries as the density target.
3. **Trim further on feedback.** "Too detailed" / "less verbose" → halve word count, don't argue.
4. **Write to file** once shape is approved.
5. **Don't north-star check during drafting.** Stories surface gaps; `/pm-decision-explore` evaluates north-star tension. Different concerns.

## What NOT to do

- Persona narratives ("Sarah is a marketing manager who…").
- Origin-story framing ("they've tried other apps and gotten frustrated").
- Multi-paragraph narratives or paths.
- Multi-sentence child-story bullets.
- Committing to fill gaps. Stories surface them; that's enough.
- North-star checks during story drafting.
- Backend internals in paths. UX only — what user sees, taps, reads.
- Empty `### Child stories` section. Drop the heading if no forks.

## Example: minimal story (no forks)

```markdown
## Exporting data *(planned — M1-S9)*

A user wants a portable JSON snapshot of their database — for backup, migration to a future cloud version, or because it's their data.

### Paths

#### Path: Export to JSON
**Path Goal:** Get a JSON file of the full local database.

Drawer → Global Settings → Export Data → tap Export → JSON snapshot generated → system share sheet opens → save file or send.
```

## Example: rich story (with forks + gaps inventory)

See `docs/user-stories.md` → "Migraine tracking and reporting" for the full pattern: short narrative, multiple child stories, multiple paths with TBD inline flags, and a gaps-inventory list at the end.
