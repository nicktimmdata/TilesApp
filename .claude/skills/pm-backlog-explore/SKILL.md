---
name: pm-backlog-explore
description: Use to refine a backlog Needs-triage item into Build-when / Edge case / Tunable, or escalate to a `/pm-decision-explore` ADR if a real fork-in-road surfaces. Trigger on "/pm-backlog-explore", "refine backlog item X", "promote that backlog entry". Walks one entry, sharpens its trigger and shape, then moves it (or escalates). **Barebones scaffold — internals refine after first real use.**
---

# /pm-backlog-explore

Refine one Needs-triage entry into a properly-shaped Build-when / Edge case / Tunable. If the refinement reveals a real fork-in-road (NS tension or cascading deps), escalate to `/pm-decision-explore` instead of writing a backlog entry.

> **Status: barebones.** This skill is a stub. Internals refine after the first real refinement chat. For now, follow the rough flow below; expand when patterns emerge.

## When to fire

- User invokes `/pm-backlog-explore`.
- User says: "refine that backlog item", "promote backlog entry X", "let's flesh out the {X} backlog item".

**Don't fire** for items not in Needs-triage — they're already shaped.

## Inputs

- The Needs-triage entry to refine. If user doesn't name one, list all Needs-triage entries and ask.

## Rough flow (refine after first use)

### 1. Read the entry + context

Load the entry from `docs/backlog.md` Needs-triage section. Load adjacent docs (decisions, brainstorm-queue, milestone-plan) for sequencing context.

### 2. Sharpen the shape

Walk the user through:
- **Trigger** — when does this become relevant? (Sprint? Dogfood threshold? Decision resolution?)
- **NS check** — does any north-star tension surface? If yes, this is likely a `/pm-decision-explore` candidate (status:open ADR), not a backlog entry.
- **Cascading deps** — does this need other work first?
- **Section fit** — Build-when (clear trigger, deliverable shape) / Edge case (symptom to watch) / Tunable (parameter to revisit). NS tension or fork-in-road → escalate to `/pm-decision-explore` instead.

### 3. Move

Delete the Needs-triage entry; write the refined entry into the target section. If the refinement reveals a real fork-in-the-road, escalate to `/pm-decision-explore` instead of writing a backlog entry.

**Pin lifecycle:** if the Needs-triage entry had `**Pinned:** YYYY-MM-DD`, strip the Pinned line on promotion — pin is meaningful only in Needs-triage; Build-when / Edge case / Tunable don't carry it.

### 4. Announce

Output: "Refined `{name}` → moved to {section}. {Trigger summary, if applicable.}"

## What NOT to do

- Don't refine items already in Build-when / Edge cases / Tunables — those need rewrite, not refinement. (Open design decisions section is gone — significant design framings live in `decisions/` or `brainstorm-queue.md`.)
- Don't escalate every refinement to `/pm-decision-explore`. Only when NS tension or cascading deps are real.
- Don't leave the entry in Needs-triage after refinement — move it.
