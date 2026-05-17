# M1-S6.10 Consumer-Carryover Audit — Output (Pass 1)

**Status:** Pass 1 + Pass 2 complete. Pass 1 (2026-05-17) = inventory + phase split + deferrals + foundation gap. Pass 2 (2026-05-17) = per-row placement + dep graph + **phase reframe (α: Goals before UI carry-overs)**.
**Date:** 2026-05-17
**Predecessor:** `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17 — §S6.10+ consumer carry-over GATE`
**Source conversation:** `docs/sessions/conversation-data-model-rebuild/running.md` (resume 2026-05-17 cont.)
**Skill invoked:** `superpowers:brainstorming` (one-candidate-at-a-time walk)
**Gate satisfied:** `docs/sessions/M1-S6.10-prep.md` `## Forward-plan notes` audit-brainstorm gate (line 11)

## Why this exists

S6.10-prep audit-brainstorm gate required pre-sprint-start. 8 foundation carry-overs from `§Amendments 2026-05-17` needed placement across S6.10+; potential additional carry-overs from foundation-deliverable inventory required miss-hunt. This doc is the audit output, Pass 1.

## Phase shape (locked Pass 1)

**Two-phase post-foundation structure:**

- **S6.10 — Foundation top-up + phone-test reset.** Closes ~1-month dogfood gap (S6.6-S6.9 was code-only on phone). Closes remaining foundation gaps surfaced by audit. End-to-end phone validation = sprint gate. 1 sprint.
- **S6.11+ — UI sprints.** Story-walk driven. Design-team package = **one-shot import absorbed at S6.11 start**. Multiple sprints, paced by design output cadence. Carry-overs distribute across these sprints (placement = Pass 2).

Push-back captured: original audit framing was "place 8 carry-overs across S6.10+". Reframe to two-phase split emerged from candidate walk + foundation-gap surface (user request: "push back where appropriate; foundations first").

## S6.10 foundation top-up scope

| ID | Item | Source |
|---|---|---|
| F1 | `archiveItem({cascade})` handler API | Audit-surfaced (Cand 4) — gap; S6.7 amendment shipped `deleteItem` cascade but not `archiveItem`. Without it, archive cascade UI prompt (C-4) cannot land. |
| F2 | `appliesTo` union vs intersection semantics walk | dec-0013 open_specific; S6.9 forward-plan note carries forward (`/pm-decision-explore` HEAVY walk required). Re-fires at S6.10 dispatch since S6.9 shipped zero new derivations. |
| F3 | tapDispatcher `pd-tap` allowed_kinds fix | S6.9 forward-plan note (`/pm-decision-explore` required). `src/db/tapDispatcher.ts:90-95` writes pd-tap to parent regular item; `migration_008b:28` restricts `pd-tap.allowed_kinds=['occurrence']` → derivation filter at `src/derivations/effectiveProperty.ts:42-43` drops the write. Fix paths: (a) materialize occurrence on tap; (b) expand allowed_kinds to `['regular','occurrence']`. |
| F4 | End-to-end phone-test reset | Sprint gate. Close ~1-month dogfood gap. Re-establish CR8 "one session = one working feature on the phone." |

## Carry-over inventory (Pass 1, classified by likely UI bucket)

8 locked baseline + 8 new ADDs = **16 active rows**. Plus 2 deferrals.

### Dashboard bucket (4)
- **8-3** 3-end-states filter (`WHERE NOT (complete OR archived OR windowClosed)`) — consumes S6.8 `v_done` enum coverage
- **8-4** `v_soft_due_hint` hint chips — consumes S6.8 derivation
- **C-2a** Global view scope filter (dashboard/search/calendar `WHERE NOT internal`) — consumes S6.9 lt-scope label_type seed
- **C-6** Cycle display family — progress indicator sub-consumer (dashboard tile shows "this week 3/5")

### Item-detail bucket (4)
- **8-5** `v_window_closed` + `v_target_reached` "why is this done?" indicator — consumes S6.8 derivations
- **C-6** Cycle display family — cycle navigation (forward/back through cycles), progress indicator, backfill cycle highlight, date-spine cycle markers
- **C-7** Effective-property inheritance badge ("inherited from parent" indicator) — consumes S6.8 `v_effective_property` 1-hop origin_id walk. M1 dogfood-relevant per Stories A/B/C: occurrence shift display, completion fallback "marked at parent/week", tracker fields inherited
- **C-9** Occurrence-specific PD UI (color/aura/severity) — consumes S6.7 occurrence-only PDs. Migraine-tracking use case anchors per dec-0019

