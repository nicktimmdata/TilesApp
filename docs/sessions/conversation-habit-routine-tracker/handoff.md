# Conversation handoff: habit-routine-tracker

Wrapped: 2026-05-11 (permanent)
Running doc: `docs/sessions/conversation-habit-routine-tracker/running.md`

---

## What's done

- **3-primitive split locked.** Routine / Tracker / Habit are 3 distinct user-facing primitives w/ user's mental model as ground truth (NOT 1 word w/ 3 aliases, NOT a spectrum).
- **Schema lean locked.** `intent` property on item, single value (`tracker XOR habit`), user-picked at creation, user-editable. Habit and Tracker share behaviors (`loggable + per-log fields`); intent gates feature surfacing.
- **Goals-vs-intent decoupled.** Goals attach to either intent. Bird tracker w/ "100 species" goal stays tracker. Goal-presence ≠ habit-ness.
- **Composition rule.** Don't compose intent on one item. Two items nested via `item_memberships` (reuse existing membership table, no new relationship_type column).
- **Number-input capture surfaced** as foundational gap. Tracking items need "enter a number," not "+1 count." Foundation: Cluster D (per-log structured fields, story 26).
- **Doc-wide terminology sweep complete.** 2 agent passes — 9 edits across formal docs (CONTEXT.md, data-model.md, decisions/0012, design/README.md), 14 edits across use-case docs (user-stories.md, brainstorm-queue.md, ui-map.md, backlog.md). `recurring_habit` behavior literal left for M1-S6.5 rename sprint.
- **New artifacts:** user story "Child stats tracking" added to user-stories.md; backlog Needs-triage entry "Single-number tracker preset" added.

## What's next (routed at permanent wrap)

- **Related-items relation Q** → captured in drift flags #2 / #3 below. Next data-model.md edit (any sprint touching schema docs) pulls in the lock (reuse `item_memberships`, no new relationship_type column) + open differentiator question (list-w/-members vs routine-w/-members). No separate routing.
- **3-primitive ADR** → DONE. `docs/decisions/0015-intent-routine-tracker-habit-split.md`, status `accepted`, NS-1/2/3.
- **Goals story (M1-S7) intent framing** → routed to `docs/sessions/M1-S7-prep.md` Forward-plan note [2026-05-11]. S7 entry walk picks it up.
- **Historical paired-synthesis revisit** → no-action. Sessions/ docs are history per CLAUDE.md; their tracker-vs-habit leans now stale but they're frozen-in-time corpus, not load-bearing.
- **Preset architecture (drift flag #4)** → no-action this thread. Captured w/ user lean inline in drift flag below; revisits when creation-surface UI work starts.

## Files touched

- `docs/sessions/conversation-habit-routine-tracker/running.md` — Drafts section populated w/ session locks + open Qs.
- `docs/user-stories.md` — new "Child stats tracking" story + 10 habit→routine/tracker/item renames + catalogue line.
- `docs/backlog.md` — new Needs-triage entry "Single-number tracker preset" + 1 rename.
- `docs/brainstorm-queue.md` — 2 habit→routine/tracker renames.
- `docs/ui-map.md` — 1 habit→tracker rename ("heatmap for habits").
- `CONTEXT.md` — 5 edits (new "User-facing primitives" subsection, behavior-list reframe, examples).
- `docs/data-model.md` — 2 edits (new "User-facing primitives" header w/ 3-primitive table).
- `docs/decisions/0012-pause-resume-primitive-shape.md` — 1 cross-ref note.
- `docs/design/README.md` — 1 annotation distinguishing behavior identifiers from user-facing primitives.

## Files to read first (next agent)

1. `docs/sessions/conversation-habit-routine-tracker/running.md` (this thread's running doc — ## Drafts has full session locks)
2. `CONTEXT.md` §4 "User-facing primitives" subsection (canonical 3-primitive table)
3. `docs/data-model.md` "User-facing primitives" header (canonical table mirror)
4. `docs/user-stories.md` "Child stats tracking" + "Capturing details when I log" (Cluster D foundation)
5. `docs/backlog.md` Needs-triage "Single-number tracker preset" + Build-when "Tracker modules"

## Key locked conventions / decisions

- **3 user-facing primitives, not 1 or "spectrum":** Routine (`scheduled + completable`, "did you do it"), Tracker (`loggable + per-log fields, intent=tracker`, "what happened"), Habit (`loggable + per-log fields, intent=habit`, "change future behavior").
- **`intent` property on item** = single value, `tracker XOR habit`, user-picked at creation, editable. Does NOT compose.
- **Goals attach to either intent.** Bird tracker w/ goal counter-example.
- **Number is a per-log-field type** (Cluster D), distinct from "+1 count" loggable.
- **Related items = reuse `item_memberships`.** No new table, no new relationship_type column. UI may surface as "add related habit"; storage = membership row.
- **Habit-only features:** streaks, accountability nudges, goal-meeting affordances, progress-to-target.
- **Tracker-only features:** correlation analytics, heatmaps, life-list, timeline-by-severity.

## Out of scope (queued separate)

- **Single-number tracker preset** → `docs/backlog.md` Needs-triage.
- **Child stats tracking** user story → `docs/user-stories.md`.
- **Tracker modules** broader bundling pattern → `docs/backlog.md` Build-when (pre-existing, this thread fed examples).
- **Per-log structured fields (Cluster D primitive)** → existing user story "Capturing details when I log" + M1-S6.5-prep work.
- **`recurring_habit` → `loggable` behavior rename** → M1-S6.5 sprint scope (pre-existing).
- **Paired-synthesis / parent walk doc updates** for tracker-vs-habit distinction → deferred (history docs per CLAUDE.md).

## Drift flags surfaced

- `docs/decisions/` — **Candidate ADR**: `0015-intent-routine-tracker-habit-split.md`. The intent lock is load-bearing for a chunk of M1+ features (goals, presets, analytics). Currently lives in conversation Drafts + 2 catalogue subsections. ADR would canonicalize.
- `docs/data-model.md` — Needs explicit `intent` property entry in `items` table or `item_properties` mapping. Currently only the prose primitive table added; schema-level field not specified.
- `docs/data-model.md` — "Related items" relation lock (reuse `item_memberships`) needs explicit documentation. Open Q on what differentiates routine-w/-members vs list.
- `docs/decisions/` — Tracker-modules (backlog) + intent split together imply a decision on **preset architecture**: are Routine/Tracker/Habit/Single-number-tracker creation entries separate presets, or one universal `+ Item` form w/ behavior + intent picker? **User lean 2026-05-11: not critical, hybrid w/ preset-default — all options have predefined behaviors; may collapse one or two for user feel, or expand for intuitiveness. Skip ADR for now; revisit when creation-surface UI work starts.**
- `docs/NORTHSTAR.md` — No tension. NS-1 (reusable) supported (habit/tracker share behaviors). NS-3 (mental model) supported (user picks intent). NS-2 (earn complexity) honored (no new tables, reuse memberships).

## Suggested startup prompt for new chat

> Resume `habit-routine-tracker` conversation. 3-primitive split (Routine / Tracker / Habit) is locked w/ `intent` property gating habit-vs-tracker; full session locks in `docs/sessions/conversation-habit-routine-tracker/running.md ## Drafts`. Doc terminology sweep complete across formal + use-case docs. Next: decide on ADR for the intent split (candidate `0015-intent-routine-tracker-habit-split.md`), explicit schema-level `intent` field placement in data-model.md, and preset-architecture question (separate presets per primitive vs universal form w/ behavior+intent picker).
