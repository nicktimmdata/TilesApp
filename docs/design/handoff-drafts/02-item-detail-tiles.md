# Design Handoff Draft — Item Detail + Tile Composition

**Status:** Draft for commissioning Claude Design pass.
**Source convo:** `docs/sessions/conversation-claude-design-executions/running.md`
**Coverage:** 17/31 user stories. Touches almost every drill-in path. Item Detail = the second-most-trafficked screen after dashboard.
**Stability:** schema behind each tile LOCKED via dec-0014; tile composition concept locked-in-principle (user-confirmed 2026-05-14); tile catalog itself fresh.

---

## What we're commissioning

A design for the **Item Detail screen** built as a composition of **tiles** — modular, behavior-specific data panes the user adds or removes per item. End-state target: a single Item Detail screen that auto-composes from an item's behaviors + properties, and that user can customize by adding/removing tiles like Past Logs, Checklist, Count, Goal Progress.

## User mental model

The Item Detail screen has two zones:

1. **Identity zone (fixed)** — name, label chips (Priority / Tags / Status), list memberships, ⋯ menu. Always present. Edit/options live here.
2. **Tiles zone (composable)** — vertically stacked tiles. Each tile is a self-contained mini-view of one aspect of this item. User can add/remove tiles for this item. Default tile set is inferred from the item's behaviors; user can override.

**Example: Amoxicillin (Routine + Alertable + Date-bounded).**
Default tiles: Past Logs · Course Progress (X/20 doses) · Next Dose (countdown).
User adds: Notes tile to capture day-by-day observations.

**Example: Migraine Tracker (per-log-fields).**
Default tiles: Past Logs (w/ severity/trigger columns from log template) · Trend Chart (severity over time) · Field Summary.
User adds: nothing — already complete.

**Example: Ear Infections (List + tracker).**
Default tiles: Member List (past courses) · Lifetime Aggregate (5 courses YTD, 12 total).

## Surface contents

### Identity zone

- Item name (editable inline or via ⋯ → Edit).
- Label chips, grouped by axis (Priority badge, Tag chips, Status pill). Per dec-0004 surfaces.
- List membership chips ("In: Medications, Health"). Tap → nav to that list.
- ⋯ menu: Edit item · Add custom field (opens Build-a-Tracker bundle) · Add tile · Pause (M2) · Archive · Delete.
- Behavior chips (small, low-emphasis) showing what shapes this item — e.g., "Scheduled · Alertable · Date-bounded." Quick visual confirmation of how it'll behave.

### Tiles zone — v1 tile catalog

| Tile | Surfaces when | What it shows | Tap behavior |
|---|---|---|---|
| **Past Logs** | always available; default if `per-log-fields` or `completable` | Recent log entries w/ timestamp + captured fields (severity, dose, etc.); "X logs total" header | Tap entry → log detail w/ edit option (story 27 follow-up data) |
| **History Strip** | `scheduled` items | Last 30 days as cells: hit / miss / paused / non-day | Tap cell → cell detail; long-press → "add log here" (story 16 backfill) |
| **Count** | `countable` or `per-log-fields` w/ number field | Big-number current count; secondary "X this week / Y this month" | Tap → number history chart |
| **Goal Progress** | item has goal (S7) | "3 / 8 today" w/ ring or bar; goal period label | Tap → goal detail; ⋯ → edit goal (S7) |
| **Course Progress** | `date-bounded` | "Day 3 of 10" + dose count if also `countable` | Tap → course detail |
| **Checklist** | item has `pd-checklist` | Bullets w/ checkboxes; add/remove/reorder bullets inline | Tap bullet → toggle check; ⋯ → manage |
| **Next Up** | `scheduled` | Next occurrence date/time, soft-due hint | Tap → arm log; long-press → reschedule (M2) |
| **Member List** | `list` behavior | Members of this list, each as a mini-row w/ arm-to-log | Tap row arms; row left = item detail; row right = log (per dec-0003) |
| **Lifetime Aggregate** | parent of children (story 24) | Roll-up: count of children, sum of property X across children | Tap → drill into aggregation detail (M2) |
| **Field Summary** | `per-log-fields` w/ multi-field log template | Per-field summary stats: avg severity, most-common trigger, etc. | Tap field → that field's chart |
| **Notes** | `pd-notes` present (universal — `defaulted_active_kinds=[regular, occurrence]` per dec-0014 amend 2026-05-14); auto-renders for picker-created Notes + any item w/ note attached | Free-text note attached to item (per_item `pd-notes`) | Tap → edit |

(Catalog is starting point — design agent should validate, propose cuts / additions.)

