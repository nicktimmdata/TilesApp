# Dogfooding Log

Append-only friction capture from real use of the app.

**Writers:** `/pm-dogfood-add` (capture) · `/pm-dogfood-triage` (synthesis + route).

**Capture rule:** experiential friction only — what actually annoyed in real use. Not hypothetical. Not bug reports with stack traces. Not architecture critique. Capture-then-route — synthesis happens later.

**Format:** one line per entry, append at bottom.

```markdown
- [YYYY-MM-DD] [{tag}] {note}.
```

Tags: `surface:{screen}` · `flow:{action}` · `widget:{name}` · `general`.

**Triage:** when log accumulates (heuristic: >5 untriaged entries), run `/pm-dogfood-triage`. Triaged entries are marked with `→ triaged YYYY-MM-DD: {destination}` suffix; not deleted (append-only).

---

## Log

- [2026-07-26] [surface:create] Checklist "+ Add item" adds an empty row but doesn't focus it — keyboard stays on the last-touched field, so typing lands in the wrong place. Costs an extra tap per checklist item.
- [2026-07-26] [surface:settings] Tags "New value" modal doesn't focus the name field on open, and the modal doesn't lift for the keyboard — Cancel/Save clear the IME by a hair on this screen size, with no margin for a taller keyboard.
