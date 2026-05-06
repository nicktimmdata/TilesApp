---
name: pm-help
description: Print PM skill list + verb glossary + quick reference. Trigger on "/pm-help", "list pm skills", "what pm skills exist", "show me the workflow skills". Read-only one-shot output. Reads `docs/workflow.md` and renders a terse summary.
---

# /pm-help

Quick-reference card for the PM workflow.

## When to fire

- User invokes `/pm-help`.
- User says: "list the pm skills", "what skills are available", "show me the workflow", "remind me of the verbs".

**Don't fire** for substantive workflow questions ("where does X go?") — that's `/pm`.

## Flow

### 1. Read workflow.md

Pull from `docs/workflow.md`:
- Skill matrix
- Verb glossary
- "If you want to do X, run Y" table

### 2. Render

Output as a single terse block:

```
PM workflow skills

Verbs:
  -start    open a thread / sprint
  -wrap     close a thread / sprint
  -resume   reopen
  -add      append / capture entry
  -explore  deep think-through / refine
  -triage   route / process queue

Skills:
  /pm-sprint-start        Open a new sprint (locks prep doc).
  /pm-sprint-wrap         Close sprint, commit, drift-check, prep next chat.
  /pm-sprint-plan-add     Forward-plan note for upcoming sprint.

  /pm-conversation-start  Open a session doc for a non-trivial thread.
  /pm-conversation-resume Reopen a previous conversation.
  /pm-conversation-wrap   Close conversation (temp or permanent).

  /pm-brainstorm-add      Capture concept (idea or brainstorm).
  /pm-brainstorm-explore  Walk a brainstorm-queue entry.

  /pm-backlog-add         Queue item to backlog Needs-triage.
  /pm-backlog-explore     Refine Needs-triage → Build-when / decision.

  /pm-user-story-add      Draft a user-stories entry.
  /pm-user-story-explore  Refine paths/maturity on existing story.

  /pm-decision-explore    Lock an architectural decision (NS tension).

  /pm-dogfood-add         Append friction note to dogfooding-log.
  /pm-dogfood-triage      Synthesize log + route entries.

  /pm                     "Where does this go?" meta-router.
  /pm-in-flight           Print active-state index (read-only, derived).
  /pm-help                This card.
  /pm-hold-this           Buffer a fragment without responding yet.

Pin:    body line `**Pinned:** YYYY-MM-DD` in entries of brainstorm-queue.md
        / backlog.md Needs-triage / user-stories.md. Surfaces in /pm-in-flight
        Pinned section. See workflow.md "Pinning entries". Direct edit OK.

Index:  docs/workflow.md  ·  Active state:  /pm-in-flight  ·  Rules:  CLAUDE.md
```

### 3. Don't navigate further

One-shot reference. Don't fire other skills from `/pm-help`. User picks the next move themselves.

## What NOT to do

- Don't expand each skill into a paragraph — terse list only.
- Don't skip rendering when workflow.md is missing — fall back to a stub message: "Run from the project root — `docs/workflow.md` not found."
- Don't keep state — `/pm-help` is stateless and one-shot.
