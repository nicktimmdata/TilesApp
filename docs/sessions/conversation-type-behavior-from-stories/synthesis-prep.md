# Synthesis prep — Window A + Window B per-story reviews complete

**Written:** 2026-05-12 (Window A close)
**Purpose:** Entry point for next agent doing walk-end synthesis. Both windows' per-story reviews are done; this doc catalogs outputs, flags divergences, and lists synthesis tasks.

---

## Resolution log — 2026-05-12 (synthesis session)

**D5 resolved.** Original framing ("Window A fragment-array vs Window B per_event pds") was wrong — Window A's fragment-array (compositional sources from story 17) and Window B's per_event override pds (story 19) solve different problems and don't compete.

- **Q1 fragment-array (compositional sources)** → **deferred to brainstorm queue** (`untouched`). Walk when scheduling-UX work surfaces (likely M1-S7 or M2 module install). M1-S6.5 keeps current single-rule `pd-recurrence` shape. Brainstorm-queue entry "Schedule fragment grammar — pd-recurrence as fragment array" remains.
- **Q2 per-occurrence override (story 19)** → **RETRACTED 2026-05-13** — earlier draft claimed `pd-occurrence_skip` dropped + skip → `lifecycle:occurrence_skipped`. Retracted. Window B's original lock restored as-is:
  - `pd-occurrence_actioned_at` (per_event, date).
  - `pd-occurrence_skip` (per_event, number).
  - `pd-occurrence_note` (per_event, text).
  - Series-split = dec-0016 lineage clone (unchanged).
  - **Forward-shift architecture (move a future occurrence's time/date before it materializes) unresolved.** Reopened as brainstorm-queue entry "Occurrence-level scheduling exceptions" — pinned 2026-05-13. Question is whether all per-occurrence exception data (skip, time-shift, note, forward-edit) shares one primitive shape (all per_event pds vs all lifecycle vs hybrid) — needs fresh-context walk.

**D1-D4, D6-D7** — trivial reconciliations applied inline 2026-05-12 (this session). Window A entries amended; cross-cutting locks list updated in `running.md` State block; M1-S6.5-prep + data-model.md propagated for the event_type vocab + pd-bound drop + auto-archive view-semantics + 8-behavior catalog.

**Side-quest spawned:** `adr-status-accepted-principles` — new ADR status for "principle locked / specifics open" ADRs. dec-0014 flagged as exemplar (its 3-channel event_type carve-out was under-explored). Not blocking M1-S6.5; runs in parallel.

**Still pending (NOT this session — separate chats):**
- List-behavior brainstorm explore (gates S6.5 `behavior_types[list]` seed; currently marked BLOCKED in M1-S6.5-prep).
- dec-0017 status flip (held at `draft` until ADR-status side-quest resolves).
- Big structural rewrites: `data-model.md` §"User-facing primitives" 3 → 8 entries; `CONTEXT.md` §4 same; `ui-map.md` NEW creation-entries section.

---

## Status

| Window | Range | Per-story review doc | Per-window handoff | Status |
|---|---|---|---|---|
| A | 11-18 | `review-windowA.md` | (this doc + entries inline) | **COMPLETE 2026-05-12** |
| B | 19-26 | (entries in `walk-resumed-windowB.md` + handoff) | `handoff-walk-resumed-windowB.md` | **COMPLETE 2026-05-12** |

Conversation NOT wrapped. Synthesis happens in a fresh window.

---

## Reading order for synthesis agent

1. **This doc** (synthesis-prep).
2. **`handoff-walk-resumed-windowB.md`** — Window B's per-story tally + cross-cutting locks + pending walk-end work list.
3. **`review-windowA.md`** — Window A's per-story review entries (stories 11-18).
4. **`walk-resumed-windowA.md`** + **`walk-resumed-windowB.md`** — raw walks (evidence, don't mutate per protocol rule 3).
5. **`running.md`** `## State` cross-cutting locks block (especially Window B's #1 amend, #6 amend, #8a/b/c additions).
6. **`docs/decisions/0018-notification-trigger-architecture.md`** — NEW from Window B, status:open, blocks M1-S8.
7. **`docs/brainstorm-queue.md`** top entries (2 new from this resume session):
   - "Schedule fragment grammar — pd-recurrence as fragment array" (Window A, 2026-05-12)
   - "List behavior — full management surface" (existing, extended by Window B 2026-05-12)

---

## Per-story unified tally

| # | Story | Window A tag | Window B tag | Status |
|---|---|---|---|---|
| 11 | Family chores | NONE | — | aligned; minor amend needed (see Divergences) |
| 12 | Meal planning | OPEN → **NONE (composition)** | — | aligned; awaits list-behavior brainstorm gating |
| 13 | Grocery shopper | NEW PROPERTY (M2-deferred) | — | aligned |
| 14 | Complete early | NONE | — | aligned; minor amend needed (see Divergences) |
| 15 | Pause habit | NONE (Interruption Event primitive M2) | — | aligned |
| 16 | Backfill | NONE | — | aligned |
| 17 | Multi-slot | **OPEN → BRAINSTORM** | — | brainstorm queued ("Schedule fragment grammar") |
| 18 | Custom intervals | NONE (grammar extension) | — | aligned; absorbed by fragment-array reframe |
| 19 | Edit one vs series | — | NEW PROPERTY | aligned w/ fragment-array reframe (story 17) — verify |
| 20 | Date-bounded course | — | NEW BEHAVIOR + NEW PROPERTY | aligned |
| 21 | Count-bounded goal | — | NEW BEHAVIOR | aligned |
| 22 | Time-and-count goal | — | NONE (compose 20+21) | aligned |
| 23 | Lifetime aggregate | — | NONE | aligned |
| 24 | Project | — | OPEN-routed (brainstorm gating) | depends on list-behavior brainstorm |
| 25 | Module install | — | NONE (module = template, dec-0016) | aligned |
| 26 | Per-log capture | — | NONE | aligned |

---

## Divergences requiring synthesis call

### D1. `pd-bound` drop (Window B lock #1) vs `pd-bound` referenced in Window A entries

**Window B locked:** `pd-bound` DROPPED entirely. Presence of `date-bounded` / `count-bounded` in `behaviors[]` is canonical signal per NS-4. Migration 008 seed loses `pd-bound` row.

**Window A entries affected:**
- `review-windowA.md` story 11 — `pd-bound (per_item, text — none/date/count, default none for chore)` listed in per_item properties.
- `review-windowA.md` story 14 — `pd-bound (existing)` listed in per_item properties.

**Resolution:** trivial — Window A entries inherit from `walk-resumed-windowA.md` which predates Window B's drop lock. **Accept Window B's drop**; amend Window A entries at synthesis. No semantic conflict.

### D2. `pd-week_view_mode` (Window A story 14 new open Q) vs `pd-ui-*` convention (Window B lock #3)

**Window B locked:** Per-item UI state = `pd-ui-*` property_def family.

**Window A surfaced (story 14):** new open Q for `pd-week_view_mode` (per_item, enum: `compressed` | `expanded`) governing week-view render policy for high-frequency recurring items.

**Resolution:** rename to `pd-ui-week_view_mode` per Window B convention. Same property, conforms to family prefix. No semantic conflict.

### D3. Tile-occurrence 1:1 principle (Window A story 14) — Window B did not surface

**Window A locked (story 14):** "Visible tile = one occurrence." Slot-resolution dissolves at tap-time; moves to render-time.

**Window B:** did not surface or contradict.

**Resolution:** principle stands; verify against Window B's story 19 (single-instance edit) work — should be compatible. Add to walk-end synthesis cross-cutting locks.

### D4. Interruption Event primitive (Window A story 15) — Window B did not surface

**Window A drafted (story 15):** Interruption Event = Calendar Event item w/ `scheduled` (date range) + `pd-pause_scope` + optional `is_system` flag. Unifies pause + EXDATE + excused. Two creation paths (top-down picker + ad-hoc bottom-up), one storage shape.

**Window B:** did not surface or contradict.

**Resolution:** M2 primitive. Confirm compatibility w/ Window B's dec-0018 (notification triggers) — Interruption Event may interact w/ `alertable` (don't fire alerts during pause window). Park to M2 backlog at synthesis.

### D5. Schedule fragment array reframe (Window A story 17, brainstorm) — Window B story 19 collapsed independently

**Window A reframed (story 17):** `pd-recurrence` = array of schedule fragments (source + period + schedule + validity window). Per-instance override = fragment w/ tight validity. Story 19 inherits same primitive.

**Window B story 19:** NEW PROPERTY tag — 3 per_event override pds (`pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`). Series-split = dec-0016 lineage.

**Resolution:** **POTENTIAL CONFLICT.** Two different shapes for per-instance override storage:
- Window A: fragment in `pd-recurrence` array w/ valid_from = valid_to = override_date (per_item).
- Window B: per_event property_defs on `action_logs` (per_event).

Synthesis must reconcile. Reads:
- Window A: override IS the schedule fragment (rule for that one occurrence).
- Window B: override IS event data (this specific occurrence had its `actioned_at` shifted / was skipped / has a note).

Possibly compatible — fragment defines the rule shift, per_event pds record the actual log behavior. But warrants explicit reconciliation. Brainstorm "Schedule fragment grammar" should answer this.

### D6. Auto-archive collapse (Window B lock #2) vs Window A entries

**Window B locked:** Auto-archive collapses to view semantics. `done` derivation flips on `complete OR windowClosed OR targetReached`; dashboard filters `WHERE NOT done`. No automatic `lifecycle:archived` event. Drops cross-cutting "auto-archive cluster" rule.

**Window A entries:** no direct auto-archive scope. No conflict.

### D7. List behavior brainstorm gate (Window B lock #4) vs Window A list-touching stories

**Window B locked:** S6.5 `behavior_types[list]` seed BLOCKED on brainstorm; `pd-deadline_propagation` BLOCKED.

**Window A entries affected:**
- Story 12 (meal-as-list) — `list` behavior usage.
- Story 13 (grocery list) — `list` behavior usage.

**Resolution:** flag both stories' M1 surface as **gated on list-behavior brainstorm exploration** (Window B's gate applies). Note in synthesis. No semantic conflict; sequencing dependency only.

---

## Cross-cutting locks established this resume session (2026-05-12)

From Window A:
- **Tile-occurrence 1:1 principle** (story 14).
- **Interruption Event primitive** unifies pause + EXDATE + excused (story 15, M2).
- **Backfilled-marker = cycle-relative** for scheduled items; non-applicable for non-scheduled (story 16).
- **Schedule fragment array reframe** for `pd-recurrence` (story 17, brainstorm queued).
- **Canonical pd rename:** `pd-event_type → pd-purchase_kind` (stories 12 + 13 cross-story).
- **People primitive = own table (M2)** — no items↔people circularity (story 11).

From Window B (per their handoff lock list):
- **`pd-bound` DROPPED entirely** (lock #1).
- **Auto-archive = view semantics** (lock #2).
- **`pd-ui-*` per-item UI state convention** (lock #3, added to CONTEXT.md §7).
- **S6.5 `behavior_types[list]` BLOCKED on brainstorm** (lock #4).
- **Module storage = template extension via dec-0016** (lock #5).

---

## Synthesis tasks (consolidate w/ Window B's "Pending walk-end work")

1. **Reconcile D1-D7 divergences above.** Most are trivial; D5 (override storage) is the genuine architecture call.
2. **Run `/pm-brainstorm-explore "schedule-fragment-grammar"`** — gates story 17 + 19 lock + likely M1-S6.5 `pd-recurrence` shape.
3. **Run `/pm-brainstorm-explore "list-behavior-full-management"`** — gates S6.5 `behavior_types[list]` seed + story 12 + 13 + 24 list-surface decisions (already-pinned brainstorm entry).
4. **Reconcile cross-cutting amendments into decision docs** (per Window B handoff pending #2):
   - dec-0014 §"Resolved refinements" — drop `pd-bound` from canonical examples; clarify auto-archive view-semantics.
   - dec-0017 handoff line 70 — soft-bound semantics → `done` derivation, not auto-archive.
   - dec-0013 — `done` predicate accepts `complete OR windowClosed OR targetReached`.
   - dec-0016 — note stock-vs-user template distinction deferred M2.
5. **dec-0017 status flip** `draft → accepted` after Window A review reconciled.
6. **Canonical doc batch rewrites** (per Window B handoff #4):
   - `docs/data-model.md` §"User-facing primitives" + §4 behaviors catalog.
   - `CONTEXT.md` §4 same.
   - `docs/ui-map.md` NEW creation-entries section + dashboard `WHERE NOT done` filter.
   - `docs/decisions/0013/0014/0015/*.md` amendments.
   - `docs/sessions/M1-S6.5-prep.md` migration 006/008 seed reshape.
   - **NEW W/A artifacts:** add Tile-occurrence 1:1 principle to ui-map.md or decision; Interruption Event primitive to backlog/M2; backfilled-marker rule to M1-S6.5-prep "Use-case-locked conventions"; canonical pd rename `pd-event_type → pd-purchase_kind` to data-model.md if it survived anywhere.
7. **Backlog adds** (per Window B handoff #5 + Window A new):
   - Stock-vs-user-template distinction primitive (M2).
   - People primitive M2 (own table, no items circularity).
   - Permissions model layer M2 (separate from people-table).
   - Self-as-person M2 (single-user "me" becomes row when multi-user lands).
   - Interruption Event primitive M2 (scope grammar, system-row visibility flag, promotion UX).
   - Module install seeds per-event property_defs (story 25 + 12 + 13 cross-link).
8. **Consolidate Window A + Window B tally** into a unified architecture-impact summary at walk-end.

---

## Files touched this resume session (Window A, 2026-05-12)

- `docs/sessions/conversation-type-behavior-from-stories/review-windowA.md` — NEW. Per-story review entries for stories 11-18.
- `docs/sessions/conversation-type-behavior-from-stories/synthesis-prep.md` — NEW (this file).
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — `## Sub-docs` index updated to list review-windowA + review-windowB + this synthesis-prep.
- `docs/user-stories.md` — `### Suggested architecture (2026-05-12)` subsections added to stories 11, 12, 13, 14, 15, 16, 17, 18.
- `docs/brainstorm-queue.md` — NEW entry "Schedule fragment grammar — pd-recurrence as fragment array" at top.

---

## What did NOT happen this session

- Conversation NOT wrapped (synthesis is its own step in fresh window).
- dec-0017 status NOT flipped (waits on synthesis).
- Canonical docs NOT rewritten (walk-end synthesis territory).
- D5 reconciliation (override storage shape) NOT resolved — synthesis decision.
- Brainstorm explores NOT run — synthesis kicks them off.
