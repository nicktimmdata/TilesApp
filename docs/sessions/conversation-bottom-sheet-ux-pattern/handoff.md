# Conversation handoff: bottom-sheet-ux-pattern

Wrapped: 2026-07-26 (temp)
Running doc: `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md`
Side-quest of: `conversation-logging-history-tile` (M1-S7.6 phone smoke)

---

## ⭐ START HERE — refreshed 2026-07-26

**Supersedes the 2026-05-31 block, which is preserved in the appendix.** Next job is **wrap M1-S7.8** — it has been impl-complete-with-smoke-owed since 2026-05-25 (`777fc23`), was never wrapped, is **absent from `docs/milestone-plan.md`**, and is **invisible in `CLAUDE.md` Current Status** (still reads last-completed M1-S7.5 → next M1-S8.1). The 2026-05-31 foundation audit called it the #1 M1 gap; it has sat there two months.

**The 2026-05-31 fix list, current status:**

| # | Item | Status |
|---|---|---|
| 1 | CreateItem Save hidden by keyboard | ✅ **fixed + verified 2026-07-26** — `FormShell` KeyboardAvoidingView. This was the literal symptom that opened the thread. |
| 2 | DateTimePicker friction (date-only default + optional time) | ⏳ mocks rendered `20260618_1752_*`, **awaiting sign-off**, no code |
| 3 | TrackerCadence free-text → pick-list | ⏳ same mock bundle, awaiting sign-off, no code |
| 4 | Appearance menu + dark mode | ⛔ **skipped by owner call 2026-06-09.** Safe: `app.json userInterfaceStyle:"light"` forces light OS-wide, so the 26 module-scope `const T = colors.light` components aren't inconsistent. Appearance row is an unbuilt stub, not a regression. |
| 5 | Audit bottom-anchored surfaces still not converted | 🔶 partial — one found (Tags "New value", card 5 of the v4 report). No systematic sweep yet. |

**Owed before S7.8 can honestly wrap:**
- One **physical-device pass** (everything below was emulator-only).
- Three **unreached sheets**: `GoalEditorSheet`, `FieldDetailSheet`, `LogDetailSheet` edit. All share the `BottomSheet` confirmed working — inference, not proof.
- **dec-0026 amendment for L1** — not yet written. Announce-first; draft and show before writing. Full recipe in "dec-0026 amendment — ready to write" below, so it needs no re-derivation.
- Items 2/3 above: sign-off then code, **mock-first** per owner preference.

**Process gates (unchanged, still non-negotiable):**
- **MOCK-FIRST** for non-trivial UI → `docs/design/handoff-drafts/` → `SendUserFile` → owner sign-off → *then* code.
- **DONE = SMOKED** (Critical Rule 15). "Impl complete, smoke owed" is precisely the trap that produced this two-month gap.

---

## What's done (2026-07-26 session)

- **Batch 1 keyboard fixes verified — smoke debt from 2026-06-09 cleared.** `FormShell` KeyboardAvoidingView (Save stays above the IME) and `BottomSheet` keyboard-aware lift both confirmed. The `⚠️ keyboardVerticalOffset` edge-to-edge concern did **not** reproduce on a Pixel-6 profile.
- **An emulator loop now exists — this is the structural change.** AVD `tiles_pixel` (API 36, x86_64, 1080×2400) driven over `adb`: screenshot, tap, type, scroll, logcat. Claude can see and operate the app directly rather than relying on relayed smoke reports. Everything else this session followed from it.
- **Three pre-existing environment bugs fixed**, all silently blocking local Android builds and all invisible from a phone-only loop:
  - `ANDROID_HOME` (user-level) contained **literal quote characters** in its value — fixed.
  - `ndk/27.1.12297006/` was an **empty stub** left by a failed install on 2026-05-03 — reinstalled.
  - `NoDefaultCurrentDirectoryInExePath=1` blocks `cmd` resolving `gradlew.bat` from cwd — worked around with absolute paths, **not** changed.
  - First successful local build on this machine: **14m15s cold**. Cloud builds no longer required for routine work; CR13's two-strikes escalation rule was written while local builds were silently broken and is worth revisiting.
- **Two locks taken** — L1 (entry-pattern family) and L2 (confirm-on-cancel). See Key locks.
- **Three findings** — two written to `docs/dogfooding-log.md` (its first entries), one is an unbuilt dec-0026 piece.
- **New render type: verification report.** Spec + template added to `/pm-render-companion`. Four report versions rendered; **v4 is current**.

