---
id: 0021
title: Notes as property, not behavior
date: 2026-05-16
status: accepted
summary: Notes stay as `pd-notes` universal property; no `behavior_types` catalog row. dec-0017's 8-behavior lock holds. "IS a Note" classification (if needed) reuses `pd-intent`-shape or system label; surface-scoped UI knobs route to `object_settings` per dec-0020. Locked deliberately to give future re-debate a cite point, not by inertia.
key_locks:
  - "`notes` is NOT added to `behavior_types` catalog — dec-0017 lock #5 holds at 8 behaviors (`scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`)."
  - "`pd-notes` remains the single canonical cross-kind anchor — `allowed_kinds=[regular, occurrence]`, `defaulted_active_kinds=[regular, occurrence]` per dec-0014 amend 2026-05-14. Auto-surfaces in default UI for both kinds; no opt-in friction."
  - "`behavior_config.notes` (default_visibility, pin_to_top, format, alert_attachment, search_indexable) is NOT a thing. Per-(surface × item) UI knobs route to `object_settings` per dec-0020 if dogfood demands them; per-pd UI hints route to `pd-*` defs."
  - "Item-detail surface composition is predicate-driven: tiles + menu options derived from `items.behaviors[] + present pd-*` per `docs/design/handoff-drafts/02-item-detail-tiles.md:44-56`. Per-kind 'feel' emerges from what picker entry seeds at create. No `kind→options` catalog."
  - "Notes tile predicate amends from `user-added` to `pd-notes present` so picker-created Notes auto-render the tile + cross-kind items w/ note attached also surface it."
  - "'+ Note' picker dispatch needs no behavior. DAO call seeds blank item w/ `pd-notes` pre-attached; `defaulted_active_kinds` auto-surfaces in form. Picker entry IS the dispatch primitive; `behaviors[]` is downstream."
open_specifics:
  - "Composition-predicate model adequacy under M1 dogfood load — see `docs/backlog.md` Edge cases to watch entry 'Item-detail composition-predicate confusion (overlapping behaviors)'. Re-walk if symptom surfaces."
  - "`pd-intent` extension to include `note` value (Path C) — deferred. Ship only if 'IS a Note' filter / re-find pressure surfaces in dogfood. If extends, follows tracker/habit mutex pattern per dec-0017 lock #8."
  - "System-label alternative for 'IS a Note' classification (per dec-0001/0002) — picker-driven label vs `pd-intent` property is sub-decision deferred to same dogfood trigger."
affected_files:
  - "docs/brainstorm-queue.md#notes-as-behavior-primitive-vs-property — entry status flipped `exploring` → `dropped` 2026-05-16 w/ Judge resolution + cross-ref to backlog watch. DONE."
  - "docs/backlog.md#item-detail-composition-predicate-confusion-overlapping-behaviors — new Edge cases to watch entry capturing re-open trigger. DONE."
  - "docs/sessions/conversation-notes-as-behavior-debate/running.md — full Advocate / Skeptic / Judge transcripts under `## Sidebar verdicts` for future-thread cite point. DONE."
  - "docs/design/handoff-drafts/02-item-detail-tiles.md — Notes tile predicate amend from `user-added` to `pd-notes present`. DONE."
  - "docs/decisions/0017-user-facing-creation-taxonomy.md — add cross-link to dec-0021 in Notes section; reaffirms Note row at `(text only)`. DONE."
  - "docs/decisions/0014-item-property-storage-architecture.md — add cross-link to dec-0021 reaffirming pd-notes as canonical cross-kind anchor. DONE."
