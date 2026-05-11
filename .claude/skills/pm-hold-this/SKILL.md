---
name: pm-hold-this
description: Hook-handled buffer for "hold this" prefixed messages.
---

# /pm-hold-this

Buffer fragment without responding. Process buffer with next real message.

## Fast path: UserPromptSubmit hook

`.claude/hooks/hold-this.ps1` runs on every prompt and short-circuits the LLM when the prompt starts with `hold this`:
- Buffer = `.claude/holds/{session_id}.md` (per-chat isolation; survives within a chat, gone on new chat).
- Appends bullet `- [HH:MM] {fragment}`.
- Prints `Held. N total.` to stderr, exits 2 → LLM never invoked (~200ms vs ~20s skill path).

On non-hold prompts, if buffer non-empty, hook emits the bullets as `additionalContext` and instructs the LLM to incorporate them then `rm` the buffer file.

**Why per-session, not per-conversation:** earlier design routed holds into the most-recent-mtime `conversation-*.md` `## Held` section. That cross-contaminated when the user was working in chat A but conv B had fresher mtime. Per-session_id buffer eliminates the guessing.

**Cross-chat persistence:** out of scope. If a user wants holds to survive into next chat, they should manually copy buffer contents into a conversation doc's `## Held` section before closing.

**This skill is fallback** — fires only when the hook isn't registered, or when the user explicitly invokes `/pm-hold-this`.

## When to fire

- User message starts with `hold this` (case-insensitive), optionally followed by `:` or `-` or whitespace.
- User invokes `/pm-hold-this {fragment}`.

**Don't fire** if no active conversation doc exists — output: "No active conversation. Run `/pm-conversation-start {slug}` first."

## Flow

### 1. Locate active conversation

Find the active conversation doc for this session by detecting the most recent `Last resumed:` stamp across all conversation docs. Look in priority order:

1. **Folder form:** `docs/sessions/conversation-{slug}/running.md` — if `Last resumed:` is present and most recent.
2. **Flat form:** `docs/sessions/conversation-{slug}.md` — if `Last resumed:` is present and most recent.

If multiple docs show the same date, pick the one referenced in the chat startup prompt (usually the session-init context). If still ambiguous, flag and ask user to clarify: "Multiple active conversations with same resume date. Which one?"

### 2. Append to Held

Strip the `hold this` prefix + any leading `:` `-` `,` whitespace. Append the remaining fragment to the active conversation's `## Held` section as a bullet.

**Target resolution** (in priority order):
1. If active doc is folder form (`docs/sessions/conversation-{slug}/running.md`) → append to that.
2. Else (legacy flat form `docs/sessions/conversation-{slug}.md`) → append to that.

Append as:
```markdown
- [HH:MM] {fragment}
```

If `## Held` is `_(none)_`, replace placeholder.

### 3. Acknowledge — terse only

Output exactly:

```
Held. {N total in buffer.}
```

Where N = current bullet count in `## Held`. No substantive response. No interpretation. No questions.

### 4. On next non-hold message

When the user sends a message that is **not** a `hold this` fragment:

1. Read all bullets from `## Held`.
2. Process them as additional context alongside the new message.
3. Generate a normal response that addresses the held fragments + the new message together.
4. After responding, clear `## Held` back to `_(none)_`.

If the new message is a slash-command or skill invocation, fire that — but include the held fragments as additional context where relevant. Clear after firing.

## What NOT to do

- Don't generate ideas, recommendations, or analysis on a `hold this` message — terse ack only.
- Don't auto-route held fragments to other skills — they wait until the next real message.
- Don't clear the buffer until a non-hold message arrives.
- Don't merge fragments — keep each as its own bullet, timestamp preserved.
- Don't fire if the user's message contains a hold AND a substantive ask — treat the whole message as substantive (process held buffer + respond). Only pure-hold messages get the terse ack.
