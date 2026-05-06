---
name: pm-dogfood-triage
description: Use to synthesize accumulated `docs/dogfooding-log.md` entries and route them — to user-stories (most common — dogfood IS real-life user stories), brainstorm-queue, backlog, sprint forward-plan, decision, or drop. Trigger on "/pm-dogfood-triage", "process the dogfood log", "let's triage friction notes". **Barebones scaffold — internals refine after first triage chat happens.**
---

# /pm-dogfood-triage

Walk accumulated dogfood-log entries, group by theme, route each to the right home.

> **Status: barebones.** This skill is a stub. Internals refine after the first real triage chat. For now, follow the rough flow below; expand when patterns emerge.

## When to fire

- User invokes `/pm-dogfood-triage`.
- User says: "process the dogfood log", "triage friction notes", "what's accumulated in dogfooding".
- Heuristic: log has >5 untriaged entries.

**Don't fire** mid-capture (single notes append directly via `/pm-dogfood-add`).

## Rough flow (refine after first use)

### 1. Read the log

Load `docs/dogfooding-log.md`. Pull all untriaged entries (no `→ triaged: ...` suffix).

### 2. Group by tag / theme

Cluster entries by tag (`surface:dashboard`, `flow:tap-to-log`, etc.) or by emergent theme. Surface frequency: 3+ notes on same surface = signal worth escalating.

### 3. Route each cluster

Dogfooding is *real-life user stories* — most clusters route to user-stories. Check user-stories.md first.

For each cluster, propose a home:
- **Maps to existing user story** → `/pm-user-story-explore` (refine an existing entry — add path, sharpen arrow, attach maturity tag).
- **Reveals a missing user story** → `/pm-user-story-add` (draft new scenario).
- **Single note, isolated, no story shape** → drop or leave for accumulation (re-tag and continue logging).
- **3+ notes, same surface, no obvious shape** → `/pm-brainstorm-add` (idea or brainstorm).
- **Clear actionable deliverable** → `/pm-backlog-add` (pick section: Needs-triage / Build-when / Edge case / Tunable).
- **NS tension / fork-in-road** → `/pm-decision-explore`.
- **Sprint-targeted detail** → `/pm-sprint-plan-add`.
- **Bug** → out-of-scope here; flag and route to a fix in next sprint.

A single cluster can produce multiple downstream artifacts (e.g. one user-story refinement + one Build-when backlog entry + one decision). Multi-route is fine.

### 4. Mark triaged

For each routed entry, append a triaged-suffix to its log line:

```markdown
- [YYYY-MM-DD] [surface:X] note. → triaged YYYY-MM-DD: {destination}
```

Don't delete entries — log is append-only.

### 5. Announce

Output: "Triaged {N} entries: {cluster summary}. Routed to {destinations}."

## What NOT to do

- Don't delete log entries — append-only. Triaged entries stay with a suffix.
- Don't route every single-note observation. Wait for clusters / patterns.
- Don't skip the cluster step — single-note routing leads to thrash.
- Don't mix triage with capture. If user surfaces new friction during a triage chat, log it via `/pm-dogfood-add` first, then continue triage.
