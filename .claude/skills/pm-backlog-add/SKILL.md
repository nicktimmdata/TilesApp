---
name: pm-backlog-add
description: Use to capture a vetted-but-unrefined work item into the backlog Needs-triage section. Trigger on "queue for backlog", "add to backlog", "back-log this", "/pm-backlog-add", or when a concrete item surfaces that's past the brainstorm stage but not yet ready for full Build-when refinement. Writes a minimal entry to `docs/backlog.md` Needs-triage section. /pm-backlog-explore later refines into Build-when / Open design decision / etc.
---

# /pm-backlog-add

Append one vetted-but-unrefined item to `docs/backlog.md` Needs-triage section.

## When to fire

- User says: "queue for backlog", "add to backlog", "back-log this", "save as a backlog item".
- User invokes `/pm-backlog-add`.
- Mid-conversation: a concrete item surfaces that's past the brainstorm stage (clear shape) but not yet ready for full Build-when refinement (no trigger, no NS analysis).

**Don't fire** for loose concepts — those are `/pm-brainstorm-add`. **Don't fire** for refined items with clear trigger + NS analysis — those go directly into Build-when via manual edit or `/pm-backlog-explore`.

## Inputs

- The item (concept user wants captured).
- Source context (current conversation, dogfood note, decision spillover, etc.).

## Flow

### 1. Restate

Restate the item in your own words. Confirm framing.

### 2. Check overlap

Scan existing backlog sections for overlap. If strong overlap, propose extending an existing entry instead.

### 3. Draft entry

Format (minimal — Needs-triage entries are starter-shape, refined later):

```markdown
### {Item name}

**Surfaced:** {YYYY-MM-DD} from {conversation slug / dogfood / source}.

{1-3 sentences: what it is, why it's worth keeping. No deep NS analysis or trigger yet — that's `/pm-backlog-explore`.}

{Optional: pointers to adjacent existing work (1-3 specific paths).}

---
```

### 4. Show draft, get sign-off

Show the entry. User confirms or revises.

### 5. Write

Insert at the **top** of the `## Needs triage` section (most-recent-first). If section missing, abort with "run Step 6 of workflow refactor first to add Needs-triage section to backlog.md."

### 6. Announce

Output: "Backlog item added to Needs-triage: `{item name}`. Refine later via `/pm-backlog-explore`."

## What NOT to do

- Don't write a full Build-when entry — Needs-triage is starter shape. Trigger / NS / cascading deps come during refinement.
- Don't ask for trigger or NS analysis at capture time — wastes user time when item may not need full refinement yet.
- Don't insert into Build-when, Open design decisions, Edge cases, or Tunables. Needs-triage only.
- Don't fire if the item is genuinely loose — route to `/pm-brainstorm-add` instead.
- Don't skip overlap check — duplicate entries are silent corpus rot.
