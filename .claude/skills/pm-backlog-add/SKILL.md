---
name: pm-backlog-add
description: Use to capture an item into any of the backlog's 4 sections — Needs triage / Build-when / Edge cases / Tunables. Trigger on "queue for backlog", "add to backlog", "back-log this", "edge case to watch", "tunable to track", "/pm-backlog-add", or when a deliverable / symptom / param surfaces. Skill asks which section, runs the section's workshop, writes. Significant design decisions go to `/pm-decision-explore`, not here. Mushy "this might be a thing" framings go to `/pm-brainstorm-add`.
---

# /pm-backlog-add

Append one item to `docs/backlog.md`. Skill picks section based on shape; user can override.

## When to fire

- User says: "queue for backlog", "add to backlog", "back-log this", "edge case to watch", "tunable to track", "save as a backlog item".
- User invokes `/pm-backlog-add` (with or without a section flag).
- Mid-conversation: a concrete item surfaces that fits one of the 4 sections.

**Don't fire** for:
- Loose concepts ("might be cool if X") → `/pm-brainstorm-add`.
- Significant architectural decisions (NS tension or cascading deps) → `/pm-decision-explore`.
- Sprint-targeted work (you know which sprint) → `/pm-sprint-plan-add`.

## Section selector

Backlog has 4 sections. Each has distinct shape:

| Section | Holds | Shape |
|---|---|---|
| **Needs triage** | Vetted-but-unrefined items | Starter — 1-3 sentences + source |
| **Build-when** | Trigger-tied deliverables | Trigger + Today + Migration path |
| **Edge cases** | Symptoms to watch (passive) | Trigger (recognition prompt) + Symptom + workaround |
| **Tunables** | Params / thresholds to revisit | Current value + alternatives + revisit-when |

**Default to Needs-triage** if shape is ambiguous — Needs-triage is the cooldown queue. User can specify a section explicitly ("add as a Build-when", "edge case to watch", etc.); honor user's pick if shape is clear.

If user invokes with no section hint and the framing is clearly one of the richer sections (e.g. mentions a Trigger + Today state + Migration path), propose that section before defaulting.

## Inputs

- The item.
- Section (if user specified, OR inferred).
- Source context (conversation slug / dogfood / source).

## Flow

### 1. Restate + section pick

Restate the item in your own words. Confirm framing. If section is ambiguous, ask once: "Needs-triage (cooldown) / Build-when (trigger-tied work) / Edge case (symptom to watch) / Tunable (param)?"

### 2. Check overlap

Scan all 4 backlog sections for overlap. If strong overlap, propose extending an existing entry instead.

### 3. Draft entry per section shape

#### Needs triage (starter)

```markdown
### {Item name}

**Surfaced:** {YYYY-MM-DD} from {source}.

{Optional: **Pinned:** YYYY-MM-DD — only if user explicitly pins at create. Pin surfaces in /pm-in-flight Pinned section.}

{1-3 sentences: what it is, why it's worth keeping. No deep NS analysis or trigger yet — that's `/pm-backlog-explore`.}

{Optional: 1-3 pointers to adjacent existing work.}

---
```

**Pin field is meaningful only for Needs-triage entries.** Build-when / Edge case / Tunable entries don't get pin — they have explicit Trigger lines and surface via sprint-start scans, not in-flight.

#### Build-when (deliverable)

```markdown
### {Item name}

**Trigger:** {when does this become work-ready — sprint condition, dogfood threshold, decision resolution.}

**Today:** {1-2 sentences on current state if relevant.}

**Migration path:** {1-3 lines on the work shape — what gets built.}

{Optional: pointers / NS notes / sequencing.}

---
```

#### Edge case (symptom to watch)

```markdown
### {Item name}

**Trigger:** {recognition prompt — what to look for when symptom shows up.}

**Symptom:** {what the user / dev sees when this bites.}

**Workaround / suspected cause:** {optional context if known.}

---
```

#### Tunable (param)

```markdown
### {Param name}

**Current value:** {value + where it's set, e.g. `src/foo.ts:42`}

**Alternatives:** {1-3 options worth considering.}

**Revisit when:** {trigger to reconsider — sprint, dogfood signal, decision.}

---
```

### 4. Show draft, get sign-off

Show entry + target section. User confirms or revises.

### 5. Write

Insert at the **top** of the target section (most-recent-first). If section missing, abort with "section `{name}` doesn't exist in `docs/backlog.md`."

### 6. Announce

Output: "Backlog `{section}` entry added: `{item name}`. {Optional: pointer to refine via `/pm-backlog-explore` if Needs-triage.}"

## What NOT to do

- Don't write to Open-design-decisions section — that section was removed (2026-05-06). Significant design decisions live in `docs/decisions/` via `/pm-decision-explore`. Mushy framings live in `brainstorm-queue.md`.
- Don't pad Needs-triage entries with Trigger / NS / cascading deps — Needs-triage is starter shape.
- Don't skip overlap check across all 4 sections — duplicate entries are silent corpus rot.
- Don't fire for loose concepts (those are `/pm-brainstorm-add`) or architectural decisions (those are `/pm-decision-explore`).
- Don't ask for refinement that the section doesn't need (e.g. don't ask for NS analysis on a Tunable; don't ask for migration paths on an Edge case).
