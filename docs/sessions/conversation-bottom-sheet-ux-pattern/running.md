# Conversation: bottom-sheet-ux-pattern

Started: 2026-05-24
Last resumed: 2026-07-26
Parent: ../conversation-logging-history-tile/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Side-quest from `logging-history-tile` (M1-S7.6 phone smoke, 2026-05-24).

**Problem:** bottom-anchored sheets collide w/ on-screen keyboard + hard to navigate text-heavy flows. Cross-cutting — affects Create flows (FAB / "New …"), `LogDetailSheet`, `MultiPicker`, rename/log/checklist inline edits.

**Direction received (2026-05-24, design agent handoff):**
- **Part 1 — Full-screen Create (canonical, ship M1-S8.x):** Full-screen sheet replaces bottom-sheet Create everywhere. Sticky header (Cancel · hue chip + title · Save) + scrolling field stack + system keyboard. One component, 5 field-config variants (to-do / habit / event / tracker / list). Behavior-hue map (`BEHAVIOR_HUE`) drives header chip, focus ring, caret, selected-chip border, Save tint. Title field focuses on open. Cancel confirms-if-dirty.
- **Part 2 — Inline edits (opportunistic, flag-gated):** Two candidates ship behind feature flag for dogfood A/B — (A) Edit-in-place: row borders become hue-ringed input, ↵ to save, Esc / tap-outside to cancel. (B) Mid-modal: scrim + centered card above keyboard, hue ring + filled Save. Trigger gesture (tap vs long-press vs ⋯) open.

**Handoff bundle:** `user_inputs/design_handoff_text_entry_redesign/` (README + `Entry Direction.html` mid-fi + `entry-direction.jsx` + `tokens.js`). Fidelity = mid-fi w/ real tokens / type scale / spacing / behavior-hue map; iconography placeholder.

**Open Qs from handoff (resolve at impl):**
- Edit-existing screen: Delete in `⋯` overflow vs elsewhere?
- Inline-edit trigger: tap vs long-press vs row `⋯` menu?
- Focused field ring: full `T[hue]` vs softer derivative?
- Multiline notes: grow-w/-content vs fixed min-height + internal scroll?

**Invariants check:** no conflict. Full-screen Create is UI pattern (not state/data). Strings use user-language ("New to-do" etc) per inv-003. NS-1 reusable upheld — single component, 5 configs.

**Audit findings (2026-05-24, parallel investigators):**

*Token gap (cavecrew-investigator):* 99% match. Single remap needed — handoff `BEHAVIOR_HUE` uses retired keys `recurring_habit` + `checklist` (pre-dec-0017); project schema v2 = `completable` + `per-log-fields` (`src/theme/tokens.ts:177-184` `behaviorHue` + `behaviorSoftHue` records). No token-add work; rewire keys at impl.

*Surface gap (cavecrew-investigator):*
- **Create flow = single screen** `src/screens/CreateItem.tsx` (all item variants). Plus 3 sheet-based: `GoalEditorSheet`, `ManageLabels` editor, `RegisterTag`.
- **`LogDetailSheet.tsx:229` Edit = stub** ("coming soon") — design fills this gap.
- **0 inline-edit surfaces today** — Part 2 = greenfield, not retrofit.
- **MultiPicker pain = `CommaListRow`** (`src/components/forms/CommaListRow.tsx` wraps `TextAreaRow`, one-per-line parser). Used in `CreateItem` checklist/listItems/trackerCadences + `EditItem:546`.
- 10 sheets w/ text input total, 8 primary `TextInput` sites.

**Scope read:** redesign = (a) replace 1 screen (`CreateItem` + companion `EditItem`), (b) graduate stub (`LogDetailSheet` edit), (c) ship greenfield inline pattern flag-gated. NOT a 10-sheet rewrite.

