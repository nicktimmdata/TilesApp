# Conversation handoff: m1-capture-surfaces-gap

Wrapped: 2026-05-18 (permanent)
Running doc: `docs/sessions/conversation-m1-capture-surfaces-gap/running.md`

---

## What's done

- **dec-0024 — Capture-surfaces sequencing** locked (Shape F: 3-sprint S6.11 Xa → S6.12 Xb → S6.13 Xc → S7 Goals). Design bundle cadence locked at 1 bundle / sprint, lead-by-1, bundle-gate. Amended same day for Xc deliverable #5 per dec-0025.
- **dec-0025 — Custom-field storage** locked (option B′: `parent_item_id` FK + `locked_to_parent` BOOL cols on `property_defs`). Graduates the long-standing brainstorm-queue entry "Per-item pd scoping vs global property_defs."
- **dec-0014** amended twice (2026-05-17): capture-surfaces branch (tap-dispatcher gains `promptForField` precedence-leading additive branch) and custom-fields branch (property_defs ownership cols).
- M1-S6.11 anchor decision resolved → path (A) foundation continuation. Xa/Xb/Xc prep docs scaffolded with hard `## Pre-sprint gate (BLOCKER)` sections + forward-plan notes naming the design-bundle gate.
- `docs/milestone-plan.md` M1-S6.5+ Next-line now enumerates Xa/Xb/Xc; S7 dependency reframed from "foundation phase closing" to "S6.13 Xc closing."
- `docs/ui-map.md` gained a Planned (M1) capture-surfaces paragraph.

## What's next

Sprint S6.11 (Xa Foundation) is **BLOCKED on Bundle 1**. The gate is documented at `docs/sessions/M1-S6.11-prep.md` § Pre-sprint gate. Bundle 1 must land in `docs/design/` and be signed off before `/pm-sprint-start M1-S6.11` dispatches.

Source candidate for Bundle 1: `docs/design/handoff-drafts/04-create-item.md` (existing brief for a Claude Design pass — already enumerates the 8 picker entries and per-entry form fields). Likely next move: run a Claude Design pass on handoff-draft 04 + a form-row primitive spec, produce wires + tokens, sign off, then sprint-start.

## Files touched

- `docs/decisions/0024-capture-surfaces-sequencing.md` — NEW, with same-day Amendment for Xc deliverable #5
- `docs/decisions/0025-custom-field-storage.md` — NEW
- `docs/decisions/0014-item-property-storage-architecture.md` — two same-day amendments (capture-surfaces + custom-fields)
- `docs/sessions/M1-S6.11-prep.md` — title + anchor + Xa scope + Pre-sprint gate + forward-plan note
- `docs/sessions/M1-S6.12-prep.md` — NEW (Xb scope + gate + forward-plan note)
- `docs/sessions/M1-S6.13-prep.md` — NEW (Xc scope + gate + forward-plan notes; 5 deliverables incl. custom-field def UI)
- `docs/milestone-plan.md` — Next-line + S7 dependency + Xc summary
- `docs/brainstorm-queue.md` — "Per-item pd scoping" entry graduated to dec-0025
- `docs/ui-map.md` — capture-surfaces Planned (M1) paragraph
- `docs/sessions/conversation-m1-capture-surfaces-gap/running.md` — convo State + Working artifact

## Files to read first (next agent)

1. `docs/sessions/conversation-m1-capture-surfaces-gap/running.md` — convo State + Working-artifact ADR table
2. This handoff
3. `docs/decisions/0024-capture-surfaces-sequencing.md` — sequence lock
4. `docs/decisions/0025-custom-field-storage.md` — custom-field storage lock
5. `docs/sessions/M1-S6.11-prep.md` — Xa scope + Pre-sprint gate
6. `docs/design/handoff-drafts/04-create-item.md` — Bundle 1 source brief

## Key locked conventions / decisions

