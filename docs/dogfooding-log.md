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

_(empty — first capture pending)_
