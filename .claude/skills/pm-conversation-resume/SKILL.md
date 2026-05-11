---
name: pm-conversation-resume
description: Reopen prior conversation in fresh chat. Triggers: "/pm-conversation-resume {slug}".
---

# /pm-conversation-resume

Reopen a previously-started conversation. Restores enough context to continue without re-deriving.

## When to fire

- User invokes `/pm-conversation-resume {slug}`.
- User says: "resume the X conversation", "pick up where we left off on {slug}", "I want to continue {topic}".
- Suggested startup prompt for new chat names a conversation slug to resume.
- **Reactive at session start:** user mentions a topic that matches an existing handoff (`docs/sessions/conversation-*/handoff.md` or `docs/sessions/conversation-*-handoff.md`), even if they didn't say "resume." Look for slug-name overlap with the topic phrasing; propose resume before opening a new doc.

**Don't fire** if no running doc exists (neither folder nor flat form) — propose `/pm-conversation-start {slug}` instead.

**Prefer resume over fresh start** when a related handoff exists. If the new work is a clear continuation of a wrapped thread (same topic, expanded scope), resume the existing slug rather than opening a parallel one. If the new work is a side-quest of the prior thread, use `/pm-conversation-start {new-slug} --from {parent-slug}` to spin off cleanly.

## Inputs

- **Slug** of the conversation to resume.

## Flow

### 1. Locate docs

**Running doc lookup** (in priority order):
1. Folder form: `docs/sessions/conversation-{slug}/running.md` (if exists) → resume there.
2. Flat form: `docs/sessions/conversation-{slug}.md` (if exists) → resume there.
3. Not found → abort: "No conversation found for slug `{slug}`. Run `/pm-conversation-start {slug}` to open."

**Handoff doc lookup** (in priority order):
1. Folder form: `docs/sessions/conversation-{slug}/handoff.md` (if exists, read for re-entry context).
2. Flat form: `docs/sessions/conversation-{slug}-handoff.md` (if exists, read for re-entry context).
3. Not found → no handoff context available.

- Children: any `docs/sessions/conversation-{slug}-{YYYYMMDD_HHMMSS}.md` (if slug split across chats).

### 2. Read in priority order

1. Handoff doc (if present) — terse re-entry summary, most current.
2. Running doc `## State` — what was happening at last write.
3. Running doc `## Parked` — gating items that may now be unblockable.
4. Running doc `## Drafts` — recent in-flight proposed edits.
5. Running doc `## Held` — **stale-buffer check.** Should be empty (auto-clears on each non-hold turn). If non-empty, the prior chat dropped mid-buffer; surface the held fragments so they don't get lost.
6. Latest child doc (if any) — most-recent split.

### 3. Stamp resumed-on line

Append (or update) a `Last resumed: YYYY-MM-DD` line directly under the conversation header. If line exists, replace its date.

### 4. Surface to user

Output a terse re-entry block:

```
Resumed: {slug}  [{form: folder | flat}]
Started: {date}  ·  Last resumed: {today}
{Parent → child arrow if applicable}

State:
{1-3 lines from ## State}

Parked ({N}):
{terse list of Parked item titles, max 5}

Drafts ({N} most recent):
{paths and one-line summaries, max 3}

Held buffer ({N}, only if non-empty — stale fragments from prior chat-drop):
{terse list, max 5}

Next step (proposed): {pulled from State or last entry}.
```

Form indicator shows which version was found: `folder` (new form at `conversation-{slug}/running.md`) or `flat` (legacy form at `conversation-{slug}.md`). If Handoff doc was read, note its form too: "(handoff: folder | flat)".

If Held had stale fragments, ask user: "Held buffer has N fragment(s) from prior chat — process them now or clear?"

### 5. Don't auto-trigger downstream skills

Resume is read-only restoration. Don't auto-fire `/pm-conversation-wrap`, decision routes, etc. — wait for user to direct next move.

## What NOT to do

- Don't recreate the conversation doc — abort gracefully if missing.
- Don't dump the full `## State` / `## Parked` / `## Drafts` raw — synthesize a terse re-entry block.
- Don't modify Parked or Drafts sections during resume — that's per-thread skill territory.
- Don't fire if user just wants to read a doc (no resume intent) — read the file directly instead.
