---
name: pm-user-story-explore
description: Refine existing user-story entry. Triggers: "/pm-user-story-explore", "refine story X", "graduate story status".
---

# /pm-user-story-explore

Refine one existing `docs/user-stories/NNN-*.md` entry. Adds paths, sharpens arrows, graduates status, attaches related-to cross-refs.

## When to fire

- User invokes `/pm-user-story-explore`.
- User says: "refine that story", "add a path to X story", "let's flesh out the {X} user story", "graduate story to shaped", "mark X as planned".

**Don't fire** for new stories — that's `/pm-user-story-add`.

## Inputs

- The story ID (`US-NNN`), title, or slug to refine. If user doesn't name one, list current stories from `docs/user-stories/README.md` and ask.

## Status graduation

Status moves forward only:

| From | To | Required additions |
|---|---|---|
| `new` | `shaped` | none — narrative confirmed reviewed |
| `shaped` | `planned` | `sprint: M{X}-S{N}` in frontmatter |
| `shaped` | `held` | `held_for: <reason>` in frontmatter |
| `planned` / `held` | `resolved` | `resolution: shipped \| dropped \| superseded` in frontmatter |
| `held` | `planned` / `shaped` | reverse on unblock; keep `held_for` history in commit message |

Update both file frontmatter AND README index row on every status flip.

## Flow

### 1. Locate file

Read `docs/user-stories/NNN-{slug}.md`. If user gives title only, grep README index for slug.

### 2. Identify refinement type

- **Add a new path** — most common.
- **Sharpen an existing path's arrow chain.**
- **Graduate status** (see table above).
- **Add `related_to` cross-refs** — append `dec-NNNN` / `M{X}-S{N}` / `US-NNN` tags.
- **Append `## Suggested architecture` section** — when an ADR walk resolved the story's gaps. Cite the ADR + lock date.
- **Add child-stories bullets** for cross-link.
- **Pin / unpin** — add or remove `**Pinned:** YYYY-MM-DD` line directly under H1. Pin surfaces story in `/pm-in-flight` Pinned section.
- **Render or attach backing visual** — when the story describes a UI
  surface, screen layout, or flow that benefits from visual anchor,
  invoke `/pm-render-companion` to render a mock. Render lands in
  `docs/design/handoff-drafts/` (staging). Promote to story-backing at
  status flip (see Step 4).

### 3. Workshop in chat

Per `/pm-user-story-add` voice rules: general-user voice, factual narrative, fixed format. Show draft of the new/edited path, get sign-off, write.

### 4. Write

Edit the story file in place. Maintain horizontal-rule separators between paths.

**On status flip:** update frontmatter, then update the matching row in `docs/user-stories/README.md` `## Index` table (status column + sprint column + notes column).

**Backing-visual capture (on status flip to `shaped`, `planned`, or `resolved`):**

Prompt:

> "Any `docs/design/handoff-drafts/*` file to promote as story-backing
> visual for US-NNN? (Render via `/pm-render-companion` earlier in this
> session, or any prior staging file.)"

If user names a file (or one was auto-rendered in Step 2):

1. Move it to `docs/visuals/user-stories/{story-id}-{slug}.html` (lazy-create folder).
2. Add a `## Backing visuals` section to the story md:
   ```markdown
   ## Backing visuals
   - `docs/visuals/user-stories/{story-id}-{slug}.html` — {one-line caption}
   ```

If user declines or no staging file exists: skip. Visual is optional.

See `docs/visuals-lifecycle.md`.

### 5. Announce

Output: "Refined `US-NNN {title}` — {what changed}. Status: {old → new if flipped}."

## What NOT to do

- Don't change the story's title or core narrative paragraph during a refinement — that's a rewrite, not a refinement. Title change means new slug, broken cross-refs.
- Don't graduate `new` → `planned` or `resolved` in one hop. Always pass through `shaped` first (workshop iteration must happen).
- Don't add paths that duplicate an existing path's Path Goal — propose merging instead.
- Don't strip a `## Suggested architecture` section that's already there — append updates, don't replace history.
- Don't flip status without updating the README index. The two surfaces stay in lockstep.
