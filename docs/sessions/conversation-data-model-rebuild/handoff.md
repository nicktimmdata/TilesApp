# Conversation handoff: data-model-rebuild

Wrapped: 2026-05-17 (temp — S6.10 audit Pass 1 done; Pass 2 pending)
Running doc: `docs/sessions/conversation-data-model-rebuild/running.md`
Prior wrap: 2026-05-17 (permanent — covered S6.5-S6.9 amendment + materialization-handler-arch side-quest spawn). Thread re-opened same-day for S6.10 audit; permanent-wrap signal flipped to temp on Pass 1 land. Prior handoff content preserved in `running.md ## State` + foundation split spec `§Amendments 2026-05-17` + git history.

---

## What's done (this wrap — S6.10 audit Pass 1 only; prior outcomes see running.md State)

- **S6.10 audit-brainstorm gate satisfied (Pass 1).** Hard gate from `docs/sessions/M1-S6.10-prep.md` `## Forward-plan notes` line 11 cleared.
- **Phase shape locked.** Two-phase post-foundation split: **S6.10 = foundation top-up + phone-test reset** (1 sprint, closes ~1mo dogfood gap); **S6.11+ = UI sprints**, story-walk driven, design-team package one-shot import at S6.11 start.
- **S6.10 foundation top-up scope locked (4 items):**
  - **F1** `archiveItem({cascade})` handler API (audit-surfaced gap; S6.7 amendment landed `deleteItem` cascade but not archive).
  - **F2** `appliesTo` union vs intersection walk (dec-0013 open_specific; `/pm-decision-explore` HEAVY).
  - **F3** tapDispatcher `pd-tap` allowed_kinds fix (`/pm-decision-explore`; `src/db/tapDispatcher.ts:90-95` vs `migrations/sqlite/migration_008b:28`).
  - **F4** end-to-end phone-test reset (sprint gate; re-establishes Critical Rule 8).
- **Carry-over inventory built.** 8 locked baseline + 8 new ADDs = 16 active rows; 2 deferrals (C-2b list `child_visibility` UI defer-with-list; C-4 archive cascade UI defer w/ F1 handler unblock). Bucketed: dashboard 4 / item-detail 4 / edit-delete 3 / log-row 2 / picker-+New 2 / doc-governance 2.
- **9 candidate misses walked** one-at-a-time per user preference. Outcomes recorded in audit-output doc §Walk audit trail.
- **Audit Pass 1 committed** as `3d709e7` w/ `convo-lock: data-model-rebuild - S6.10 audit Pass 1 (phase split + carryovers)` prefix.

## What's next

**Pass 2 (fresh chat — context protection):**

1. Open via `/pm-conversation-resume data-model-rebuild`.
2. Per-row sprint placement: which S6.1X sprint each of the 16 active carry-overs lands in.
3. Dependency graph: which carry-over blocks which UI sprint.
4. Sprint-anchoring decision: does any carry-over define the shape of a single sprint (e.g., "S6.11 = +New picker sprint" anchored by C-3)?
5. Output: amend `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` with §Pass 2 OR successor placement doc.
6. After Pass 2 lands → `/pm-sprint-start M1-S6.10` runs against foundation top-up scope.

**Side input expected:** design-team package — absorbed at S6.11 start (NOT S6.10). Pass 2 placement can proceed without it; S6.11+ scope detail waits on it.

## Files touched (this wrap)

- **new** `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` — Pass 1 audit output: phase split + foundation top-up + 16-row inventory + 2 deferrals + 9-candidate trail
- **m** `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — cross-link to audit-output doc added under `§S6.10+ consumer carry-over GATE`
- **m** `docs/sessions/conversation-data-model-rebuild/running.md` — `Last resumed` bump + `## State` block resume entry w/ Pass 1 outcome summary

## Files to read first (next agent)

