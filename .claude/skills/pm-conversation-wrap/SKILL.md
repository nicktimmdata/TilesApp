---
name: pm-conversation-wrap
description: Close conversation thread. Triggers: "/pm-conversation-wrap", "wrap this conversation", "I'm dropping for the day".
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
- Active conversation slug — read from header of `conversation-{slug}/running.md`. If multiple session docs are touched, ask which thread to wrap.

## Flow

### 1. Read the running doc

Load the running doc (`docs/sessions/conversation-{slug}/running.md`). Pull:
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

### 2c. Verification gate — affected_files audit (Pillar 3)

For each ADR locked / amended / drafted during this conversation thread, read its `affected_files: []` frontmatter manifest. For each entry:

1. **Grep the target file** for the lock signal described in the `— what changes` clause. Signal can be:
   - A frontmatter status flip (e.g. `status: draft` → `status: accepted`)
   - A heading rewrite (e.g. `## User-facing primitives` body changed from 3-entry to 8-entry shape)
   - An amendment block (e.g. `### Amendment YYYY-MM-DD —` added to another ADR)
   - A new section / table / row (e.g. backlog M2+ entry headline present)
   - A migration line / behavior_types seed change (M1-S6.5-prep.md)
2. **Report per target**: `✅ landed` / `❌ missed` / `⚠️ partial (cite line)`.
3. **Sum**: `{N} landed / {M} missed / {K} partial` across all manifests.

**Permanent wrap BLOCKED if any target is missed.** Surface the drift map. User options:
- Apply missing edits now (route through writer skill for canonical docs; direct Edit for amendments).
- Demote permanent → temp wrap; pending edits queued in `## Parked` of running doc for next resume.
- Override (rare; only if manifest entry is genuinely stale and ADR will be amended to drop it).

Temp wrap does NOT block on missed targets — drift map still surfaces (informational); resumer picks up.

ADRs without `affected_files` frontmatter: flag as "manifest missing — Pillar 1 violation" but don't block. Older ADRs predating the manifest convention show up here; treat as backlog cleanup, not a wrap gate.

### 2d. Visuals triage (permanent wrap only)

Temp wrap leaves staging visuals in place — they're useful at resume. Permanent wrap purges by default; user picks keepers.

For permanent wrap:

1. **List staging files matching the active convo slug:**
   - Local: `docs/design/handoff-drafts/*{convo_slug}*.html` (also `*-v2.html`, `*-v3.html` iteration variants).
   - GDrive mirror: `Claude/TilesApp/handoff-drafts/` (same filenames).

2. **Per file, 5-state prompt:**

   | State | Target | Default for |
   |---|---|---|
   | Promote to UI | `docs/design/project/{slug}.html` | Sprint UI mocks that drove shipped code |
   | Promote to ADR | `docs/visuals/decisions/{adr-num}-{slug}.html` | Visuals backing a locked ADR |
   | Promote to story | `docs/visuals/user-stories/{story-id}-{slug}.html` | Visuals supporting a story |
   | Save as convo keeper | `docs/sessions/conversation-{slug}/visuals/` | Useful for convo audit trail, no other home |
   | Delete | (gone) | Scratch renders, superseded versions, exploration dead-ends |

   Default = **delete** unless user marks one of the keep/promote states.

3. **Apply moves.** For each promote: `Move-Item` (or copy + delete original) to target. For each "save as convo keeper": move to `docs/sessions/conversation-{slug}/visuals/` (lazy-create folder).

4. **GDrive cleanup.** For each file deleted locally, also delete from GDrive folder (via `mcp__claude_ai_Google_Drive__*` if MCP is available; else surface a manual cleanup list). Promoted files don't need GDrive cleanup — the mirror is "currently in-flight" only.

5. **Record in handoff doc.** Add a `## Visuals` section listing each file's disposition (promoted-where / kept-where / deleted).

See `docs/visuals-lifecycle.md` for the canonical lifecycle + folder map.

### 3. Write the handoff doc

**Path resolution:**
- Write to `docs/sessions/conversation-{slug}/handoff.md`.

Replace if exists.

```markdown
# Conversation handoff: {slug}

Wrapped: {today YYYY-MM-DD} ({temp|permanent})
Running doc: `docs/sessions/conversation-{slug}/running.md`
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

## Affected-files verification (Pillar 3)

{Per-ADR landed/missed/partial map from step 2c. Format:

`dec-NNNN`:
- ✅ `docs/data-model.md#section` — landed (cite line)
- ❌ `CONTEXT.md#section` — missed
- ⚠️ `docs/ui-map.md#section` — partial (cite line)

Totals: `{N} landed / {M} missed / {K} partial`. For temp wrap, missed = resume queue. For permanent wrap, this section must be all-landed before reaching this step.}

## Drift flags surfaced

{From step 2b — each as: `doc/path — reason`. Distinct from affected-files verification: drift flags = canonical-doc concerns NOT declared in any ADR manifest (catches new shape uncovered during convo). Manifest entries that fail verification belong in the section above.}

## Visuals

{From step 2d — disposition of each staging file matching the convo slug. Format:

- `{filename}` → promoted to UI / promoted to ADR dec-NNNN / promoted to story {id} / kept as convo keeper / deleted

Totals: `{N} promoted / {K} kept / {D} deleted`. Section omitted on temp wrap (visuals stay in staging for resume).}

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

Output: "Conversation `{slug}` {temp|permanent}-wrapped. Handoff: `docs/sessions/conversation-{slug}/handoff.md`. Drift flags: {N}. {Resume hint or done.}"

## What NOT to do

- Don't mutate the running doc beyond stamping wrap state — running doc stays as-is so resume sees the last live state.
- Don't auto-apply drift-flag changes to downstream docs. Surface, ask, only act on confirmation. (Announce-first for high-impact docs — CLAUDE.md / NORTHSTAR.md / decisions/ / data-model.md.)
- Don't generate the next-chat startup prompt as a sales pitch — keep it terse and load-bearing.
- Don't permanently wrap if Drafts has unresolved chunks — flag them and ask if the user wants to resolve, drop, or migrate to backlog before the wrap.
- **Don't permanently wrap if affected-files audit (step 2c) shows any `❌ missed` target.** Pillar 3 gate. Demote to temp or land the missing edits first. The verification map is the unblock signal — don't claim "wrapped" before targets resolve.
