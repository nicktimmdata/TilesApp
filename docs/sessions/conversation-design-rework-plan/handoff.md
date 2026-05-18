# Conversation handoff: design-rework-plan

Wrapped: 2026-05-18 (temp)
Running doc: `docs/sessions/conversation-design-rework-plan/running.md`

---

## What's done

- **5 design-rework locks captured** (commits `79a8c7e`, `a92cb46`, `248323a`, `369fcbc`, `575b49a`):
  - Picker v2 (name-first grid w/ auto-pick) ships S6.11 — pre-resolves dec-0009 dogfood A/B.
  - Drawer = `nav.jsx` Direction C + adopted refinements #1 (identity slot header) + #3 (settings gear footer); #2 Saved Views deferred to S10.
  - Builder canonical = `builder-core.jsx` + `builder-entry.jsx` + `builder-simple.jsx` (v2 Quieter) + Flow B in `builder-flows.jsx` (one-step add-field bottom-sheet).
  - Dashboard D2 Dense Rows (no decision — already canonical in `TilesApp Theming.html` + `M1 Reconciliation.html`).
- **Corpus cleanup pass** (commits `e66a5af`, `14135f0`): -1123 lines net. 9 dead files removed (theming archives, drawer-explorations, builder-screens, etc.). 3 JSX files dead-code stripped (D1/D3 from `directions.jsx`, Flow A from `builder-flows.jsx`, BuilderWysiwygQuiet from `builder-simple.jsx`).
- **Canonical pointers refreshed** (commit `8b06a47`): `docs/design/project/CLAUDE.md` §2 annotated w/ lock provenance + per-file canonical status; §3 archive list pruned to single entry.
- **dec-0009 amended** (commit `a456da3`): picker v2 pre-resolved before dogfood, frontmatter + body updated, dec-0024 landing open_specific noted as independently still open.
- **Backlog entry added**: Flow B add-field bottom-sheet scroll behavior queued in Build-when (`docs/backlog.md`).
- **Option C implementation sequencing locked** (commit `e2f0ca9`): hybrid foundation-sprint-then-incremental-swap. Working-artifact body in running doc ready as draft for next ADR.

## What's next

1. **New ADR** — `/pm-decision-explore` for design-implementation sequencing. Working artifact in running doc is the body draft. Heavy ADR (multi-sprint, cascading deps, may amend dec-0024).
2. **S6.14 prep doc** — `/pm-sprint-plan-add` for foundation sprint (Drawer + Landing + BottomSheet primitive) once new ADR confirms sprint slot.
3. **Side-quest unresolved** — `conversation-design-workflow` (handoff hygiene rule for future Claude Design bundles). Not started.
4. **Possible dec-0024 amendment** — if BottomSheet primitive port hoists from S6.13 Xc into S6.11 Xa.

## Files touched

- `docs/sessions/conversation-design-rework-plan/running.md` — new convo doc, scaffold + many lock entries + Option C working artifact.
- `docs/sessions/conversation-design-workflow/running.md` — new side-quest convo (parent: this one).
- `docs/backlog.md` — Flow B scroll behavior Build-when entry.
- `docs/decisions/0009-new-picker-bottom-sheet.md` — amended (picker v2 pre-resolved).
- `docs/design/project/CLAUDE.md` — §2 + §3 canonical refresh.
- `docs/design/project/directions.jsx` — D1 + D3 stripped (519→144 lines).
- `docs/design/project/builder-flows.jsx` — Flow A stripped.
- `docs/design/project/builder-simple.jsx` — BuilderWysiwygQuiet stripped.
- `docs/design/project/Build-a-Tracker.html` — WYSIWYG artboards + builder-screens script tag stripped.
- `docs/design/project/Today (Module Rail).html` — drawer-explorations script tag + 4 IA-exploration artboards stripped.
- `docs/design/project/{9 deleted files}` — see commit `e66a5af` for full list.

## Files to read first (next agent)

1. `docs/sessions/conversation-design-rework-plan/running.md` — full state + Option C working artifact body (= ADR draft).
2. `docs/sessions/conversation-design-rework-plan/handoff.md` — this file.
3. `docs/design/project/CLAUDE.md` — refreshed canonical pointers w/ lock provenance.
4. `docs/decisions/0009-new-picker-bottom-sheet.md` — amended picker ADR (template for "amendment under accepted status" pattern).
5. `docs/decisions/0024-capture-surfaces-sequencing.md` — current sprint sequencing baseline; new ADR may amend.
6. `docs/sessions/conversation-design-workflow/running.md` — side-quest convo for handoff hygiene rule.

## Key locked conventions / decisions

- **Picker v2 only** ships S6.11 (no v1 ship, no dogfood A/B). Per amended dec-0009.
- **Drawer Direction C + identity slot + footer gear** = canonical nav shell. Saved Views section explicitly deferred to S10.
- **Builder v2 Quieter** = canonical shell + Flow B (one-step bottom-sheet) for add-field.
- **Dashboard D2 Dense Rows** = canonical (already, no change).
- **Option C hybrid implementation**: foundation sprint (Drawer + Landing + BottomSheet primitive) lands first, then incremental per-surface swaps.

## Out of scope (queued separate)

- **Handoff hygiene rule** for future Claude Design bundles — `conversation-design-workflow` (side-quest convo).
- **Flow B sheet scroll behavior** — `docs/backlog.md` Build-when entry.
- **Saved Views section in drawer** — deferred to S10 per drawer lock.
- **Auto-pick heuristic refinement** (picker v2's `autoPickFor`) — per dec-0009 "Leaves open".
- **Picker-as-landing vs picker-as-sheet** — dec-0024 open_specific, revisit dogfood-week-1.

## Affected-files verification (Pillar 3)

`dec-0009` (amended, picker BottomSheet):
- ⚠️ `App.tsx — remove Alert.alert '+ New' picker; mount BottomSheet picker` — partial (M in git status, work in-flight per S6.11 Xa)
- ⚠️ `src/components/picker/ — new BottomSheet picker component, v2 only` — partial (?? dir untracked, scaffolding in-flight)
- ⚠️ `src/theme/tokens.ts — verify BottomSheet tokens present` — not verified this session

Totals: `0 landed / 0 missed / 3 partial`. All 3 are in-flight per S6.11 Xa (current sprint); not blocked, sprint-wrap audit will reverify.

Other locks this thread did not produce ADRs — they're convo-internal verdicts that will be canonicalized in the next ADR (design-implementation-sequencing). No manifest to audit yet.

## Drift flags surfaced

- `docs/decisions/0024-capture-surfaces-sequencing.md` — may need amendment if BottomSheet primitive port hoists from S6.13 Xc into S6.11 Xa (would change `key_lock` #5 design-cadence bullet). Flag for next ADR + sprint-plan resolution.
- `docs/milestone-plan.md` — needs new S6.14 foundation sprint slot + S6.15+ incremental swap slots. Cannot edit until new ADR locks the slot count + naming.
- `CLAUDE.md` (root) Current Status block — will need refresh on next sprint-plan land (NOT yet — too early).

## Suggested startup prompt for new chat

> Resume `conversation-design-rework-plan`. Open new `/pm-decision-explore` for design-implementation sequencing — body draft is in `## Working artifact` of the running doc. Heavy ADR. Confirm Option C hybrid + check for dec-0024 amendment (BottomSheet hoist S6.13→S6.11). On ADR land, create `M1-S6.14-prep.md` for foundation sprint via `/pm-sprint-plan-add`.
