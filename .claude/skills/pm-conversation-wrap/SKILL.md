---
name: pm-conversation-wrap
description: Use to close out a conversation thread — temp wrap (chat-drop, will resume — DEFAULT) or permanent wrap (thread done permanently — only when user explicitly says so). Writes/updates `docs/sessions/conversation-{slug}-handoff.md` with `Wrapped: YYYY-MM-DD (temp|permanent)` header, runs a drift-flag check on proposed changes (data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md). `/pm-in-flight` derives Active conversations from running-doc presence + handoff state — no separate index update. Trigger on "/pm-conversation-wrap", "wrap this conversation", "I'm dropping for the day". **Always temp unless the user explicitly says permanent / done permanently / fully closed.**
---

# /pm-conversation-wrap

Close a conversation thread cleanly. Two modes: **temp** (will resume) or **permanent** (done).

## When to fire

- User invokes `/pm-conversation-wrap` → **default to temp**.
- User says: "wrap this conversation", "I'm done for now", "let's stop here and pick up later", "wrap up", "wrap and commit" → **temp**.
- User says (explicit only): "this thread is done permanently", "permanent wrap", "we're fully done with this — close it out", "mark complete and stop tracking" → **permanent**.

**Default is always temp.** Permanent wrap requires the user to **explicitly** state that the thread is done. "Wrap" / "wrap and commit" / "let's commit" / similar are temp signals — the user is just stopping work for now, not declaring the thread permanently closed. When in doubt, temp. Permanent wrap is hard to reverse cleanly (running doc stays as corpus, but the in-flight signal flips off and Parked items get triaged-and-routed).

**Don't fire** for sprint wrap — that's `/pm-sprint-wrap`. **Don't fire** mid-thread when user just wants a checkpoint — update `## State` in the running doc directly.

## Inputs

- **Mode** — temp (default) or permanent (explicit only — see above).
- Active conversation slug — read from header of running `conversation-{slug}.md`. If multiple session docs are touched, ask which thread to wrap.

## Flow

### 1. Read the running doc

Load `docs/sessions/conversation-{slug}.md`. Pull:
- `## State` — current state.
- `## Parked` — gating items.
- `## Drafts` — proposed-but-not-locked edits.
- `## Held` — should be empty (auto-cleared); flag if not.

### 2a. Walk `## Parked` items (permanent wrap only)

For **permanent wrap**, walk each entry in `## Parked` and triage. Temp wrap leaves them in place; the resume picks them up later.

For each Parked item, propose one of:
- **Resolve now** — gating event already fired → finish in this wrap. Surface the resolution.
- **Migrate to brainstorm-queue** — still mushy; not ready to formalize.
- **Migrate to backlog** — concrete deliverable with trigger → `/pm-backlog-add` (pick section).
- **Migrate to decisions/ status:open** — framed fork awaiting trigger → `/pm-decision-explore`.
- **Forward-plan to a sprint** — sprint-targeted → `/pm-sprint-plan-add`.
- **Drop** — no longer relevant; record one-line reason in the handoff.

Surface the proposed routing per Parked item; pause for user. Apply approved routes via the named skills. The handoff doc records final disposition.

For temp wrap, skip this step — Parked items wait for resume.

### 2b. Drift-flag downstream docs

Cross-reference proposed changes (drafts + locked decisions in convo) against:

- **`docs/data-model.md`** — schema/entity changes proposed?
- **`docs/ui-map.md`** — screen/nav changes proposed?
- **`docs/NORTHSTAR.md`** — does any decision tension a north-star value? Surface for a candidate NS update.
- **`docs/decisions/`** — should any locked decision be written as an ADR?
- **`docs/backlog.md`** — any deferred concern that should land in backlog?

Output the drift flags as a list. Do NOT auto-edit those docs — surface and ask.

### 3. Write the handoff doc

Path: `docs/sessions/conversation-{slug}-handoff.md`. Replace if exists.

```markdown
# Conversation handoff: {slug}

Wrapped: {today YYYY-MM-DD} ({temp|permanent})
Running doc: `docs/sessions/conversation-{slug}.md`
{Side-quest of: {parent-slug} — only if applicable}

---

## What's done

{3-6 bullets — concrete outcomes from this thread}

## What's next

{What the resumer needs to do — fewer bullets, sharper}

## Files touched

{Path list — each with one-line note}

## Files to read first (next agent)

{Ordered 1-N — the running doc is usually #1 or #2}

## Key locked conventions / decisions

{One-liners — what's now load-bearing}

## Out of scope (queued separate)

{Things explicitly deferred — pointers to where they live}

## Drift flags surfaced

{From step 2 — each as: `doc/path — reason`}

## Suggested startup prompt for new chat

> {2-4 sentence prompt the user can paste into a fresh chat}
```

### 4. Mark wrap state in handoff doc

Wrap state lives in the handoff doc's header (`Wrapped: YYYY-MM-DD (temp|permanent)`), not in any external index. `/pm-in-flight` derives Active conversations from running-doc presence + handoff-doc state at read time:
- Running doc exists, no permanent-wrap handoff → active.
- Running doc exists, temp-wrap handoff → active (temp-wrapped).
- Permanent-wrap handoff → not active.

For permanent wrap, the running doc stays in place as the corpus record.

### 5. Announce

Output: "Conversation `{slug}` {temp|permanent}-wrapped. Handoff: `docs/sessions/conversation-{slug}-handoff.md`. Drift flags: {N}. {Resume hint or done.}"

## What NOT to do

- Don't mutate the running doc beyond stamping wrap state — running doc stays as-is so resume sees the last live state.
- Don't auto-apply drift-flag changes to downstream docs. Surface, ask, only act on confirmation. (Announce-first for high-impact docs — CLAUDE.md / NORTHSTAR.md / decisions/ / data-model.md.)
- Don't generate the next-chat startup prompt as a sales pitch — keep it terse and load-bearing.
- Don't permanently wrap if Drafts has unresolved chunks — flag them and ask if the user wants to resolve, drop, or migrate to backlog before the wrap.
