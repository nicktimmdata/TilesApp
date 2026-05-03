# TilesApp Navigation — Direction C

_Settled 2026-05-03_

This document captures the navigation design decisions for TilesApp.

The exploration that produced these decisions iterated through three
directions — A: header dropdown, B: chip strip, C: drawer — across multiple
chat sessions, with several rounds of back-and-forth on the module
context-menu (⋯) shape. Only the final landing is recorded here. The full
back-and-forth lives in git history; the canonical artifacts are
`project/nav.jsx`, `project/menu-shared.jsx`, `project/menu-surfaces.jsx`,
and the Navigation section of `project/TilesApp Theming.html`.

---

## Why navigation needed a fresh design

Standard React Native nav suggests a bottom tab bar
(Items / Lists / Labels / Settings). That fights the
**items-are-universal** principle from `CONTEXT.md` §3 — Lists aren't a
separate thing, they're items with `list` behavior. Same for habits,
checklists, etc. A "Lists" tab would just be a filtered view of `items`.

The natural fit is hiding in the schema already: the `views` table
(`CONTEXT.md` §4) was designed for saved filter+display configs. The
dashboard *is* a view ("All items"). "Habits" is a view
(`behaviors contains 'recurring_habit'`). Navigation between top-level
sections = switching between pinned views.

On top of views: **modules**. Long-term, the app will have features that
*feel* like their own section — Meal Planning, Chores, Family To-Do,
Calendar — each with its own home, its own context-aware actions, but
the same data primitives and the same visual language. A module is
a grouping of views + a module-specific settings surface; nothing more.

---

## Settled direction: C (drawer, module-led)

Three directions were prototyped side-by-side:

- **A · Header dropdown** — view name in header is the affordance; tap to
  switch. Most familiar Android pattern, least scalable for modules.
- **B · Chip strip** — pinned views as horizontal chips, one-tap
  switching. Most direct for view-switching, clutters the header.
- **C · Drawer** — left-edge drawer, **module-led** (modules at the top
  level, views nested under each). Best fit for the modules growth story;
  scales to dozens of views without occupying any persistent chrome.

C wins because it cleanly separates the two navigation acts:
**switching modules** (rare, drawer) from **switching views within a
module** (more common, drawer expanded section). The header stays quiet.

---

## Layout

### Header

```
☰  |  view title  ⌫MODULE  |  ⌕  ⋯
```

- **`☰`** — opens drawer (left).
- **View title** — name of the active view; small `MODULE` badge appended
  when the view belongs to a non-core module.
- **`⌕`** — search (slot reserved; search itself ships later).
- **`⋯`** — context menu, popover from top-right. Per-view actions.

### Drawer

```
┌─────────────────────────┐
│ TilesApp           [⚙]  │  ← brand row + global settings
│ local · v0.1            │
├─────────────────────────┤
│ MODULES                 │
│ ◇ TilesApp          ⌄   │  ← module row (expandable)
│   ☰ All items           │  ← view row (nested under module)
│   ◐ Today               │
│   ↻ Habits              │
│ ◇ Meal planning     ›   │  ← collapsed module
│ ◇ Chores            ›   │
├─────────────────────────┤
│ ＋ Browse modules    ›  │
└─────────────────────────┘
```

- The module containing the active view is expanded by default; others
  collapsed. Multiple modules can be expanded at once (no mutual
  exclusion) — accordion-light, not single-pane.
- **`⚙`** in the brand row → opens **Global Settings** as a fullscreen
  page (drawer closes first).
- "Browse modules" footer is a stub for the eventual marketplace /
  module-discovery surface.

### Context menu (⋯)

Top-right popover, opened from the header `⋯`. Shape:

```
┌─────────────────────────────────┐
│ OPTIONS FOR                      │
│ Meal planning              [⚙]  │  ← settings ⚙ only on module views
├─────────────────────────────────┤
│ VIEW                             │
│ ▦  Week view              On     │
│ ◎  Filter people          All    │
│ MEAL PLANNING                    │
│ ↑  Upload recipe                 │
│ ◐  Plan next week                │
│ ☰  Shopping list                 │
└─────────────────────────────────┘
```

- The body is **per-view**: each view registers its own sections
  (`CONTEXT_MENUS[viewId]` in `menu-surfaces.jsx`).
- A small **`⚙`** sits in the popover header, but **only on module
  views** (when the menu config has a `settingsTarget`). It drills into
  that module's slice of Global Settings.

### Module settings (⋯ → ⚙)

Tapping `⚙` inside a module's `⋯` menu closes the popover and pushes a
**fullscreen module-settings page** on top of the phone:

```
┌─────────────────────────────────┐
│ ‹  GLOBAL SETTINGS › MEAL …     │  ← top app bar with breadcrumb
├─────────────────────────────────┤
│ PLAN                             │
│ ▦  Week starts on    Monday   ›  │
│ ◐  Planning horizon  2 weeks  ›  │
│ ◎  Default diners    Everyone ›  │
│ RECIPES                          │
│ #   Units            Metric   ›  │
│ ⌽   Dietary filters  None     ›  │
│ ↗   Recipe sources   3 sites  ›  │
│ ...                              │
└─────────────────────────────────┘
```

