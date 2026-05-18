# Conversation: m1-capture-surfaces-gap

Started: 2026-05-17
Last resumed: 2026-05-17

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Topic:** M1 plan (post-S6.10) does not slot any sprint for **capture-surface UI buildout**. Foundation phase shipped substrate (action_logs uniform write path, derivations scaffold, lineage cols, materialization handler, property_defs/item_properties, objects/object_settings, people). Capture UIs for the 8-picker entries (dec-0017) remain stubbed at raw-behavior-chip level. User flagged concern that M1 trajectory does not converge on a dogfoodable app.

**Pre-existing work this session (retro-open):**

1. **App-state synthesis** — described current functionality across 4 layers (screens / mechanics / substrate / gaps). Surfaces shipping: Dashboard, CreateItem, EditItem, ItemDetail (sparse modules), ListDetail, Register NFC Tag, Manage NFC Tags, Manage Tags/Priority/Status, Global Settings, Practice Widget (S6.10 F5 stub). Mechanics live: tap-to-log (`src/lib/tapLog.ts` S6.10 T12), tap dispatcher (3-branch precedence per dec-0014), NFC scan + cold-start, materialization handler (dec-0023 LOCKED), archive cascade (dec-0016 Amendment 2026-05-17), cycle detection, cascade-delete/edit DAO surfaces.

2. **Scheduling-specific audit** — confirmed user can toggle `scheduled` chip in `src/screens/CreateItem.tsx:194` (raw `ALL_BEHAVIORS` chip row) but cannot enter ANY scheduling data: no recurrence picker, no slot picker, no datetime picker, no `alertable.threshold_hours` input, no deadline picker. Backend ready (`derivations/effectiveOccurrences.ts` + `derivations/lib/generateOccurrences.ts` daily+weekly slot expansion, `parentActiveOn`, materialization handler), UI absent. Items saved with `scheduled` behavior have empty `behavior_config`.

3. **Capture-UI gap list** (8 items):
   - 8-entry picker UI (dec-0017 design-locked 2026-05-15, never slotted)
   - Recurrence form (daily/weekly/monthly)
   - Slot picker (`["08:00","14:00","20:00"]`)
   - Single-event datetime picker (Calendar Event entry inert)
   - `pd-intent` picker (Tracker vs Habit, per dec-0015 Amendment)
   - `pd-count_target` / `pd-checklist` input forms
   - per-log-fields capture sheet on tap (Tracker needs "what happened" prompt)
   - Deadline picker on To-Do
   - `alertable.threshold_hours` input

4. **S6.11 prep overlap check** — read `docs/sessions/M1-S6.11-prep.md`. Anchor decision = (A) foundation continuation vs (B) jump-to-S7 Goals. 11 resolution candidates listed (dec-0013 bound-branch triggers · List-behavior brainstorm · dec-0007 archive-ux prompts · US-029 Goals story · dec-0020 pd-ui-* graduation · dec-0018 notif trigger · brainstorm scoping · multi-period goal display · motivation framing · item-types.md · data-flow-tour resume). **Zero overlap with capture-UI gap.** Audit dep graph S6.10→S7 is hard-edge for Goals derivations (windowClosed/targetReached/goalMet/cycleWindow) — not capture surfaces.

5. **Soccer-mom dogfood test (NS-8) confirmed gaps:**
   - "Take amox 8am/2pm/8pm daily" → cannot enter schedule ❌
   - "Drink water 8x today, Disney 12x" → cannot enter goal until S7 + recurrence still missing ⚠️
   - "300 days since banana peppers" → empty config, no countdown ❌
   - "Tap NFC bottle" → tap mechanically works; logs land in vacuum (no state for tap to feed) ⚠️

**The question to brainstorm:** How to close the capture-UI gap and where to slot it relative to existing S6.11 (foundation continuation vs S7 jump) anchor decision.

**Sketched moves (NOT yet locked — brainstorm to refine):**

