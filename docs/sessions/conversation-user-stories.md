# Conversation: user-stories

Started: 2026-05-06 (retro-open — sessions 1-3 wrapped 2026-05-06 under old `user-stories-handoff.md`; renamed to `conversation-user-stories-handoff.md` and resumed under correct slug)

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Drafting narrative user stories into `docs/user-stories.md`. Independent docs work, not a sprint.

**Through session 3 (2026-05-06):**
- `docs/user-stories.md` has 28 stories — M1 features (built S1-S6, planned S7-S10), 5 scenario stories from sessions 1-2 (Friday logoff, Migraine, Family chores, Basic meal planning, Grocery shopper companion), and 12 stories migrated from the queue in session 3.
- Old queue file `docs/sessions/M1-user-stories-backlog.md` deleted 2026-05-06; remaining parked content migrated into `## Parked` below.
- Session 3 added: completing scheduled recurring item early, pausing a habit without tanking stats, backfilling past logs, customizing per-day times on a recurring item, editing one instance vs whole series, date-bounded course, count-bounded goal, time-and-count goal (either-bounded), tracking repeated courses with a lifetime aggregate, organizing a project (incl. Gantt path), installing a tracker module, capturing details when I log.
- Routed elsewhere: "Voice / NFC / share-sheet capture parity" → not a story, design-decision territory. May want `/pm-decision-explore` later.

**Format crib (locked):**
- H2 title + one-paragraph factual narrative (no persona backstory).
- Optional `### Child stories` bullets (skip section if no forks).
- `### Paths` with each `#### Path:` H4 + `**Path Goal:**` line + compact arrow chain.
- `---` separators between paths within a story.
- General-user voice ("a user wants…").
- Default short. Match density of "Migraine tracking and reporting."

**Working agreements (sessions 1-3):**
- Workshop drafts in chat first. Sign-off before writing to file.
- "Too detailed" → halve word count.
- Don't north-star-check during drafting (that's `/pm-decision-explore`).
- Stories surface gaps; don't commit to fill them. Inline `*(X: TBD.)*` flags. Gaps inventory at end when ≥3 surface.
- Per-walk loop: ask "story / park / drop" on each queue entry. Don't draft until "story."

**Resume options:**
1. User names a fresh scenario → workshop pattern (chat → trim → write).
2. Walk parked entries — only when triggering condition arrives:
   - Recurrence editor in scope → unpark "Custom recurrence intervals."
   - Chrome / notification systems concrete → unpark "Have-to / want-to / neutral framing."
   - Competitive-positioning pass → unpark "Apple Reminders dissection."
   - Calendar / dashboard render decisions land → unpark "Calendar clutter."

Waiting on user to name path before drafting.

---

## Parked

Already routed:
- Pause/resume primitive shape → [ADR 0012](../decisions/0012-pause-resume-primitive-shape.md), status:open (2026-05-06).
- Voice / NFC / share-sheet capture parity → [ADR 0011](../decisions/0011-capture-surface-parity.md), status:open.

### Open questions (await trigger)

_(none — all routed.)_

- ~~Backfill effect on "last logged" display~~ → generalized + routed to `brainstorm-queue.md` as "Dual timestamps — `logged_at` vs `happened_at`" (2026-05-06).

### Parked stories

- ~~Calendar clutter~~ → routed to `brainstorm-queue.md` as `idea` "Calendar clutter — diverge from iCal-style infinite recurrence" (2026-05-06).

- ~~Have-to / want-to / neutral framing~~ → already in `brainstorm-queue.md` as "Item motivation framing"; augmented with dev-sees vs user-feels lens (2026-05-06).

- ~~Apple Reminders dissection~~ → **dropped 2026-05-06.** Most items already routed (Smart Lists → M1-S10, subtasks built, templates → backlog, Siri → M2+, auto-aisle → grocery story). Remaining gaps (section headers, location triggers, tag browser) better captured as discrete `idea` entries if/when they surface as user need. Competitive-positioning is a pass-when-needed lens, not a parked thread.

- ~~Custom recurrence intervals~~ → routed 2026-05-06 to (a) `user-stories.md` "Custom recurrence intervals" + (b) `backlog.md` Needs-triage. Refine to Build-when when recurrence editor lands.

---

## Drafts

_(none)_

---

## Held

_(none)_
