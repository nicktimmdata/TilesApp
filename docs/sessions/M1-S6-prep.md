# M1-S6 (Labels) — sprint prep

Sprint scope: implement labels (Tags + Priority + Status) per the resolved
decisions below. Three more decisions remain open and should be confirmed
at the start of the implementation chat via `/decision`.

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

Companion: `docs/NORTHSTAR.md` for principles (esp. NS-1 reusable, NS-2
earn complexity, NS-3 user mental model).

## Deferred (not in S6)

- **User-created custom enum properties.** Future "add a custom property"
  UX. Backend may dispatch to labels (enum) or item-properties (scalar)
  depending on value type. Out of scope until need surfaces.
- **Scalar item properties** (numbers, dates, free text per item). Punted
  until the broader "default properties of an item" discussion.
- **Label hierarchy / nesting.** Schema is flat; lists already cover
  containment. Add only if dogfooding demands it.

## Open decisions (resolve via /decision before implementing)

### 2. Where do Tags / Priority / Status surface in the app?

Working proposal:
- **Global Settings** — three rows replacing the existing "Tags & labels"
  stub. Each routes to a `ManageLabels` screen scoped by `label_type_id`.
- **ItemDetail** — three sections (TAGS, PRIORITY, STATUS) above the
  existing LISTS section. Shows all assigned labels regardless of
  `display_context` (this is the management surface).
- **Dashboard ItemRow** — small chip strip on each row, filtered to label
  types whose `display_context` includes `'card'`.
- **CreateItem** — stays label-free.
- **Filter bar / Dashboard ⋯ menu** — deferred to M2 (views territory).

Touches NS-3 (user mental model wins).

### 3. `allows_multiple=false` semantics

Working proposal: **replace, don't error.** Setting Priority=Critical when
Priority=High is already assigned should remove High and add Critical
atomically (radio-button UX). Lift validation into a pure function
(`src/lib/labelAssignment.ts`) for Jest testing — mirrors how
`cycleCheck.ts` was lifted out of `membershipsDao`.

Touches NS-5 (constraints in code).

### 4. ItemDetail as assignment surface vs. building EditItem

Working proposal: **ItemDetail is the home; no EditItem screen in S6.**
ItemDetail already has the LISTS section pattern. Rename / archive /
behavior-edit remain a separate later session.

Touches NS-2 (earn complexity — don't build EditItem until pressure forces
it).

## Files expected to change in S6

```
migrations/sqlite/migration_003_seed_label_types.sql   — new
src/db/labelsDao.ts                                    — new
src/lib/labelAssignment.ts (+ test)                    — new (pure logic)
src/components/LabelChip.tsx                           — new (analog of BehaviorChip)
src/screens/ManageLabels.tsx                           — new (parameterized by label_type_id)
src/screens/ItemDetail.tsx                             — add Tags/Priority/Status sections + picker
src/components/ItemRow.tsx                             — chip strip
src/screens/GlobalSettings.tsx                         — replace stub row with 3 separate rows
App.tsx                                                — register ManageLabels route
```

The label tables already exist in `migration_001_init.sql`. Only the seed
migration is new.

## Re-read at start of implementation chat

- Standard: `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md`
- Decisions 0001 and 0002
- This file
- `src/db/membershipsDao.ts` — closest existing DAO pattern (cycle check
  lifted to a pure function with injected dependencies)
- `src/components/BehaviorChip.tsx` — chip component to mirror
- `src/screens/ItemDetail.tsx` — current bare placeholder; sections slot in
