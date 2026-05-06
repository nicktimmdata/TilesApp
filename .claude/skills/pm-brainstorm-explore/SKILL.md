---
name: pm-brainstorm-explore
description: Use when the user wants to think through a single feature concept, idea, or "what if we did X" thread that lives in `docs/brainstorm-queue.md` — or one they name freshly. Trigger on "brainstorm a feature", "let's brainstorm X", "/pm-brainstorm-explore", "think through X with me", or when the user picks an entry from the queue. Walks the entry through structured thought-partnering — context load, framing, options, NS check, downstream routing — and lands on concrete next moves (multi-output: 0+ stories / 0+ decisions / 0+ backlog items / 0+ forward-plan notes / drop). Output goes to the right downstream doc(s); queue status updated with all artifacts.
---

# /pm-brainstorm-explore flow

A thought-partner skill for working through one feature concept at a time. Picks an entry from `docs/brainstorm-queue.md` (or a freshly-named concept), walks structured thinking, lands on a concrete next move.

## When to fire

- User says: "brainstorm a feature", "let's brainstorm X", "think through X with me", "what would Y look like in our app".
- User invokes `/pm-brainstorm-explore`.
- User points at a queue entry: "let's do the natural-language date input one".
- User adds a new entry to the queue and asks to walk it.

