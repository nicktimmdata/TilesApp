---
id: 0008
title: NFC tag binding cardinality & mutability
date: 2026-05-06
status: open
sprint: M1-S4.7
revisit_at: M1-S4.7
north_stars: [1, 4]
---

## What's being decided

Whether one NFC sticker maps 1:1 to one item (today), or splits into a tag entity with multiple date-bounded bindings — same shape as `goals`.

## Why now

Migrated from backlog "Open design decisions" 2026-05-06. Labeled as M1-S4.7 in [milestone-plan.md](../milestone-plan.md). Trigger to formalize: when list / label / goal layers stress the 1:1 binding model, OR when "one sticker triggers N items" UX is wanted.

## Options considered

### A — Stay 1:1 (today)

- App: ManageNFCTags row = (UID + bound item). Rebind silently overwrites; no history retained.
- Data: `nfc_tags(tag_uid UNIQUE, item_id)`. Single row per UID.
- North star fit: NS-1 — simple primitive. NS-4 — but rebind loses history (write event has no continuation record).
- Tradeoff: no multi-binding; rebinding clobbers prior intent silently.

### B — Split into tags + bindings (date-bounded)

- App: ManageNFCTags row = one tag (UID + label). Tap → "Edit bindings" screen with multi-select item picker. UID non-editable (physical sticker ID). New UIDs only at "Register new". `handleScan(uid)` loops over `nfc_tag_bindings WHERE tag_id = ?` and writes one `action_log` per binding.
- Data: `nfc_tags(id, tag_uid UNIQUE, label)` + `nfc_tag_bindings(id, tag_id, item_id, started_at, ended_at)` — same date-bounded shape as `goals` (CONTEXT.md §4).
- North star fit: NS-1 ✓ (reuses `goals` date-bounded pattern). NS-4 ✓ (history preserved via `ended_at`).
- Tradeoff: schema migration. Multi-binding UX needs design (right now scan = one log; multi-binding = N logs per scan). Behavior on multi-binding scan needs spec.

## Decision

Pending.

## Reasoning

TBD when resolved.

## Consequences

TBD when resolved.

## Notes

`handleScan(uid)` rewrite: today writes one `action_log` against the bound `item_id`; with split, loops over bindings and writes N logs. Conflict prompt logic stays per-tag (already in code). Migration moves existing `(tag_uid, item_id)` rows into `nfc_tags` + a single binding row each with `started_at = imported_at`.
