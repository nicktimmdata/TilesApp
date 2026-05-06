---
name: pm-dogfood-add
description: Use to append a one-line friction note to `docs/dogfooding-log.md`. Trigger on "log friction", "dogfood note", "this is friction", "/pm-dogfood-add", or when the user reports an in-app friction surfaced from real use. Appends with date + tag; no triage at capture time. `/pm-dogfood-triage` synthesizes the log later.
---

# /pm-dogfood-add

Append one friction note to the dogfooding log. Capture-only — triage happens later.

## When to fire

- User says: "log this as friction", "dogfood note: X", "this annoys me when I use the app", "I keep hitting this in the app".
- User invokes `/pm-dogfood-add`.
- User reports concrete in-app friction from actual usage (not hypothetical).

**Don't fire** for design/architecture friction (that's brainstorm or backlog). **Don't fire** for reproducible bugs with stack traces — those go straight to a fix or backlog. Dogfood notes are *experiential* friction.

## Inputs

- The friction note (1-3 sentences from user).
- Context, if user gave any (which surface, what they were doing).

## Flow

### 1. Capture

Restate the note in user's words — minimal paraphrase. If unclear, ask once.

### 2. Tag

Pick one terse tag from common shapes:
- `surface:{screen}` — e.g. `surface:dashboard`, `surface:item-detail`, `surface:create`
- `flow:{action}` — e.g. `flow:tap-to-log`, `flow:nfc-scan`, `flow:archive`
- `widget:{name}` — for widget-specific friction
- `general` — if no clear surface

User may override the tag — ask only if ambiguous.

### 3. Append

Format (one line per entry, append to `## Log` section):

```markdown
- [YYYY-MM-DD] [{tag}] {note}.
```

If `docs/dogfooding-log.md` missing, abort with "run Step 7 of workflow refactor to seed the log first."

### 4. Announce

Output: "Friction logged: `[{tag}] {note}`. Triage via `/pm-dogfood-triage` when log accumulates."

## What NOT to do

- Don't triage at capture — no routing to brainstorm/backlog/forward-plan from here. That's `/pm-dogfood-triage`.
- Don't ask for reproduction steps — friction notes are experiential, not bug reports.
- Don't sort, dedupe, or compress the log — append-only.
- Don't workshop the note in chat — capture verbatim where possible. Friction loses signal when paraphrased.
- Don't fire for hypotheticals — only real-use friction belongs here.
