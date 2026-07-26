# Conversation: logging-history-tile

Started: 2026-05-23
Last resumed: 2026-07-26

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

End-user-friendly logging history surface on ItemDetail body. Picked up pre-S8.1 (2026-05-23) from M1-S8.1 forward-plan note.

Children: bottom-sheet-ux-pattern (started 2026-05-24)

**Prior context (already shipped):** M1-S7.5 landed `ItemHistory` as full-screen route via ⋯ → "View history". That surface is **debug-flavored audit trail** — color-bullet event_type rows, All/Logs/Edits/Lifecycle filter chips, tap-expand raw JSON modal, Show-internals toggle, cap-200 + Load-older pagination. Reads from `action_logs` w/ `kind` filter. Source: `src/screens/ItemHistory.tsx`, dec ref in S7.5 wrap commit `d5588ef`.

**The gap:** ItemHistory is *not* the answer to "show me what I've logged for this thing, in a way I'd actually read." Need a companion **tile** on ItemDetail body that's narrative-readable for end-users (not JSON / event-type bullets).

**Two candidates already drafted** in `docs/design/handoff-drafts/02-item-detail-tiles.md:46-47`:
- **Past Logs** tile — default if `per-log-fields` or `completable`. Recent entries w/ timestamp + captured fields (severity, dose, etc.); "X logs total" header. Tap entry → log detail w/ edit (story 27 follow-up).
- **History Strip** tile — `scheduled` items. Last 30 days as cells: hit / miss / paused / non-day. Tap cell → cell detail; long-press → "add log here" (story 16 backfill).

**Open Qs to walk through:**
1. Which ships first? Past Logs is broader (covers `per-log-fields` + `completable` — i.e. trackers w/ details, and routines that log presence). History Strip is `scheduled`-only but visually denser per pixel.
2. Composition rules vs ItemHistory full-screen — does tile have "View full history" footer link to ItemHistory route? Does ItemHistory survive once tile lands, or get demoted to dev-only behind Show-internals toggle?
3. Tile catalog placement on ItemDetail body — slot order, default-vs-opt-in, how it interacts w/ Add-tile sheet (`02-item-detail-tiles.md:60-66`).
4. Empty-state copy + behavior — Past Logs w/ no logs = "Nothing logged yet" vs CTA-flavored?
5. Per-behavior column rendering inside Past Logs — `per-log-fields` row should surface captured fields (severity, dose). What columns when `completable` only?
6. History Strip cell legend — hit / miss / paused / non-day color mapping; need to reconcile w/ existing bullet colors in ItemHistory if both surfaces coexist.

**Next move:** `/pm-brainstorm-explore` to walk the open Qs → produce a mock candidate (HTML via `/pm-render-companion` per `feedback_render_html_mocks_before_ui_impl.md`) → if shape is real, decide on ADR vs straight to S8.1-as-second-track vs S8.2 backlog.

---

## Parked

_(none)_

---

## Drafts

### v1 mock review (2026-05-23)

Mock: `docs/design/handoff-drafts/20260523_1832_logging-history-tile_past-logs-and-view-all.html`.

**Locked:**
- **Tile row content** — time + abs date + source chip only. NO per-log-fields on tile (those live in detail modal). Matches `PastLogsTile` w/o `withFields` (`itemdetail-modules.jsx:384`, used by Amox flavor `itemdetail-flavors.jsx:219`).
- **View-all list = flat.** No day-group separators. Just scrollable rows, same rhythm as tile.
- **Load-older pagination cap = 50/page.** (v1 mock used ~200; reduced.)

**Locked (pending v2 render to confirm):**
- **Debug-toggle name:** `Show internals` → `Developer view`.
- **Log detail modal:** field order = Item → Action → Time → Source → Fields. Compact rows. Per-log-fields render as expanded inline rows below base 4. Modal scrolls internally past ~70% phone height. Empty state (no fields) shows "No fields captured" note.
- **Modal CTAs:** Ghost Edit (amber border) + Ghost Delete (danger border) — keep v1 treatment. CTA-style comparison aid: `docs/design/handoff-drafts/20260523_1840_logging-history-tile_cta-style-compare.html`.

**All 6 review decisions settled.** v2 render pending.

---

## Working artifact

_(none)_

---

## Held

_(none)_
