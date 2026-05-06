# Conversation handoff: hold-this-hook

Wrapped: 2026-05-06 (temp)
Running doc: `docs/sessions/conversation-hold-this-hook.md`

---

## What's done

- Diagnosed `/pm-hold-this` skill latency (~23s) as 4 sequential LLM round-trips.
- Built UserPromptSubmit hook (`.claude/hooks/hold-this.ps1`) that handles "hold this" prompts in ~200ms with zero LLM tokens.
- First cut routed to active `conversation-*.md` `## Held` via mtime — failed cross-conv contamination test (cleared deepdive's bullets unrelated to current thread).
- Pivoted to per-Claude-Code-session buffer at `.claude/holds/{session_id}.md`. Clean isolation, no contamination.
- Registered hook in `.claude/settings.local.json`, added `.claude/holds/` to `.gitignore`, updated `pm-hold-this/SKILL.md` to position skill as fallback.
- Smoke tests pass for both block path (append + ack `Held. N total.`, exit 2) and surface path (inject buffered bullets as additionalContext, instruct LLM to incorporate + `rm` buffer).

## What's next

- Real dogfood from a fresh prompt in a new chat (or this chat post-reload). Block path not yet exercised through actual UserPromptSubmit — only via piped JSON to the script.
- If real dogfood reveals issues, iterate. Otherwise mark thread complete on next visit (permanent wrap).
- Optional later: cleanup hook (Stop or cron) to prune `.claude/holds/*.md` files older than ~7 days. Skipped for now — files are tiny, gitignored, and noise is bounded.

## Files touched

- `.claude/hooks/hold-this.ps1` — new, the hook script (per-session buffer model).
- `.claude/settings.local.json` — added `hooks.UserPromptSubmit` entry pointing to the script.
- `.claude/skills/pm-hold-this/SKILL.md` — added "Fast path: UserPromptSubmit hook" section, marked skill as fallback.
- `.gitignore` — added `.claude/holds/`.
- `docs/sessions/conversation-hold-this-hook.md` — running doc (this thread).
- `docs/sessions/conversation-deepdive-item-types.md` — cleared then restored `## Held` after the cross-conv contamination misroute (no net change to that doc beyond exposing the design flaw).

## Files to read first (next agent)

1. `docs/sessions/conversation-hold-this-hook.md` — running doc, full design history.
2. `.claude/hooks/hold-this.ps1` — the actual hook (block + surface paths).
3. `.claude/skills/pm-hold-this/SKILL.md` — skill, now fallback-only.

## Key locked conventions / decisions

- Hold buffer = `.claude/holds/{session_id}.md`. Per Claude Code session, not per conversation doc.
- Block path: `^hold this[:\s\-,]*(.+)` → append + stderr ack + exit 2 (LLM never invoked).
- Surface path on non-hold prompts: inject buffered bullets via additionalContext, LLM clears via `rm`.
- Cross-chat persistence is out of scope. Manual copy if needed.
- `.claude/holds/` is gitignored (ephemeral).

## Out of scope (queued separate)

- Periodic prune of orphaned `.claude/holds/*.md` files. Trivial; defer until clutter is real.
- `/pm-hold-this` skill body still describes the original conv-doc-append flow. Acceptable while hook is the primary path. If the skill becomes the primary path again (e.g., hook deregistered), the skill would need rewiring to write to `.claude/holds/` too — currently it doesn't have access to session_id reliably. Open thread, no action needed unless someone disables the hook.

## Drift flags surfaced

_(none — workflow infra change, no product/data-model/UI/NS impact)_

## Suggested startup prompt for new chat

> Resuming `hold-this-hook` thread. Hook + skill + gitignore are wired (per `docs/sessions/conversation-hold-this-hook-handoff.md`). Block path needs real-dogfood validation: send a "hold this <fragment>" prompt and confirm ~200ms ack with no LLM turn, then send a normal prompt and confirm hook surfaces the bullets + you incorporate + `rm` the buffer. If clean, permanent-wrap this thread.
