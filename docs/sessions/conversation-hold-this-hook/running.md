# Conversation: hold-this-hook

Started: 2026-05-06

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Retro-open.** Thread built a UserPromptSubmit hook to replace the slow LLM-driven `/pm-hold-this` skill path.

**Problem:** `/pm-hold-this` skill took ~23s per invocation — 4 sequential LLM round-trips (skill load → Glob conv → Read full doc → Edit → ack), each ~4-5s on Opus. Wrong tool for a mechanical text-append task.

**Solution shipped:** Hook short-circuits the LLM entirely. Buffer is per-Claude-Code-session at `.claude/holds/{session_id}.md` (no coupling to conversation docs).
- **Script:** `.claude/hooks/hold-this.ps1`
  - Block path: prompt matches `^hold this[:\s\-,]*(.+)` → ensure `.claude/holds/` exists, append bullet `- [HH:MM] {fragment}` to `{session_id}.md`, print `Held. N total.` to stderr, exit 2 → LLM never invoked. ~200ms.
  - Surface path: non-hold prompt + buffer file non-empty → emit `additionalContext` on stdout containing the bullet list and an instruction to incorporate then `rm` the buffer. LLM clears via Bash.
  - No conversation-doc lookup, no mtime guessing, no cross-conv contamination.
- **Settings:** `.claude/settings.local.json` — hook entry registered:
  ```json
  "hooks": { "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "pwsh -NoProfile -ExecutionPolicy Bypass -File \".claude/hooks/hold-this.ps1\"", "timeout": 5 }] }] }
  ```
- **Skill update:** `.claude/skills/pm-hold-this/SKILL.md` — "Fast path: UserPromptSubmit hook" section explains per-session buffer model. Skill body still describes the original conv-doc append flow as a fallback (only fires when hook isn't registered or `/pm-hold-this` invoked explicitly).
- **`.gitignore`:** added `.claude/holds/` so per-session buffers don't get committed.

**Design history (decision rationale, in case this comes up again):**
1. **First cut:** holds appended to active conversation's `## Held` section. Active conv = most-recent-mtime `conversation-*.md` excluding `*-handoff.md`.
2. **Failure:** smoke test bumped `conversation-deepdive-item-types/running.md` mtime → hook treated deepdive as active for an unrelated thread → LLM auto-cleared deepdive's pre-existing held fragments. User caught it. Restored.
3. **Pivot:** decoupled holds from conv docs. Considered `.claude/hold-buffer.md` (project-wide single file) and pointer-if-set-else-buffer hybrid. User pushed for per-chat isolation using Claude Code session_id (which UserPromptSubmit payload exposes).
4. **Final:** per-session buffer `.claude/holds/{session_id}.md`. Clean isolation, no contamination, natural lifecycle.

**Cross-chat persistence:** explicitly out of scope. If a user wants holds to survive past a chat, manual copy-paste from buffer into a conv doc's `## Held`.

**Dogfood status:**
- Block path: smoke-tested via piped JSON to the script (passes). Not yet exercised through real Claude Code UserPromptSubmit (would need a fresh prompt starting with "hold this" in a chat where the hook is loaded).
- Surface path: confirmed firing in this chat earlier (against the stale deepdive bullets, which is what exposed the design flaw).
- Multi-hold by design: N "hold this" in a row = N × ~200ms, zero LLM turns.

**Where we are right now:** Hook + skill + gitignore wired. Wrapping. Next chat = real dogfood.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Held

_(none)_