- **(i)** Single capture-surfaces sprint S6.X before S7. Scope = full 8-picker + all input forms above. Heavy lift; earns dogfood in one stroke.
- **(ii)** Split — recurrence/slots into S7 prep (Goals needs them); 8-picker + intent + per-log-fields capture as separate sprint.
- **(iii)** Shrink M1 — defer S9 Export + S10 Views past dogfood; bring capture forward.
- **(iv)** File as `/pm-decision-explore` w/ scope "M1 capture-surfaces resequence — when does 8-picker + recurrence/slot/intent/per-log-fields ship."
- **(v)** Add as S6.11 prep resolution candidate #12 ("capture-surfaces buildout — pre-S7 vs concurrent vs deferred"). Light touch, fits S6.11's existing "decide at sprint-start" pattern.

**Open framing questions (brainstorm should answer):**

- Is "capture-surfaces buildout" one sprint or N sprints? Sub-grain candidates: scheduling-capture (recurrence/slots/datetime/deadline/threshold), intent-capture (`pd-intent` picker), per-log-fields-capture (Tracker prompts), aggregate (8-picker + count_target + checklist).
- Does some capture UI ride into S7 Goals naturally (Goals UI needs recurrence to be enter-able)?
- What's the minimum capture set for "dogfood week 1" per NS-6 / NS-7? E.g. routine + count target + NFC. Does scheduling need slots, or does "daily, no specific time" cover it for week 1?
- How does this interact with the dropped `loggable` behavior (dec-0017 lock #5) and gesture-context dispatch? Capture sheet wiring touches tap dispatcher.

**Key references for fresh chat to load:**
- `CLAUDE.md` (invariants + Current Status)
- `docs/NORTHSTAR.md` (NS-6 local-first/dogfood-first, NS-7 don't ship gaps, NS-8 speed of data entry)
- `docs/milestone-plan.md` (M1 sprint slots)
- `docs/sessions/M1-S6.11-prep.md` (existing anchor + 11 candidates)
- `docs/decisions/0017-user-facing-creation-taxonomy.md` (8-picker lock)
- `docs/decisions/0015-intent-routine-tracker-habit-split.md` (pd-intent)
- `docs/decisions/0014-item-property-storage-architecture.md` (tap dispatcher + gesture-context, Amendment 2026-05-15)
- `docs/decisions/0023-*` (materialization handler architecture)
- `src/screens/CreateItem.tsx` (current capture UI — raw chip row)
- `src/derivations/lib/generateOccurrences.ts` + `src/derivations/effectiveOccurrences.ts` (backend ready for slots)
- `docs/ui-map.md` (8-picker user mental model table + composition extensions per picker entry)

---

## Parked

_(none)_

---

## Drafts

_(none — brainstorm output lands here as shape forms)_

---

## Working artifact

**ADR 0024 — Capture-surfaces sequencing** written 2026-05-17. Shape F locked: S6.11 (Xa Foundation) → S6.12 (Xb Scheduling) → S6.13 (Xc Quantity/Intent) → S7 Goals. Design cadence: 1 bundle/sprint, lead-by-1, bundle-gate. See `docs/decisions/0024-capture-surfaces-sequencing.md`.

**Downstream edits queued from `affected_files` manifest:**
- `docs/milestone-plan.md` — rename S6.11, add S6.12/S6.13, shift S7 (not announce-first)
- `docs/sessions/M1-S6.11-prep.md` — resolve anchor decision, lock Xa scope (not announce-first)
- `docs/sessions/M1-S6.12-prep.md` — new prep doc, Xb scope (not announce-first)
- `docs/sessions/M1-S6.13-prep.md` — new prep doc, Xc scope (not announce-first)
- `docs/decisions/0014-item-property-storage-architecture.md` — Amendment 2026-05-17 for tap-dispatcher 4th branch (announce-first per ANNOUNCE rule)
- `docs/ui-map.md` — capture-form surfaces added (not announce-first)

---

## Held

_(none)_
