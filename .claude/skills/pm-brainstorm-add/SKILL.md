---
name: pm-brainstorm-add
description: Add concept to brainstorm queue. Triggers: "/pm-brainstorm-add", "queue this idea", "add to brainstorm queue", OR user describes concept asking to save for later.
---

# /pm-brainstorm-add flow

Adds one structured entry to `docs/brainstorm-queue.md`. Pairs with `/pm-brainstorm-explore` (which walks entries, downstream).

## When to fire

- User says: "queue this idea", "save as idea", "queue this for brainstorm", "add to brainstorm queue", "make this a brainstorm entry", "capture as brainstorm", "save for later thinking".
- User invokes `/pm-brainstorm-add`.
- User describes a concept mid-conversation and wants it saved for later thought-partnering rather than resolved inline.

**Don't fire** when the user wants to write a story (`/pm-user-story-add`), lock a decision (`/pm-decision-explore`), or run a brainstorm session right now (`/pm-brainstorm-explore`). Queue is a parking lot, not the destination.

## Mode: `idea` vs `brainstorm`

Two entry types — pick from user phrasing:

- **`idea`** (lite) — title + one-liner + source ONLY. Skip prompts and adjacent-docs. Status starts `untouched`. Used when concept is real but framing is too thin to surface useful brainstorm prompts yet.
  - Phrasing: "queue this idea", "save as idea", "lite capture".
- **`brainstorm`** (full) — current full structure (title + one-liner + source + status + prompts + adjacent-docs).
  - Phrasing: "queue for brainstorm", "make a brainstorm entry", "full brainstorm capture".

Ambiguous → ask once: "lite idea (title + one-liner) or full brainstorm (with prompts + adjacent docs)?"

When `/pm-brainstorm-explore` later picks up an `idea` entry, the first round of that walk generates the prompts + adjacent-docs and upgrades the entry inline to `brainstorm` shape.

## One entry at a time

Skill writes one entry per run. If the user describes two concepts, ask which to save first or run twice.

## Inputs to load

Before drafting, load enough context to fill the **Adjacent existing work** section accurately. Don't skip — that section is what makes the entry useful to a later brainstorm session.