## What's next

1. Physical-device pass + three unreached sheets → then `/pm-sprint-wrap` for S7.8.
2. That wrap owes: `milestone-plan.md` S7.8 entry, `CLAUDE.md` Current Status, decisions `revisit_at` bumps.
3. dec-0026 amendment for L1.
4. Batch 2 sign-off (fix-list items 2 and 3).

## Files touched (this session)

- `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — smoke results, locks L1/L2, three findings
- `docs/dogfooding-log.md` — first two entries (`surface:create`, `surface:settings`)
- `.claude/skills/pm-render-companion/SKILL.md` + `templates/report-card.html` — verification-report render type
- `docs/design/handoff-drafts/20260726_0*_bottom-sheet-ux-pattern_*.html` — 4 report versions + 1 single-card trial
- `src/components/BottomSheet.tsx`, `src/components/forms/FormShell.tsx` — carried from 2026-06-09, verified today, **committed** as `746b312 fix(forms): keyboard-aware Save bar + BottomSheet IME lift` (landed by a parallel agent working the `docs/adr-two-zone-brevity` branch, along with `24d7478 docs(convo): batch-1 smoke record + 3 dogfood findings` and `c21b483 feat(pm-render-companion): report-card template`)
- Machine config (not in repo): user `ANDROID_HOME`, Android cmdline-tools + system image + NDK + AVD `tiles_pixel`

## Files to read first (next agent)

1. This file — the START HERE block above
2. `docs/sessions/M1-S7.8-prep.md` — the sprint being wrapped; note "Not in milestone-plan.md yet — add at `/pm-sprint-wrap`"
3. `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md` — full state, locks, findings
4. `docs/design/handoff-drafts/20260726_0345_bottom-sheet-ux-pattern_report-batch1-smoke-v4.html` — evidence + repro paths
5. `docs/decisions/0026-text-entry-pattern.md` — locks, Amendment 2026-05-25, the deferred branch L1 fires
6. `docs/design/handoff-drafts/20260525_1451_bottom-sheet-ux-pattern_s7-8-deviations-smoke.html` — 11-row smoke matrix from the original sprint

## Key locked conventions / decisions

New this session:

- **L1 — Entry patterns are a family, not one pattern.** Some entry belongs in line with the thing being edited; some belongs in a pop-up. The family that collapses to one behaviour is **`+ Add` → fill in pop-up → save and apply**. Editing-in-place stays its own pattern. **Not** a collapse of all entry surfaces. Sharpens dec-0026 by naming the pop-up family as a legitimate third shape rather than a deviation to eliminate — wants an amendment, not a new ADR. dec-0026 lock 6 deferred mid-modal/keyboard-aware "to dogfood signal"; the Tags pop-up **is** that signal, fired 2026-07-26.
- **L2 — Cancel asks before discarding.** dec-0026's confirm-if-dirty lock reaffirmed on review; auto-save-draft considered and rejected. No ADR change — an unbuilt piece of an accepted decision.
- **Report convention — Review is divergence risk, not stability risk.** How likely the owner would have chosen differently, and how expensively that surfaces. Composed of subjectivity (options × distance apart) · dogfood visibility · cost to undo. Cards scoring M/H must **show the fork in user-visible terms**, never just score it.

Carried from the S7.8 sprint (still load-bearing) — see appendix for detail: all 7 dec-0026 locks held; Amendment 2026-05-25 hybrid resolver shipped; `useMemo(() => makeStyles(T), [T])` dark-mode pattern; `FormHeader onSave?` optional; log-row edit is event-sourced.

## Out of scope (queued separate)

- **Batch 2** — DateTimePicker + TrackerCadence. Mocks await sign-off; no code.
- **Checklist autofocus** and **Tags pop-up** friction → `docs/dogfooding-log.md`, triaged via `/pm-dogfood-triage`.
- **Emulator performance** — owner reported it feeling slow; never diagnosed. Open.
- **`occurrence_id` supersede ADR** — needs dogfood signal first.
- **Checklist row edit-in-place** — backlog entry owed when the surface lands (in `## Parked`).
- **Date-normalization audit** — separate convo. 27 jest TZ-drift fails carry as P0, unrelated to this thread.
- **A `Build-when` backlog entry was created and reverted** this session: its trigger had already fired (so `Build-when` was the wrong section) and its content duplicated L1. Recorded so it isn't re-created.