### Edit/delete flow bucket (3)
- **8-1** Cascade-on-delete UI prompt — consumes S6.7 `deleteItem({past: keep|drop, stats: preserve|drop})`
- **8-2** Cascade-at-write UI prompt — consumes S6.7 `editAncestor(id, change, {cascade: true|false|prompt})`
- **C-1** Stub `widget` surface in drawer for `object_settings` dogfood — mirrors prior NFC-stub pattern. Concrete test: same list rendered on home + widget; setting `list-cascade-complete-on-mark-done` = `false` on home, `true` on widget. Validates `uiSettingsResolver` per-(surface × item) chain end-to-end

### Log row / activity feed bucket (2)
- **8-6** Backfilled-marker indicator on log row — consumes S6.6 backfill signal + S6.8 cycle-attribution math (`v_cycle_window`)
- **C-8** Tap-matching window indicator ("matched to Sunday workout" tooltip when tap falls within ±10% recurrence-interval of scheduled slot) — consumes S6.7 tap-matching window logic

### Picker / +New bucket (2)
- **C-3** +New picker (dec-0017 in-app user-facing taxonomy surfacing) — surfaces 8-behavior creation catalog. Distinct from 8-7 doc home; this is the in-app reach
- **C-5** Template surfaces bundle: save-as-template gesture + template picker (in +New flow) + template management list + clone-count display ("Used 14 times"). Consumes S6.7 `templatesDao` (promote/demote/clone_count)

### Doc / governance bucket (2)
- **8-7** `docs/design/item-types.md` doc creation — Q-A locked taxonomy doc home (NOT ui-map.md; NS-3 product-owner-facing); dec-0022 + dec-0017 grounded
- **8-8** `pd-ui-*` graduation rule per-sprint application — dec-0020 three-tier rule (in-memory React state default → seeded `pd-ui-*` property_def on persistence need → `object_settings` entry on cross-item/cross-surface need). Process governance, applied each UI sprint

## Deferred (defer-with-list / M2)

- **C-2b** List `child_visibility` config UI + member-add scope default + per-item scope-edit UI — **blocked** on `docs/brainstorm-queue.md` "List behavior — full management surface" entry (status `exploring`, started 2026-05-08, not resolved). Unblock condition: list-brainstorm-queue entry resolves.
- **C-4** Archive cascade UI prompt — defer-with-list or M2. **Foundation handler `archiveItem({cascade})` lands at S6.10 (F1)** so UI can land later without further foundation work.

## Walk audit trail (~9 candidates tested)

| Cand | Outcome | Notes |
|---|---|---|
| C-1 stub widget for object_settings dogfood | ADD | User specified concrete shape: drawer stub, NFC-stub pattern, list-cascade test case |
| C-2 lt-scope label UI consumers | SPLIT → C-2a (ADD) + C-2b (DEFER-LIST) | Initial framing miss; corrected to ephemeral-list-member vs visible-elsewhere semantic per user's recall |
| C-3 +New picker | ADD | dec-0017 in-app surfacing; distinct from 8-7 doc |
| C-4 archive cascade UI | DEFER + F1 foundation gap | Handler missing; lands S6.10; UI defers |
| C-5 template surfaces | ADD (bundle) | save-as-template + picker + mgmt + clone-count |
| C-6 v_cycle_window family | ADD (bundle) | 4 sub-consumers: cycle nav, progress, backfill highlight, date-spine markers |
| C-7 v_effective_property inheritance badge | ADD | User: "real M1 dogfood need" — Stories A/B/C |
| C-8 tap-matching window indicator | ADD | Fold into log-row sprint |
| C-9 occurrence-specific PD UI | ADD | dec-0019 migraine anchor |

## Pass 2 — Placement + dep graph