- Shape F sprint sequence: foundational → broad → narrow. S6.11 Xa → S6.12 Xb → S6.13 Xc → S7 (dec-0024 key_lock #1).
- Design bundle cadence: 1 bundle / sprint, lead-by-1, bundle-gate. Hard-gate on `/pm-sprint-start` dispatch (dec-0024 key_lock #5 + prep-doc gates).
- Custom fields live in the global `property_defs` registry with `parent_item_id` + `locked_to_parent` ownership cols; user-created pds default scoped, flip flag to share (dec-0025).
- Tap dispatcher gains `promptForField` as a precedence-leading additive 4th branch; existing 3-branch precedence (pd-tap / pd-actioned_at / default) unchanged (dec-0014 Amendment 2026-05-17 capture-surfaces).

## Out of scope (queued separate)

- `docs/data-model.md` `property_defs` section update for parent_item_id + locked_to_parent cols — announce-first edit, explicit deferral to Xc start per dec-0025 affected_files.
- `migrations/017-property-defs-ownership.sql` — explicit deferral to S6.13 Xc code per dec-0025 affected_files.
- Bundle 1 production — design pass needed; may pull from in-flight landing+core-screens redesign per dec-0024 open_specifics.
- dec-0025 open_specifics (parent-item lifecycle on archive/delete, flip-to-share UX, naming-conflict UX, type picker shape) — lock at Xc start with Bundle 3, or via `/pm-decision-explore` amendments pre-dispatch (queued as 2nd forward-plan note in `M1-S6.13-prep.md`).

## Affected-files verification (Pillar 3)

**`dec-0024`:**
- ✅ `docs/milestone-plan.md#m1-sprint-slots` — landed (commits `deb5772`, `43ca58d`)
- ✅ `docs/sessions/M1-S6.11-prep.md` — landed (`deb5772`, `8392cbc`)
- ✅ `docs/sessions/M1-S6.12-prep.md` — landed (`deb5772`, `8392cbc`)
- ✅ `docs/sessions/M1-S6.13-prep.md` — landed (`deb5772`, `43ca58d`, `8392cbc`)
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` (capture-surfaces Amendment) — landed (`abedbff`)
- ✅ `docs/ui-map.md` — landed at wrap (this commit)

**`dec-0025`:**
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` (custom-fields Amendment) — landed (`43ca58d`)
- ✅ `docs/decisions/0024-capture-surfaces-sequencing.md` (Xc deliverable #5 Amendment) — landed (`43ca58d`)
- ✅ `docs/brainstorm-queue.md` — landed (`43ca58d`)
- ✅ `docs/sessions/M1-S6.13-prep.md` — landed (`43ca58d`, `8392cbc`)
- ⚠️ `docs/data-model.md` — partial (explicit deferral in manifest text: "defer to Xc start, announce-first")
- ⚠️ `migrations/017-property-defs-ownership.sql` — partial (explicit deferral in manifest text: "lands in S6.13 Xc")

Totals: **10 landed / 0 missed / 2 partial** (both scheduled-deferred to S6.13 Xc per manifest text; not drift).

## Drift flags surfaced

- `CONTEXT.md` / `CLAUDE.md` Current Status — reflects post-S6.10 state; will update at next `/pm-sprint-wrap`. Not a thread drift — sprint-wrap is the canonical writer for those lines.
- No new canonical-doc concerns surfaced outside the affected_files manifests.

## Suggested startup prompt for new chat

> Resume from `docs/sessions/conversation-m1-capture-surfaces-gap/handoff.md` (permanently wrapped 2026-05-18). Next move: produce Bundle 1 (8-picker first-screen wires + 5 form-row primitive tokens — DateTimeRow, NumRow, TextAreaRow, RadioRow, CommaListRow) via a Claude Design pass on `docs/design/handoff-drafts/04-create-item.md`. Sprint M1-S6.11 (Xa Foundation) is hard-gated until Bundle 1 lands in `docs/design/` + sign-off per the Pre-sprint gate in `M1-S6.11-prep.md`. Read order: running.md → handoff.md → dec-0024 → dec-0025 → M1-S6.11-prep.md → handoff-draft 04.
