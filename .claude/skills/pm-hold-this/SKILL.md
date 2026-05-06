---
name: pm-hold-this
description: Buffer mid-thought fragments without generating a substantive response. Trigger when a user message starts with "hold this" / "hold this -" / "hold this:" — append the fragment to the active `conversation-{slug}.md` `## Held` section, ack with "held N total" only, no response. On next non-hold message, the buffered fragments are included in normal context for the response, then the `## Held` section is cleared. Useful when user is sending many partial thoughts on phone or mid-multitask.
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

Find the running `docs/sessions/conversation-{slug}.md` for this session. (Most-recently-touched, or the one referenced in the chat startup prompt.) If multiple, pick the one with the most recent edit; flag if ambiguous.

### 2. Append to Held

Strip the `hold this` prefix + any leading `:` `-` `,` whitespace. Append the remaining fragment to the `## Held` section as a bullet:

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
