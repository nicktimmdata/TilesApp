# M1 R&D / Deepdive Arc — Handoff

Pick up the larger M1 research-and-design arc. Side-quest off this thread (workflow refactor) lives in `docs/sessions/workflow-refactor-handoff.md`.

**State on handoff (2026-05-05):** Steps 1-2 of the original plan complete. Step 3 partial. Steps 4-6 open. Multiple new threads opened during execution. Sprint plan for M1-S7 (Goals) still TBD — gated on Step 4 surgery + Step 5 notes/reminders.

---

## The arc — original plan + current state

This arc was framed up-front as a 6-step deep-dive *before* M1-S7 (Goals) implementation. The premise: we need to settle item types — both backend and user-facing — before applying goals on top, otherwise S7 risks landing on shifting ground.

### Original plan (recovered from terminal, 2026-05-05)

1. **Settle the core framework question** — is a "type" a backend distinction (different behavior, different log semantics) or a UI distinction (same data, different template/view)? Working hypothesis: types are creation presets only. After creation, item is just behaviors + config. Test against edge cases.
2. **Competitive research** — survey Todoist, Things 3, Notion, Linear, Apple Reminders, TickTick. Find where they draw hard type lines vs where they use config/view. Pattern recognition exposes load-bearing vs cosmetic distinctions.
3. **Walk each type through the framework** — for each of the 9 types: different interaction → behavior; different data shape → behavior or config; different render only → display config; just different filter → view template.
4. **Settle 3 surgery items** — kill `checklist`? rename `recurring_habit` → `loggable`? add `completable`?
5. **Decide scope for notes and reminders** — both are edge cases. Notes don't event-source. Reminders are child-items. Defer both to M2, or design minimal M1 version.
6. **Write ADRs + update sprint plan**.

### Status

