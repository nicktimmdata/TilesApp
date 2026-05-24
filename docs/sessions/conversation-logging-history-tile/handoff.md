# Conversation handoff: logging-history-tile

Wrapped: 2026-05-24 (temp)
Running doc: `docs/sessions/conversation-logging-history-tile/running.md`

---

## What's done

- Spec'd + designed end-user-friendly logging history surface across 3 UI surfaces — Past Logs tile on ItemDetail body, View-all list (reworked ItemHistory route), Log detail bottom sheet.
- All 6 review decisions locked: tile content (no fields v1), flat view-all (no day groups), Developer-view toggle name, modal field order (Item→Action→Time→Source→Fields), modal CTAs (Ghost Edit + Ghost Delete), 50/page pagination.
- v1 + v2 mocks rendered at `docs/design/handoff-drafts/20260523_*` (sync'd to GDrive); v2 approved.
- S7.6 sprint container opened: `docs/sessions/M1-S7.6-prep.md` (commit `756e027`).
- S7.6 build shipped via subagent (commits `a4bb868` initial + `194073e` tsc fix + `3a1b2f6` collapse-by-actioned_at v2 fix). 5 src files: `src/lib/collapseLogs.ts` (new), `src/components/LogDetailSheet.tsx` (new), `src/components/ItemDetail/PastLogsTile.tsx` (new), `src/screens/ItemHistory.tsx` (rewrite to dual-mode), `src/screens/ItemDetail.tsx` (mount tile), `App.tsx` (route plumbing).
- tsc clean. Jest 385/412 — 27 failures are pre-existing TZ-assertion drift (Bucket A) + 2 suite-pollution carry; zero new failures from S7.6.
- Backlog Build-when entry filed for the TZ test sync (`docs/backlog.md` top of Build-when section).
- M1-S7.7-prep.md stub created as buffer for S7.6 phone-smoke bug-fix findings.

## What's next

- **User:** complete S7.6 phone smoke on dev-client APK. Log bugs as found into `docs/sessions/M1-S7.7-prep.md` `## Forward-plan notes` (or `/pm-dogfood-add` then triage).
- **Resume here** via `/pm-conversation-resume logging-history-tile` when smoke completes — either to (a) wrap permanent if smoke passes, or (b) decide whether bug fixes ship in S7.6 or get punted to S7.7.

## Files touched

- `docs/sessions/conversation-logging-history-tile/running.md` — full spec + decision history
- `docs/sessions/M1-S7.6-prep.md` — sprint prep (canonical exec spec)
- `docs/sessions/M1-S7.7-prep.md` — bug-fix buffer
- `docs/design/handoff-drafts/20260523_1832_logging-history-tile_past-logs-and-view-all.html` — v1 mock
- `docs/design/handoff-drafts/20260523_1840_logging-history-tile_cta-style-compare.html` — CTA style aid
- `docs/design/handoff-drafts/20260523_2203_logging-history-tile_past-logs-and-view-all-v2.html` — v2 mock (approved)
- `docs/backlog.md` — Build-when "Sync tz-sensitive test assertions"
- `src/lib/collapseLogs.ts`, `src/components/LogDetailSheet.tsx`, `src/components/ItemDetail/PastLogsTile.tsx`, `src/screens/ItemHistory.tsx`, `src/screens/ItemDetail.tsx`, `App.tsx`

## Files to read first (next agent)

1. `docs/sessions/conversation-logging-history-tile/handoff.md` (this file)
2. `docs/sessions/conversation-logging-history-tile/running.md` (locked decisions)
3. `docs/sessions/M1-S7.6-prep.md` (sprint exec spec)
4. `docs/sessions/M1-S7.7-prep.md` (bug-fix buffer — read after user logs findings)
5. `docs/design/handoff-drafts/20260523_2203_logging-history-tile_past-logs-and-view-all-v2.html` (visual reference)
6. `src/screens/ItemHistory.tsx` + `src/lib/collapseLogs.ts` (collapse contract)

## Key locked conventions / decisions

- **Collapse contract:** `field_set` rows w/ same `actioned_at` ms = 1 user action. End-user view collapses; Developer view shows raw. Group representative prefers `pd_name === 'pd-tap'`. Source: `src/lib/collapseLogs.ts`.
- **Dual-mode ItemHistory:** Developer view OFF = readable rows + collapsed; ON = preserves S7.5 debug surface (event_type bullets + filter chips + lifecycle rows).
- **LogDetailSheet skip-list:** `pd-tap` + `pd-actioned_at` not rendered as Fields rows (already represented by Action + Time rows).
- **PAGE_SIZE 50** (was 200) in ItemHistory.
- **Header copy:** `Past logs` not `History`.

## Out of scope (queued separate)

- `withFields` tile variant (Migraine flavor — designer pattern exists in `itemdetail-modules.jsx:384` `withFields` prop, not wired). Lands when `per-log-fields` item shows up in dogfood w/ complaint.
- `pd-ui-tiles` per-item persistence (tile arrangement). Deferred per `02-item-detail-tiles.md:75`.
- HistoryStrip tile (30-day heatmap). Separate tile, separate sprint.
- Edit / Delete log behavior. CTAs ghost-render in modal but tap = no-op + "Coming soon" toast. Lands in S7.7 or S8.1.
- Backfill UX (US-016). Deferred to S8.2 per `M1-S8.2-prep.md` forward-plan.
- Bucket A — TZ test sync. Filed: `docs/backlog.md` Build-when "Sync tz-sensitive test assertions". Trigger: before S8.1 open.

## Affected-files verification (Pillar 3)

No ADRs locked in this thread — all 6 decisions were component-shape choices (UI composition), not architectural decisions. Manifest audit skipped. (Candidate ADR surfaced under Drift flags below — user call.)

## Drift flags surfaced

- `docs/ui-map.md` — Past Logs tile + LogDetailSheet are new ItemDetail surfaces; ItemHistory now dual-mode. Update recommended at next wrap (or fold into S7.7 wrap).
- `CONTEXT.md` §7 — `collapseByActionedAt()` introduces a new derivation pattern ("group field_set by `actioned_at` for user-perceivable action grouping"). Worth a 2-line convention note. User call.
- `docs/decisions/` — candidate ADR for "Logging history surface architecture: dual-mode ItemHistory + collapse-by-actioned_at + shared LogDetailSheet". Lean: skip ADR; this is component-shape, not architecture. Surface for redirect if user disagrees.

## Suggested startup prompt for new chat

> Resume `logging-history-tile` via `/pm-conversation-resume logging-history-tile`. Phone smoke for M1-S7.6 in progress; bug findings should land in `docs/sessions/M1-S7.7-prep.md`. Read handoff first, then decide: wrap permanent (smoke clean) OR fix bugs in S7.6 OR push to S7.7. Source: this handoff.
