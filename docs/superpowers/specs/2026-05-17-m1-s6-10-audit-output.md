# M1-S6.10 Consumer-Carryover Audit — Output (Pass 1)

**Status:** Pass 1 complete (inventory + phase split + deferrals + foundation gap). Pass 2 pending (per-row placement + dep graph).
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

## Pass 2 work (next chat)

- Per-row sprint placement (S6.11 vs S6.12 vs S6.13 vs …)
- Dependency graph (which carry-over blocks which UI sprint)
- Sprint-anchoring decision: does any carry-over define the shape of a single sprint (e.g., "S6.11 = +New picker sprint" anchored by C-3)?
- Output: amend this doc with §Pass 2 OR successor placement doc

## Re-enter point

Fresh chat opens via `/pm-conversation-resume data-model-rebuild`. Load before Pass 2:

- This doc (Pass 1 inventory)
- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17`
- `docs/sessions/M1-S6.10-prep.md` (forward-plan notes + gate)
- `docs/sessions/conversation-data-model-rebuild/running.md` (State block updated 2026-05-17 cont.)
- Design-team package (when imported)
- Standard project context: `CLAUDE.md`, `CONTEXT.md` §3 + §7, `docs/NORTHSTAR.md`, `docs/invariants.md`
- Open ADRs referenced: dec-0013, dec-0014, dec-0016, dec-0017, dec-0019, dec-0020, dec-0022
