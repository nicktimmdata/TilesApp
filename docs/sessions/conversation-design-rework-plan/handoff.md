# Conversation handoff: design-rework-plan

Wrapped: 2026-07-26 (permanent — supersedes 2026-05-18 temp wrap)
Running doc: `docs/sessions/conversation-design-rework-plan/running.md`

---

## ⭐ Permanent-wrap audit (2026-07-26)

All three "What's next" items below are closed or re-homed. 69 days idle since `f7ee6f7` (2026-05-18).

**1. S6.12 dispatch gating — MOOT.** S6.12 shipped 2026-05-18; `docs/milestone-plan.md:26` carries the ✓; child thread `design-foundation-impl` permanently wrapped `eb3b03d` (2026-07-26) with its gate cleared.

**2. `conversation-design-workflow` side-quest — CLOSED SEPARATELY.** Permanently wrapped 2026-07-26; its mechanism question was settled by `docs/visuals-lifecycle.md` three days after it wrapped. Residual filed as a Build-when.

**3. dec-0009 Pillar-3 audit — RESOLVED, 3 landed / 0 missed / 0 partial.** The 3 partials this handoff flagged all closed when Xa shipped (`9be844b`, 2026-05-18); nobody recorded the verify-pass. Recorded now:

| Target (`0009:17-19`) | Verdict | Evidence |
|---|---|---|
| `App.tsx` — drop `Alert.alert` "+ New", mount BottomSheet picker | ✅ landed | `App.tsx:37` imports `PickerSheet`; `:563` `<PickerSheet visible={pickerVisible}`; zero `"+ New"` hits (surviving `Alert.alert` at `:215/:238/:251` are NFC flows) |
| `src/components/picker/` — v2-only picker | ✅ landed | `PickerSheet.tsx:1-2` port note; `PickerCard.tsx:21`; `autoPickFor.ts:10`; no v1 dense-list file on disk |
| `src/theme/tokens.ts` — verify `R.xl` / `SHADOW.lg` / `T.overlay` | ✅ landed | `tokens.ts:133` `xl: 16`; `:159-163` `shadow.lg`; `:48`+`:81` `overlay` |

**Lock gone stale — flagged, not silently dropped.** This thread locked "BottomSheet stays ad-hoc inside `src/components/picker/`, no primitive extraction" (`handoff.md` below, and `running.md` 2026-05-18). It now lives at `src/components/BottomSheet.tsx` with 6 consumers — `PickerSheet.tsx:21`, `CreateItem.tsx:17`, `LogDetailSheet.tsx:24`, `FieldDetailSheet.tsx:9`, `AddFieldSheet.tsx:7`, `GoalEditorSheet.tsx:14`. The lock's own "extract on third consumer" escape hatch fired long ago; the extraction was correct, the lock text just never caught up.

**S6.15+ swap queue — RE-HOMED TO BACKLOG.** None of the 7 surfaces (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder) shipped; the project jumped S6.13 → S6.14 → S7 → S7.8. This thread's `running.md` held the only itemized list, so it is now filed in `docs/backlog.md` Needs-triage together with the `milestone-plan.md:27` drift (no ✓ for S6.13/S6.14 despite `f9b2786` / `1aa78be`). `/pm-sprint-wrap` owns `milestone-plan.md` — fold both in at the next wrap.

De-facto successor for design-swap work is `conversation-bottom-sheet-ux-pattern`.

---

## What's done

- **All 5 design-rework locks captured** prior wrap (picker v2, Drawer Direction C w/ adopted refinements, Builder canonical stack, Dashboard D2, plus corpus cleanup of -1123 lines / 9 dead files).
- **Option C hybrid sequencing operationalized** via `dec-0024` Amendment 2026-05-18 (design-foundation insert) — user vetoed new ADR in favor of slot shift on existing decision. Commit `b022dbf`.
- **Slot reassignments landed:**
  - S6.12 = Design Foundation (Drawer Direction C + identity slot + footer gear; Landing module-rail) — NEW.
  - S6.13 = Xb Scheduling (was S6.12).
  - S6.14 = Xc Quantity/Intent (was S6.13).
  - S7 Goals slides 1 sprint right; Xc → S7 hard-prereq still holds per dec-0024 key_lock #6.
  - S6.15+ = incremental design swaps (ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder) one surface per sprint reusing S6.12 shell.
