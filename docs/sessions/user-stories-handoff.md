# User Stories — handoff for next chat

Picks up the user-stories drafting session. Not a sprint — independent docs work.

## State on handoff (2026-05-05)

- **Doc:** `docs/user-stories.md` has 16 stories — M1 (built S1-S6, planned S7-S10) plus 5 scenario stories: "Friday logoff", "Migraine tracking and reporting", "Family chores on a kitchen display", "Basic meal planning", "Grocery shopper companion."
- **Session 2 added:** Family chores (Skylight/Hearth/Cozyla pattern, surfaced people/reward/kiosk gaps), Basic meal planning (incl. recurring-meal slot), Grocery shopper companion (3-section: list / meal plan / par list, w/ "off-list buys appear as completed" view-over-logs note). Research pulled from `docs/sessions/M1-competitive-research.md`.
- **Skill:** `.claude/skills/user-stories/SKILL.md` locks the format. Triggers on "add a user story", "draft a story for X", `/user-stories`, or scenario-capture asks. Read it before drafting — format is settled, don't re-litigate.
- **Format crib (already in skill):**
  - H2 title + one-paragraph factual narrative (no persona backstory)
  - Optional `### Child stories` bullets (skip section if no forks)
  - `### Paths` with each `#### Path:` H4 + `**Path Goal:**` line + compact arrow chain
  - `---` separators between paths within a story
  - General-user voice ("a user wants…")
  - **Default short.** Match density of "Migraine tracking and reporting" entry.

## What's next

Continue workshopping stories one at a time. Pattern from this session: user names a scenario → draft inline in chat → trim aggressively on feedback → write to file.

User said "go one by one for basics" — there's an implicit list of more scenarios coming. Existing entries already cover the M1 feature surface + two scenario stories (Friday logoff, migraines). Likely candidates next: condiments / pantry-staples, medication adherence, fitness/workout logging, child-care routines — but wait for the user to name them.

## Working agreements (from this session)

- Workshop drafts in chat first. Get sign-off before writing to file.
- "Too detailed" → halve word count.
- Don't north-star-check during story drafting (that's `/decision`).
- Stories surface gaps; don't commit to fill them. Use inline `*(X: TBD.)*` flags. Optional gaps inventory at end of story when ≥3 surface.

## Suggested startup prompt for new chat

> Resume user-stories drafting. Read `docs/sessions/user-stories-handoff.md` for state, then `.claude/skills/user-stories/SKILL.md` for the format. Existing entries in `docs/user-stories.md` are reference. Wait for me to name the next scenario.

## Files touched this session

- `docs/user-stories.md` — created, then retrofit to the new shape, then migraine story added.
- `.claude/skills/user-stories/SKILL.md` — created.
- `docs/sessions/user-stories-handoff.md` — this file.
