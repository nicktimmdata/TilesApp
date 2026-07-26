# Conversation handoff: logging-history-tile

Wrapped: 2026-07-26 (permanent)
Running doc: `docs/sessions/conversation-logging-history-tile/running.md`
Child thread: `conversation-bottom-sheet-ux-pattern` (spun off 2026-05-24 from smoke finding #4 — still live)

---

## What's done

- Spec'd + designed end-user-friendly logging history across 3 surfaces — Past Logs tile on ItemDetail body, View-all list (reworked ItemHistory route), Log detail bottom sheet.
- All 6 review decisions locked: tile content (no fields v1), flat view-all (no day groups), `Developer view` toggle name, modal field order (Item→Action→Time→Source→Fields), modal CTAs (Ghost Edit + Ghost Delete), 50/page pagination.
- v1 + v2 mocks rendered; v2 approved and drove the build.
- M1-S7.6 shipped: `a4bb868` (initial) + `194073e` (tsc fix) + `3a1b2f6` (collapse-by-`actioned_at` + header copy).
- **Phone smoke completed** (batch 1, 2026-05-24) — 4 findings logged to `docs/sessions/M1-S7.7-prep.md`.
- **Findings 1–3 fixed** in `1d2e7c8` ("S7.6 fix: 12h AM/PM + fields prompt + log detail"): `formatTime12h` / `formatDateTime12h` helpers added at `src/lib/dates.ts:50,60`; ItemDetail tap-to-log now routes through the fields-capture path; LogDetailSheet redundant-rows re-verified.
- **Finding 4** (bottom-sheet keyboard/textbox friction) spun into child thread `bottom-sheet-ux-pattern` → became M1-S7.8. Not this thread's scope.
- Backlog Build-when entry filed for TZ test-assertion sync (`docs/backlog.md`).

## What's next

Nothing in this thread. Live work moved to the child:

- **`conversation-bottom-sheet-ux-pattern`** — M1-S7.8 impl complete, **smoke owed** (`777fc23`, `91b2f0c`). Resume via `/pm-conversation-resume bottom-sheet-ux-pattern`.
- Two drift flags left unactioned (see Drift flags below) — neither blocks anything shipped.

## Files touched

- `docs/sessions/conversation-logging-history-tile/running.md` — full spec + decision history (corpus record)
- `docs/sessions/M1-S7.6-prep.md` — sprint prep (canonical exec spec)
- `docs/sessions/M1-S7.7-prep.md` — smoke-finding buffer (findings 1–3 now resolved; #4 migrated to S7.8)
- `docs/design/project/s7.6-past-logs-and-view-all.html` — v2 mock, promoted from staging
- `docs/backlog.md` — Build-when "Sync tz-sensitive test assertions"
- `src/lib/collapseLogs.ts`, `src/components/LogDetailSheet.tsx`, `src/components/ItemDetail/PastLogsTile.tsx`, `src/screens/ItemHistory.tsx`, `src/screens/ItemDetail.tsx`, `App.tsx`, `src/lib/dates.ts`

## Files to read first (next agent)

1. This handoff
2. `docs/sessions/conversation-bottom-sheet-ux-pattern/handoff.md` — where the live work went
3. `docs/design/project/s7.6-past-logs-and-view-all.html` — visual reference for shipped surfaces
4. `src/lib/collapseLogs.ts` + `src/screens/ItemHistory.tsx` — collapse contract
5. `docs/sessions/conversation-logging-history-tile/running.md` — decision history if re-litigating

## Key locked conventions / decisions

- **Collapse contract** — `field_set` rows sharing an `actioned_at` ms = one user action. End-user view collapses; Developer view shows raw. Group representative prefers `pd_name === 'pd-tap'`. Source: `src/lib/collapseLogs.ts`.
- **Dual-mode ItemHistory** — Developer view OFF = readable collapsed rows; ON = preserves the S7.5 debug surface (event_type bullets + filter chips + lifecycle rows).
- **LogDetailSheet skip-list** — `pd-tap` + `pd-actioned_at` not rendered as Fields rows (represented by Action + Time rows). `LogDetailSheet.tsx:111` `SKIP_PD`.
- **12-hour time is the user-facing default** — via `formatTime12h` / `formatDateTime12h` in `src/lib/dates.ts`. Do not hardcode per surface.
- **PAGE_SIZE 50** in ItemHistory (was 200).
- **Header copy:** `Past logs`, not `History`.

## Out of scope (queued separate)

- `withFields` tile variant (Migraine flavor) — designer pattern at `itemdetail-modules.jsx:384` `withFields`, not wired. Trigger: a `per-log-fields` item shows up in dogfood with a complaint.
- `pd-ui-tiles` per-item tile-arrangement persistence — deferred per `02-item-detail-tiles.md:75`.
- HistoryStrip tile (30-day heatmap) — separate tile, separate sprint.
- **Delete-log CTA** — still ghost-render + no-op. (Edit CTA graduated in S7.8 `3339250`.) `occurrence_id` supersede semantics for edits deferred pending ADR.
- Backfill UX (US-016) — deferred to S8.2 per `M1-S8.2-prep.md`.
- TZ test-assertion sync — `docs/backlog.md` Build-when.

## Affected-files verification (Pillar 3)

No ADRs locked, amended, or drafted in this thread — all 6 decisions were component-shape choices (UI composition), not architectural. No `affected_files` manifests to audit.

Totals: `0 landed / 0 missed / 0 partial` (N/A).

## Drift flags surfaced

Both re-verified as **still open** at wrap (2026-07-26). Neither blocks shipped behavior; recorded rather than fixed.

- `docs/ui-map.md:132` — **factually stale.** Entry still describes ItemHistory as the S7.5 debug-only surface and closes with "the end-user-friendly Past Logs / History Strip tile … is a separate follow-up." Past Logs shipped in S7.6; ItemHistory is now dual-mode. Needs: rewrite that sentence, add PastLogsTile + LogDetailSheet entries. (Note: `4aa1a17` added a Creation-entries section for dec-0026 but did not touch line 132.)
- `CONTEXT.md` §7 — no convention note for `collapseByActionedAt()`. The "group `field_set` by `actioned_at` for user-perceivable action grouping" derivation pattern is load-bearing across three surfaces but undocumented. Needs: 2-line note. Announce-first before writing.
- `docs/decisions/` — candidate ADR "Logging history surface architecture" considered and **declined**: component-shape, not architecture. Recorded here so it isn't re-surfaced.

## Visuals

- `20260523_2203_logging-history-tile_past-logs-and-view-all-v2.html` → **promoted to UI** as `docs/design/project/s7.6-past-logs-and-view-all.html`
- `20260523_1832_logging-history-tile_past-logs-and-view-all.html` → **deleted** (superseded by v2)
- `20260523_1840_logging-history-tile_cta-style-compare.html` → **deleted** (scratch decision aid; CTA choice locked)

GDrive `Claude/TilesApp/handoff-drafts/` mirror cleared for all three (mirror is in-flight staging only).

Totals: `1 promoted / 0 kept / 2 deleted`.

## Suggested startup prompt for new chat

> `logging-history-tile` is permanently wrapped — M1-S7.6 shipped, smoked, and its findings fixed. Don't reopen it. Live work is the child thread: `/pm-conversation-resume bottom-sheet-ux-pattern` (M1-S7.8 impl complete, phone smoke owed). Two unactioned drift flags sit in `docs/sessions/conversation-logging-history-tile/handoff.md` — `docs/ui-map.md:132` is factually stale and worth folding into the next doc pass.
