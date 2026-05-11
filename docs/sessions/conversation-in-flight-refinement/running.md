# Conversation: in-flight-refinement

Started: 2026-05-06

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Refining `/pm-in-flight` skill output. Triggered by 2026-05-06 12:22 run that user flagged as "definitely broken." Goal: walk expectations vs actual, identify what's wrong (skill spec / canonical sources / rendering / scoping), then fix.

Reference run output (this session):
- Active conversations: 0 (workflow-refactor permanent-wrapped same day)
- Pending decisions: 5 (0007–0011, all status:open)
- Active brainstorms: 0
- Forward-plan watch: 2 (M1-S7 NS-9 candidate, M1-S10 Today/Anytime/Someday)
- Open story queues: 1 (M1-user-stories-backlog.md, queue empty + parked content)

Skill spec lives at `.claude/skills/pm-in-flight/SKILL.md`. Canonical sources per spec: `conversation-*.md` (no permanent handoff), `decisions/*.md` status:open, `brainstorm-queue.md` Status: exploring, `M*-S*-prep.md` Forward-plan notes (sprints not yet started), `*-user-stories-backlog.md` files.

Next: user walks through what was expected vs what rendered.

---

## Parked

_(none)_

---

## Pin feature — cross-skill coverage plan

**Schema:** body line `**Pinned:** YYYY-MM-DD` (truthy date doubles as flag + staleness signal). Per-entry, not frontmatter — these docs are multi-entry single-file (frontmatter is for whole-file metadata like `decisions/*.md`). Lives in entries of 3 docs: `brainstorm-queue.md`, `backlog.md` Needs-triage, `user-stories.md`.

**Skill touch list:**

| Skill | Touch | Change |
|---|---|---|
| `pm-brainstorm-add` | Yes | Accept optional `pin` arg at create time; default unpinned. Add `pinned:` line to frontmatter when pinned. |
| `pm-brainstorm-explore` | Yes | Allow pin/unpin during walk. Auto-unpin on status transition to terminal (`promoted-*`, `dropped`). |
| `pm-backlog-add` | Yes | Accept optional pin at create; only meaningful for Needs-triage entries (other 3 sections excluded). |
| `pm-backlog-explore` | Yes | Allow pin/unpin during refine. Auto-unpin when entry promoted out of Needs-triage (to Build-when / Edge case / Tunable). |
| `pm-user-story-add` | Yes | Accept optional pin at create. |
| `pm-user-story-explore` | Yes | Allow pin/unpin. Pin orthogonal to maturity tag (both can coexist). |
| `pm-in-flight` | Yes | Render aggregated `Pinned (N)` section across all 3 docs. (See Drafts above.) |
| `pm-sprint-start` | Yes | Step 3 (load context) — surface pinned items relevant to upcoming sprint. |
| `pm-sprint-wrap` | Light | Step 3 sweep — note stale-pin awareness as future TODO; don't build sweep logic yet. |
| `pm-help` | Light | Add pin syntax to verb glossary. |
| `pm` (router) | Light | If user says "pin this," route to appropriate skill. |
| `pm-conversation-*` | No | Different doc family. |
| `pm-decision-explore` | No | Decisions use `status:` field, not pin. |
| `pm-dogfood-*` | No | Dogfooding log is append-only, no pin needed. |
| `pm-hold-this` | No | Held buffer, ephemeral. |
| `pm-sprint-plan-add` | No | Forward-plan notes, different surface. |

**Cross-cutting docs to update:**
- `docs/workflow.md` "Rules of engagement" — document pin pattern once (schema, semantics-per-doc, lifecycle, in-flight surface).
- Header `**Writers:**` blocks of the 3 affected docs — note pin field is direct-edit OK or via skill.

**Greenfield:** 0 entries pinned today. No migration needed.

---

## In-flight skill spec edits — final batch

(Below `## Drafts` already lists these — applying summary here for sprint-start re-entry.)

1. Open story queues → Stories in draft (filter `maturity: Draft` in `user-stories.md`)
2. Pending decisions → add count footer (`N deferred · N accepted · N deprecated`)
3. Active conversations → surface temp-wrapped as `(paused, resumable)`
4. Active brainstorms → untouched count by type (`N idea + N brainstorm queued`)
5. Add Backlog needs-triage section (count only)
6. Add Pinned section (aggregated across 3 docs, post pin-feature)

---

## Drafts

### Skill spec edit — Open story queues section

Target: `.claude/skills/pm-in-flight/SKILL.md` "Canonical sources" table + render template.

Change source: was `docs/sessions/*-user-stories-backlog.md` → now `docs/user-stories.md`.

Filter: stories with maturity tag = `Draft`. (Maturity-tag format extension not yet landed — bake filter into spec now; section renders `_(none)_` until tagging exists, populates automatically once stories get tagged.)

Rename section heading: "Open story queues" → "Stories in draft".

Rendered example (post-tagging):

```
Stories in draft (3):
- {Story title} — {one-line hook}. user-stories.md
- ...
```

Today (pre-tagging): `_(none)_`.

### Skill spec edit — Pending decisions section

Add count summary footer: `_N deferred · N accepted · N deprecated_` for context (pulled from frontmatter `status:` field across all `decisions/*.md`).

### Skill spec edit — Active conversations section

Surface temp-wrapped handoffs as resumable. Source: `conversation-{slug}.md` exists AND `conversation-{slug}-handoff.md` either absent OR present with `Wrapped: ... (temp)` header. Permanent-wrap excluded as today.

Render two sub-states:
- **Active** — running doc, no handoff (live thread).
- **Paused (resumable)** — running doc + temp handoff. Annotate with wrap date.

```
Active conversations (2):
- in-flight-refinement — {1-line summary}. (active) conversation-in-flight-refinement/running.md
- user-stories — {1-line summary}. (paused 2026-05-06, resumable) conversation-user-stories/running.md
```

### Skill spec edit — Add Needs-triage backlog count

New canonical source: `docs/backlog.md` `## Needs triage` section. Count entries only, no listing.

Where to render: append as count line under existing section, or new dedicated one-line slot. Lean: own section "Backlog needs-triage" with count only.

```
Backlog needs-triage: 0 pending. backlog.md
```

When 0 → render `_(none)_` or omit per existing convention.

Build-when / Edge cases / Tunables — explicitly skipped (dormant by design).

### Skill spec edit — Active brainstorms section

Target: `.claude/skills/pm-in-flight/SKILL.md` "Canonical sources" table + render template.

Change: keep `exploring` listing as-is. Add untouched count summary line below the listing (e.g. `_10 untouched queued — see brainstorm-queue.md_`).

Rendered example:

```
Active brainstorms (2):
- Concept A — one-liner. brainstorm-queue.md
- Concept B — one-liner. brainstorm-queue.md
_10 untouched queued — see brainstorm-queue.md_
```

When 0 exploring + N untouched: render `_(none active) — N untouched queued in brainstorm-queue.md_` under the heading.

---

## Held

_(none)_
