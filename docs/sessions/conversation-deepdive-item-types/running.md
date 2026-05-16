# Conversation: deepdive-item-types

Started: 2026-05-06
Last resumed: 2026-05-16

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Retro-open.** Pre-existing corpus lives in `docs/sessions/M1-deepdive-types.md` (old naming convention — predates `conversation-{slug}.md` pattern). Treat that file as the canonical record; this doc anchors the resume + forward motion.

**Topic:** Resolve user-facing item-type taxonomy vs backend behaviors. Output gates M1-S7+ scope.

**Sibling thread (closed):** `M1-competitive-research-walkthrough.md` (wrapped 2026-05-05). All 20 bites resolved; captures fed back into deepdive parked discussions, brainstorm-queue, backlog, S10-prep forward-plan.

**Resolutions reached (per `M1-deepdive-types.md` "Resolutions reached this session"):**
1. 9 PDF types are user-feel categories, not backend types (NS-3 wins).
2. 9 types validated as coherent set for user-story exploration (caveats: 3v4 may overlap; type 8 Reminder candidate sub-feature; List intentionally not in 9).
3. 5v6 (Logged Ad-Hoc vs Recurring Tracking) — different user stories, same backend (`loggable`); tags+views differentiate.
4. **Big insight:** "type" lives at user-organization layer (tags + views), not backend. Behaviors=data shape, tags=grouping, views=rendering, type=user-picked bundle at creation.
5. Calendar visibility: two-state boolean confirmed (no null). Default at creation set by behavior.
6. Scratched "behavior-driven vs tag+view-driven vs hybrid" classification — was muddying user-feel discussion.

**Open questions / decisions pending (from old doc):**
- Rename `recurring_habit` → `loggable`? (migration needed)
- Kill `checklist` behavior? (migration needed)
- Add `completable` behavior?
- Notes: `behaviors=[]` item or out-of-scope M1?
- Negative habits: does `goals.direction='lower'` cover UX?
- Trigger-based habits → M3 backlog?
- "On calendar" toggle: item-level config key or `scheduled` config key?

**Parked discussions (9 items in old doc `## Parked discussions`):** items 1-4 stay parked (gated on calendar visibility / user-feel taxonomy); items 5-7 migrated to `brainstorm-queue.md` as `idea` entries; item 8 routed (defer to user-stories.md); item 9 (NS-9 progressive disclosure) → forward-plan in `M1-S7-prep.md`; item 10 (circle back to explain user's logic) = meta-task during deepdive Steps 4-6.

**Inputs:** ItemTypes.pdf (2026-05-04), CONTEXT.md §4, NORTHSTAR NS-1/2/3, `docs/decisions/0001-labels-are-developer-concept.md`.

**Output target:** ADR(s) in `docs/decisions/` covering type/behavior resolution, revised M1-S7 scope, forward-plan notes in relevant prep docs.

**Where we are right now:** Resuming deepdive 2026-05-06 in fresh chat. Walkthrough sibling complete; ready to drive types→ADR(s) and S7 scope. Old-naming `M1-deepdive-types.md` remains source-of-truth for parked items + history; new working state lives here.

**Children:** type-behavior-from-stories (started 2026-05-06) — side-quest walk through all 25 user-stories to populate the 4 output catalogs (types / behaviors / properties / derivations). Drives M1-S6.5 cleanup-sprint planning phase. See `conversation-type-behavior-from-stories/running.md`.

---

## Parked

_(none — see `M1-deepdive-types.md` ## Parked discussions for the 9-item corpus)_

---

## Drafts

- [2026-05-06] Decision 0013 — Derivations registry pattern (`docs/decisions/0013-derivations-registry.md`, status: open, **Pinned: 2026-05-06**). Captures current guess: registry confirmed needed (Part 1 accepted in principle), materialization strategy is the live open question (Option A pure functions default, Option D hybrid promotion when pressure appears). Hand-authored during this conversation; refine via `/pm-decision-explore` at S7 entry. Index updated. Forward-plan note added to `M1-S7-prep.md`. Workflow.md extended to include `decisions/*` (status:open) in pin schema.

---

## Held

_(none)_