## Affected-files verification (Pillar 3)

**No code changed this session** (only the two uncommitted 2026-06-09 files, now verified), so the 2026-05-27 audit stands unchanged:

- ✅ `src/screens/CreateItem.tsx` — landed
- ⚠️ `src/screens/EditItem.tsx` — partial. Wrapper exists (`CreateItemScreen` routes both), but bodies remain separate; manifest expected a fuller merge. Deferred to a follow-up sprint if ever needed.
- ✅ `src/components/LogDetailSheet.tsx` — landed (L229 stub → inline-in-sheet log-row edit)
- ✅ `src/components/forms/CommaListRow.tsx` — landed (retired from CreateItem + EditItem; alive only for `FieldDetailSheet:97`)
- ❌ `src/components/forms/GoalEditorSheet.tsx` — intentional defer; manifest carries it as forward-plan
- ✅ `src/components/forms/PerLogFieldsSheet.tsx` — landed (deleted; body lifted to `LogCaptureRenderer`)
- ✅ `docs/ui-map.md` — landed (Creation entries section)
- ❌ `docs/sessions/M1-S8.x-prep.md` — **manifest stale.** Slot resolved to M1-S7.8; doc lives at `docs/sessions/M1-S7.8-prep.md`. Fix at next ADR amendment (the L1 amendment is a natural moment).
- ✅ `docs/backlog.md` — landed

Totals: **6 landed / 2 missed / 1 partial.** Both misses are benign — one intentional defer, one stale path. Temp wrap = resume queue.

## dec-0026 amendment — ready to write

Everything needed is here; no re-derivation. **Announce-first — draft and show before writing.**

**Format.** dec-0026 is already two-zone (retrofit `4e02460`): marker at `:112`, `## History` at `:113`, HOW TO READ at `:37`, head clean. Head = only what is true now, rewritten in place. `## History` = append-only, newest last. `summary` / `key_locks` / `open_specifics` are live-only. Banned above the marker: `~~strikethrough~~`, the word SUPERSEDED, stacked `## Amendment` headings, inline "Amended…" table cells. Superseded text moves to History; a live bullet may say `(see History YYYY-MM-DD)` but never carries the old value. Self-check before save: grep the head for `~~`, `SUPERSEDED`, `## Amendment` — any hit above the marker moves down.

**Procedure** (from `.claude/skills/pm-decision-explore/SKILL.md`): 1. read the full ADR, find affected live locks/specifics · 2. append ONE `### YYYY-MM-DD — <what changed>` under `## History` with old text, old→new, and why, narrated once · 3. rewrite each changed `key_locks` bullet to current truth (or delete) · 4. delete each resolved `open_specifics` bullet · 5. add a live bullet for any genuinely new lock · 6. rewrite `summary` to current truth (present tense, ≤30 words, no dates, no semicolons) · 7. update `status` / `affected_files` only if changed (status changes = own commit).

**Decisions already taken — apply, don't re-ask:**

1. **Lock 6 splits into two bullets, not one rewrite.** It reads *"Mid-modal + keyboard-aware sheet patterns NOT shipped; deferred to dogfood-signaled need."* The two halves ended differently: **keyboard-aware shipped** (2026-06-09, verified 2026-07-26) and **mid-modal was declined** — L1 aligns pop-ups to the bottom-sheet pattern instead of adopting a centred-modal pattern. Collapsing both into "resolved" hides that one shipped and the other was rejected.
2. **Clear resolved `open_specifics` in the same pass** (step 4 is not optional). Four resolved at S7.8 impl: trigger gesture = long-press · ring shade = full `T[hue]` · multiline = fixed min-height + internal scroll · hybrid resolver = landed. Verify each against the code before deleting.
3. **L2 gets a History line only, no head change.** Confirm-on-cancel was reaffirmed, not changed — nothing above the fold moves. The History line records that auto-save-drafts was considered and rejected, so it isn't re-litigated later.

**Also in this edit** (step 7): `affected_files` entry 8 reads `docs/sessions/M1-S8.x-prep.md`; the doc landed at `docs/sessions/M1-S7.8-prep.md`.

**New live lock to add** (step 5): pop-ups are a legitimate third entry shape. The `+ Add → fill in pop-up → save and apply` family collapses to one behaviour; edit-in-place stays its own pattern; this is not a collapse of all entry surfaces. Trigger that fired: Tags "New value" pop-up, 2026-07-26.

## Drift flags surfaced

