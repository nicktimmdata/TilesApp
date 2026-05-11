---
name: pm-in-flight
description: Active-state index. Triggers: "/pm-in-flight", "what's in flight", "where were we across the project".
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
| Active conversations | `docs/sessions/conversation-*/running.md` (folder form) OR `docs/sessions/conversation-*.md` (legacy flat form). Sub-state: **active** if no companion handoff; **paused** if companion `handoff.md` (folder) / `-handoff.md` (flat) exists with `Wrapped: ... (temp)` header. **Excluded** if companion handoff has `Wrapped: ... (permanent)`. Glob union: combine results of `glob("docs/sessions/conversation-*/running.md")` + `glob("docs/sessions/conversation-*.md")`, deduplicating by slug — folder-form wins when both exist. Pull `Started:` + first 1-2 lines of `## State`. |
| Pending decisions | `docs/decisions/*.md` with `status: open` in frontmatter **and no `**Pinned:**` body line** (pinned decisions surface in Pinned section only — avoids duplication). Footer: counts of `deferred` / `accepted` / `deprecated` for context, plus pinned-count rollover. |
| Active brainstorms | `docs/brainstorm-queue.md` entries with `Status: exploring`. Summary line: untouched count by type (`N idea + N brainstorm queued`). |
| Stories in draft | `docs/user-stories.md` entries with frontmatter `maturity: Draft`. (Maturity tag format extension queued — section renders `_(none)_` until tagging lands.) |
| Forward-plan watch | `docs/sessions/M{X}-S{Y}-prep.md` `## Forward-plan notes` (only for sprints not yet started — `/pm-sprint-start` lock = excluded). |
| Backlog needs-triage | `docs/backlog.md` `## Needs triage` section. Count only, no listing. Build-when / Edge cases / Tunables explicitly skipped (dormant by design). |
| Pinned | Aggregated across `docs/brainstorm-queue.md`, `docs/backlog.md` Needs-triage, `docs/user-stories.md`, `docs/decisions/*.md` (status:open only) — entries with body line `**Pinned:** YYYY-MM-DD`. List name + source-doc tag + pin date. |

## Flow

### 1. Scan

For each section, run the relevant glob/grep against canonical sources. Skip sections with no matches per render rules below.

### 2. Render

Output as one block, 7 sections, terse:

```
## In flight (as of YYYY-MM-DD HH:MM)

Active conversations ({N}):
- {slug} — {1-line summary from State}. (active) {path}
- {slug} — {1-line summary from State}. (paused YYYY-MM-DD, resumable) {path}
- ...

Pending decisions ({N}):
- {NNNN-slug} — {title}. {path}
- ...
_{P} pinned (see Pinned section) · {X} deferred · {Y} accepted · {Z} deprecated_

Active brainstorms ({N}):
- {Concept name} — {one-liner}. brainstorm-queue.md
- ...
_{X} idea + {Y} brainstorm queued (untouched) — see brainstorm-queue.md_

Stories in draft ({N}):
- {Story title} — {one-line hook}. user-stories.md
- ...

Forward-plan watch ({N}):
- M{X}-S{Y}: {note, ≤80 chars}. ({date})
- ...

Backlog needs-triage: {N} pending. backlog.md

Pinned ({N}):
- {entry name} — {source-doc}. (pinned YYYY-MM-DD) {path}
- ...
```

**Empty-section rules:**
- Active conversations / Pending decisions / Forward-plan watch / Pinned — render `_(none)_` under heading when 0.
- Active brainstorms — render `_(none active) — N idea + N brainstorm queued in brainstorm-queue.md_` when 0 exploring; full summary line always shown.
- Stories in draft — render `_(none)_` when 0 (today's pre-tagging state).
- Backlog needs-triage — single-line render even at 0 (`Backlog needs-triage: 0 pending. backlog.md`).

### 3. Don't write

`/pm-in-flight` produces no file output. The index is the chat response. If user wants a snapshot for a handoff doc, they copy/paste — or it gets captured implicitly when `/pm-conversation-wrap` writes its handoff.

## What NOT to do

- Don't write to any doc.
- Don't recommend actions or route entries — read-only. Routing is `/pm`'s job.
- Don't dedupe across sections by default — same item legitimately appears in multiple sections (e.g. an `exploring` brainstorm that's also pinned, or a `Draft` story that's also pinned). **Exception: Pending decisions excludes pinned decisions** — they appear only in Pinned section to avoid duplication. Backlog Needs-triage already avoids dup by being count-only (no individual listing).
- Don't surface sub-docs inside conversation folders (e.g., `docs/sessions/conversation-{slug}/walk-windowA.md`) as separate active conversations. The folder's `running.md` is the conversation entry; sub-docs are subordinate.
- Don't filter for "stale-by-age" — show everything that matches the source criteria. Triage age in `/pm-sprint-wrap` Step 3 sweep, not here.
- Don't fire on every "where were we?" — sometimes the answer is a single canonical file (a specific conversation handoff) and `/pm-in-flight` is overkill.
- Don't surface backlog Build-when / Edge cases / Tunables — dormant by design until trigger fires.
- Don't read `*-user-stories-backlog.md` files — superseded by `user-stories.md` `maturity:` field.
