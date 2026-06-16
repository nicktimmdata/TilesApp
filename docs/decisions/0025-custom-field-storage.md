---
id: 0025
title: Custom-field storage — parent-scoped property_defs with locked-to-parent flag
date: 2026-05-17
status: accepted
summary: User-defined custom fields live in the global property_defs registry alongside system pds, distinguished by two new columns — parent_item_id (FK items, NULL = system) and locked_to_parent (BOOL, true = scoped owner-only, false = shared). User-created pds default scoped; flipping the flag promotes to shared. Single registry preserves NS-1; ownership metadata gives clean per-item creation UX without a second table. Graduates brainstorm-queue entry "Per-item pd scoping vs global property_defs" (option B′, refining the earlier B with an explicit sharing flag).
key_locks:
  - "Custom fields = rows in existing property_defs table; no new table. Migration adds 2 cols: parent_item_id (UUID FK items, NULL allowed) + locked_to_parent (BOOL, DEFAULT true at user-create-time, NULL/false for system pds)."
  - "System pds (pd-tap, pd-count_target, pd-notes, etc.): parent_item_id = NULL, locked_to_parent = false. Always shareable across items per existing allowed_kinds gate."
  - "User-created pds: parent_item_id = creating-item's id, locked_to_parent defaults true. Visible only as candidate for parent item's per-log-fields config until flipped."
  - "Uniqueness constraint: (name, parent_item_id) — same name allowed across different parents; collisions checked against shared-pool (parent_item_id IS NULL OR locked_to_parent = false) at flip-to-share time."
  - "Sharing path: user flips locked_to_parent → false on a custom pd; name-collision check runs against shared pool; if pass, pd surfaces as global candidate (subject to allowed_kinds). No migration of historical values needed."
  - "Resolves brainstorm-queue entry 'Per-item pd scoping vs global property_defs' (untouched → resolved). User's B′ proposal refines the earlier B (owner_item_id only) by adding the sharing-flag → simpler promotion mechanic, no separate table."
  - "Unblocks dec-0024 Xc deliverable #5: custom-field definition UI on Tracker creation. Add-field form uses Xa form-row primitives (RadioRow for type, NumRow for range, TextAreaRow for name); writes new property_defs row with parent_item_id + locked_to_parent=true."
  - "Type picker shape (Xc lock per Amendment 2026-05-19): 5 types ship in Xc — scale / number / text / multi-tag / yes-no — matching `docs/design/project/Build-a-Tracker.html` v2 FIELD_TYPES catalog. Storage maps per dec-0014 typed value cols: scale→value_num (clamped), number→value_num, text→value_text, multi-tag→value_json (json_array), yes-no→value_num (0/1). Date type deferred (storage supports via value_date; UI ships post-Xc). Single-tag merged into multi-tag (UI may cap max=1 when needed)."
  - "Flip-to-share UX surface (Xc lock per Amendment 2026-05-19): scope chooser MOVED from in-line builder rows → Settings 'Manage log fields' surface per `Build-a-Tracker.html` v2 locked direction. Settings surface ships POST-Xc (M1-S6.15+ design-swap slot for Settings, OR M2). Xc creates `locked_to_parent=true` custom fields only — NO flip UI in Xc. Custom fields stay scoped to parent for the entire Xc dogfood window; promotion to shared lands when Settings surface ships."