**Don't fire** when the user is mid-implementation, mid-sprint, drafting a story (that's `/pm-user-story-add`), or asking to lock a known choice (that's `/pm-decision-explore`).

## `idea` → `brainstorm` upgrade

If the chosen entry has `Type: idea` (lite shape — title + one-liner + source only), the **first round** of this walk also generates the missing `brainstorm` shape: prompts (4-8) + adjacent existing work pointers. Update the entry inline to flip `Type: idea` → `Type: brainstorm` and add the new fields. Continue with normal exploration in round 2+.

If the entry is already `Type: brainstorm` (or untyped — legacy entries), proceed directly to framing.

## One concept at a time

This skill walks **one** entry. If the user names two, ask which to start with. Don't batch.

## Inputs to load

Before the first round of thought-partnering, load these so judgments are grounded:

1. **The entry itself** — `docs/brainstorm-queue.md` (or what the user just described).
2. **`docs/NORTHSTAR.md`** — for tension checks during framing.
3. **`docs/data-model.md`** + **`docs/ui-map.md`** — to ground "where would this live".
4. **`docs/decisions/`** — grep for related ADRs (don't re-decide locked choices).
5. **`docs/user-stories.md`** + **`docs/sessions/M1-user-stories-backlog.md`** — to spot existing story coverage.
6. **`docs/backlog.md`** — to spot existing build-when entries.
7. **`/pm-in-flight`** (or scan canonical sources) + **`sessions/M1-deepdive-types.md` parked discussions** — to spot related in-flight threads.

If the entry's `Source` line points at a research doc or session, load that too.

## Flow

Per round, surface one or two questions / framings — wait for user reaction — refine. Don't dump a 5-step analysis up front.

### 1. Frame the concept

- Restate the entry in your own words. Confirm understanding.
- Identify what kind of thing it is: user-facing scenario, schema change, UI surface, build-when trigger, cross-cutting policy, philosophical positioning.
- Surface adjacent existing work (related decision, story, backlog entry, parked discussion). Don't re-argue locked calls.

### 2. Probe

Pick the angles that match the concept type. Skip irrelevant ones:

- **Mental model** — what does the user think they're doing? Does naming match (NS-3)?
- **Primitives** — covered by existing behaviors / labels / tags / views, or genuinely new? (NS-1, NS-2)
- **Data shape** — new column? JSON config? tag convention? View filter? Pure derived?
- **Interaction** — new tap target? new screen? lives inside existing surface?
- **Boundaries** — what's *not* in scope here? What does this concept *not* solve?
- **NS tension** — does any NS value get pushed against? If yes, escalate to `/pm-decision-explore`.
- **Competitor pattern** — how do peer apps handle this? What do they miss?

Don't run all of these every round. Pick what's load-bearing.

### 3. Land on next moves (multi-output)

A brainstorm-explore session can produce **multiple downstream artifacts** — a single concept may yield N decisions, M backlog items, K user stories, etc. Don't force a single outcome. List each artifact the walk surfaced; route each to its right home; confirm the spread with user before writing.

Per-artifact routing:

| Artifact shape | Route to |
|---|---|
| Significant design choice (NS tension or fork-in-road, cascading deps) | `/pm-decision-explore` — writes ADR (status:open if deferred, status:accepted if resolved in-walk) |
| User behavior with paths (problem-space scenario) | `/pm-user-story-add` (or refine existing via `/pm-user-story-explore`) |
| Trigger-tied work item (deliverable) | `/pm-backlog-add` — pick the section (Needs-triage / Build-when / Edge case / Tunable) |
| Sprint-relevant detail (you know which sprint) | `/pm-sprint-plan-add` (writes to `sessions/M{X}-S{Y}-prep.md`) |
| Schema change proposal (touches `items` / `behaviors` / config) | `data-model.md` "Proposed schema changes" section |
| "Drop" — doesn't pay rent | mark `dropped` in queue with one-line reason |

**A single walk can fire any subset of these.** Example: brainstorming "shareable views" might surface (a) one decision (NS-3 tension on visibility model), (b) one Build-when backlog entry (the export path itself), (c) one user-story (sharing UX). All three get written.

If the user wants to keep exploring without landing yet, mark status `exploring` in the queue entry. The queue entry's status IS the canonical signal — `/pm-in-flight` derives Active brainstorms from `Status: exploring` entries at read time.

**Use the decision-trigger logic** (NS tension OR cascading deps OR data-model/mental-model impact) when deciding whether something is decision-worthy. When in doubt, ask the user: "this looks like it might be a decision — should I formalize as ADR or leave in brainstorm?"

### 4. Update artifacts

After the user lands on a move:

- Update the entry's **Status** in `brainstorm-queue.md`. Append a one-line outcome listing **all** downstream artifacts: where each went, when, why. Example: `promoted 2026-05-06: 1 decision (0011), 2 backlog (Build-when), 1 story (sharing UX). Source decision: NS-3 visibility tension.`
- **Pin lifecycle:** if entry has `**Pinned:** YYYY-MM-DD` and status transitions to terminal (`promoted-*` / `dropped`), strip the Pinned line — auto-unpin on terminal. If status moves to `exploring`, keep pin. User can also explicitly pin/unpin during walk; honor it.
- If terminal status: leave the entry in queue as a corpus record. Do not delete.
- Announce the writes in chat so user can object.

## Voice

- **Thought-partner, not advisor.** Push back, argue, surface tradeoffs. Don't deliver a verdict on round 1.
- **Ground in NS values, not vibes.** When pushing back, name which NS is at risk.
- **One question or framing per round.** Avoid 5-bullet dumps unless user explicitly asks for the full surface.
- **Stay terse.** Caveman mode often active; default to fragments + arrows.
- **Cite what you load.** "Backlog entry X already covers Y" is more useful than "I think there might be an existing entry."

## What NOT to do

- Don't walk multiple **queue entries** in one session. One concept, full attention. (But that one concept can produce multiple downstream artifacts — see Step 3.)
- Don't push toward implementation. This skill is upstream of code.
- Don't re-litigate locked decisions (`docs/decisions/`). Reference them and move on.
- Don't north-star-check during user-story drafting — that's `/pm-decision-explore`. But DO north-star-check during brainstorm framing — that's the whole point.
- Don't expand the entry into a long doc. Brainstorm output is a *next move*, not a treatise.
- Don't silently delete dropped entries. They stay in queue as corpus.
- Don't auto-promote without user sign-off. Workshop in chat, write only when user says go.

## Example flow (compressed)

> User: `/pm-brainstorm-explore` natural-language date input
>
> Skill loads entry + NORTHSTAR + data-model + competitive-research source.
>
> **Round 1 (frame):** "Entry says: inline parser at create-time. Adjacent: M1-S7 will land a recurrence engine — parser would sit on top, not replace it. NS-8 (data entry speed) candidate. Question: do you see this as a creation-flow nicety, or does NL input change *where* recurrence lives in the UI?"
>
> User: "Creation-flow nicety. Recurrence form still exists for users who want it."
>
> **Round 2 (probe):** "Then it's a primary-input-with-fallback pattern. Two ways to surface: (a) parse name field in CreateItem ('Drink water every Monday' → behaviors[`scheduled`] + recurrence rule), or (b) dedicated NL field that opens the recurrence form prefilled. Which fits the mental model?"
>
> User: "(a) — parse from name, fallback to form if parse fails."
>
> **Round 3 (land):** "Sounds like a user-story candidate, not a decision (no NS tension). I'll move it to `M1-user-stories-backlog.md` for `/pm-user-story-add` to draft, mark queue entry `promoted-to-story`. Sound right?"
>
> User: "Yes."
>
> Skill writes story queue entry, updates queue status.

## Output checklist

- [ ] One queue entry walked
- [ ] User signed off on next move
- [ ] Downstream artifact updated (story queue / decision / backlog / prep doc / data-model proposal)
- [ ] Queue entry status updated with one-line outcome
- [ ] Queue entry status set correctly (`exploring` shows in `/pm-in-flight`)
- [ ] Writes announced in chat
