---
name: pm-sprint-plan-add
description: Use to capture a forward-plan note for an upcoming sprint — appends to `docs/sessions/M{X}-S{Y}-prep.md` (lazy-creates if missing). `/pm-in-flight` derives Forward-plan watch from prep-doc `## Forward-plan notes` sections at read time — no separate index to update. Trigger on "forward-plan note for {sprint}", "this lands in M{X}-S{N}", "add to S{N} prep", "/pm-sprint-plan-add", or when Claude detects a "this is for later" surface mid-conversation. Decide the target sprint, write, announce. The user redirects if wrong placement; do NOT ask "where should this go?"
---

# /pm-sprint-plan-add

Append a note to a future sprint's prep doc. Pre-sprint accumulator.

## When to fire

- User says: "forward-plan note for S{N}", "this lands in M{X}-S{N}", "add to S{N} prep", "save this for the next sprint".
- User invokes `/pm-sprint-plan-add`.
- **Proactive:** Claude surfaces a note about a future sprint mid-conversation (e.g. "this needs to happen when behavior-management UI lands"). Triage which sprint, write, announce. Redirect if wrong.

**Don't fire** for current sprint scope — that's CLAUDE.md Current Status or active conversation doc. **Don't fire** after `/pm-sprint-start` runs for the target sprint — prep is read-only post-start.

## Inputs

- The note (1-3 sentences from user or detected mid-conversation).
- Target sprint identifier (`M{X}-S{Y}`). If ambiguous, infer from `docs/milestone-plan.md` and announce the inference.

## Flow

### 1. Resolve target sprint

If user named the sprint, use it. Else infer:
- Note is about a feature listed in milestone-plan → use that feature's sprint.
- Note is about general infra not in any sprint → propose the next open sprint.
- Genuinely unclear → ask once, accept user's call.

### 2. Open or create the prep doc

Path: `docs/sessions/M{X}-S{Y}-prep.md`.

If missing, create with this stub:

```markdown
# M{X}-S{Y} — {Sprint name from milestone-plan} — prep

_Pre-sprint accumulation. Read-locked when `/pm-sprint-start` runs._

> **Writers:** `/pm-sprint-plan-add` (append forward-plan notes; lazy-creates this file) · `/pm-sprint-start` (reads + locks scope; no further writes after lock) · `/pm-sprint-wrap` (resolves notes addressed to the just-finished sprint). Direct edits OK pre-lock; mid-sprint additions go to the active conversation doc, not back here.

## Forward-plan notes

## Open decisions

## Code plan

```

### 3. Append note

Under `## Forward-plan notes`. Format:

```markdown
- [YYYY-MM-DD] {note, 1-3 sentences}. Source: {conversation slug or "ad-hoc"}.
```

Date = today. Source = active conversation slug if one open, else `ad-hoc`.

### 4. Announce

Output: "Forward-plan note added to `M{X}-S{Y}-prep.md`. Note: {one-line summary}."

(No separate in-flight write. `/pm-in-flight` derives Forward-plan watch from prep-doc `## Forward-plan notes` sections at read time, scoped to sprints not yet started.)

## What NOT to do

- Don't ask "where should this go?" — pick the sprint, announce, accept redirection.
- Don't append to a sprint after `/pm-sprint-start` has run for it. If user wants to amend, route to active conversation doc or CLAUDE.md Current Status.
- Don't duplicate notes already in the prep doc — scan first.
- Don't write to `in-flight.md` — there is no in-flight file. `/pm-in-flight` derives state on demand.