sprint: M1-S6.5
revisit_at: dogfood — predicate-confusion symptom (see backlog Edge cases entry)
north_stars: [1, 2, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

Whether "Note" is its own dispatch surface in the schema (a row in `behavior_types`) or just an item with free-form text attached via a universal property (`pd-notes`). Locking the property-only path deliberately so future re-debate has a cite point rather than re-litigating from scratch.

## Why now

Design-team friction signal surfaced 2026-05-15 (recorded in `docs/brainstorm-queue.md` entry "Notes as behavior — primitive vs property" addendum): item-detail tile and create-item handoffs *felt* like "Note has behavior settings." Sidebar debate via `/pm-sidebar` 2026-05-16 (transcripts in `docs/sessions/conversation-notes-as-behavior-debate/running.md` `## Sidebar verdicts`) ruled status-quo wins. Without explicit lock, the question would re-surface organically — needs a cite point.

## Options considered

### A — Catalog row + property both (Advocate variant 1b)

- **App:** "Note" picker entry behaves as a kind dispatch surface w/ behavior_config controlling pin-to-top, default visibility, format, alert attachment. Item-detail surface gets behavior-shaped tiles + options.
- **Data:** New `behavior_types` row `{name: 'notes', required_properties: ['pd-notes']}`. `pd-notes` stays as universal cross-kind anchor. Two parallel signals — `'notes' IN behaviors` = "IS a Note"; `pd-notes` value present = "HAS notes attached" (orthogonal Qs frame).
- **NS fit:** NS-3 win (mental model "Note is a kind" gets schema home). NS-1 tension (two paths) — Advocate defended as "orthogonal Qs" not "duplication." NS-2 tension — `behavior_config.notes` keys are the load-bearing case.
- **Tradeoff:** Amends dec-0017 lock #5 (9 behaviors). Pays catalog growth cost up-front for hypothetical UI-config keys w/ no current home pressure.

### B — Status quo locked (Skeptic / Judge winner)

- **App:** "+ New → Note" picker entry creates blank item w/ pd-notes pre-attached. Item-detail surface composes from `behaviors[] + present pd-*` — Note's set is identity zone + Notes tile (after predicate amend) only. Adding behaviors / pds (alertable, pd-checklist, scheduled) accretes options + tiles. Per-kind "feel" emerges from composition state.
- **Data:** No schema change. dec-0017 holds at 8 behaviors. `pd-notes` stays as universal property w/ `allowed_kinds=[regular, occurrence]` + `defaulted_active_kinds=[regular, occurrence]` per dec-0014 amend 2026-05-14. Future UI knobs route to `object_settings` per dec-0020.
- **NS fit:** NS-1 win (one classification path). NS-2 win (no catalog row earned absent forcing pressure). NS-3 contested but UX is unchanged ("+ Note" picker entry matches user mental model fine; behaviors[] is invisible).
- **Tradeoff:** "Compose-from-nothing" base for accretion is rhetorically asymmetric w/ "compose-from-Note + completable." Predicate-driven composition may leak complexity as M1 surfaces accrete.

### C — `pd-intent` extension (`pd-intent='note'`) — deferred

- **App:** Same as B, but "IS a Note" becomes a first-class filterable classification mirroring tracker/habit shape from dec-0017 lock #8.
- **Data:** Extends `pd-intent` allowed_values to include `note`. `pd-intent` already a property w/ `allowed_kinds=[regular]`. No new pd, no new behavior.
- **NS fit:** Strengthens NS-3 (explicit classification primitive matches mental model). NS-1 neutral (reuses existing pd).
- **Tradeoff:** Adds value to enum; cuts against dec-0017's "Note ≠ Tracker ≠ Habit are picker primitives, not intent-modes" framing. Ship only if filter / re-find pressure earns it.

## Decision

**B.** Notes stay as `pd-notes` universal property. dec-0017 holds at 8 behaviors. No catalog row. C is deferred as `open_specifics` carve-out.

## Reasoning

Sidebar debate's Judge ruled B high-confidence. Six factual rulings disposed of A's claims: `behavior_config.notes` keys are YAGNI (and `pin_to_top` already lives in `object_settings` domain per dec-0020); empty-behaviors[] IS the accretion base per actual dec-0019 seed shape (zero `notes` behavior in migrations 004/005/007/008/010); filter asymmetry refuted (pd-notes lives in `item_properties` cache, single FK join); design-team intuition was pattern-matching from other picker entries (handoff 04:24 + 02:56 lock Note as text-only by design); "IS a Note" is classification (property/label-shaped, mirrors `pd-intent`), not mechanic (behavior-shaped); picker entry alone provides dispatch (DAO call seeds pd-notes; behaviors[] downstream). Locking deliberately rather than by inertia gives future re-debate a cite anchor and a named revisit trigger.

NS-1 wins (one classification path). NS-2 wins (no catalog growth absent forcing pressure — same shape dec-0017 just used to drop `loggable` 6 days prior). NS-3 framing applies to user-facing surfaces; behaviors[] is invisible to user, so "schema asymmetry" doesn't equal "UX asymmetry."

## Consequences

**Commits to:**

- dec-0017 lock #5 holds at 8 behaviors. Future "should X be a 9th?" decisions cite this ADR as precedent for "earn the catalog row via concrete forcing pressure, not design feel."
- `pd-notes` is the canonical cross-kind property-as-classification-anchor example. Cross-link from dec-0014 amend 2026-05-14.
- Item-detail surface composition is predicate-driven from `behaviors[] + present pd-*`. Per-kind "feel" emerges from picker-entry seeding, not from a `kind→options` catalog.
- Notes tile predicate amends to `pd-notes present` (handoff 02:56) so picker-created Notes auto-render the tile + cross-kind items w/ note attached also surface it.

**Forecloses:**

- `behavior_config.notes` UI-config home. If pin-to-top / default-visibility / format land as real keys, they go to `object_settings` (dec-0020) or `pd-*` defs (dec-0014), not behavior_config.
- Notes-as-kind behavior dispatch in tap-handlers / catalog walks. Gesture-context predicate (dec-0017 lock #5) excludes notes-as-behavior path.

**Leaves open:**

- `pd-intent` extension to include `note` value (Path C). Deferred to dogfood trigger.
- System-label alternative for "IS a Note" classification (picker-driven vs property-driven). Sub-decision of Path C.
- Composition-predicate model adequacy under M1 dogfood load. Re-open trigger captured in `docs/backlog.md` Edge cases to watch.

## Notes

**Walk source:** `docs/sessions/conversation-notes-as-behavior-debate/running.md` carries the full sidebar debate (Advocate / Skeptic / Judge transcripts) under `## Sidebar verdicts`. Brainstorm entry `docs/brainstorm-queue.md` "Notes as behavior — primitive vs property" is the corpus record (status `dropped` 2026-05-16).

**Hardest losing argument (named per Judge):** Accretion-base asymmetry. Advocate's framing — "every other picker entry has a behavior-shaped dispatch surface; Note alone has nothing to accrete onto, so promoting Note → To-Do is a *category* shift not a *composition* extension" — is a real and unflattering observation about the current schema. Skeptic's reply ("empty IS the base") is technically correct per dec-0019's actual seed shape, but rhetorically weaker. If future composition machinery lands in code requiring uniform non-empty starting position, this argument re-enters live. Does not win today (accretion is descriptive, not load-bearing on any current write/read path) but worth naming, not papering over.

**Cross-refs:**

- `docs/decisions/0014-item-property-storage-architecture.md` — pd-notes canonical cross-kind anchor; amend 2026-05-14
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — 8-behavior catalog lock #5; Note picker entry at "(text only)"
- `docs/decisions/0019-occurrence-as-item.md` — accretion frame; pd-notes 1-hop fallback semantics
- `docs/decisions/0020-ui-object-storage.md` — `object_settings` as named home for surface-scoped UI knobs
- `docs/decisions/0001-labels-are-developer-concept.md` + `docs/decisions/0002-labels-default-types-and-seeds.md` — alt classification path (system label)
- `docs/design/handoff-drafts/02-item-detail-tiles.md` — tile predicate model; Notes tile predicate amend needed
- `docs/design/handoff-drafts/04-create-item.md` — Note row at "(text only) | Title, body"
- `docs/backlog.md` Edge cases to watch — `Item-detail composition-predicate confusion (overlapping behaviors)` carries re-open trigger

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
