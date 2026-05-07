# Conversation: type-behavior-from-stories

Started: 2026-05-06
Parent: docs/sessions/conversation-deepdive-item-types.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Purpose.** Side-quest spinoff of `deepdive-item-types`. Walk all 25 user-stories in `docs/user-stories.md` to populate four output catalogs that drive M1-S6.5 (type/behavior cleanup) implementation. End-state: `data-model.md` + `ui-map.md` (or new `item-types.md`) + decision 0013 + `behavior_types` schemas all reflect the synthesized truth, ready for S6.5 code work.

**Locked axes (from parent deepdive plan walk):**
- **Walk traversal:** story-by-story, linear through `user-stories.md`. Burn fast through closed stories ("fits existing behaviors"); spend depth on the ~18 with `Gaps surfaced` sections.
- **Output shape:** matrix doc as working artifact (lives in this convo's `## Drafts`), then split into canonical homes when complete.
- **Scope:** all 25 stories, not just gappy ones — closed stories validate the existing-behavior coverage.
- **Output placement:**
  | # | Output | Lands in |
  |---|---|---|
  | 1 | User-facing types | `ui-map.md` section OR new `docs/design/item-types.md` (decide during walk) |
  | 2 | Behaviors catalog | `data-model.md` §4 |
  | 3 | Properties (config schemas) | Code — `behavior_types` seed migration + JSON Schema entries (lands in S6.5 code phase) |
  | 4 | Derivations | Decision 0013 (transition to `accepted`) + `data-model.md` note + `src/derivations/` scaffold (lands in S6.5 code phase) |

**Sprint home:** [M1-S6.5-prep.md](M1-S6.5-prep.md). This convo's matrix outputs feed that sprint's scope; S6.5 implementation phase consumes the synthesized catalogs.

**Anchors carried forward from parent deepdive (already settled):**
- 3 backend behavior anchors: `loggable` (renamed from `recurring_habit`), `scheduled`, `completable` (NEW). Plus supporting: `list`, `alertable`, `countable` (may collapse).
- "Type" = derived from `behaviors[]` array + config presence, not a stored column.
- 9 PDF user-types collapse to ~5 user-facing creation entries: `+ Note` · `+ To-Do` · `+ Event` · `+ Tracked Item` · `+ Habit`. Reminder TBD.
- `done` = derived, not stored. Catalogued as derivation per decision 0013.

**Where to start (resume entry).**
1. Open `docs/user-stories.md` at top.
2. For each H2 story: extract behaviors needed, properties needed, derivations needed. Closed story = one-line entry. Gappy story = depth pass.
3. Write into the matrix in `## Drafts` (story = row, columns = behaviors / properties / derivations / user-type / notes).
4. After all 25 stories walked: split matrix into the 4 canonical homes per the placement table.
5. Update decision 0013 to `accepted` once registry shape locks. Update behavior_types seed migration plan in S6.5-prep.

**Open questions to resolve during walk:**
- Final placement: `ui-map.md` section vs new `docs/design/item-types.md`?
- Should `countable` survive as standalone behavior, or collapse to `loggable` config?
- Reminder taxonomy — standalone type or sub-feature of another?
- Bound-completion (date / count / either) — config on `completable` (lean) vs new behaviors? (Cluster A from parent deepdive)
- Per-log metadata primitive (Cluster D from parent) — `items.features` JSON now, promote to `field_types` later? Confirm during walk.

---

## Parked

_(none)_

---

## Drafts

**Matrix template (populate story-by-story during walk):**

| Story (H2) | User-type at creation | Behaviors needed | Properties (config keys) | Derivations needed | Notes / gaps |
|---|---|---|---|---|---|
| _row per story_ | | | | | |

Once full — split into the 4 canonical homes.

---

## Held

_(none)_
