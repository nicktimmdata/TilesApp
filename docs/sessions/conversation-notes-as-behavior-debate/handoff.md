# Conversation handoff: notes-as-behavior-debate

Wrapped: 2026-05-16 (permanent)
Running doc: `docs/sessions/conversation-notes-as-behavior-debate/running.md`
Side-quest of: `occurrence-as-item-reframe`

---

## What's done

- Walked pinned brainstorm-queue entry "Notes as behavior — primitive vs property" via `/pm-brainstorm-explore` → `/pm-sidebar` debate mode (Advocate / Skeptic / Judge).
- Judge ruled **B (Skeptic) high-confidence**: `notes` is NOT a behavior; stays as `pd-notes` universal property; `dec-0017` 8-behavior catalog holds; no amendment.
- ADR landed: `docs/decisions/0021-notes-as-property-not-behavior.md` (status `accepted`, `revisit_at: dogfood — predicate-confusion symptom`, north_stars [1, 2, 3]).
- 6 `affected_files` manifest items DONE: brainstorm entry status flipped (corpus), backlog Edge cases watch entry added, conv doc w/ full transcripts, handoff 02:56 Notes tile predicate amended (`user-added` → `pd-notes present`), dec-0017 + dec-0014 cross-links to dec-0021 added.
- Re-open trigger captured in `docs/backlog.md` Edge cases to watch entry "Item-detail composition-predicate confusion (overlapping behaviors)" — re-walk if dogfood surfaces composition-predicate confusion or overlapping-behavior leak.

## What's next

Nothing immediate. Lock holds until dogfood trigger fires. If the symptom listed in the backlog Edge cases entry surfaces (user asks "why is this option here?" after adding behaviors/pds, item w/ 3+ behaviors surprises designer, Note + `pd-checklist` indistinguishable from To-Do), re-open by walking brainstorm entry afresh + revisiting dec-0021 via `/pm-decision-explore` (path: status `accepted` → amend, OR supersede w/ new ADR).

## Files touched

- `docs/decisions/0021-notes-as-property-not-behavior.md` — new ADR (status accepted).
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — 2026-05-16 Notes-section cross-link.
- `docs/decisions/0014-item-property-storage-architecture.md` — 2026-05-16 Notes-section cross-link.
- `docs/design/handoff-drafts/02-item-detail-tiles.md` — Notes tile predicate amended.
- `docs/brainstorm-queue.md` — entry status `exploring` → `dropped` 2026-05-16 + pin auto-stripped.
- `docs/backlog.md` — new Edge cases to watch entry.
- `docs/sessions/conversation-notes-as-behavior-debate/running.md` — new side-quest conv doc w/ full sidebar transcripts.
- `docs/sessions/conversation-occurrence-as-item-reframe/running.md` — `Children:` linkage line added.

## Files to read first (next agent)

1. `docs/decisions/0021-notes-as-property-not-behavior.md` — the lock itself.
2. `docs/sessions/conversation-notes-as-behavior-debate/running.md` `## Sidebar verdicts` — full Advocate / Skeptic / Judge transcripts; carries the "hardest losing arg" (accretion-base asymmetry) honestly named.
3. `docs/backlog.md` Edge cases to watch — re-open trigger.
4. `docs/brainstorm-queue.md` "Notes as behavior — primitive vs property" entry — corpus record w/ original 3 readings + 2026-05-15 design-friction addendum.

## Key locked conventions / decisions

- **`notes` is NOT a behavior.** `behavior_types` catalog holds at 8 (dec-0017 lock #5 unchanged).
- **`pd-notes` is canonical cross-kind property** (`allowed_kinds=[regular, occurrence]`, `defaulted_active_kinds=[regular, occurrence]`). Auto-surfaces in default UI for both kinds.
- **Item-detail composition is predicate-driven** from `items.behaviors[] + present pd-*`. Per-kind "feel" emerges from picker-entry seeding. No `kind→options` catalog.
- **Notes tile predicate** is `pd-notes present` (handoff 02:56), not `user-added`. Picker-created Notes auto-render; cross-kind items w/ note attached also surface tile.
- **"IS a Note" classification** (if it earns rent) reuses `pd-intent`-shape (extend values to include `note`) or system label per dec-0001/0002 — NOT a behavior row.
- **Surface-scoped UI knobs for Notes** (pin-to-top, default visibility, format) route to `object_settings` per dec-0020. NOT `behavior_config.notes` (which doesn't exist).
- **dec-0014 amend 2026-05-14** + **dec-0019 NS-1 win citation** referencing pd-notes as single-def-across-kinds remain load-bearing examples.

## Out of scope (queued separate)

- **`pd-intent` extension to include `note`** — deferred to dogfood. Captured in dec-0021 `open_specifics`. Ship only if "IS a Note" filter / re-find pressure surfaces.
- **System-label alternative for "IS a Note" classification** — sub-decision of pd-intent extension; same dogfood gate.
- **Composition-predicate model adequacy under M1 dogfood** — captured in `docs/backlog.md` Edge cases to watch entry; re-walk brainstorm if symptom surfaces.

## Affected-files verification (Pillar 3)

`dec-0021`:
- ✅ `docs/brainstorm-queue.md#notes-as-behavior-primitive-vs-property` — landed (line 48: `**Status:** `dropped` 2026-05-16` + Judge resolution body).
- ✅ `docs/backlog.md#item-detail-composition-predicate-confusion-overlapping-behaviors` — landed (line 426 heading).
- ✅ `docs/sessions/conversation-notes-as-behavior-debate/running.md` — landed (`## Sidebar verdicts` at line 54 w/ full transcripts).
- ✅ `docs/design/handoff-drafts/02-item-detail-tiles.md` — landed (line 56 Notes tile row: predicate flipped to `pd-notes present`).
- ✅ `docs/decisions/0017-user-facing-creation-taxonomy.md` — landed (line 168 Notes-section 2026-05-16 cross-link to dec-0021).
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` — landed (line 254 Notes-section 2026-05-16 cross-link to dec-0021).

Totals: **6 landed / 0 missed / 0 partial.** Permanent wrap gate clears.

## Drift flags surfaced

None. dec-0021 locks status-quo deliberately — no schema change, no UI primitive add, no NS sharpening triggered. All cross-doc edits captured via `affected_files` manifest (above) and landed during the same walk.

## Suggested startup prompt for new chat

> Reading dec-0021 (notes as property, not behavior). I want to revisit because [SYMPTOM]. Load `docs/decisions/0021-notes-as-property-not-behavior.md`, the backlog Edge cases entry "Item-detail composition-predicate confusion (overlapping behaviors)" in `docs/backlog.md`, and `docs/sessions/conversation-notes-as-behavior-debate/running.md` `## Sidebar verdicts` for full debate context. Then walk whether the lock should amend, supersede, or hold.
