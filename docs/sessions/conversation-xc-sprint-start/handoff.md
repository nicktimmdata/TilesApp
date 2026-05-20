# Conversation handoff: xc-sprint-start

Wrapped: 2026-05-20 (temp)
Running doc: `docs/sessions/conversation-xc-sprint-start/running.md`

---

## What's done

- Two parallel Xc plan drafts compared (orig vs `_fresh.md`); structural diff captured (R1-R4 axes).
- 4 open questions resolved 2026-05-20:
  - R1: `logFieldsResolve` stays async/self-fetching (`resolveLogFields(itemId)`) — no future sync→async refactor.
  - R2: Migration 018 hardcodes `locked_to_parent=0` for all pre-Xc pds (verified all are `is_system=1` per mig 008/008b/014).
  - R3: CreateItem builder = bottom sheet + atomic `withTransactionAsync` commit (REJECTED fresh Option A force-save).
  - R4: NEW Task 0 — bake `regenBehaviorConfig` into `itemsDao.createItem` + `itemsDao.updateItem` + `recordAction` chokepoints.
- `_fresh.md` plan amended in-place: Resolutions block at top + supersede markers at Task 12 Steps 2-3 + obsolete marker on self-review behavior_config note.
- Orig plan `git rm`'d (staged, not committed): `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md`.
- Dispatch kickoff doc written for fresh-chat execution.

## What's next

- Paste the kickoff at `docs/sessions/conversation-xc-sprint-start/dispatch-kickoff.md` into a new Claude Code session to execute Xc.
- Execution skill: `superpowers:subagent-driven-development` (plan header names it).
- Execution order: Task 0 (R4) → Task 1 → ... → Task 17. Resolutions block at top of fresh plan binds over later sections.
- File backlog entry `audit_regen_coverage` (Needs-triage) when execution begins — verify no writer slipped through Task 0 chokepoints.

## Files touched (this turn)

- `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md` — Resolutions block (R1-R4) + supersede markers on Task 12 Steps 2-3 + obsolete marker on self-review note.
- `docs/sessions/conversation-xc-sprint-start/dispatch-kickoff.md` — new; paste-ready execution prompt for fresh chat.
- `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent.md` — `git rm` (staged).

## Files to read first (next agent)

1. `docs/sessions/conversation-xc-sprint-start/dispatch-kickoff.md` — paste-ready prompt.
2. `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md` — Resolutions block first (lines ~13-65), then Task 0, then Task 1+.
3. `CLAUDE.md` Critical Rules + Current Status block.
4. `CONTEXT.md` §3-§4 + §7-§8 (per CR1).
5. This running doc (`./running.md`) — Step 3 plan sketch in Working artifact still load-bearing as a cross-reference.

## Key locked conventions / decisions

- **R1** — `logFieldsResolve` is async + self-fetching; needs `itemsDao.__setTestDb` seam.
- **R2** — `locked_to_parent=0` for all pre-Xc pds; no per-row conditional.
- **R3** — CreateItem builder mounts as `BottomSheet`, not route push. `LogFieldsBuilder` gains `mode: 'pre-create' | 'edit'` discriminator. `pendingCustomFields: CustomFieldConfig[]` threaded through CreateItem. Atomic commit via `db.withTransactionAsync(...)`.
- **R4** — `regenBehaviorConfig` lives at chokepoints (`itemsDao.createItem` / `itemsDao.updateItem` / `recordAction`), NOT at UI writers. New Task 0 ahead of Task 1.

## Out of scope (queued separate)

- Standalone "⋯ → Add custom field" quick-path — forward-plan in `M1-S6.15-prep.md`, pinned `backlog.md`.
- Settings "Manage log fields" surface — post-Xc (M1-S6.15+ / M2). Carries flip-to-share + naming-conflict UX.
- Multi-cadence Tracker dashboard / view surfacing — forward-plan `M1-S6.15-prep.md`.
- dec-0014 amendment for pd taxonomy (pd-intent + pd-tracker_cadences) — sprint-wrap Pass A.
- Routine opt-in shape (c) revisit — dogfood-week-1 watch.
- dec-0010 + dec-0013 stale-status flag — `/pm-sprint-wrap` Pass C drift sweep.
- ADR for chokepoint regen design (R4) — see Drift flags below.

## Affected-files verification (Pillar 3)

No new ADRs locked or amended this turn. R1-R4 are plan-internal resolutions, not ADRs. Audit skipped — re-verify at `/pm-sprint-wrap` when dec-0014 pd-taxonomy amendment lands (Parked item).

Totals: 0 landed / 0 missed / 0 partial (no manifests to audit this turn).

## Drift flags surfaced

- `docs/decisions/` — **R4 chokepoint regen design** is a NS-5 constraint-in-code refinement of dec-0014 R'. Currently sits as plan-internal resolution only. Candidate for either: (a) dec-0014 amendment at sprint-wrap, or (b) new lightweight ADR-0026 if it warrants standalone framing. Not blocking; decide at sprint-wrap.
- `docs/backlog.md` — R4 carries a Needs-triage entry to file when execution begins: `audit_regen_coverage` (one-week dogfood sample for stale `behavior_config` rows after Task 0 lands).

## Suggested startup prompt for new chat

> Execute the M1-S6.14 Xc Quantity/Intent implementation plan at `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md`. Required sub-skill: `superpowers:subagent-driven-development`. Read the `## Resolutions 2026-05-20 (OVERRIDES — read FIRST)` block at the top of the plan FIRST — it binds 4 decisions (R1-R4) that override later sections, including a NEW Task 0 (chokepoint `regenBehaviorConfig` consolidation) that must run before Task 1, and R3 which supersedes Task 12 Steps 2-3 with a sheet+atomic-commit pattern. Execution order: Task 0 → Task 1 → ... → Task 17. Honor CLAUDE.md Critical Rules + `docs/invariants.md` throughout.
