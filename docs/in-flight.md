# In-Flight

Concept-grain index of what's actively in motion right now. Complements `milestone-plan.md` (sprint-grain) by surfacing deep-dives, parked discussions, and brainstorm threads that span sprints.

**When to scan:** at session start, alongside `git log -10` and the Current Status block in `CLAUDE.md`. Helps answer "where were we?" (Critical Rule #11).

**Maintenance:** update when a deep-dive opens, a parked discussion lands, a brainstorm thread starts, or a sprint prep doc gains a forward-plan note. When something fully resolves (decision locked, story written, schema migrated), remove the entry — it's no longer in flight.

---

## Active deep-dives

- **Type/behavior taxonomy** — `sessions/M1-deepdive-types.md`. 9 user-feel types validated; backend collapses to 3 distinctions. Open: `loggable` rename, kill `checklist`, add `completable`. Gates M1-S7 scope.
- **M1 competitive research walkthrough** — `sessions/M1-competitive-research-walkthrough.md`. Bites 1-12 done. Paused at Bite 13 (NL date input) to design brainstorm infrastructure.

## Parked discussions

Live in `sessions/M1-deepdive-types.md` "Parked discussions" section — resolve when their gating condition lands:

- "Note" as composable layer — resolve after calendar visibility UX
- Calendar visibility default per behavior + override mechanism — in flight
- Event/holiday lifecycle (where mom's birthday goes when March 9 passes) — in flight
- Schema debate: behaviors model vs nullable fields — resolve after user-feel taxonomy settles
- Item motivation framing (have-to / want-to / neutral) — resolve when chore module / family-mode lands
- Full chore support readiness — primitives plan — resolve when chore-mode lands
- Antibiotic two-layer + behavior-conflict cases (date-bounded vs count-bounded vs either-bounded; scheduled vs due) — needs worked examples in user stories
- Project = list of todos / mini sprint — defer to `user-stories.md` when ready
- Candidate NS-9: progressive disclosure / cognitive load — escalate via `/decision` when EditItem behavior-management UI lands

## Forward-plan notes by sprint

Sprint prep docs that have accumulated forward-plan notes (Critical Rule #12):

- `sessions/M1-S7-prep.md` — TBD on read
- `sessions/M1-S8.1-prep.md` — TBD on read
- `sessions/M1-S8.2-prep.md` — TBD on read
- `sessions/M1-S9-prep.md` — TBD on read
- `sessions/M1-S10-prep.md` — Today/Anytime/Someday framing (system-tag direction; TickTick Inbox parallel)

## Active brainstorm threads

Entries with status `exploring` in `brainstorm-queue.md`. Currently: none.

## Story queue

`sessions/M1-user-stories-backlog.md` — narrative-shaped queue for stories not yet written into `user-stories.md`. Walked when `/user-stories` runs.

---

*Update when a deep-dive opens or closes, a parked discussion resolves, a forward-plan note lands, or a brainstorm thread starts. Remove fully-resolved items.*