open_specifics:
  - "Parent-item lifecycle: when parent item is archived or deleted, does pd survive (historical ownership), cascade-delete, or auto-promote-to-shared? DEFERRED to dogfood-week-1 per Amendment 2026-05-19 — default lean LOCKED: pd survives, parent_item_id stays as historical ownership marker. Archive of parent does not touch parent_item_id; delete of parent (rare) leaves pd orphaned with original parent_item_id intact (no cascade, no auto-promote)."
  - "~~Type picker shape: which types user can pick at custom-field creation (text / number / date / scale 1-5 / yes-no / ...). Locks with design Bundle 3 per dec-0024 key_lock #5.~~ RESOLVED 2026-05-19 per Amendment: 5 types in Xc (scale / number / text / multi-tag / yes-no) per `Build-a-Tracker.html` v2 FIELD_TYPES. Date deferred to post-Xc. See key_lock #8."
  - "~~Flip-to-share UX: in-line toggle on field detail view vs separate 'promote field' action vs nudge prompt when same field is used on 2nd item. Locks at Xc start.~~ RESOLVED 2026-05-19 per Amendment: Settings 'Manage log fields' surface ships post-Xc (M1-S6.15+ or M2). Xc creates locked_to_parent=true only — no flip in Xc. See key_lock #9."
  - "Naming conflict UX when flipping to share — silent rename suggestion vs blocking error vs duplicate allowed. DEFERRED with flip-to-share to dogfood-week-1 / Settings-surface sprint per Amendment 2026-05-19. Default lean LOCKED: block at flip-time with explicit collision-error message (no silent rename, no duplicate). Resolves at Settings-surface sprint start."
  - "Whether system can offer 'similar field exists' suggestion at custom-field creation to encourage reuse vs new pd. DEFERRED to dogfood-week-1 per Amendment 2026-05-19 — SKIP V1. Default = no suggestion engine; collision detection lives only at flip-to-share time. Revisit if dogfood shows duplicate-field proliferation across items."
affected_files:
  - "docs/decisions/0014-item-property-storage-architecture.md — Amendment 2026-05-17 (custom-fields): property_defs gains parent_item_id + locked_to_parent cols; uniqueness rule (name, parent_item_id); shared-pool definition."
  - "docs/decisions/0024-capture-surfaces-sequencing.md — Amendment 2026-05-17: Xc adds deliverable #5 (custom-field definition UI on Tracker creation) per dec-0025."
  - "docs/brainstorm-queue.md — entry 'Per-item pd scoping vs global property_defs' graduates from status: untouched → resolved-by-dec-0025."
  - "docs/sessions/M1-S6.13-prep.md — sprint scope adds deliverable #5 (custom-field definition UI) per dec-0025."
  - "docs/data-model.md — property_defs section: add parent_item_id + locked_to_parent columns + uniqueness rule (announce-first edit, defer to Xc start)."
  - "migrations/017-property-defs-ownership.sql — new migration adding 2 columns (lands in S6.13 Xc)."
