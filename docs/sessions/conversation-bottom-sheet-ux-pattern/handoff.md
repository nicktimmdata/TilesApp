# Conversation handoff: bottom-sheet-ux-pattern

Wrapped: 2026-05-24 (temp)
Running doc: `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md`
Side-quest of: `conversation-logging-history-tile` (M1-S7.6 phone smoke)

---

## What's done

- Cross-cutting bottom-sheet/keyboard-collision pain framed and routed.
- Design agent shipped mid-fi handoff bundle: `user_inputs/design_handoff_text_entry_redesign/` (README + `Entry Direction.html` mid-fi + `entry-direction.jsx` + `tokens.js`).
- Token audit: 99% match w/ project `src/theme/tokens.ts`; only remap needed is BEHAVIOR_HUE keys (`recurring_habit` → `completable`, `checklist` → `per-log-fields`) per dec-0017.
- Surface audit: scope is **smaller than feared** — 1 Create screen (`src/screens/CreateItem.tsx`) + companion `EditItem.tsx` + 1 stub (`LogDetailSheet.tsx:229`) + `CommaListRow` re-eval. NOT a 10-sheet rewrite.
- ADR `dec-0026` accepted (B' direction): full-screen Create canonical + edit-in-place as single inline pattern; mid-modal + keyboard-aware deferred to dogfood signal. Open specifics carried forward.
- Backlog entry "Bottom-sheet UX pattern — keyboard/textbox flow friction" graduated to dec-0026.

## What's next

- Spin up M1-S8.x sprint (separate from S8.1 notifications) — new prep doc.
- Impl in this order per dec-0026:
  1. Build `CreateItemScreen` shell w/ header (Cancel · hue-chip + title · Save) using existing `behaviorHue` / `behaviorSoftHue` tokens.
  2. Field primitives (`EDField` / `EDFieldLabel` / `EDRowField` / `EDChips` equivalents) — mirror shapes from `entry-direction.jsx`.
  3. One Create variant end-to-end (to-do = slate) — validate architecture.
  4. Remaining 4 variants (field-config swaps).
  5. Wire `LogDetailSheet.tsx:229` Edit stub to full-screen edit route.
  6. Build edit-in-place inline component; pick trigger gesture (open specific) consistently across rename / log / checklist edit.
  7. Retire / re-shape `CommaListRow` — checklist / listItems / trackerCadences move to native field shape in full-screen variant.
- Resolve dec-0026 open_specifics during impl: trigger gesture, Delete location, field-ring shade, multiline grow-vs-fixed.
- Update `docs/ui-map.md` Creation entries section once impl lands.

## Files touched

- `docs/decisions/0026-text-entry-pattern.md` — NEW. Accepted ADR locking text-entry pattern.
- `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — direction received + audit findings + ADR ref.
- `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md` — THIS FILE.
- `docs/backlog.md` — Needs-triage entry graduated to dec-0026.

## Files to read first (next agent)

1. `docs/decisions/0026-text-entry-pattern.md` — locks + open_specifics + affected_files manifest.
2. `user_inputs/design_handoff_text_entry_redesign/README.md` — full design spec (layout, header, fields, states, hue map, tokens).
3. `user_inputs/design_handoff_text_entry_redesign/Entry Direction.html` — mid-fi visual reference (open in browser).
4. `user_inputs/design_handoff_text_entry_redesign/entry-direction.jsx` — exact spacing / layout / hue rules.
5. `src/theme/tokens.ts` — confirm `behaviorHue` + `behaviorSoftHue` records present (audit done; remap keys at impl).
6. `src/screens/CreateItem.tsx` (current impl, to be replaced).
7. `src/screens/EditItem.tsx` (current impl, to be merged into shared screen).
8. `src/components/LogDetailSheet.tsx:229` (Edit stub to graduate).
9. `src/components/forms/CommaListRow.tsx` (MultiPicker pain source — re-evaluate).
10. `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — full audit findings + State.

## Key locked conventions / decisions

- **dec-0026 lock 1:** Full-screen takeover = canonical Create pattern across all item variants + any future entry type.
- **dec-0026 lock 2:** Single `CreateItemScreen` component w/ field-config map per behavior; not 5 separate screens.
- **dec-0026 lock 3:** Header shape: Cancel · hue-chip + title · Save (hue-tinted on dirty). Sticky/fixed.
- **dec-0026 lock 4:** Hue-driven theming via existing `behaviorHue` / `behaviorSoftHue` (no token-add).
- **dec-0026 lock 5:** Inline edit = edit-in-place row pattern. Single pattern. No flag, no A/B.
- **dec-0026 lock 6:** Mid-modal + keyboard-aware reserved; only ship if dogfood signals a surface where in-place fails.
- **dec-0026 lock 7:** `LogDetailSheet` Edit stub → full-screen edit route (reuses `CreateItemScreen` w/ existing-item header variant).
- **Schema-key remap (impl-time):** handoff `BEHAVIOR_HUE` uses retired keys; rewire to project schema v2 (`recurring_habit`→`completable`, `checklist`→`per-log-fields`).

## Out of scope (queued separate)

- M1-S8.1 notifications work — different sprint scope, lives in `docs/sessions/M1-S8.1-prep.md`.
- Date-normalization audit thread (Calendar / Table / attendancePct / actioned_at UTC drift) — own convo, runs in parallel per `CLAUDE.md` Current Status.
- `GoalEditorSheet` / `PerLogFieldsSheet` / `PickerSheet` migration — defer per-surface decision to dogfood signal (dec-0026 leaves open).
- Mid-modal + keyboard-aware patterns — reserved for dogfood-week-1 revisit (dec-0026 `revisit_at`).
- M2 cloud-sync impact on inline-edit conflict resolution — out of M1 scope.

## Affected-files verification (Pillar 3)

`dec-0026` manifest grep results (all impl-pending — expected for an ADR that frames work to come):

- ❌ `src/screens/CreateItem.tsx` — missed (pending impl)
- ❌ `src/screens/EditItem.tsx` — missed (pending impl)
- ❌ `src/components/LogDetailSheet.tsx` — missed (pending impl; line 229 still stub)
- ❌ `src/components/forms/CommaListRow.tsx` — missed (pending impl re-evaluation)
- ❌ `src/components/forms/GoalEditorSheet.tsx` — missed (informational — open question, may not change)
- ❌ `src/components/forms/PerLogFieldsSheet.tsx` — missed (informational — open question, may not change)
- ❌ `docs/ui-map.md` — missed (lands w/ impl)
- ❌ `docs/sessions/M1-S8.x-prep.md` — missed (prep doc not yet opened)
- ✅ `docs/backlog.md` — landed (graduated to dec-0026)

Totals: **1 landed / 8 missed / 0 partial**.

Temp wrap — missed = resume queue for M1-S8.x impl session. No block.

## Drift flags surfaced

- `docs/ui-map.md` — Creation entries section needs rewrite when full-screen Create lands (route navigation replaces bottom-sheet Create surfaces). Already in dec-0026 affected_files.
- `docs/sessions/M1-S8.x-prep.md` — new prep doc needed; not yet opened. Sprint scope separate from S8.1 notifications.
- No NORTHSTAR / data-model / decisions/ drift beyond dec-0026 itself.

## Suggested startup prompt for new chat

> Resume conversation `bottom-sheet-ux-pattern`. ADR `dec-0026` accepted (full-screen Create canonical + edit-in-place inline; mid-modal / keyboard-aware deferred). Ready to start M1-S8.x impl sprint — open prep doc (`/pm-sprint-plan-add` or `/pm-sprint-start`) and begin `CreateItemScreen` shell. Design spec: `user_inputs/design_handoff_text_entry_redesign/`. Token remap at impl: `recurring_habit`→`completable`, `checklist`→`per-log-fields`.