- **`docs/milestone-plan.md`** — M1-S7.8 absent entirely. Sprint-wrap territory.
- **`CLAUDE.md`** — Current Status skips S7.8. Separately: says "six values" in two places but `docs/NORTHSTAR.md` has **eight** (NS-7 don't-ship-gaps, NS-8 speed-and-ease-of-data-entry). NS-8 is the value this entire thread serves. Announce-first doc — surfaced, not edited.
- **`docs/decisions/0026-text-entry-pattern.md`** — wants the L1 amendment; `open_specifics` has resolved items to retire; `affected_files` entry 8 stale.
- **`docs/ui-map.md`** — once L1 lands, the pop-up family wants describing as a named entry shape.
- **No `data-model.md` drift** — zero schema change.

## Suggested startup prompt for new chat

> Resuming `bottom-sheet-ux-pattern` to wrap M1-S7.8. Read the ⭐ START HERE block at the top of `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md`, then `docs/sessions/M1-S7.8-prep.md`. S7.8 has been impl-complete-with-smoke-owed since 2026-05-25 and was never wrapped — it's missing from `milestone-plan.md` and from `CLAUDE.md` Current Status. The 2026-07-26 emulator pass cleared the keyboard items; still owed are a physical-device pass, three unreached sheets, the dec-0026 L1 amendment, and Batch 2 sign-off. An `adb`-driven Android emulator (`tiles_pixel`) is set up and working — use it to smoke rather than asking the owner to relay results.

---

# Appendix — M1-S7.8 implementation inventory (2026-05-27 wrap)

Preserved as the code map for the sprint being wrapped. Superseded as *guidance* by the START HERE block, still accurate as a *record*.

**Shipped:** 25-task plan via `superpowers:executing-plans`; 14 commits on `dev` (`6c8afba` → `4aa1a17`). Type-check clean; jest 407/434 (22 new; 27 fails = pre-existing TZ drift).

- **Phase 1 foundations** — pure helpers `fieldConfigFor`, `isDirty`, `resolvePromptSurface` + 22 tests
- **Phase 2 architecture** — `CreateItemScreen` route wrapper; `App.tsx` `create-item` + `edit-item` both push it. `FormHeader` gained optional `onSave` so EditItem gets header-Save (dec-0026 lock 3) while CreateItem keeps SaveBar (preserves "Add another")
- **Phase 3 variants** — `EDRowField` primitive; To-do / Habit / Event / Tracker render native shapes; `CommaListRow` retired from Create
- **Phase 4 edit-existing** — EditItem dark-mode fix via `useMemo(makeStyles(T))`; `FormHeader` w/ item name + hue chip + dirty-Save; `TrackerCadenceField` extracted
- **Phase 5 inline edits** — `InlineEditRow` primitive + ItemDetail rename via long-press. Checklist row deferred (no surface)
- **Phase 6 hybrid capture** — `LogCaptureRenderer` + `useLogCaptureValues` lifted from `PerLogFieldsSheet`; `LogCaptureScreen` route + `InlineLogCapture` (ItemDetail expand-under-row); `promptForFields` rewired
- **Phase 7 log-row edit** — `LogDetailSheet:229` stub → inline-in-sheet edit w/ real pd configs via `resolveLogFields` + `actioned_at` editor. Event-sourced, NS-4 upheld
- **Phase 8 cleanup** — `PerLogFieldsSheet.tsx` deleted; `docs/ui-map.md` Creation entries added

**New files:** `CreateItemScreen.tsx`, `LogCaptureScreen.tsx`, `InlineEditRow.tsx`, `InlineLogCapture.tsx`, `LogCaptureRenderer.tsx`, `TrackerCadenceField.tsx`, `EDRowField.tsx`, `src/lib/fieldConfigFor.ts`, `src/lib/createItemDirty.ts`, `src/lib/promptForFieldsResolve.ts` (last three + tests).

**Resolve-at-impl defaults applied:** long-press trigger gesture; Delete kept in current location (More-options Danger zone deferred); full `T[hue]` ring shade; fixed min-height multiline; inline-in-sheet LogDetail edit; Note variant chip-less title-only. `InlineLogCapture` Log button is **slate** (per-log-fields hue per dec-0017) — plan said teal, corrected at impl.

**Cross-refs:** `docs/superpowers/plans/2026-05-25-m1-s7-8-bottom-sheet-ux.md` (25-task plan as executed); `git log dev --oneline 6c8afba..4aa1a17`.