sprint: M1-S6.13
revisit_at: dogfood-week-1
north_stars: [1, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How user-defined custom fields (e.g. "PSI start" on a Filled Tires tracker, "Mood 1-5" on a Mood tracker, "Sleep hours" on a Sleep tracker) live in the data layer alongside system property_defs.

## Why now

ADR 0024 (capture-surfaces sequencing) was locked 2026-05-17 with Xc deliverables covering stock property capture (pd-intent, pd-count_target, pd-checklist, per-log-fields sheet) but NOT user-defined custom-field creation. User flagged the gap immediately after dec-0024 landed — custom fields are a category-leader expectation for trackers (NS-3 mental model: "name your tracker, define what it measures"), and the dogfood Filled Tires example (Practice Organizer F5 seed, 2026-05-17) already needs PSI start/end fields that today have no creation path.

The brainstorm-queue entry "Per-item pd scoping vs global property_defs" (created at F5 walk, status: untouched) framed two shapes. User now proposes a refined third (B′) that resolves both shapes' downsides.

## Options considered

### A — Stay global, scope via naming convention

- **App:** user adds custom pds (e.g. `pd-psi_start`) to global registry; `behavior_config.per-log-fields.fields` per item lists which pds appear in the post-tap sheet. No per-item scoping at the pd level.
- **Data:** zero schema change. `property_defs` stays global; naming convention does practical scoping.
- **North star fit:** NS-2 ✓ (no new structure). NS-1 ✓ (single registry). NS-3 ✗ ("create custom field for THIS item" has no UX home; collisions surface accidentally).
- **Tradeoff:** cheapest now; user-creation UX is awkward — pd registry view conflates system and user fields; collisions between two items' "temperature" go undetected until they collide in the global list.

### B — Per-item pd scoping via owner_item_id column

- **App:** custom field visible only to owning item; collision-free namespacing.
- **Data:** new column `owner_item_id` on `property_defs` (nullable; NULL = system). No sharing mechanism — cross-item reuse would require manual duplicate creation or a separate promote operation.
- **North star fit:** NS-3 ✓ (clean per-item creation UX). NS-1 ✗ (loses reuse path — same field across items = duplicate pds).
- **Tradeoff:** schema cost without a sharing path; if temperature genuinely belongs on 5 thermal trackers, user creates 5 pds.

### B′ — Per-item pd scoping + locked-to-parent sharing flag

- **App:** user creates custom field on Tracker A → field visible only to Tracker A (locked). User can flip "share across items" → field promotes into shared pool, becomes a candidate for other items per allowed_kinds. Naming collision checked at flip time.
- **Data:** two new columns on `property_defs` — `parent_item_id` (FK items, NULL = system) + `locked_to_parent` (BOOL, defaults true for user-created; false/NULL for system). Uniqueness rule: (name, parent_item_id). Shared-pool predicate: `parent_item_id IS NULL OR locked_to_parent = false`.
- **North star fit:** NS-1 ✓✓ (single registry with promotion path; no duplicate creation needed for shared fields). NS-3 ✓ (creation UX scoped to current item; sharing is an explicit user action). NS-2 ✓ (2 cols, no new table).
- **Tradeoff:** flip-to-share UX needs design (in-line toggle vs separate promote action); name-collision handling at flip; modest schema cost.

## Decision

**Option B′.** Two new columns on `property_defs` (parent_item_id, locked_to_parent). User-created pds default scoped to their parent; user explicitly flips the flag to share.

## Reasoning

NS-1 (reusable, modular) is the deciding factor: B′ preserves a single property_defs registry, which is the dec-0014 lock, while giving user-created fields a clean ownership story. The sharing-flag mechanic resolves B's NS-1 weakness (no reuse path) at the cost of two columns instead of one. NS-3 (user mental model wins) is satisfied because the creation surface is naturally scoped — user adds a field "to this Tracker," not "to the global pd registry" — which matches how users think about custom fields in Airtable / Notion / etc. NS-2 (earn complexity) is respected: the alternative table for user-pds would be heavier, and the brainstorm-queue evidence (Filled Tires PSI fields are a dogfood blocker) earns the two-column cost.

## Consequences

**Commits to:** two new property_defs columns; uniqueness rule (name, parent_item_id); a flip-to-share UI flow; collision-check logic at flip time; Xc gains a 5th deliverable (custom-field definition UI on Tracker creation, lands in S6.13).

**Forecloses:** Option A's zero-schema path (we accept the schema cost). Forecloses pure per-item separation (no separate user_property_defs table). Forecloses naming-convention-only scoping.

**Leaves open:** parent-item lifecycle behavior (archive/delete cascade); naming-conflict UX; "similar field exists" suggestion at creation. All listed in `open_specifics` with explicit default-leans, revisit_at: dogfood-week-1. (Type picker shape and flip-to-share UX surface are now locked — see key_locks #8/#9 and History 2026-05-19.)

## Notes

- Conversation: `docs/sessions/conversation-m1-capture-surfaces-gap/running.md`.
- Graduates brainstorm-queue entry "Per-item pd scoping vs global property_defs" (refines option B with a sharing flag → B′).
- Related: dec-0014 (property_defs as global registry — this ADR amends with new cols); dec-0017 (user-facing creation taxonomy — Tracker is one of the 8 entries that gets the custom-field add UI); dec-0019 (allowed_kinds JSON gate — orthogonal kind-level constraint, B′ adds item-level constraint on top); dec-0020 (pd-ui-* three-tier graduation — same shape as B′'s scoped → shared, applied to UI pds only); dec-0024 (capture-surfaces sequencing — B′ unblocks Xc deliverable #5).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

## Amendment — 2026-05-19 (Xc dispatch — type picker + flip-to-share UX locks; deferred specifics)

Surfaced during M1-S6.14 `/pm-sprint-start` Step 2 triage 2026-05-19. Prep doc forward-plan note (2026-05-18) listed 4 open_specifics as "lock before Xc dispatch": parent-item lifecycle, type picker shape, flip-to-share UX, naming-conflict UX. Plus open_specific #5 (similar-field suggestion). Bundle 4 design read (`Build-a-Tracker.html` v2 + `builder-{core,flows,entry,simple}.jsx` per `docs/design/project/CLAUDE.md` §2 lock provenance) resolves two; the other three carry explicit defaults + defer to dogfood-week-1.

**Resolved (new key_locks):**

- **#8 Type picker shape.** Xc ships 5 types matching `Build-a-Tracker.html` v2 FIELD_TYPES catalog: scale / number / text / multi-tag / yes-no. Storage mappings (per dec-0014 typed value cols): scale → `value_num` (clamped to configured min/max), number → `value_num` (with optional unit string), text → `value_text` (single-line), multi-tag → `value_json` (json_array of strings drawn from a per-field options list), yes-no → `value_num` (0/1 toggle). Date type deferred: storage layer supports via `value_date`, but UI ships post-Xc when a real per-log-field date use case earns it (existing `pd-tap` timestamp already covers most "when did this happen" needs). Single-tag merged into multi-tag — UI may cap to one selection if a field's options list intent is single-choice, but no separate type row.
- **#9 Flip-to-share UX surface = Settings, post-Xc.** Scope chooser MOVED out of in-line builder rows in v2 design (per locked v2 direction in `docs/design/project/CLAUDE.md` §2: "canonical v2 Quieter shell + Flow B in `builder-flows.jsx`"). New surface = Settings → "Manage log fields" (`ManageLogFields` mock in `Build-a-Tracker.html`). This surface ships POST-Xc — slot TBD (likely M1-S6.15+ during the Settings design swap, OR M2 if other surfaces sequence ahead). Xc creates `locked_to_parent=true` custom fields only; flip-to-share UI does not exist in Xc. Custom fields stay scoped to their parent item through the entire Xc dogfood window. Promotion + collision-check lands when the Settings surface ships.

**Deferred specifics (explicit defaults, revisit_at: dogfood-week-1):**

- **Parent-item lifecycle (open_specific #1)** — DEFAULT LEAN LOCKED: pd survives parent archive/delete. `parent_item_id` stays as historical ownership marker even after the parent is gone. Archive of parent: no touch. Delete of parent (rare in Phase 1 — items aren't hard-deleted by default per archive-first model): pd remains orphaned with the original `parent_item_id` intact; no FK cascade, no auto-promote. Revisit if dogfood shows orphaned pds creating UX noise (registry pollution, ⋯-menu surface duplicates, etc.).
- **Naming-conflict UX (open_specific #4)** — DEFERS with flip-to-share. Locks at Settings-surface sprint start. DEFAULT LEAN: block at flip-time with explicit collision-error toast ("A shared field named X already exists — rename to share, or keep scoped"). No silent rename, no duplicate allowed in shared pool. Per-parent collisions already blocked by (name, parent_item_id) uniqueness — different concern.
- **Similar-field suggestion (open_specific #5)** — SKIP V1. No suggestion engine at custom-field creation. Collision detection lives only at flip-to-share time. Revisit only if dogfood-week-1 shows users creating duplicate-by-naming fields across items (e.g. 5 trackers each with their own "temperature" field they didn't realize was shareable).

**Reason.** NS-1 (reusable, modular) favors locking the type list at the design-locked 5 — date + single-tag are NS-2 over-reach without a real dogfood signal. NS-7 (don't ship gaps that drown out dogfood signal): flip-to-share UX is genuinely two-mental-models (in-line toggle vs separate Settings action), and the v2 design has already adjudicated this — defaulting to the Settings surface is honest scope. NS-6 (local-first, dogfood-first): the 3 deferred specifics are all post-creation lifecycle/UX concerns where dogfood pain teaches more than pre-locks; explicit defaults prevent indecision-paralysis without forcing a wrong lock.

**Implication.**

- Code plan: Xc custom-field add form has 5-type RadioRow (scale / number / text / multi-tag / yes-no). No flip-to-share toggle. No "similar field" suggestion at creation. No date picker.
- Schema: no change. dec-0025 column shape stays as-is. UI gates `locked_to_parent` at `true` for all user creates in Xc.
- Settings "Manage log fields" surface = new sprint slot post-Xc. Naming-conflict UX locks at that sprint start.
- dogfood-week-1 sweep checks: orphaned pds visible in registry? Duplicate-by-naming custom fields across items? Type-picker missing any obvious type? Each is a revisit trigger.

**Out of scope of this amendment** (still tracked):
- Settings "Manage log fields" surface itself — separate sprint slot.
- Date type ship — separate decision when use case earns it.
- M2 module install flow (out of M1 per prior amendments).

**Frontmatter updates this amendment:** 2 new key_locks (#8 type picker + #9 flip-to-share scope); 3 open_specifics gain explicit default-lean text + 2 strikethrough resolutions.