1. `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` — Pass 1 inventory + phase split (canonical input for Pass 2)
2. `docs/sessions/M1-S6.10-prep.md` — gate + forward-plan notes (audit gate now SATISFIED Pass 1; F2 + F3 still live as `/pm-decision-explore` walks)
3. `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17` — foundation amendment context
4. `docs/sessions/conversation-data-model-rebuild/running.md` — full conversation State (2026-05-17 cont. block has Pass 1 outcomes)
5. `CLAUDE.md`, `CONTEXT.md` §3 + §7, `docs/NORTHSTAR.md`, `docs/invariants.md` — standard project context
6. Open ADRs (referenced by carry-overs): dec-0013 (derivations registry), dec-0014 (item/property storage), dec-0016 (lineage), dec-0017 (creation taxonomy), dec-0019 (occurrence-as-item), dec-0020 (UI object storage), dec-0022 (people primitive)
7. **Design-team package** when imported (S6.11+ phase B input; not needed for Pass 2 placement itself)

## Key locked conventions / decisions (this wrap)

- **Two-phase post-foundation split.** S6.10 single sprint = foundation top-up + phone reset; S6.11+ multi-sprint = UI phase. Avoids further large foundation rounds; closes dogfood gap before UI build.
- **Design-team package = one-shot import at S6.11.** NOT per-sprint design handoff; NOT post-code visual layer.
- **Audit walks may surface foundation gaps.** Cand 4 (archive cascade UI) surfaced missing `archiveItem({cascade})` handler → reframed as foundation top-up F1, UI deferred. Pattern: future cand-walks check if foundation supports the UI consumer; if not, gap goes to F-list rather than carryover-list.
- **C-2 lt-scope split.** Global view filter (C-2a, dashboard/search/calendar `WHERE NOT internal`) ≠ list `child_visibility` config (C-2b, list-behavior-blocked). Two carry-overs from one foundation seed.
- **C-1 widget-stub dogfood pattern.** Mirror prior NFC-stub: drawer-accessible stub screen, type=`widget`, concrete test = same list rendered on home + widget w/ `list-cascade-complete-on-mark-done` setting differing per surface. Validates `uiSettingsResolver` per-(surface × item) chain.

## Out of scope (queued separate)

- **Pass 2 placement + dep graph** — explicit handoff (this conversation, fresh chat).
- **List-behavior brainstorm-queue entry unblock** (`docs/brainstorm-queue.md` "List behavior — full management surface", status `exploring`) — gates C-2b + C-4 unblock + any list-side UI work. Out of audit scope.
- **M2 family-mode work** — people-primitive permissions enforcement, UI for person assignment, etc. Out of audit scope; per dec-0022 M2 boundary.
- **Re-litigation of foundation locks** — explicitly excluded by S6.10-prep audit gate language.
- **Prior thread side-quest `materialization-handler-arch`** — resolved before S6.7 sprint-start (per prior handoff); no live work here.

## Affected-files verification (Pillar 3)

No ADR locked / amended / drafted in this audit cycle. dec-0013 `appliesTo` open_specific carry-forward already handled by S6.9 wrap commit `fd12164`. No manifest scan applicable to this wrap.

Totals: `0 landed / 0 missed / 0 partial`.

## Drift flags surfaced

None. Audit Pass 1 produced no schema, no UI-map, no NS-tension, no ADR, no backlog changes — output is a specs/ doc + cross-link + State block. Downstream impact arrives at S6.10 implementation (F1 handler ⇒ data-model.md blurb update when shipped) and Pass 2 placement (no canonical-doc edits expected; placement is sprint-prep, not lock-shifting).

## Suggested startup prompt for new chat

> Resume S6.10 consumer-carryover audit Pass 2 (placement + dep graph). Pass 1 landed 2026-05-17 (commit `3d709e7`); read `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` first for inventory + phase split + foundation top-up scope. Pass 2 work: per-row sprint placement (S6.11 vs S6.12 vs …), dependency graph (which carry-over blocks which UI sprint), sprint-anchoring decisions. Output: amend audit-output doc with §Pass 2 OR successor placement doc. After Pass 2 lands → `/pm-sprint-start M1-S6.10` runs against foundation top-up scope (F1 archive handler + F2 appliesTo walk + F3 tapDispatcher fix + F4 phone reset). Open with `/pm-conversation-resume data-model-rebuild`.