- **Sub-decision locked:** BottomSheet stays ad-hoc inside `src/components/picker/` per user 2026-05-18 ("picker fine as-is"). No primitive extraction in Foundation sprint. Future picker / add-field / menu consumers may extract on demand.
- **Mechanical file ops executed:** `git mv` M1-S6.12-prep → M1-S6.13-prep (Xb); `git mv` M1-S6.13-prep → M1-S6.14-prep (Xc); new M1-S6.12-prep created as Foundation scope.
- **Canonical synchronization:** `docs/milestone-plan.md` slot table + CLAUDE.md Current Status Next: line + running.md Working artifact all refreshed to new sequence.

## What's next

1. **S6.12 dispatch gating** — Foundation Bundle sign-off (new `open_specifics` entry in dec-0024). Pre-sprint inventory pass: walk `docs/design/project/` for Drawer + Landing canonical artifacts, confirm each lock has a corresponding source, flag missing pieces. `/pm-sprint-start M1-S6.12` MUST verify before dispatch.
2. **Side-quest unresolved** — `conversation-design-workflow` (handoff hygiene rule for future Claude Design bundles). Not started this thread either.
3. **dec-0009 in-flight Pillar-3 audit** — prior handoff listed 3 partial affected_files entries pending S6.11 Xa wrap. Xa shipped 2026-05-18 — verify-pass at S6.11 sprint-wrap (or now) would close them.

## Files touched

