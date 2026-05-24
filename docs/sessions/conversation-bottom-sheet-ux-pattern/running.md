# Conversation: bottom-sheet-ux-pattern

Started: 2026-05-24
Last resumed: 2026-05-24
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

**Next moves (queued, awaiting user pick):**
1. Token audit — diff handoff `tokens.js` vs project `src/theme/tokens.ts`; surface missing keys (esp. `BEHAVIOR_HUE` map, soft tints, `overlay`).
2. Sheet audit — list current `src/components/*Sheet.tsx` + Create call sites for replacement scope.
3. ADR draft — full-screen Create as canonical reuse pattern (cross-cutting → warrants `docs/decisions/`).
4. M1-S8.x sprint plan — fold into existing prep doc or open new (current `M1-S8.1-prep.md` = notification infra; this is separate scope).

**Backlog entry:** `docs/backlog.md` Needs-triage (pinned 2026-05-24) — "Bottom-sheet UX pattern — keyboard/textbox flow friction". → graduate to ADR + sprint-plan once direction validated.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