The breadcrumb makes it explicit that the same settings also live under
**Global Settings → Meal Planning**. Two paths to the same data: the
module's own ⋯ menu (when you're already in the module) and Global
Settings (when you're not).

### Global Settings (drawer ⚙)

Same fullscreen pattern — top app bar with `‹` back and "Global
settings" title; grouped sections:

```
APP        Appearance, Notifications, Modules
DATA       NFC tags, Tags & labels, Import / export
ABOUT      Help, About TilesApp
```

Each group row routes to its own page. Stub rows ("Coming in a later
session") are fine; the structure is what's load-bearing.

### FAB

Bottom-right pill, **context-aware label**:

| View / module | FAB label |
|---|---|
| `today`, `all`, `habits` | `+ New item` |
| list view (e.g. `meds`) | `+ Add to list` |
| `meals` module | `↑ Upload recipe` |

The mapping is hardcoded per-view (`menu-shared.jsx → ContextFab`); not
data-driven. Keep it that way until a real third-party use case demands
extensibility.

---

## Three menu primitives

All three live in `project/menu-surfaces.jsx` and are shared across all
directions, so swapping the host (popover, drawer, bottom sheet) doesn't
change the menu body:

- **`<ViewPicker>`** — the saved-views list (pinned + more).
- **`<GlobalMenu>`** — the gear (⚙) — App / Data / About sections.
- **`<ContextMenu>`** — the overflow (⋯) — adapts to current view via
  `CONTEXT_MENUS[viewId]`.

Plus the surface chrome:

- **`<Drawer>`** — left-edge full-height panel.
- **`<Popover>`** — anchored top-left or top-right, ≤480px height.
- **`<BottomSheet>`** — bottom-anchored sheet with grab handle. Reserved
  for future picker / selection flows where a popover feels too small.
- **`<ContextSettingsPane>`** — the fullscreen module-settings overlay
  reached from `⋯ → ⚙`.

---

## Data shapes

### `VIEW_LIST`

```js
{ id, name, hint, hue, pinned, glyph, isModule? }
```

`isModule` flags views that are themselves a module's home (e.g. the
Meal Planning module page). Module views show a `MODULE` badge and use
the module's hue.

### `MODULES`

```js
{ id, name, hue, glyph, views: ViewId[], isModule? }
```

Top-level groupings for the drawer. Each module owns a list of view
IDs. The implicit `core` module holds all top-level views (Today, All,
Habits, Medications, Overdue) so the drawer always has at least one
module.

### `CONTEXT_MENUS`

```js
{
  [viewId]: {
    title,
    settingsTarget?, // present → ⋯ menu shows ⚙ drilling to module settings
    sections: [{ label, items: [{ id, name, hint?, glyph? }] }],
  }
}
```

Per-view ⋯ menu config. Add a new view → add a new entry. Module views
get `settingsTarget`; non-module views don't.

### `GLOBAL_GROUPS`

```js
[ { label, items: [{ id, name, hint?, glyph? }] }, ... ]
```

Sections of the Global Settings page (App / Data / About). Append a row
to add a new global setting.

### `MODULE_SETTINGS`

```js
{
  [moduleName]: [ { label, items: [{ id, name, hint?, glyph? }] }, ... ],
  _default: [ ... ],
}
```

The fullscreen content rendered by `<ContextSettingsPane>`. Keyed by
the module's title so the same code drives every module's settings
page.

---

## Mock vs. real

The prototype includes stub modules — Meal Planning, Chores — to
demonstrate that the pattern scales beyond the current scope. **Don't
build any of those modules yet.** Phase 1 has exactly one module
(`TilesApp` core) with one view (`All items`). The drawer + ⋯ + Global
Settings structure is built so that adding the second real module is
"append a row to `MODULES` and `CONTEXT_MENUS`" — not a refactor.

---

## What's deferred

- **Search (`⌕`)** — header slot exists; the search experience itself
  isn't designed yet. Likely a fullscreen overlay with type-ahead
  results across items, lists, and labels.
- **`Save as new view`** in the ⋯ menu — needs the `views` table to be
  wired (CONTEXT.md §4 schema is ready; UI is M2).
- **Drawer slide animation** — RN `Modal` defaults to fade. Slide-from-
  left needs `Animated` or a third-party drawer; defer until the fade
  feels actively wrong.
- **BottomSheet** primitive — designed but no current use; first caller
  is most likely the eventual replacement for the dashboard FAB's
  `Alert.alert` picker.

---

## Source files

Final design artifacts in this bundle:

- `project/TilesApp Theming.html` — main canvas. Navigation section is
  pinned at the top.
- `project/nav.jsx` — `<DirC>`, `<DirCOpen>`, `<ForcedC>`, `<ModuleNav>`.
- `project/menu-shared.jsx` — shared bits: `<MenuBody>`, `<HeaderIcon>`,
  `<ContextFab>`, `<ModuleHomeBody>`.
- `project/menu-surfaces.jsx` — `VIEW_LIST`, `MODULES`,
  `CONTEXT_MENUS`, `GLOBAL_GROUPS`, `MODULE_SETTINGS` data, plus the
  three menu primitives and surface chrome.
- `project/TilesApp Menus (archive).html` — A/B/C exploration; kept for
  reference, not canonical.
- `project/nav-directions (archive).jsx` — A/B/C component code; same.

Working app implementation lives under `src/components/nav/` and follows
this design's structure but rebuilds the components in React Native
primitives. Don't copy the prototype JSX verbatim — match the visual
output, rebuild as RN.
