# In-Flight

Concept-grain index of what's actively in motion right now. Complements `milestone-plan.md` (sprint-grain) by surfacing deep-dives, parked discussions, and brainstorm threads that span sprints.

**When to scan:** at session start, alongside `git log -10` and the Current Status block in `CLAUDE.md`. Helps answer "where were we?" (Critical Rule #11).

**Maintenance:** update when a deep-dive opens, a parked discussion lands, a brainstorm thread starts, or a sprint prep doc gains a forward-plan note. When something fully resolves (decision locked, story written, schema migrated), remove the entry — it's no longer in flight.

**Note (2026-05-05):** workflow refactor will rewrite this as a pointer-only index with skills as sole writers. See `docs/sessions/workflow-refactor-handoff.md` Step 5.

---

## Active conversation handoffs

- **M1 R&D / deepdive arc** — `sessions/M1-deepdive-arc-handoff.md`. Steps 1-2 done; Step 3 partial; 4-6 open. Blocks M1-S7.
- **Workflow refactor** — `sessions/workflow-refactor-handoff.md`. Plan signed off; not yet executed. Side-quest off main arc.
- **User-stories buildout** — `sessions/user-stories-handoff.md`. Iterative drafting of `docs/user-stories.md` one scenario at a time. 16 stories so far (M1 features + 5 scenarios). Resumes on user-named scenario or by walking `M1-user-stories-backlog.md`.

## Active deep-dives

- **Type/behavior taxonomy** — `sessions/M1-deepdive-types.md`. 9 user-feel types validated; backend collapses to 3 distinctions. Open: `loggable` rename, kill `checklist`, add `completable`. Gates M1-S7 scope. **Routed via deepdive-arc handoff Steps 4-6.**

## Closed (this session, 2026-05-05)

- ~~**M1 competitive research walkthrough**~~ — `sessions/M1-competitive-research-walkthrough.md`. All 20 bites resolved. Captures routed to: deepdive parked / brainstorm queue / forward-plan notes / story queue / backlog. Walkthrough status table holds the audit log.

## Forward-plan notes by sprint

Sprint prep docs that have accumulated forward-plan notes (Critical Rule #12):

- `sessions/M1-S7-prep.md` — gated on deepdive arc Steps 3-5; "Plan: TBD"; will scope after surgery decisions land.
- `sessions/M1-S8.1-prep.md` — scope sketched (`expo-notifications` infra). Open questions: permission denial path, cold-start re-scheduling. Handoff from S7 expected.
- `sessions/M1-S8.2-prep.md` — scope sketched (reminder UX over S8.1 infra). Gated on deepdive (reminder modeling). Open: ad-hoc vs recurring reminders for M1, "reviewed" state, dashboard surfacing.
- `sessions/M1-S9-prep.md` — minimal stub (JSON export). Gated on S7 + S8 shipping.
- `sessions/M1-S10-prep.md` — Today/Anytime/Someday framing forward-plan note (system-tag direction; TickTick Inbox parallel) added 2026-05-05.

## Active brainstorm threads

Entries with status `exploring` in `brainstorm-queue.md`. Currently: none.

`untouched` entries (4): Per-person organization + hierarchy + color resolution; Smart tags / tag groups; Person / role assignment; Quick views / custom dashboards. **Off the M1-S7 critical path** — walk later when topic intersects an upcoming sprint or appetite arises.

## Story queue

`sessions/M1-user-stories-backlog.md` — narrative-shaped queue for stories not yet written into `user-stories.md`. Walked when `/user-stories` runs.

---

*Update when a deep-dive opens or closes, a parked discussion resolves, a forward-plan note lands, or a brainstorm thread starts. Remove fully-resolved items.*
