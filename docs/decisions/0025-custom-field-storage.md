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
open_specifics:
  - "Parent-item lifecycle: when parent item is archived or deleted, does pd survive (historical ownership), cascade-delete, or auto-promote-to-shared? Locks at Xc start; default lean = survive, parent_item_id stays as historical ownership marker."
  - "Type picker shape: which types user can pick at custom-field creation (text / number / date / scale 1-5 / yes-no / ...). Locks with design Bundle 3 per dec-0024 key_lock #5."
  - "Flip-to-share UX: in-line toggle on field detail view vs separate 'promote field' action vs nudge prompt when same field is used on 2nd item. Locks at Xc start."
  - "Naming conflict UX when flipping to share — silent rename suggestion vs blocking error vs duplicate allowed. Locks at Xc start."
  - "Whether system can offer 'similar field exists' suggestion at custom-field creation to encourage reuse vs new pd."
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

**Leaves open:** parent-item lifecycle behavior (archive/delete cascade); type picker shape; flip-to-share UI specifics; naming-conflict UX; "similar field exists" suggestion at creation. All listed in `open_specifics`; most lock at S6.13 (Xc) start with design Bundle 3.

## Notes

- Conversation: `docs/sessions/conversation-m1-capture-surfaces-gap/running.md`.
- Graduates brainstorm-queue entry "Per-item pd scoping vs global property_defs" (refines option B with a sharing flag → B′).
- Related: dec-0014 (property_defs as global registry — this ADR amends with new cols); dec-0017 (user-facing creation taxonomy — Tracker is one of the 8 entries that gets the custom-field add UI); dec-0019 (allowed_kinds JSON gate — orthogonal kind-level constraint, B′ adds item-level constraint on top); dec-0020 (pd-ui-* three-tier graduation — same shape as B′'s scoped → shared, applied to UI pds only); dec-0024 (capture-surfaces sequencing — B′ unblocks Xc deliverable #5).