**ADR landed:** `docs/decisions/0026-text-entry-pattern.md` (status: accepted, picked B' — leaner than handoff B). Locks: full-screen Create canonical + 1 `CreateItemScreen` w/ field-config map, hue-driven theming via existing `behaviorHue`/`behaviorSoftHue` (no token-add), edit-in-place as single inline pattern (no flag, no A/B), mid-modal + keyboard-aware reserved for dogfood-signal. Open: trigger gesture, Delete location, ring shade, multiline grow-vs-fixed, `BEHAVIOR_HUE` key remap (`recurring_habit`→`completable`, `checklist`→`per-log-fields`). Revisit: dogfood-week-1.

**Next moves (queued):**
1. `/pm-conversation-wrap` → companion `handoff.md` for impl session. [next]
2. Separate convo for inline-edit impl details (post-handoff, when sprint kicks off).
3. M1-S8.x sprint plan — new prep doc (separate from `M1-S8.1-prep.md` notifications).

**Sprint-start resume (2026-05-25):** sprint slot = M1-S7.8 (continue 7.x polish). Prep doc `docs/sessions/M1-S7.8-prep.md` created. dec-0026 Amendment 2026-05-25 pulled PerLogFieldsSheet into S7.8 scope w/ hybrid entry (full-screen for non-detail / inline-on-row for ItemDetail). Step 3.5 design-mapping done; user declined `/pm-render-companion` consent for this session (mostly defer; render only if important + unclear). Inline-on-row PerLogFields pattern judged covered by handoff primitives (reuses Candidate A edit-in-place stacking) — resolve at impl.

**Backlog entry:** `docs/backlog.md` Needs-triage (pinned 2026-05-24) → graduated to dec-0026.

**Fix-batch resume (2026-06-09):** smoke verdict "messy / too many to count". 2 parallel investigators enumerated actionable set = 8 issues → 2 batches by gate.
- **Batch 1 (DONE, tsc clean, smoke owed) — keyboard blockers, behavior-only no mock:** (1) `FormShell.tsx` KeyboardAvoidingView → CreateItem Save no longer hidden. (2) `BottomSheet.tsx` keyboard-aware → all 4 text-input sheets lift (GoalEditorSheet / FieldDetailSheet / LogDetailSheet-edit / PickerSheet). Root cause = `app.json edgeToEdgeEnabled:true` kills Android auto-adjustResize. ⚠️ edge-to-edge insets may need `keyboardVerticalOffset` tuning on device.
- **Batch 2 (mock-first → sign-off → code):** DateTimePicker (date-only default + optional time), TrackerCadence (free-text → pick-list).
**Batch 1 smoke (2026-07-26, Android emulator) — PASS.** Smoke debt from 2026-06-09 cleared. Verified by driving the app over `adb` on a new `tiles_pixel` AVD (Android 16, 1080x2400), screenshots at each step:
- `FormShell` KeyboardAvoidingView — CreateItem "New To-Do", focused the bottom-most field (Notes) w/ IME up: Save sits directly above the keyboard, fully visible + tappable. Sticky header intact.
- `BottomSheet` keyboard-aware — "New…" quick-create sheet lifts clear of the IME, all 8 type cards + "Register NFC tag" still visible, nothing clipped.
- ⚠️ `keyboardVerticalOffset` edge-to-edge tuning **did not reproduce** on this profile. Physical-device pass still owed before calling the ⚠️ closed.
- Not reached this pass (need item-detail navigation): `GoalEditorSheet`, `FieldDetailSheet`, `LogDetailSheet` edit. All share the same fixed `BottomSheet`.

**Locks (2026-07-26, user review of the smoke report):**

- **L1 — Entry patterns are a family, not one pattern.** Collapsing every text-entry surface onto a single pattern is the wrong target. Some entry belongs *in line with the thing being edited*; some belongs in a pop-up. The family that **does** collapse to one behaviour is **`+ Add` → fill in pop-up → save and apply** (Tags, and anything shaped like it). Other flows may legitimately prioritise something else. Sharpens dec-0026 — which locked full-screen Create as canonical + edit-in-place as the single inline pattern — by naming the *pop-up* family as a third legitimate shape with its own justification, not a deviation to be eliminated. **Wants a dec-0026 amendment** (not a new ADR); text drafted, awaiting confirm before writing to `decisions/`.
- **L2 — Cancel asks before discarding.** dec-0026's confirm-if-dirty lock reaffirmed on review; the auto-save-draft alternative was considered and rejected. No ADR change — this is an unbuilt piece of an accepted decision. Implementation owed.

**New findings (2026-07-26 smoke → `docs/dogfooding-log.md`):**
- Checklist "+ Add item" adds a row but doesn't autofocus it — typing lands in the previously-focused field. `[surface:create]`
- Tags "New value" modal: no autofocus, and it's a plain centered modal (not `BottomSheet`), so it doesn't lift — Cancel/Save clear the IME with no margin. `[surface:settings]`
- `CreateItem.tsx` has no dirty-confirm on Cancel; dec-0026 locks "Cancel confirms-if-dirty". Unimplemented ADR piece, not a regression. Owed a backlog entry.

**dec-0026 L1 amendment LANDED (2026-07-26).** Written via `/pm-decision-explore`; owner delegated the detail ("don't care, use best judgement"). Head rewritten in place, one `### 2026-07-26` History entry appended, head self-check clean (no `~~` / `SUPERSEDED` / `## Amendment` above the marker). Changes: `summary` rewritten · lock 6 split into two live bullets (keyboard-aware **shipped**, mid-modal **declined** — moved from "held in reserve" to Forecloses) · L1 family lock added as a live bullet · L2 recorded in History only, no head change · **five** open_specifics deleted after code verification, not the four the handoff predicted — `BEHAVIOR_HUE` remap was also already done (`tokens.ts:176-196`) · Delete-affordance location left open · `affected_files[8]` corrected to `docs/sessions/M1-S7.8-prep.md`.

**Smoke rig moved from emulator → physical device (2026-07-26).**
- **Emulator `tiles_pixel` is not viable on this machine.** Cold-booted fine (~2 min), then SIGSEGV'd the moment Metro started — the N95 can't hold both. Second attempt abandoned by owner call ("stop emulator, it's not working"). Upgrades the handoff's open "emulator feels slow" note to "crashes under concurrent Metro". The `adb`-driven loop itself is sound; the host isn't.
- **OnePlus 9 (LE2117, Android 13, `8b4dfd6`) connected + authorized** as the standing test device. OxygenOS quirks worth keeping: Build number is under About device → **Version** tile; Developer options live under **Additional settings**, not System. USB mode must be **File Transfer** — owner first selected USB tethering, which does not expose adb.
- **ABI gotcha — cost a build.** `android/gradle.properties:31` lists all four architectures, but the existing debug APK was built with `-PreactNativeArchitectures=x86_64` for the emulator, so `adb install` failed `INSTALL_FAILED_NO_MATCHING_ABIS` on the arm64 phone. Rebuilt with `-PreactNativeArchitectures=arm64-v8a`. Any future phone install needs the arm64 flag; emulator installs need x86_64. Same APK path, so check `unzip -l ... | grep lib/` before assuming which one is sitting there.

- **Skipped (user call 2026-06-09):** dark mode + Appearance menu. Confirmed safe — `app.json userInterfaceStyle:"light"` forces app light OS-wide, so the 26 module-scope `const T = colors.light` components aren't visually inconsistent. Appearance row = stub (never built), not a regression.

---

## Parked

- **Checklist row edit-in-place** — no checklist-row surface exists in M1 scope (ItemDetail doesn't render todo checklist as edit-rows yet). Plan T17 deferred per spec. Backlog entry owed when surface lands — wire `InlineEditRow` w/ long-press trigger, symmetric to ItemDetail rename pattern.

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(cleared 2026-06-09 — fragments triaged into the fix batches below)_
