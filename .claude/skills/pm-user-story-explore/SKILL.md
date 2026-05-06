---
name: pm-user-story-explore
description: Use to refine an existing user-stories.md entry — add paths, refine arrows, attach maturity / LOE / plausibility tags. Trigger on "/pm-user-story-explore", "refine story X", "let's flesh out the X story". **Barebones scaffold — paired with story-format extension (Maturity tag, LOE, plausibility) which is queued separate from this refactor.**
---

# /pm-user-story-explore

Refine one existing user-stories.md entry. Adds paths, sharpens arrows, attaches maturity tags.

> **Status: barebones.** Paired with story-format extension (Maturity / LOE / plausibility fields) which is queued separate from the workflow refactor. Internals refine when format extension lands.

## When to fire

- User invokes `/pm-user-story-explore`.
- User says: "refine that story", "add a path to X story", "let's flesh out the {X} user story".

**Don't fire** for new stories — that's `/pm-user-story-add`.

## Inputs

- The story title or path-name to refine. If user doesn't name one, list current stories and ask.

## Rough flow (refine after format extension lands)

### 1. Read existing entry

Load the story from `docs/user-stories.md`. Note current paths.

### 2. Identify refinement type

- Add a new path — most common.
- Sharpen an existing path's arrow chain.
- Attach maturity / LOE / plausibility tags (when format extension lands).
- Add child-stories bullets for cross-link.
- **Pin / unpin** — add or remove `**Pinned:** YYYY-MM-DD` line directly under the title. Pin orthogonal to maturity (both can coexist). Pin surfaces in `/pm-in-flight` Pinned section.

### 3. Workshop in chat

Per `/pm-user-story-add` voice rules: general-user voice, factual narrative, fixed format. Show draft of the new/edited path, get sign-off, write.

### 4. Write

Edit the story in place. Maintain horizontal-rule separators between paths.

### 5. Announce

Output: "Refined `{story title}` — {what changed}."

## What NOT to do

- Don't change the story's title or core narrative paragraph during a refinement — that's a rewrite, not a refinement.
- Don't add maturity / LOE tags before the format extension lands. Note as TODO instead.
- Don't add paths that duplicate an existing path's Path Goal — propose merging instead.
