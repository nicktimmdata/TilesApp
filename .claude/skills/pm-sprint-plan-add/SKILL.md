---
name: pm-sprint-plan-add
description: Use to capture a forward-plan note for an upcoming sprint — appends to `docs/sessions/M{X}-S{Y}-prep.md` (lazy-creates if missing) and mirrors a one-liner to `docs/in-flight.md` Forward-plan watch. Trigger on "forward-plan note for {sprint}", "this lands in M{X}-S{N}", "add to S{N} prep", "/pm-sprint-plan-add", or when Claude detects a "this is for later" surface mid-conversation. Decide the target sprint, write, announce. The user redirects if wrong placement; do NOT ask "where should this go?"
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

### 4. Mirror to in-flight.md

Append a one-liner under `## Forward-plan watch` in `docs/in-flight.md`:

```markdown
- [YYYY-MM-DD] M{X}-S{Y}: {note, ≤80 chars}
```

If the section is empty (`_(none)_`), replace the placeholder with the new entry.

### 5. Announce

Output: "Forward-plan note added to `M{X}-S{Y}-prep.md` + mirrored to in-flight.md. Note: {one-line summary}."

## What NOT to do

- Don't ask "where should this go?" — pick the sprint, announce, accept redirection.
- Don't append to a sprint after `/pm-sprint-start` has run for it. If user wants to amend, route to active conversation doc or CLAUDE.md Current Status.
- Don't duplicate notes already in the prep doc — scan first.
- Don't skip the in-flight mirror; the watch section is what makes the note discoverable at sprint start.
