---
name: pm-in-flight
description: Read-only active-state index. Trigger on "/pm-in-flight", "what's in flight", "what's active", "where were we across the project". Scans canonical sources (conversation files, decisions/, brainstorm-queue, prep docs, story-backlog files), prints a 5-section index. Does NOT write any file. Run on demand whenever a fresh look is needed; output is fresher than any maintained mirror because it's derived live.
---

# /pm-in-flight

Print active-state across the project. Read-only — derived from canonical sources, no file written.

## When to fire

- User invokes `/pm-in-flight`.
- User says: "what's in flight", "what's active", "where are we across the project", "what threads are open".
- Session-start triage when "where were we?" needs a project-wide view (Critical Rule 11).

**Don't fire** for code-level state ("what's in this branch") — that's `git status` / `git log`. **Don't fire** to *track* state — this is a read; tracking lives in canonical docs.

## Canonical sources (where each section comes from)

| Section | Source |
|---|---|
| Active conversations | `docs/sessions/conversation-*.md` (running docs without a `*-handoff.md` permanent-wrap) — pull `Started:` + first 1-2 lines of `## State` |
| Pending decisions | `docs/decisions/*.md` with `status: open` in frontmatter |
| Active brainstorms | `docs/brainstorm-queue.md` entries with `Status: exploring` |
| Forward-plan watch | `docs/sessions/M{X}-S{Y}-prep.md` `## Forward-plan notes` (only for sprints not yet started — `/pm-sprint-start` lock = excluded) |
| Open story queues | `docs/sessions/*-user-stories-backlog.md` files (any with non-empty queue body) |

## Flow

### 1. Scan

For each section, run the relevant glob/grep against canonical sources. Skip sections with no matches.

### 2. Render

Output as one block, 5 sections, terse:

```
## In flight (as of YYYY-MM-DD HH:MM)

Active conversations ({N}):
- {slug} — {1-line summary from State}. {path}
- ...

Pending decisions ({N}):
- {NNNN-slug} — {title}. {path}
- ...

Active brainstorms ({N}):
- {Concept name} — {one-liner}. brainstorm-queue.md
- ...

Forward-plan watch ({N}):
- M{X}-S{Y}: {note, ≤80 chars}. ({date})
- ...

Open story queues ({N}):
- {filename} — {N entries pending}. {path}
- ...
```

If a section has 0 matches, render `_(none)_` under the heading.

### 3. Don't write

`/pm-in-flight` produces no file output. The index is the chat response. If user wants a snapshot for a handoff doc, they copy/paste — or it gets captured implicitly when `/pm-conversation-wrap` writes its handoff.

## What NOT to do

- Don't write to any doc.
- Don't recommend actions or route entries — read-only. Routing is `/pm`'s job.
- Don't dedupe across sections — same item legitimately appears in multiple sections (e.g. an `exploring` brainstorm tied to a forward-plan note).
- Don't filter for "stale-by-age" — show everything that matches the source criteria. Triage age in `/pm-sprint-wrap` Step 3.6 sweep, not here.
- Don't fire on every "where were we?" — sometimes the answer is a single canonical file (a specific conversation handoff) and `/pm-in-flight` is overkill.