| Step | State | Detail |
|---|---|---|
| 1 | ✅ done | `M1-deepdive-types.md` "Resolutions reached this session" — 9 types are USER-FEEL categories not backend types; tags + views drive differentiation; backend reconciliation not required for two types to feel distinct (per NS-3 user mental model wins) |
| 2 | ✅ done | Research file `M1-competitive-research.md` covers 10 apps incl. user's own HabitNow workflow. Walkthrough doc `M1-competitive-research-walkthrough.md` confirmed all 20 bites (2026-05-05). Captures into deepdive parked / forward-plan / brainstorm queue / backlog along the way |
| 3 | 🟡 partial | Pre-research mapping in deepdive "Collapse analysis" table + "Proposed revised behavior set (7)" — sound after research, but the formal 4-question pass per type wasn't redone. Honest gap: confirm nothing broke under research findings |
| 4 | 🔴 open | 3 surgery items still listed in deepdive "Open questions" without sign-off. Pre-research recommendation: kill `checklist` (it's `list` + display style), rename `recurring_habit` → `loggable` (more accurate), add `completable` (covers To-Do gap nothing else fills) |
| 5 | 🔴 open | Notes leaning M2 deferral (text field on items covers 80%); Reminders confirmed as child-item pattern not standalone type. Not formally locked |
| 6 | 🔴 open | No ADRs drafted yet. M1-S7 (Goals) plan still TBD per `milestone-plan.md`. Sprint can't start cleanly until Steps 4-5 settle |

---

## Side-quests opened during execution

These are NOT in the original 6-step plan but came out of the work and need acknowledgment.

### Workflow refactor (open, in another handoff)

Triggered by user noting they're "scattered." Plan finalized + signed off, **not yet executed.** See `docs/sessions/workflow-refactor-handoff.md` for full detail. Six steps covering: workflow.md anchor index, idea-type extension on brainstorm queue, `/forward-plan` skill, conversation handoff convention + `/start-conversation` skill + drafts-to-files behavior, in-flight.md slim-down, parked-discussions migration.

### Brainstorm infrastructure (built today, 2026-05-05)

Working primitives. Not in original plan.

- `docs/brainstorm-queue.md` — project-grade home for raw concepts. Status legend.
- `docs/in-flight.md` — concept-grain index (will slim during workflow refactor Step 5).
- `.claude/skills/queue-brainstorm/SKILL.md` — workshops + writes a queue entry.
- `.claude/skills/brainstorm-feature/SKILL.md` — walks one entry through structured thought-partnering.

### Brainstorm entries seeded (4, all `untouched`)

From competitive research walkthrough captures. Need eventual `/brainstorm-feature` walks before they can promote to story / decision / backlog.

1. **Per-person organization + hierarchy + color resolution (TickTick-style)** — top-level-org label with master color, tag/smart-tag color overrides, hierarchical aggregation.
2. **Smart tags / tag groups — rule-based auto-assignment** — text-match / label-combo / time / behavior rule grammar. Tightly coupled with #1.
3. **Person / role assignment — assignee, subject, responsible party** — first-class `person` entity decoupled from app user; multiple role kinds. Coupled with #1.
4. **Quick views / custom dashboards — user-composed mini-apps** — user assembles items into custom mini-app surfaces. Includes "Mode" concept (e.g. "Shopping Mode") as activation-rule layer.

Note: #1, #2, #3 likely walk as one combined session (person → top-level-org axis → smart-tag color overrides). #4 is downstream of all three.

### Parked discussions (live in deepdive doc)

All 10 entries live in `M1-deepdive-types.md` "Parked discussions" section. Routing decision below.

#### Parked items routing

| # | Parked item | Routes to | Reason |
|---|---|---|---|
| 1 | "Note" as composable layer | **Step 5** (notes & reminders scope) | Step 5 explicitly addresses notes; this is the open notes question |
| 2 | Calendar visibility (default per behavior + override mechanism) | **Step 3** (type-walk re-confirm) | Behavior config decision on `scheduled`; needed before M1-S7 |
| 3 | Event/holiday lifecycle (where mom's birthday goes when March 9 passes) | **Step 3** (type-walk re-confirm) | Same `scheduled` behavior territory |
| 4 | Schema debate: behaviors model vs nullable fields | **Future** — defer | Meta decision; doesn't block M1-S7. Re-raise when feature density grows. Could land as `idea` in brainstorm queue once that exists. |
| 5 | Item motivation framing (have-to / want-to / neutral) | **Future / brainstorm queue** | M2+ chore module / family-mode territory; framework already supports as config flag |
| 6 | Full chore support readiness (primitives plan) | **Future** — already validated | Confirmed primitives ready; nothing to do until chore-mode lands. Reference exists in backlog "Tracker modules" entry |
| 7 | Antibiotic two-layer + behavior-conflict cases (date/count/either-bounded; scheduled vs due) | **Step 3** (type-walk re-confirm) + **user stories** | Behavior-combo semantics inform Step 3; concrete examples already queued in M1-user-stories-backlog |
| 8 | Project = list of todos / mini-sprint plan | **Already routed** — M1-user-stories-backlog | Walked when `/user-stories` runs |
| 9 | Candidate NS-9: Progressive disclosure / cognitive load | **Future / `/decision` trigger** | Fires when EditItem behavior-management UI lands (M1-S7+ or M2). Not now. |
| 10 | Circle back: explain user's original logic + how behaviors model works | **Conversational — anytime** | Meta-task; user request to walk through schema model. Not blocking. |

**Net effect:** items 1, 2, 3, 7 absorb into Steps 3+5 — these are the parked items that actually *block* the M1-S7 unblock. Items 4-6, 9-10 are properly future / non-blocking. Item 8 already routed.

### Forward-plan notes by sprint (from walkthrough)

- `M1-S10-prep.md` — Today / Anytime / Someday framing (system-controlled tag, TickTick Inbox parallel)

### Stories queued (from walkthrough)

In `M1-user-stories-backlog.md` — written for the `/user-stories` skill to walk later. Includes:

- Complete-recurring-early — setting / behavior (tap-anytime vs slot-bound)
- Calendar clutter
- Temporary suspend / pause for accurate stats
- Backfill past logs
- Custom intervals + per-instance differences
- Edit one instance vs whole series
- `loggable` + `completable` three completion models
- Antibiotic two-layer
- Project = list of todos
- Have-to / want-to / neutral framing
- Migraine module / bird tracker / period tracker
- Per-log metadata
- Apple Reminders dissection
- Voice / NFC / share-sheet capture parity

### Backlog adds (from walkthrough)

- Tracker modules — bundled view + per-log metadata + custom render (M2+)
- Sharing / permissions model — M2 family-mode

### User feedback memories created

- `feedback_think_smart_not_simple.md` — don't artificially cut features when richer is just a parameter on existing primitive

---

## What "where were we" looks like

If a fresh chat asks "where were we" on this arc:

- **Closed:** type-vs-behavior framework (Step 1), competitive research file + walkthrough (Step 2). Resolutions captured in deepdive doc.
- **Half-finished:** type-by-type formal walk (Step 3) — pre-research mapping holds but should be re-confirmed against research findings.
- **Blocking the next sprint (M1-S7 Goals):** Steps 4 + 5. Need `/decision` calls on:
  - Schema surgery: kill `checklist`? rename `recurring_habit` → `loggable`? add `completable`?
  - Notes scope: M2 defer or M1 minimal version?
  - Reminders scope: confirmed child-item pattern, but does M1 ship it?
- **Not started:** ADRs (Step 6). Probably one ADR per surgery item + one for notes/reminders scope.
- **In parallel:** workflow refactor (separate handoff). Brainstorm queue entries waiting. Story queue waiting.

---

## Suggested next moves (in priority order)

These keep M1-S7 as the unblock target.

1. **Re-confirm Step 3 mapping** — read the "Collapse analysis" + "Proposed revised behavior set (7)" tables in deepdive against the research file. If nothing breaks, mark Step 3 done.
2. **Run `/decision` on Step 4** — three surgery items. Likely one ADR per (or one bundled). All three feel like locks rather than open questions at this point.
3. **Run `/decision` on Step 5** — notes scope (M2 defer vs. M1 minimal) and reminders scope (M1 ship the child-item pattern? or defer?).
4. **Step 6 — ADRs + update milestone-plan** — ADRs from Steps 4-5 land in `docs/decisions/`. M1-S7 plan can now be drafted in `M1-S7-prep.md` with surgery + reminders settled.
5. **Then `/start-sprint` for M1-S7 (Goals)** — sprint kicks off with full type/behavior clarity.

Brainstorm queue entries are *not* on the critical path for M1-S7. Walk them when there's appetite or when their topic intersects with an upcoming sprint (e.g. M1-S10 views may pull in smart-tags + per-person-org thinking).

---

## Files to read first (next agent)

In this order:

1. **This file** — full arc state.
2. `CLAUDE.md` — project guidelines + Critical Rules + Current Status block.
3. `docs/NORTHSTAR.md` — for any `/decision` calls coming up.
4. `docs/sessions/M1-deepdive-types.md` — full deepdive doc. Esp. "Resolutions reached this session", "Proposed revised behavior set (7)", "Open questions / decisions pending", and "Parked discussions".
5. `docs/sessions/M1-competitive-research.md` — research file. Esp. "Synthesis" section.
6. `docs/sessions/M1-competitive-research-walkthrough.md` — bite-by-bite log of how the research played against the deepdive resolutions.
7. `docs/in-flight.md` — current state index.
8. `docs/brainstorm-queue.md` — 4 untouched entries.
9. `docs/sessions/M1-user-stories-backlog.md` — story queue for `/user-stories`.
10. `docs/decisions/0001` through `0006` — locked ADRs to NOT re-litigate.
11. `docs/sessions/workflow-refactor-handoff.md` — parallel side-quest, not on M1-S7 critical path.

---

## Open questions to bring into the next chat

- Is the pre-research mapping in deepdive still right post-research, or did anything shift? (Step 3 confirmation gate.)
- Surgery items: any preference on bundling vs. separate ADRs? Both have arguments — bundled is faster, separate keeps the corpus searchable per concern.
- Notes M1 minimal scope: just a `notes` text field on items (already in CONTEXT.md §4) and call it done? Or does anything else qualify as "minimal version"?
- Reminders M1 scope: ship the `alertable` child-item pattern in M1-S8.2 (planned per milestone-plan.md), or defer to M2 entirely? S8.1 (notification infra) is already on the milestone path so the infra lands either way.
- After S7-S9 ship, do brainstorm queue walks slot in before S10 (views) — since smart-tags/per-person-org directly inform views design — or after dogfood week?

---

## Suggested startup prompt for new chat

> Pick up the M1 R&D / deepdive arc. Read `docs/sessions/M1-deepdive-arc-handoff.md` first — it has the original 6-step plan, current state, side-quests, and suggested next moves. We're between Step 3 (partial) and Step 4 (surgery decisions). Walk me through re-confirming Step 3 mapping against the research findings, then we'll run `/decision` on the three surgery items in Step 4 to unblock M1-S7 sprint planning.
