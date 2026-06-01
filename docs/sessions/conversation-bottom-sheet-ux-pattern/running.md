# Conversation: bottom-sheet-ux-pattern

Started: 2026-05-24
Last resumed: 2026-05-31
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

- **CreateItem Save button hidden by keyboard** — Save still at bottom (SaveBar), text entry covers it. Header-Save (a la EditItem) or keyboard-aware SaveBar needed.
- **DateTimePicker friction** — combined date+time modal heavy. Consider optional time (date-only default) OR separate date / time pickers.
- **TrackerCadence free-text** — needs pick-list, not free text input.
- **Appearance menu broken** — doesn't work; dark-mode untested this smoke.
- **Overall smoke verdict: messy** — not worst, but lots still bottom-modal; bottom Save blocked by keyboard for text fields. S7.8 didn't kill bottom-sheet pattern as broadly as dec-0026 implies. Audit which surfaces still bottom-anchored vs canonical full-screen.
