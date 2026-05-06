# User Stories — handoff for next chat

Picks up the user-stories drafting session. Not a sprint — independent docs work. **Temp wrap 2026-05-06.**

## State on handoff (2026-05-06)

- **Doc:** `docs/user-stories.md` has 28 stories — M1 features (built S1-S6, planned S7-S10), 5 scenario stories from sessions 1-2 (Friday logoff, Migraine, Family chores, Basic meal planning, Grocery shopper companion), and 12 stories migrated from the queue this session.
- **Queue:** `docs/sessions/M1-user-stories-backlog.md` active queue is empty. Remaining contents: 2 parked open questions + 4 parked stories. Walk again only when conditions change (recurrence editor in scope, chrome/notification systems concrete, competitive-positioning pass).
- **Session 3 (2026-05-06) added** (from queue walk):
  - Completing a scheduled recurring item early
  - Pausing a habit without tanking stats
  - Backfilling past logs
  - Customizing per-day times on a recurring item
  - Editing one instance vs the whole series
  - Date-bounded course
  - Count-bounded goal
  - Time-and-count goal (either-bounded)
  - Tracking repeated courses with a lifetime aggregate
  - Organizing a project (incl. Gantt path)
  - Installing a tracker module
  - Capturing details when I log
- **Routed elsewhere:** "Voice / NFC / share-sheet capture parity" → not a story, design decision territory; was briefly added to backlog Open design decisions section, since cleaned up by backlog refactor. May want to capture as ADR or `/pm-decision-explore` later.
- **Parked stories** in queue: Calendar clutter, Have-to/want-to/neutral framing, Custom recurrence intervals (every-N / weekday subset / monthly-by-position), Apple Reminders dissection.
- **Parked questions** in queue: pause/resume primitive shape, backfill effect on "last logged" display.

## Workflow notes

- **Skill is now `/pm-user-story-add`** (per 2026-05-06 workflow refactor). Old `/user-stories` slug deprecated. Skill at `.claude/skills/pm-user-story-add/SKILL.md` (or wherever the refactor placed it). Format unchanged.
- **Format crib (locked):**
  - H2 title + one-paragraph factual narrative (no persona backstory)
  - Optional `### Child stories` bullets (skip section if no forks)
  - `### Paths` with each `#### Path:` H4 + `**Path Goal:**` line + compact arrow chain
  - `---` separators between paths within a story
  - General-user voice ("a user wants…")
  - Default short. Match density of "Migraine tracking and reporting."

## Working agreements (from sessions 1-3)

- Workshop drafts in chat first. Sign-off before writing to file.
- "Too detailed" → halve word count.
- Don't north-star-check during drafting (that's `/pm-decision-explore`).
- Stories surface gaps; don't commit to fill them. Inline `*(X: TBD.)*` flags. Gaps inventory at end when ≥3 surface.
- Per-walk loop: ask "story / park / drop" on each queue entry. Don't draft until "story."

## What's next

Active queue empty. Two natural ways to resume:

1. **User names a fresh scenario.** Same workshop pattern (chat → trim → write).
2. **Walk parked entries.** Revisit if any of these conditions arrive:
   - Recurrence editor in scope → unpark "Custom recurrence intervals."
   - Chrome / notification systems concrete → unpark "Have-to / want-to / neutral framing."
   - Competitive-positioning pass → unpark "Apple Reminders dissection."
   - Calendar / dashboard render decisions land → unpark "Calendar clutter."

## Suggested startup prompt for new chat

> Resume user-stories drafting (temp wrap 2026-05-06). Read `docs/sessions/user-stories-handoff.md` for state. Active queue is empty; either I'll name a fresh scenario or we'll unpark a queue entry. Don't draft until I say which.

## Files touched across sessions

- `docs/user-stories.md` — 28 stories, format-locked.
- `docs/sessions/M1-user-stories-backlog.md` — active queue empty; 2 parked questions + 4 parked stories remain.
- `.claude/skills/pm-user-story-add/SKILL.md` (renamed from `user-stories/SKILL.md` in 2026-05-06 workflow refactor).
- `docs/sessions/user-stories-handoff.md` — this file.