### Add-tile flow

⋯ → "Add tile" → bottom-sheet w/ available tiles (greyed-out for tiles that require a behavior this item doesn't have, w/ inline "add behavior to enable" link). User picks tile → it slots in at end of tiles zone; can drag-reorder.

### Remove-tile flow

Long-press tile → "Remove tile" / "Reorder tiles" sheet. Removing a tile is non-destructive — underlying data persists; tile just hides on this surface.

### Behavior-suggested tiles

When user adds a behavior to an item (e.g., adds "Alertable" to a Routine via Edit → behaviors picker), app suggests "Add Next Up tile?" toast. Accept → tile added. Dismiss → no.

## Locked architecture this design can rely on

- **Schema:** all per-tile data comes from existing storage — `action_logs` (Past Logs, History Strip, Count), `item_properties` (Notes, Checklist, per_item fields), `behaviors[]` + `behavior_config` (Course Progress, Next Up). No new tables.
- **Tile config storage (open for agent to surface):** persistence approach is TBD. Two candidate shapes: (a) seed a `pd-ui-tiles` per_item property_def storing JSON array of tile-IDs, lazy-write only on user customization; (b) keep tile arrangement ephemeral / in-memory for v1, persist later. Convention (S6.5-prep Window B story 23, `pd-ui-*` family): "default in-memory React state; seed property_def only when persistence across sessions is genuinely needed." Agent should propose UX for tile reorder/remove and flag whether persistence feels load-bearing in v1 or M2.
- **Behavior catalog (dec-0017 lock #5):** `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. Each tile's "surfaces when" should reference exactly these names.
- **Interaction model (dec-0003):** two-tap arm-and-log applies inside Member List tile (arm member → tap right half → log).
- **Tokens + dense rows direction** — see `docs/design/README.md`. Tiles use 8pt grid radii (8px corners). Behavior hues from the 6-color palette can color-key tiles (teal=routine, indigo=list, amber=alertable, plum=scheduled, olive=countable, slate=checklist).
- **Direction C nav:** Item Detail is reached via Dashboard / List Detail / cross-link from another Item Detail. Back-nav = hardware back.

## Open Qs for design agent (small — fold into design pass)

1. **Default tile order** for a given behavior combo. Lean: most-action-relevant tile first (e.g., Next Up before Past Logs for Scheduled items).
2. **Tile size + density** on dense-rows aesthetic. Are tiles ~80px collapsed / expand on tap? Or fixed-height? Lean: variable height, content-driven.
3. **Tile-internal interactions** vs. tile-to-detail nav. E.g., does Checklist tile let you check bullets inline, or does tap → checklist detail?
4. **Empty state per tile** — Past Logs w/ no logs yet should say what?
5. **Color-coding rule.** Lean: tile gets a subtle hue stripe matching primary behavior hue; full-color background = visual noise risk.
6. **Behavior-suggested-tile prompt tone.** Bottom-sheet vs toast vs inline card on Item Detail.
7. **Order of identity-zone elements** (chips above name? labels right? list memberships at bottom?). Open to design judgment; current dashboard rows have label chips inline w/ name.

## Out of scope for this bundle

- Charting internals (per-field trend chart UI) — downstream bundle.
- Module-installed custom render (M2+; supersedes default tile composition for module items).
- Per-tile config sub-screens for complex tiles (e.g., "configure Goal Progress" surface — that's S7 work).
- Pause UI / Interruption Event tile (M2).
- Gantt view (M2).
- Live-syncing changes from EditItem back to Item Detail tiles — assume page reloads on save for v1.

## Deliverables expected

- HTML/CSS/JS prototype of Item Detail at:
  - **Simple item** (Routine only): identity zone + Past Logs tile + History Strip tile.
  - **Multi-behavior** (Amoxicillin — Routine + Alertable + Date-bounded): identity + Course Progress + Past Logs + Next Up + Notes.
  - **Tracker w/ log template** (Migraine — per-log-fields + countable): identity + Past Logs w/ severity column + Field Summary + Trend Chart.
  - **List parent** (Ear Infections): identity + Member List + Lifetime Aggregate.
- Add-tile bottom-sheet w/ available + greyed-out tiles.
- Reorder / remove interaction state.
- Token references from `tokens.js`.

## Stories to read for context (for design agent)

- `docs/user-stories.md` — "Drilling into an item" (S6), "Migraine tracking and reporting" (S10), "Backfilling past logs" (S16), "Tracking repeated courses with a lifetime aggregate" (S24), "Capturing details when I log" (S26), "Child stats tracking" (S28).
