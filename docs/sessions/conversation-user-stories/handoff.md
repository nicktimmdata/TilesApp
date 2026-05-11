# Conversation handoff: user-stories

Wrapped: 2026-05-06 (permanent)
Running doc: `docs/sessions/conversation-user-stories/running.md`

---

## What's done

- **Sessions 1-3 (prior wrap, 2026-05-06):** 28 stories in `docs/user-stories.md` — M1 features (S1-S6 built, S7-S10 planned), 5 scenarios, 12 stories migrated from queue.
- **Session 4 (2026-05-06):** walked all parked queue items end-to-end. Old `M1-user-stories-backlog.md` queue file deleted; content migrated into convo doc Parked section then routed.
- **Routing log (session 4):**
  - Pause/resume primitive shape → [ADR 0012](../decisions/0012-pause-resume-primitive-shape.md), `status: open`. Scaffolded with 4 options (event in `action_logs`, mutable field, behavior config, separate state-machine table). Not walked to resolution.
  - Backfill effect on "last logged" → generalized to brainstorm `brainstorm` (full): "Dual timestamps — `logged_at` vs `happened_at`." 7 prompts, 5 adjacent pointers.
  - Calendar clutter → brainstorm `idea` (lite).
  - Have-to / want-to / neutral framing → already in queue as "Item motivation framing"; augmented with dev-sees-vs-user-feels lens.
  - Apple Reminders dissection → dropped. Most items already routed elsewhere; competitive-positioning is a pass-when-needed lens, not a parked thread.
  - Custom recurrence intervals → user story written + backlog Needs-triage entry.
- **Slug correction:** old `user-stories-handoff.md` renamed to `conversation-user-stories-handoff.md` (this file). Scaffolded `conversation-user-stories.md` as canonical running doc.
- **Stale-reference cleanup:** dropped 4 references to deleted queue file in `docs/workflow.md` + `pm-brainstorm-add` + `pm-brainstorm-explore` skills.

## What's next

- All session-3 open questions and parked stories are now routed. Resume only if:
  1. User names a fresh scenario for a new story.
  2. ADR 0012 (pause/resume) gets walked to resolution → unparks the "Pausing a habit without tanking stats" story (already in `user-stories.md` from session 3, but downstream behavior depends on the decision).
  3. Brainstorm "Dual timestamps" gets walked → may surface schema work (`happened_at` vs `logged_at`).
- Convo doc Parked section now reads as a routing log, not pending work.

## Files touched

- `docs/user-stories.md` — added "Custom recurrence intervals" story (3 paths).
- `docs/backlog.md` — added Needs-triage entry "Custom recurrence intervals — every-N / weekday subset / monthly-by-position".
- `docs/brainstorm-queue.md` — added "Dual timestamps — logged_at vs happened_at" (full); added "Calendar clutter — diverge from iCal-style infinite recurrence" (idea); augmented "Item motivation framing" with 2026-05-06 note (dev-vs-user lens).
- `docs/decisions/0012-pause-resume-primitive-shape.md` — new ADR, status: open.
- `docs/decisions/README.md` — appended row for 0012.
- `docs/sessions/conversation-user-stories/running.md` — new running doc, scaffolded + migrated parked content + routing log.
- `docs/sessions/conversation-user-stories/handoff.md` — renamed from `user-stories-handoff.md`; this file (replaced).
- `docs/sessions/M1-user-stories-backlog.md` — **deleted** (content migrated into running doc).
- `docs/workflow.md` — dropped queue file from `/pm-user-story-add` writers cell.
- `.claude/skills/pm-brainstorm-add/SKILL.md` — dropped queue file from "where to look" list.
- `.claude/skills/pm-brainstorm-explore/SKILL.md` — dropped queue file from list + rewrote example flow.

## Files to read first (next agent)

1. `docs/sessions/conversation-user-stories/running.md` — running doc.
2. This handoff.
3. `docs/user-stories.md` — current corpus.
4. `docs/decisions/0012-pause-resume-primitive-shape.md` — open ADR that gates pause-related stories.

## Key locked conventions / decisions

- Story format crib unchanged from session 3 (H2 + factual narrative + optional Child stories + Paths with `**Path Goal:**` + arrow chain; general-user voice; default short).
- Per-walk loop: ask "story / park / drop" before drafting.
- Workshop drafts in chat, sign off, then write.
- Don't north-star-check during drafting — that's `/pm-decision-explore`.
- Inline `*(X: TBD.)*` for surfaced gaps; full inventory at end when ≥3 surface.

## Out of scope (queued separate)

- ADR 0012 walk (pause/resume primitive) — open in `docs/decisions/`.
- Brainstorm "Dual timestamps" walk — `docs/brainstorm-queue.md`.
- Brainstorm "Calendar clutter" walk — `docs/brainstorm-queue.md`.
- Brainstorm "Item motivation framing" walk — `docs/brainstorm-queue.md`.
- Backlog refinement of "Custom recurrence intervals" → Build-when, when recurrence editor in scope (use `/pm-backlog-explore`).

## Drift flags surfaced

- `docs/data-model.md` — both ADR 0012 (pause as event vs field) and brainstorm "Dual timestamps" (`happened_at` / `logged_at` split) propose `action_logs` schema deltas. Neither locked. No edit needed yet, but the next decision walk on either will likely require a data-model.md update — flag for that walk, not this wrap.
- `docs/NORTHSTAR.md` — ADR 0012 frames mutable-field option as NS-4 violation; no NS update needed (existing NS-4 already covers it). Watch for any future "exception to state-from-events" framing — that *would* be NS-update territory.

## Suggested startup prompt for new chat

> Resume user-stories drafting (temp wrap 2026-05-06, session 4). Read `docs/sessions/conversation-user-stories/running.md` for state and `docs/sessions/conversation-user-stories/handoff.md` for what's done. All session-3 parked items routed; nothing pending unless I name a fresh scenario or want to walk one of the open downstream items (ADR 0012 pause/resume, brainstorm "Dual timestamps", "Calendar clutter", "Item motivation framing"). Don't draft until I say which.
