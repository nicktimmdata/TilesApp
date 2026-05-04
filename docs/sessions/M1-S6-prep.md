# M1-S6 (Labels) — sprint prep

Sprint scope: implement labels (Tags + Priority + Status) and the
EditItem screen they live on. All decisions resolved in Step 2 triage
on 2026-05-04 — implementation can begin.

## Preflight (before implementing)

- **Seed `behavior_types`.** Table is created by `migration_001_init.sql`
  but never seeded — six canonical rows (`list`, `recurring_habit`,
  `checklist`, `alertable`, `scheduled`, `countable`) are missing. Will
  silently break behavior merging the moment label assignment or display
  resolution touches `default_config` or `schema`. Action: create
  `migration_002_seed_behavior_types.sql` per `CONTEXT.md` §4 and
  register it in `src/db/migrate.ts`. Verify both migrations apply
  cleanly and `SELECT name FROM behavior_types` returns six rows.
  Surfaced 2026-05-04 while drafting `docs/data-model.md`.

## Resolved decisions

- [0001 — "Label" is a developer concept](../decisions/0001-labels-are-developer-concept.md)
- [0002 — Labels: default types and seed values](../decisions/0002-labels-default-types-and-seeds.md)
- [0004 — Where Tags / Priority / Status surface](../decisions/0004-label-surfaces.md) (with 0006 addendum)
- [0005 — Hide Done and archived from dashboard](../decisions/0005-hide-done-and-archived-from-dashboard.md)
- [0006 — Detail screens at-a-glance; editing on EditItem](../decisions/0006-detail-edit-architecture.md)

## Mid-sprint judgment calls

- **Status as small dashboard indicator** — after the Priority chip
  lands and the dashboard renders with real data, decide whether
  Status wants a small indicator alongside it. If yes, build now
  while the chip-strip code is fresh; if no, leave it. Per
  [decision 0004](../decisions/0004-label-surfaces.md).

Companion: `docs/NORTHSTAR.md` — especially NS-1 (reusable), NS-2
(earn complexity), NS-3 (user mental model), NS-7 (don't ship gaps
that drown out dogfood), NS-8 (speed and ease of data entry — added
2026-05-04).

## Deferred (not in S6)

- **User-created custom enum properties.** Future "add a custom property"
  UX. Backend may dispatch to labels (enum) or item-properties (scalar)
  depending on value type. Out of scope until need surfaces.
- **Scalar item properties** (numbers, dates, free text per item). Punted
  until the broader "default properties of an item" discussion.
- **Label hierarchy / nesting.** Schema is flat; lists already cover
  containment. Add only if dogfooding demands it.
- **Behaviors-edit on EditItem.** Decision 0006 includes EditItem in S6
  for name + labels + lists membership. Editing the item's *behaviors*
  (changing recurring_habit → checklist, etc.) is deferred — needs
  config-schema-validation work and behavior-removal cascade thinking.
- **Unarchive UI.** No surface to view archived items in S6, so no
  unarchive path either. Long-press → Archive is one-way for now.
- **Real "flip the tile" animation on long-press.** S6 ships a popup;
  proper back-side flip lands when dashboard moves to actual tiles.

## Light decisions / implementation notes

- 2026-05-04: `allows_multiple=false` replaces silently (radio-button UX) — NS-8; two-tap arming covers accidental row taps, so no confirm/error needed. Pure function in `src/lib/labelAssignment.ts`, Jest-testable.
- 2026-05-04: **Mid-sprint judgment — no Status indicator on the dashboard yet.** With the default seed (Open/Done) and decision 0005 hiding Done, every visible row has Status=Open — an indicator would be noise on every row. Revisit when intermediate statuses appear in dogfood (e.g. "In progress", "Blocked"). Per decision 0004's mid-sprint clause.

## Files expected to change in S6

```
migrations/sqlite/migration_002_seed_behavior_types.sql — new (preflight, see above)
migrations/sqlite/migration_003_seed_label_types.sql    — new
src/db/labelsDao.ts                                     — new
src/db/actionLogsDao.ts                                 — add countByItemId for long-press stats
src/lib/labelAssignment.ts (+ test)                     — new (pure logic)
src/components/LabelChip.tsx                            — new (analog of BehaviorChip)
src/components/QuickActionSheet.tsx                     — new (long-press popup: stats + Log/Archive/Edit)
src/screens/ManageLabels.tsx                            — new (parameterized by label_type_id)
src/screens/EditItem.tsx                                — new (Layer 2 edit surface — 0006)
src/screens/ItemDetail.tsx                              — read-only label chips + Edit affordance (0006)
src/screens/ListDetail.tsx                              — chips below title + "Edit properties" in context menu (0006)
src/screens/CreateItem.tsx                              — add Priority + Status + Tags pickers (NS-8)
src/screens/Dashboard.tsx                               — wire long-press to QuickActionSheet
src/components/ItemRow.tsx                              — Priority chip slot + behavior-keyed overlay text [ITEMS|LOG] (0006)
src/screens/GlobalSettings.tsx                          — replace stub row with 3 separate rows
src/db/itemsDao.ts                                      — dashboard query: hide Status=Done + archived (0005)
App.tsx                                                 — register ManageLabels + EditItem routes
```

The label tables already exist in `migration_001_init.sql`. Only the seed
migration is new.

## Re-read at start of implementation chat

- Standard: `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md` (note NS-7, NS-8 added 2026-05-04)
- This file
- Decisions: 0001, 0002, 0003 (interaction model — long-press evolves), 0004 (with addendum), 0005, 0006
- `src/db/membershipsDao.ts` — closest existing DAO pattern (cycle check
  lifted to a pure function with injected dependencies)
- `src/components/BehaviorChip.tsx` — chip component to mirror for LabelChip
- `src/screens/ItemDetail.tsx` — bare placeholder; becomes Layer-1 read-only with Edit affordance
- `src/screens/ListDetail.tsx` — full screen; adds chips + "Edit properties" in existing context menu
- `src/components/ItemRow.tsx` — long-press currently shows Alert placeholder; replace with QuickActionSheet
- `src/screens/Dashboard.tsx` and `App.tsx` — routing; `edit-item` route is new
