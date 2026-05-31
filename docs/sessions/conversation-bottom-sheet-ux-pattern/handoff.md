# Conversation handoff: bottom-sheet-ux-pattern

Wrapped: 2026-05-27 (temp)
Running doc: `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md`
Side-quest of: `conversation-logging-history-tile` (M1-S7.6 phone smoke)

---

## ⭐ START HERE — refreshed 2026-05-31 (post foundation-audit; direct edit)

**This is the #1 thing blocking M1.** The 2026-05-31 foundation audit (`docs/sessions/conversation-m1-foundation-audit/findings.md`) found S7.8 is the only *in-flight* work marked "done" that isn't. Everything else outstanding in M1 is either parked-on-purpose or genuinely un-started (S8 notifications → S10 views).

**Status correction:** the old "## What's next #1 — phone-smoke gate" already happened. Verdict was **"messy"** (see `running.md` ## Held). So the job is NOT "run a smoke" — it's **fix what the smoke exposed, then re-smoke.**

**Concrete fixes owed (from `running.md` ## Held):**
1. **CreateItem Save hidden by keyboard** — SaveBar sits at the bottom; the keyboard covers it on text fields. Move to header-Save (like EditItem already does) or make SaveBar keyboard-aware. *(The literal symptom the owner flagged when starting this review.)*
2. **DateTimePicker friction** — combined date+time modal is heavy. Optional time (date-only default) OR separate date / time pickers.
3. **TrackerCadence free-text** — needs a pick-list, not free text.
4. **Appearance menu broken** + dark-mode untested this smoke.
5. **Audit bottom-anchored surfaces** — dec-0026 says full-screen Create is canonical, but the smoke showed lots still bottom-modal. List every surface still bottom-anchored vs converted; finish the conversion.

**Process gates (non-negotiable this time):**
- **MOCK-FIRST.** Non-trivial UI → HTML mock to `docs/design/handoff-drafts/` → `SendUserFile` → wait for owner sign-off → *then* code. (Owner memory pref.)
- **DONE = SMOKED.** Do NOT mark complete / `/pm-sprint-wrap` until the owner has phone-verified on the device. "Impl complete, smoke owed" is the exact trap that produced this.

**Then:** `/pm-sprint-wrap` — only after a green phone-smoke.

The sections below are the original 2026-05-27 temp-wrap (code-inventory + locks). Still accurate as a code map; just read them *after* the fix-list above.

---

## What's done

- M1-S7.8 impl complete (code-only). 25-task plan executed via `superpowers:executing-plans`; 14 commits on `dev` (`6c8afba` → `4aa1a17`).
- Foundations (Phase 1) — pure helpers `fieldConfigFor`, `isDirty`, `resolvePromptSurface` w/ 22 jest tests, all green.
- Architecture (Phase 2) — `CreateItemScreen` route wrapper; App.tsx `create-item` + `edit-item` slots both push it. `FormHeader` upgraded w/ optional `onSave` so EditItem gets header-Save (dec-0026 lock 3) while CreateItem keeps SaveBar (preserves "Add another" toggle).
- Variants (Phase 3) — `EDRowField` primitive; To-do/Habit/Event/Tracker render w/ native shapes; `CommaListRow` retired from Create (kept for `FieldDetailSheet:97` only).
- Edit-existing (Phase 4) — `EditItem` dark-mode fix via `useMemo(makeStyles(T))` pattern; header upgraded to `FormHeader` w/ item name + hue chip + dirty-Save; `TrackerCadenceField` extracted to own file; `CommaListRow` retired from EditItem.
- Inline edits (Phase 5) — `InlineEditRow` primitive + ItemDetail rename via long-press. Checklist row edit deferred (no surface).
- Hybrid capture (Phase 6) — `LogCaptureRenderer` + `useLogCaptureValues` extracted from `PerLogFieldsSheet` body; `LogCaptureScreen` (full-screen route slot `log-capture`) + `InlineLogCapture` (ItemDetail expand-under-row) built; App.tsx `promptForFields` rewired to push route; ItemDetail self-overrides w/ inline-mount resolver.
- Log-row edit (Phase 7) — `LogDetailSheet:229` stub graduated to inline-in-sheet edit w/ real pd configs via `resolveLogFields` + `actioned_at` editor via `EDRowField` → `DateTimePickerSheet`. Event-sourced (NS-4 upheld) — `occurrence_id` "supersede" deferred (ADR-silent).
- Cleanup (Phase 8) — `PerLogFieldsSheet.tsx` deleted; `docs/ui-map.md` Creation entries section added.
- Type-check clean; jest 407/434 (22 new + baseline preserved; 27 fails = pre-existing TZ-drift per CLAUDE.md date-normalization audit).
- Render companion: `docs/design/handoff-drafts/20260525_1451_bottom-sheet-ux-pattern_s7-8-deviations-smoke.html` — smoke checklist + plan-deviations matrix + forward-planning summary. Mirrored to Drive Desktop.

## What's next

1. **Phone-smoke gate (T9 + final acceptance)** — 11-row matrix in render companion. Critical Rule #8. Until run, sprint can't wrap.
2. **`/pm-sprint-wrap`** after phone-smoke green — milestone-plan.md S7.8 entry, CLAUDE.md Current Status, sprint commit, decisions revisit_at bumps.
3. **Backlog entry owed:** checklist row edit-in-place when surface lands (via `/pm-backlog-add` Build-when). Carry forward — currently parked in running doc.
4. **ADR Q for sprint-wrap or dogfood:** `occurrence_id` semantics for log-row edit. Pick one: (a) accept N rows per edit + collapseLogs grouping rule, (b) extend `recordAction` w/ `occurrence_id` param, (c) other. Need dogfood signal first ("does the edit-row noise actually show up?").

## Files touched

- `App.tsx` — `log-capture` route slot; hybrid `promptForFields` (pushes route); removed `PerLogFieldsSheet` mount + state.
- `src/screens/CreateItemScreen.tsx` — NEW (wrapper, two modes).
- `src/screens/CreateItem.tsx` — `EDRowField` + native `ChecklistField` + `TrackerCadenceField`; `CommaListRow` import dropped.
- `src/screens/EditItem.tsx` — `useColorScheme` + `makeStyles(T)` pattern (dark-mode fix); `FormHeader` mount; `TrackerCadenceField` swap; `CommaListRow` import dropped.
- `src/screens/ItemDetail.tsx` — `InlineEditRow` rename (long-press); `InlineLogCapture` inline mount; `itemDetailPromptForFields` override.
- `src/screens/ItemHistory.tsx` — `LogDetailSheet onEdited` wire + refreshKey.
- `src/screens/LogCaptureScreen.tsx` — NEW (full-screen capture).
- `src/components/LogDetailSheet.tsx` — inline-in-sheet edit (real pd configs, actioned_at edit, recordAction write).
- `src/components/forms/InlineEditRow.tsx` — NEW (edit-in-place primitive).
- `src/components/forms/InlineLogCapture.tsx` — NEW (ItemDetail inline capture).
- `src/components/forms/LogCaptureRenderer.tsx` — NEW (shared body, lifted from PerLogFieldsSheet).
- `src/components/forms/TrackerCadenceField.tsx` — NEW (extracted from CreateItem).
- `src/components/forms/EDRowField.tsx` — NEW (tappable picker row).
- `src/components/forms/FormHeader.tsx` — accepts title/hue/onSave; Note variant chip-less.
- `src/components/forms/FormShell.tsx` — passes title+hue (not onSave).
- `src/components/forms/PerLogFieldsSheet.tsx` — DELETED.
- `src/lib/fieldConfigFor.ts` + tests — NEW (pure helper).
- `src/lib/createItemDirty.ts` + tests — NEW (pure helper).
- `src/lib/promptForFieldsResolve.ts` + tests — NEW (pure helper).
- `docs/ui-map.md` — Creation entries section added; PerLogFieldsSheet marked retired.
- `docs/design/handoff-drafts/20260525_1451_bottom-sheet-ux-pattern_s7-8-deviations-smoke.html` — render companion.
- `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — Parked entry added (T17 checklist edit).

## Files to read first (next agent)

1. `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md` — THIS FILE.
2. `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — full convo state + audit findings.
3. `docs/superpowers/plans/2026-05-25-m1-s7-8-bottom-sheet-ux.md` — 25-task plan as executed (cross-ref deviations).
4. `docs/design/handoff-drafts/20260525_1451_bottom-sheet-ux-pattern_s7-8-deviations-smoke.html` — smoke + deviations companion (mobile-friendly).
5. `docs/decisions/0026-text-entry-pattern.md` — locks + Amendment 2026-05-25 + open_specifics resolved at impl.
6. `git log dev --oneline 6c8afba..4aa1a17` — 14 sprint commits.

## Key locked conventions / decisions

- **dec-0026 all 7 locks held.** Full-screen Create canonical, single CreateItemScreen, Cancel·chip+title·Save header, behavior-hue drives chrome, edit-in-place inline (single pattern, no flag), mid-modal deferred, LogDetailSheet Edit graduated.
- **Amendment 2026-05-25 hybrid resolver shipped.** Non-detail surfaces → `LogCaptureScreen` route; ItemDetail → `InlineLogCapture` inline.
- **Resolve-at-impl defaults applied:** long-press trigger gesture, More-options Danger zone for Delete (deferred — kept current location), full `T[hue]` ring shade, fixed min-height multiline, inline-in-sheet LogDetail edit, Note variant no chip + title-only.
- **`useMemo(() => makeStyles(T), [T])` pattern banked** for any future module-scope `const T = colors.light` dark-mode bug.
- **`FormHeader onSave?` optional** — screens choose header-Save (EditItem) or bottom SaveBar canonical (CreateItem).
- **InlineLogCapture Log button = slate** (per-log-fields behavior hue per dec-0017 BEHAVIOR_HUE map). Plan said teal — wrong; corrected at impl.
- **Log-row edit is event-sourced** — new `action_logs` row at edited `actioned_at`; `item_properties` UPSERT reflects latest. NS-4 / Critical Rule #4 upheld. `occurrence_id` supersede deferred.

## Out of scope (queued separate)

- **Phone-smoke pass** — owed before sprint-wrap (Critical Rule #8). See render companion for 11-item matrix.
- **`GoalEditorSheet` migration** — defer per dec-0026 Amendment scope; dogfood-signal driven.
- **Mid-modal + keyboard-aware pattern** — reserved for dogfood-week-1 revisit (dec-0026 lock 6).
- **`occurrence_id` supersede ADR** — needs dogfood signal first (do edit rows clutter history feed?).
- **Checklist row edit-in-place** — backlog entry owed when surface lands (currently in `## Parked`).
- **Date-normalization audit** — separate convo per CLAUDE.md Current Status. 27 jest fails (TZ drift) carry as P0 follow-up unrelated to this thread.

## Affected-files verification (Pillar 3)

`dec-0026` affected_files manifest grep (temp wrap = informational; permanent wrap blocked on `❌ missed`):

- ✅ `src/screens/CreateItem.tsx` — landed (native ChecklistField + TrackerCadenceField + EDRowField across variants; CommaListRow dropped)
- ⚠️ `src/screens/EditItem.tsx` — partial. Header upgrade + dark-mode fix + TrackerCadenceField swap landed. NOT a full merge into `CreateItemScreen`'s field-config-driven render path; EditItem still owns its own body. Manifest expected "reuse CreateItemScreen w/ existing-item header variant" — wrapper exists but bodies remain separate. Defer full merge to follow-up sprint if/when needed.
- ✅ `src/components/LogDetailSheet.tsx` — landed (Edit stub at L229 → inline-in-sheet log-row edit w/ real pd configs)
- ✅ `src/components/forms/CommaListRow.tsx` — landed (retired from CreateItem + EditItem; kept alive for `FieldDetailSheet:97` per scope)
- ❌ `src/components/forms/GoalEditorSheet.tsx` — informational/deferred (Amendment did NOT pull in; OK per scope)
- ✅ `src/components/forms/PerLogFieldsSheet.tsx` — landed (deleted; body lifted to `LogCaptureRenderer`)
- ✅ `docs/ui-map.md` — landed (Creation entries section)
- ❌ `docs/sessions/M1-S8.x-prep.md` — missed. Sprint slot resolved to **M1-S7.8** not M1-S8.x; prep doc lives at `docs/sessions/M1-S7.8-prep.md` instead. Manifest stale — update at next ADR amendment OR drop entry at ADR cleanup.
- ✅ `docs/backlog.md` — landed (Needs-triage graduated to dec-0026 at sprint-start)

Totals: **6 landed / 2 missed / 1 partial**. Temp wrap = resume queue. Missed = (a) GoalEditorSheet (intentional defer — manifest carries forward-plan), (b) sprint-prep doc path (manifest stale, slot was 7.8). Partial = EditItem body-merge (deferred to follow-up if needed).

## Drift flags surfaced

- **`docs/backlog.md`** — owe entry: "checklist row edit-in-place via InlineEditRow when surface lands" (currently in running doc Parked). Route via `/pm-backlog-add` Build-when at sprint-wrap or now.
- **`CLAUDE.md` Current Status** — needs S7.8 update entry. Announce-first required (workflow rule). Sprint-wrap territory; not this thread.
- **`docs/milestone-plan.md`** — needs S7.8 sprint entry. Sprint-wrap territory.
- **`docs/decisions/0026-text-entry-pattern.md`** — `open_specifics` list has resolved items now (trigger gesture = long-press, ring shade = full hue, multiline = fixed-min-height + scroll, hybrid resolver routing landed). `revisit_at: dogfood-week-1` carries forward. Amendment for "occurrence_id supersede" Q owed before that decision is final.
- **No `data-model.md` drift** — zero schema change this sprint.
- **No `NORTHSTAR.md` tension** — NS-1/2/3/6 referenced in dec-0026 still hold.

## Suggested startup prompt for new chat

> Resume conversation `bottom-sheet-ux-pattern`. **Read the "⭐ START HERE — refreshed 2026-05-31" block at the top of this handoff first — it supersedes the older sections.** M1-S7.8 code shipped (14 commits, `6c8afba`..`4aa1a17`) but the phone-smoke verdict was "messy" — this is the #1 M1 gap. Fix the 5 owed items (Save-hidden-by-keyboard first), **mock-first with owner sign-off before coding**, and **don't `/pm-sprint-wrap` until the owner phone-verifies**. Smoke checklist + deviations: `docs/design/handoff-drafts/20260525_1451_bottom-sheet-ux-pattern_s7-8-deviations-smoke.html`. Carry-forward follow-ups: backlog entry for checklist-row edit-in-place; ADR Q for `occurrence_id` supersede semantics (dogfood-signal first).
