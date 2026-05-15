---
name: pm-conversation-start
description: Open per-thread session doc. Triggers: "/pm-conversation-start {slug}". Supports `--from` for side-quest spin-offs.
---

# /pm-conversation-start

Open a per-thread session doc. Anchors a non-trivial conversation arc so it can be resumed later.

## When to fire

- User invokes `/pm-conversation-start {slug}` or `/pm-conversation-start {slug} --from {parent-slug}`.
- User says: "open a session doc for this", "start a conversation doc for X".
- **Reactive (retro-open):** mid-session, you notice **any** of these has happened on the current topic and no conversation doc is active:
  - You're about to make the 2nd doc edit on the same topic.
  - You've invoked >1 skill on the same topic.
  - The thread already spans >1 chat session (resume case → use `/pm-conversation-resume` first; only fire here if no prior handoff exists).
  → Retro-open. State block summarizes the pre-existing work.

**Don't fire** for trivial work (single bug fix, one-Q answer). **Don't fire** if a conversation doc with that slug already exists — use `/pm-conversation-resume` instead. **Don't fire** if a *related* handoff exists for a different slug that this thread is continuing — use `/pm-conversation-resume {existing-slug}` (or `--from` to spin off as side-quest).

## Inputs

- **Slug** — kebab-case topic. Examples: `workflow-refactor`, `goal-modeling`, `mass-review`. No milestone prefixes.
- **Parent slug** (optional) — for side-quest spin-offs.

## Flow

### 1. Validate slug

- Kebab-case, no spaces, no milestone prefixes (e.g. not `m1-s7-goals`).
- Check no existing `docs/sessions/conversation-{slug}/running.md` (folder form) or `docs/sessions/conversation-{slug}.md` (legacy flat form). If exists, abort with "use `/pm-conversation-resume {slug}` — or pick a different slug."
- If ambiguous, propose 2-3 slugs and ask user to pick.

### 2. Scaffold the doc

Create directory `docs/sessions/conversation-{slug}/` if it does not exist.

Write `docs/sessions/conversation-{slug}/running.md`:

```markdown
# Conversation: {slug}

Started: {today YYYY-MM-DD}
{Parent: ../conversation-{parent-slug}/running.md  — only if --from given}

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

{Initial state block — what we're working on. For **fresh-start** opens: 2-4 sentences setting the topic. For **retro-opens** (firing reactively after pre-existing work): summarize what's already been done in the session — list of doc edits / commits / skills already invoked, current direction, where we are right now. The State block has to catch up so a future resumer can re-enter without scrolling chat history.}

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
```

## Section semantics — Drafts vs Working artifact

The two pre-locked-content sections serve different stages:

- **`## Drafts`** — exploration / matrix / option-comparison. Freeform shape. Used while shape is still uncertain. May contain rejected options, debate residue, before-and-after sketches. Typical examples: option-A/B/C tables, "what if X" sketches, story-by-story matrices during catalog walks.

- **`## Working artifact`** — locked content in **target canonical-doc shape**. Verbatim the block(s) that will land in `docs/data-model.md` / `CONTEXT.md` / `docs/ui-map.md` / new ADR body / etc. when the convo wraps. Discipline shift from Drafts: once a lock matures past matrix/exploration, the locked content is rewritten into the exact shape of its canonical home so wrap = block-move, not re-derive.

This couples to Pillar 1 (ADR `affected_files` manifest) — each `affected_files` entry typically corresponds to one block in `## Working artifact`. Easy to spot drift between manifest and artifact: if `affected_files` lists 5 targets but `## Working artifact` has 2 blocks, 3 are not yet shaped.

### 3. Side-quest linkage (if `--from`)

If parent slug given:
- Append a line to parent's running doc under `## State`: `Children: ... · {slug} (started YYYY-MM-DD)`. Create the `Children:` line if missing.
- Try to append to `docs/sessions/conversation-{parent-slug}/running.md` (folder form). If that file does not exist, fall back to `docs/sessions/conversation-{parent-slug}.md` (legacy flat form).
- Include `Parent:` line in new doc header (per scaffold above).

### 4. Announce

Output: "Conversation doc opened: `docs/sessions/conversation-{slug}/running.md`. Initial State block seeded."

(No separate in-flight write. The conversation file's existence is itself the canonical signal — `/pm-in-flight` derives the Active conversations section from `conversation-*/running.md` files at read time.)

## What NOT to do

- Don't open multiple conversation docs for one thread — pick one slug, stick with it.
- Don't include milestone prefix in slug — sprint prep is the only file family using `M{X}-S{Y}`.
- Don't write speculative `## Parked` or `## Drafts` content at scaffold time — those accumulate as the thread runs.
- Don't ask permission to open when the thread crosses the threshold; announce the open.
- Don't write to `in-flight.md` — there is no in-flight file. `/pm-in-flight` derives state on demand.