- `docs/sessions/conversation-design-rework-plan/running.md` — Last resumed stamp + Working artifact operationalized (Option C → dec-0024 Amendment route documented).
- `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-18 (design-foundation insert): frontmatter (summary, key_locks #3/#4/#5/#8 updated, new #9; open_specifics +1; affected_files +3) + body Amendment block w/ slot table + rationale.
- `docs/sessions/M1-S6.12-prep.md` — NEW (Foundation scope: Drawer + Landing + Foundation Bundle gate + pre-sprint resolution candidates).
- `docs/sessions/M1-S6.13-prep.md` — RENAME from former S6.12-prep; in-file slot refs + Bundle 2→3 + start-cmd refs + addressed-to slot updated. Xb scope retained verbatim.
- `docs/sessions/M1-S6.14-prep.md` — RENAME from former S6.13-prep; in-file slot refs + Bundle 3→4 + start-cmd refs + addressed-to slot updated. Xc scope retained verbatim.
- `docs/milestone-plan.md` — M1-S6.5+ + M1-S7 lines refreshed for new sequence.
- `CLAUDE.md` — Current Status Next: line refreshed for S6.12 Foundation.

## Files to read first (next agent)

1. `docs/sessions/conversation-design-rework-plan/running.md` — full state + Working artifact reflecting dec-0024 Amendment route.
2. `docs/sessions/conversation-design-rework-plan/handoff.md` — this file.
3. `docs/decisions/0024-capture-surfaces-sequencing.md` — sequencing lock + Amendment 2026-05-18 (design-foundation insert) at body end.
4. `docs/sessions/M1-S6.12-prep.md` — Foundation sprint scope (Drawer + Landing) + Foundation Bundle gate.
5. `docs/design/project/CLAUDE.md` — canonical pointers w/ lock provenance.
6. `docs/sessions/conversation-design-workflow/running.md` — side-quest still untouched (parent: this thread).

## Key locked conventions / decisions

- **Sprint sequence:** S6.11 Xa ✅ → S6.12 Foundation → S6.13 Xb → S6.14 Xc → S6.15+ incremental swaps → S7 Goals.
- **Drawer Direction C** w/ identity slot header (avatar + name + scope chip + version) + footer gear row. Saved Views section deferred to S10.
- **Landing = module-rail** (module-led nav per Direction C). Dashboard becomes a module within the rail, not the landing itself (likely; locks at pre-sprint).
- **BottomSheet ad-hoc** in `src/components/picker/` — NOT a shared primitive in Foundation sprint scope.
- **Bundle-gate cadence (amended):** Bundle 1 (Xa form-rows) ✅; Foundation Bundle gates S6.12; Bundle 3 (scheduling) gates S6.13; Bundle 4 (quantity/intent) gates S6.14; per-surface bundles gate S6.15+.

## Out of scope (queued separate)

- **Handoff hygiene rule** for future Claude Design bundles → `conversation-design-workflow` (still untouched).
- **Flow B sheet scroll behavior** → `docs/backlog.md` Build-when entry.
- **Saved Views section in drawer** → deferred to S10 per drawer lock.
- **Auto-pick heuristic refinement** (`autoPickFor`) → per dec-0009 "Leaves open".
- **Picker-as-landing vs picker-as-sheet** → dec-0024 open_specific, revisit dogfood-week-1.
- **BottomSheet primitive extraction** → on-demand if a third consumer materializes; not Foundation scope.

## Affected-files verification (Pillar 3)

`dec-0024` (Amended 2026-05-18 design-foundation insert) — 3 new affected_files entries from this amendment:
- ✅ `docs/sessions/M1-S6.12-prep.md` — landed (new file w/ Foundation scope per spec).
- ✅ `docs/sessions/M1-S6.13-prep.md` — landed (rename + in-file slot refs updated; Xb scope retained verbatim per spec).
- ✅ `docs/sessions/M1-S6.14-prep.md` — landed (rename + in-file slot refs updated; Xc scope retained verbatim per spec).

`dec-0024` (pre-existing affected_files re-verification):
- ✅ `docs/milestone-plan.md#m1-sprint-slots` — refreshed this turn (S6.12 Foundation; Xb/Xc shifted; S6.15+ swaps; S7 slides).
- ✅ `docs/sessions/M1-S6.11-prep.md` — anchor decision resolved at Xa wrap (historical).
- ✅ `docs/decisions/0014-item-property-storage-architecture.md` — Amendment 2026-05-17 landed (historical, per S6.10).
- ⚠️ `docs/ui-map.md` — pending Xb/Xc form-surface entries land at those sprint wraps (S6.13 + S6.14); partial.

Totals: `7 landed / 0 missed / 1 partial`. Partial is forward-deferred to capture-sprint wraps — not a wrap blocker.

`dec-0009` (amended; picker BottomSheet) — prior handoff flagged 3 partials in-flight per S6.11 Xa. Xa shipped 2026-05-18; re-verify recommended at S6.11 sprint-wrap (this thread didn't re-walk them).

## Drift flags surfaced

- `docs/ui-map.md` — Drawer + Landing surfaces will need entries when S6.12 Foundation ships. Not declared in any ADR manifest yet (dec-0024 affected_files only references capture forms). Candidate: append "drawer + landing" to dec-0024 affected_files at S6.12 wrap, OR file separately.
- `docs/design/project/CLAUDE.md` — refreshed §2 + §3 prior wrap. No further drift this turn.
- `CLAUDE.md` (root) Current Status — refreshed Next: line this turn. Last completed line was already current (S6.11 wrap landed pre-resume).

## Suggested startup prompt for new chat

> Resume `conversation-design-rework-plan`. Active state: dec-0024 Amendment 2026-05-18 (design-foundation insert) landed; S6.12 = Design Foundation (Drawer + Landing). Next gating action = Foundation Bundle sign-off — pre-sprint inventory pass walking `docs/design/project/` to confirm Drawer + Landing locks have canonical artifacts before `/pm-sprint-start M1-S6.12`. Side-quest `conversation-design-workflow` still untouched.