1. **`docs/brainstorm-queue.md`** — read existing entries to spot overlap. If concept overlaps strongly, ask user whether to extend an existing entry instead of adding a new one.
2. **`docs/NORTHSTAR.md`** — to spot NS tensions worth flagging in brainstorm prompts.
3. **`docs/data-model.md`** + **`docs/ui-map.md`** — to spot relevant existing primitives.
4. **`docs/decisions/`** — grep for related ADRs (don't re-litigate locked calls).
5. **`docs/backlog.md`** — to spot existing build-when entries that touch the same area.
6. **`docs/user-stories/`** (index in `README.md`) — to spot existing story coverage.
7. **`docs/sessions/M1-deepdive-types.md` parked discussions** — to spot related parked threads.
8. **`/pm-in-flight`** (or scan canonical sources) — to spot active deep-dives that touch the area.

If user pointed at a research file or session as the concept's origin, load that too.

## Entry shape

### `idea` mode (lite)

```markdown
### {Concept name}

**Type:** `idea`

**One-liner:** {one sentence — what's the idea}

**Source:** {where it surfaced}

**Tied to:** {US-NNN {Story title} | dev-pattern: {short specific tag} | no-tie (orphan — flag for triage)}

**Intended outcome:** {decision-lock | new story | schema change | dropped | scoping forward-plan note} — {one-line success criteria — what walking this produces}

**Status:** `untouched`

{Optional: **Pinned:** YYYY-MM-DD — only if user explicitly pins at create. Default: omit.}

---
```

### `brainstorm` mode (full)

```markdown
### {Concept name}

**Type:** `brainstorm`

**One-liner:** {one sentence — what's the idea}

**Source:** {where it surfaced — research bite, conversation date, dogfood note, prior chat. Be specific so a later brainstorm session can trace context.}

**Tied to:** {US-NNN {Story title} | dev-pattern: {short specific tag} | no-tie (orphan — flag for triage)}

**Intended outcome:** {decision-lock | new story | schema change | dropped | scoping forward-plan note} — {one-line success criteria — what walking this produces}

**Status:** `untouched`

{Optional: **Pinned:** YYYY-MM-DD — only if user explicitly pins at create. Default: omit.}

**Notes:**

{Optional context the user shared — quotes, examples, partial framings. Mark incomplete framings with "(got cut)" or "(TBD)" so brainstorm session knows to fill in.}

Brainstorm prompts:
- {Question that would be load-bearing in a brainstorm session — schema, mental model, NS tension, primitive reuse, etc.}
- {More prompts — 4-8 is the sweet spot, not 15.}

Adjacent existing work to load:
- {Decision / backlog entry / parked discussion / other queue entry / story — with one-line context}
- {Each pointer should be specific enough to grep for}

{Optional one-liner: "Likely paired with X" / "M1 implication" / "M2+ territory" if there's a sequencing note worth flagging.}

---
```

## Flow

### 1. Capture the seed

Restate the concept in your own words. Confirm framing with user. Capture any partial examples / quotes verbatim — flag incomplete framings so later session knows to fill.

### 1.5. Confirm Tied-to + Intended-outcome (prompt if missing)

Both fields are required at capture. If user didn't volunteer them, prompt before drafting:

- **Tied to:** "Which user story or dev-pattern does this serve? (e.g. `US-017 multi-slot recurring`, `dev-pattern: per-occurrence storage primitive`, or `no-tie` if orphan)."
- **Intended outcome:** "What does walking this entry produce — a decision lock, new story, schema change, drop, or forward-plan note? Plus one-line success criteria (e.g. `decision-lock: pick fragment-array vs single-rule shape for M1`)."

Ask both in one prompt if both missing. Accept `no-tie` w/o pushback (orphan entries still queue, but `no-tie` is the flag for triage later). Reject `Intended outcome: TBD` — if user can't name an expected end-state, entry isn't ready to queue; route to inline thought-partner instead.

Capture user's answers verbatim into the entry shape.

### 2. Check overlap

Before drafting, scan existing queue entries:
- **Strong overlap** (same primitive, same surface): propose extending the existing entry instead of adding new. Show user both options.
- **Tight coupling** (different concepts that interact): note "Likely paired with {existing entry}" in the new entry.
- **No overlap**: proceed to drafting.

### 3. Draft brainstorm prompts

**Skip this step for `idea` mode** — lite entries don't get prompts. Continue to step 5.

For `brainstorm` mode, pull 4-8 prompts that a future brainstorm session would actually need. Sources of good prompts:
- **Mental model questions** — what does the user think they're doing?
- **Primitive reuse** — covered by existing labels / behaviors / views, or new?
- **Schema** — new column / table / config? Or pure derived?
- **Boundaries** — what's NOT in scope?
- **NS tension** — does any NS value get pushed against?
- **Sequencing** — M1 implication? M2+ territory?
- **Decision tension** — fork-in-road that would need `/pm-decision-explore`?

Skip prompts that are obviously not load-bearing for this concept. Eight generic prompts is worse than four pointed ones.

### 4. List adjacent existing work

**Skip this step for `idea` mode** — lite entries don't get adjacent-work pointers.

Grep / scan loaded docs. List specific pointers — file path + section / heading + one-line context. Examples:
- `docs/decisions/0001-labels-are-developer-concept.md` — three-layer pattern
- `docs/backlog.md` "Tracker modules — bundled view + per-log metadata + custom render"
- `docs/sessions/M1-deepdive-types.md` parked: "Item motivation framing"
- Brainstorm queue entry "Per-person organization + …" — tight coupling

If you can't find an adjacent piece in 10 seconds of scanning, don't pad the list — terse pointers > stuffed list.

### 5. Show draft, get sign-off

Show the full entry to user in chat before writing. Offer a one-line summary and the full block.

User signs off → write. User pushes back → revise.

### 6. Write

Insert at the **top** of the entries section (most-recent-first ordering — easier to spot what's been added recently). Below the **## Entries** heading, above prior entries.

Announce the write so user can object.

### 7. Don't write to any index file

There is no `in-flight.md` to mirror. `/pm-in-flight` derives Active brainstorms from `brainstorm-queue.md` entries with `Status: exploring` at read time. New entries are `untouched` — they appear in the queue but not in `/pm-in-flight` output until a brainstorm session flips status.

## Pin field (optional)

If user says "pin this" / "queue and pin" at create-time, add `**Pinned:** {today YYYY-MM-DD}` line below `**Status:**`. Pin surfaces entry in `/pm-in-flight` Pinned section. Default: unpinned. Most entries don't need pinning — pin = "this matters more than the queue depth."

Pin is a per-entry signal; date doubles as staleness flag. Only meaningful for `untouched` / `exploring` status (terminal-status entries shouldn't be pinned).

## Voice

- **Specific over generic.** "How does color compose with behavior hue?" beats "consider visual design."
- **Cite what you load.** "Decision 0001 already locks labels are dev-concept" beats "there might be a labels decision."
- **Capture user's words verbatim** in Notes. Don't paraphrase a partial example into something cleaner — flag it as `(got cut)` and let the brainstorm session resolve.
- **Stay terse.** Caveman mode often active. Bullets > prose.

## What NOT to do

- Don't write the entry without showing user the draft first. Workshop in chat.
- Don't write the entry without `Tied to` + `Intended outcome` populated. Prompt for both if user didn't volunteer (Flow Step 1.5). `no-tie` is acceptable; `Intended outcome: TBD` is not — reject and route to inline thought-partner.
- Don't deliver a verdict on the concept. This is parking, not deciding.
- Don't generate brainstorm prompts the concept doesn't actually raise. Pad-prompts dilute the corpus.
- Don't auto-link to docs that aren't relevant. Empty Adjacent section > stuffed Adjacent section.
- Don't fire when the user wants to draft a story, lock a decision, or run a brainstorm session immediately.
- Don't delete or modify existing queue entries (except: extend if user says to). Promotions / drops happen during `/pm-brainstorm-explore`.
- Don't write to any index file — there is no `in-flight.md`. `/pm-in-flight` derives state on demand.

## Example flow (compressed)

> User: "Capture as a brainstorm: NFC tag could trigger different actions based on time of day."
>
> Skill loads queue + decisions/0003 (interaction-model) + nfc-related backlog entries.
>
> **Round 1 (frame + overlap check):**
> "Concept: NFC scan resolves to different actions by time-of-day context. Quick scan for overlap — no existing queue entry. Adjacent: decision 0003 (interaction model) locks current scan = right-half-tap; backlog has 'NFC tag binding cardinality & mutability' for multi-binding. This is orthogonal — context-aware action resolution, not binding shape.
>
> Draft:
>
> ```markdown
> ### NFC time-of-day action resolution
>
> **One-liner:** A scanned NFC tag resolves to different actions based on time-of-day or other context — same physical sticker, different behaviors morning vs night.
>
> **Source:** Conversation 2026-05-05.
>
> **Status:** `untouched`
>
> **Notes:**
>
> Brainstorm prompts:
> - Resolution layer: at scan-receive (App.runScan picks branch) or at binding (multiple bindings, time predicates)?
> - Conflict with existing 1:1 binding model — does this require multi-binding redesign first?
> - Time-of-day vs other context (location, last-actioned, day-of-week)?
> - User-facing config — where does user set the time-window per binding?
> - NS tension: NS-1 (one tag many behaviors via context) vs NS-3 (mental model — does user think "this sticker means X depending on time" naturally)?
>
> Adjacent existing work to load:
> - `docs/decisions/0003-interaction-model.md` — current scan semantics
> - `docs/backlog.md` "NFC tag binding cardinality & mutability" — multi-binding redesign (likely prerequisite)
> - `App.runScan` in `App.tsx` — current scan dispatch
>
> Likely needs the multi-binding redesign first; brainstorm sequencing note.
>
> ---
> ```
>
> Sound right?"
>
> User: "Yes."
>
> Skill writes to top of `## Entries` in `docs/brainstorm-queue.md`. Announces write.

## Output checklist

- [ ] One entry shaped, signed off
- [ ] Inserted at top of `## Entries` in `docs/brainstorm-queue.md`
- [ ] No duplicates created (overlap checked)
- [ ] Source line specific enough for trace
- [ ] **Tied to** populated (US-NNN | dev-pattern: {tag} | no-tie)
- [ ] **Intended outcome** populated w/ one-line success criteria (no TBD)
- [ ] Brainstorm prompts pointed (not generic)
- [ ] Adjacent work pointers specific (file + section)
- [ ] Status: `untouched`
- [ ] Write announced