**Date:** 2026-05-17
**Method:** `superpowers:brainstorming` (frame-first then per-row)
**Frame chosen:** Option C — story-anchored (distribute carry-overs into planned M1 sprints)
**Phase reframe:** α — Goals first, UI after (corrects Pass 1's "S6.11+ UI before Goals" framing)

### Phase reframe (vs Pass 1)

Pass 1 phase split: `S6.10 foundation top-up → S6.11+ UI sprints (story-walk driven)`. Goals (US-029) implicitly slotted after UI sprints.

**Pass 2 reframe (α):** `S6.10 → S7 Goals → S8 Notifications → S9 Export → S10 Filters/Views → S11 polish (NEW)`.

Driver: derivation-availability audit surfaced **5 carry-overs depending on derivations not yet shipped** (in dec-0013 S6.9+ or S7-deferred sets):

| Carry-over | Needs derivation | Where in dec-0013 |
|---|---|---|
| 8-3 end-states filter | `windowClosed` | S6.9+ deferred (Q1 lock) |
| 8-4 soft-due hint chips | `softDueHint` | S7-deferred |
| 8-5 why-done indicator | `windowClosed` + `targetReached` | S6.9+ deferred |
| 8-6 backfill marker | `cycleWindow` | S7-deferred |
| C-6 cycle family | `cycleWindow` | S7-deferred |

S7 Goals naturally ships these derivations (goalMet + cycleWindow + softDueHint + listCompletionState/Rate + propertyInScope already in S7-deferred set per dec-0013 line 19; add windowClosed + targetReached as small extension since they're bound-branches of `done`). Running UI carry-over sprints BEFORE Goals would have forced either:
- (β) bundle-deriv-into-UI: fragments derivation work, harder to test pure-logic in isolation, re-touch at S7 — REJECTED
- (γ) expand-S6.10-with-4-derivations: scope-creep past Pass 1's F1-F4 lock — REJECTED
- (α) Goals-first, UI-after: matches deriv-ship-order, no re-touch — CHOSEN

### Placement table

| Sprint | Anchor | Carry-overs | Derivations shipped here |
|---|---|---|---|
| **S6.10** | Foundation top-up (F1-F5) | **C-1** widget stub (added; F5 below) | — |
| **S7** | US-029 Goals | **8-5** why-done indicator; **8-1** cascade-on-delete UI prompt; **8-2** cascade-at-write UI prompt; **C-7** effective-property inheritance badge | windowClosed, targetReached, goalMet, cycleWindow |
| **S8** | US-030 Notifications | **8-4** v_soft_due_hint chips; **8-6** backfilled-marker on log row; **C-8** tap-matching window indicator | softDueHint |
| **S9** | US-031 Export | **8-7** `docs/design/item-types.md` doc creation | — |
| **S10** | US-032 Filters/Views | **C-2a** global view scope filter; **C-6** cycle display family (nav + progress + backfill highlight + date-spine markers); **8-3** 3-end-states dashboard filter; **8-8** `pd-ui-*` graduation rule (codify per-sprint application) | — |
| **S11 (NEW)** | "Creation flow polish" — opportunistic attach to shaped US-012 / US-013 / US-024 at sprint-start | **C-3** +New picker; **C-5** template surfaces bundle (save-as + picker + mgmt + clone-count); **C-9** occurrence-specific PD UI | — |

**Counts:** 1 (S6.10) + 4 (S7) + 3 (S8) + 1 (S9) + 4 (S10) + 3 (S11) = **16 active rows placed**.

### S6.10 scope expansion (was F1-F4; now F1-F5)

| ID | Item | Status |
|---|---|---|
| F1 | `archiveItem({cascade})` handler API | Pass 1 lock (unchanged) |
| F2 | `appliesTo` union vs intersection walk | Pass 1 lock (unchanged) |
| F3 | tapDispatcher `pd-tap` allowed_kinds fix | Pass 1 lock (unchanged) |
| F4 | End-to-end phone-test reset | Pass 1 lock (unchanged) |
| **F5** | **Widget-stub dogfood gate (C-1)** — drawer-accessible stub screen, `type='widget'`, same list rendered on home + widget w/ `list-cascade-complete-on-mark-done` setting diff per surface. Validates `uiSettingsResolver` per-(surface × item) chain end-to-end before S7+ UI consumes object_settings. | **Pass 2 add** |

### Dep graph (sprint-to-sprint)

| Edge | Type | Reason |
|---|---|---|
| S6.10 → S7 | HARD | F2 appliesTo lock + F3 tapDispatcher fix + F5 widget stub gate before Goals consumes derivations + UI surfaces |
| S7 → S8 | HARD | cycleWindow shipped S7 needed for 8-6 backfill marker + C-8 tap-matching (both S8) |
| S7 → S10 | HARD | cycleWindow + windowClosed shipped S7 needed for C-6 cycle family + 8-3 end-states filter (both S10) |
| S8 → S9 | SOFT | No deriv dep; sequencing per planned-story order |
| S9 → S10 | SOFT | 8-7 item-types doc (S9) cites for C-3 picker (S11) |
| S6.10 (C-1) → all S7+ UI | SOFT | Resolver-trust gate — if F5 stub passes, downstream UI assumes per-(surface × item) chain works |

**Per-row foundation-dep verification** (all met at each sprint's start, against S6.6-S6.9 ship inventory + S7 deriv adds):

- 8-1, 8-2 ← deleteItem / editAncestor handlers (S6.7 shipped) ✓
- 8-5 ← windowClosed + targetReached (S7 same-sprint) ✓
- C-7 ← effectiveProperty origin_id walk (S6.8 shipped) ✓
- 8-4 ← softDueHint (S8 same-sprint) ✓
- 8-6 ← backfill signal (S6.6 shipped) + cycleWindow (S7 cross-sprint) ✓
- C-8 ← tap-matching window logic (S6.7 shipped) + cycleWindow (S7 cross-sprint) ✓
- 8-7 ← dec-0017 + dec-0022 taxonomy (locked) ✓
- C-2a ← lt-scope label_type seed (S6.9 shipped) ✓
- C-6 ← cycleWindow (S7 cross-sprint) ✓
- 8-3 ← windowClosed (S7 cross-sprint) ✓
- 8-8 ← dec-0020 three-tier rule (S6.9 locked) ✓
- C-3 ← dec-0017 8-behavior taxonomy (locked) + 8-7 doc (S9 cross-sprint) ✓
- C-5 ← templatesDao (S6.7 shipped) ✓
- C-9 ← occurrence-only PDs (S6.7 shipped) ✓
- C-1 ← object_settings + uiSettingsResolver (S6.9 shipped) ✓ (lands S6.10 F5)

### Sprint-anchor decisions

- **S7 / S8 / S9 / S10** = anchored by EXISTING planned stories (US-029, US-030, US-031, US-032 per `docs/user-stories/README.md` index). Carry-overs hitch naturally — Goals UI surfaces why-done + cascade prompts + inheritance badge; Notifications UI consumes soft-due + tap-matching + backfill semantics; Export UI needs item-types taxonomy doc; Filters/Views UI is literally the global filter + cycle display + end-states filter.
- **S11** = NEW SPRINT, no planned-story anchor. Pure creation-flow polish (picker + templates + occurrence-PD UI). Attaches opportunistically to a shaped story (US-012 Meal planning / US-013 Grocery / US-024 Project) at sprint-start per dogfood priority — decision deferred to `/pm-sprint-start M1-S11`.
- **S6.10** = self-anchored on foundation gap-close (F1-F5).

### Deferrals (Pass 1, unchanged)

- **C-2b** list `child_visibility` UI + member-add scope + per-item scope-edit UI — held on `docs/brainstorm-queue.md` "List behavior — full management surface" entry (status `exploring` since 2026-05-08). Unblock condition: brainstorm-queue entry resolves.
- **C-4** archive cascade UI prompt — defer-with-list or M2. F1 handler (S6.10) unblocks future UI landing without further foundation work.

### What Pass 2 does NOT do

- Does NOT renumber sprints — S7-S10 keep planned IDs from `docs/user-stories/README.md`; S11 is the only net-new sprint.
- Does NOT prioritize among shaped stories for S11 attach — sprint-start picks the dogfood story w/ highest tension at the time.
- Does NOT detail per-story implementation (Goals scope, Notifications scope, etc) — those land at each sprint's `/pm-sprint-start` dispatch.
- Does NOT specify cross-sprint UI consistency conventions (modal patterns, badge placement) — emerges per-sprint, captured in conversation docs.

### What unblocks at Pass 2 land

- `/pm-sprint-start M1-S6.10` runs with **F1-F5** scope (F5 = C-1 widget stub added).
- `M1-S6.10-prep.md` audit-brainstorm gate now FULLY SATISFIED (Pass 1 phase-shape + Pass 2 placement both landed).
- `M1-S7-prep.md` (when it lazy-creates) inherits carry-over hitches: 8-5, 8-1, 8-2, C-7 + 4 derivations queued (windowClosed, targetReached, goalMet, cycleWindow).
- `docs/milestone-plan.md` may need **S11 NEW row** inserted post-S10 ("M1-S11 — Creation flow polish; absorbs C-3 + C-5 + C-9 carry-overs"). Defer to S10 sprint-wrap or M1 wrap.

### Re-enter point (post-Pass 2)

Pass 2 outputs feed S6.10 sprint-start + S7-prep hitches. No further pass on this audit. If derivation-ship plan changes during S7 dispatch (e.g., Goals decides NOT to ship cycleWindow), revisit S8 + S10 placements via `/pm-sprint-plan-add` on each affected prep doc — NOT via re-running this audit.

**Files to read at S6.10 sprint-start dispatch:**
- This doc (full Pass 1 + Pass 2)
- `docs/sessions/M1-S6.10-prep.md` (forward-plan notes + audit gate cleared)
- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17`
- Standard project context: `CLAUDE.md`, `CONTEXT.md` §3 + §7, `docs/NORTHSTAR.md`, `docs/invariants.md`
- Open ADRs referenced by F1-F5: dec-0013 (F2 appliesTo), dec-0019 / dec-0014 (F3 tapDispatcher), dec-0016 (F1 archive), dec-0020 (F5 stub validates resolver)
