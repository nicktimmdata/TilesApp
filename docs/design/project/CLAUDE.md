# TilesApp — handoff for the design agent

A mobile design project mocking the TilesApp UI in HTML/React. Read this
before touching anything else.

---

## 1. What this project is

Static HTML prototypes of an Android app called TilesApp. Each top-level
`.html` file is a self-contained canvas showing one screen (or family of
screens) at multiple states, framed in an Android device bezel. JSX
modules under the project root are the components those canvases compose.

**Items are universal** — the core domain model is "items have a
`behaviors[]` array," not "items have a type." Six canonical behaviors
drive the whole color and iconography system:

| behavior          | hue swatch | role                          |
|-------------------|------------|-------------------------------|
| `recurring_habit` | teal       | primary brand, habits         |
| `list`            | indigo     | containers                    |
| `alertable`       | amber      | reminders, overdue, warnings  |
| `scheduled`       | plum       | calendar / events             |
| `countable`       | olive      | progress, counters            |
| `checklist`       | slate      | neutral tasks                 |

Don't invent new hues. Don't reuse these hues for non-behavior meanings
(no "indigo = primary CTA" — indigo means *list* here).

---

## 2. Canonical files

> **Lock provenance:** design-rework locks captured 2026-05-18 in
> `docs/sessions/conversation-design-rework-plan/running.md`
> (commits `79a8c7e`, `a92cb46`, `248323a`, `369fcbc`, `575b49a`,
> `e66a5af`, `14135f0`). When in doubt about which artboard/file is
> canonical, grep that convo + its commit chain.

**Entry-point HTML** (each is its own deliverable — open these to see the
work, edit these when iterating):

- `TilesApp Theming.html` — design system canvas. **Start here if you
  need to understand the visual language.**
- `Today (Module Rail).html` — main dashboard direction.
- `Calendar.html`, `Views.html`, `Notes Landing.html` — module screens.
- `Create Item.html` — item-creation picker + flow.
- `Item Detail.html` — single-item screen with tile composition.
- `Build-a-Tracker.html` — log-template builder (v2, quiet).
- `Settings Drawer.html`, `Pin and Checklist.html` — supporting flows.
- `M1 Reconciliation.html` — meta-doc; reconciliation of milestone 1
  decisions across the canvases. Treat as a reference index, not a
  design canvas.

**Shared foundations** (don't fork; edit in place):

- `tokens.js` — colors, type scale, spacing, radii, shadows, behavior
  hue map. Single source of truth. **If you need a value, it's in here.
  If it's not in here, add it here, don't inline it.**
- `mock-data.js`, `notes-data.js` — fixture items shared across canvases.
- `tiles-components.jsx` — the tile primitives (`Tile`, `TileRow`,
  status chips, etc.). Used by almost every screen.
- `menu-shared.jsx`, `menu-surfaces.jsx` — context menus + drawer
  surfaces.
- `android-frame.jsx` — device bezel.
- `design-canvas.jsx` — multi-artboard canvas wrapper (`DCSection`,
  `DCArtboard`, `DCPostIt`).
- `tweaks-panel.jsx` — Tweaks panel scaffolding (light/dark toggle,
  preset switching). Wire new tweakable canvases through this.

**Per-screen JSX** (named to match the HTML that loads them):

- `views-screens.jsx`, `calendar-screens.jsx`, `notes-screens.jsx`,
  `create-screens.jsx`, `settings-screens.jsx`, `itemdetail-modules.jsx`
  / `itemdetail-flavors.jsx`, `landing-modulerail.jsx`,
  `pin-checklist.jsx`, `foundations.jsx`, `screens-v2.jsx`.
- `nav.jsx` — **locked Direction C** (drawer + module-led).
- `drawer-variants.jsx` — **adopted refinements layered over nav.jsx**:
  identity slot in header + settings gear in footer. Saved Views section
  deferred to S10.
- `picker-v2.jsx` — **locked add-item picker** (name-first grid,
  per dec-0009).
- `builder-core.jsx` + `builder-entry.jsx` + `builder-simple.jsx`
  (canonical v2 Quieter shell) + Flow B in `builder-flows.jsx`
  (one-step bottom-sheet add-field). V3 WYSIWYG + Flow A rejected,
  dead code stripped.
- `directions.jsx` — **D2 Dense Rows canonical**; D1 Quiet Grid + D3
  Mixed Board stripped 2026-05-18.

---

## 3. Ignore these (noise / archived / generated)

- `.design-canvas.state.json` — canvas pan/zoom state. Don't touch.

(Prior archive HTMLs and `nav-directions (archive).jsx` were removed
2026-05-18. See §2 lock provenance.)

When asked to "add a screen" or "iterate on X," always work in the
canonical files above.

---

## 4. uploads/ — read-only spec context

`uploads/` contains product specs from upstream (PRDs, user stories,
ADRs). They reference an external repo (`CONTEXT.md`, `data-model.md`,
`src/theme/tokens.ts`, etc.) that is **not** in this project. Treat
uploads/ as:

- **Source of truth for product behavior** — when a spec contradicts a
  canvas, the spec wins.
- **NOT a source of truth for visual language** — the visuals live in
  `tokens.js` + `TilesApp Theming.html`. If a spec says "use the
  routine hue," that means teal per the table in §1, regardless of
  whatever color the spec's markdown rendered.

Don't add files to uploads/. Don't edit files in uploads/.

---

## 5. Conventions

- **Inter Tight** for UI text, **JetBrains Mono** for counters, timers,
  timestamps, and any "data-like" string. Both loaded from Google Fonts
  in each HTML head.
- **8pt grid.** Spacing scale lives in `tokens.js` as `S`.
- **Dense rows** are the house style — tight vertical rhythm, single-line
  rows where possible, mono type-hints on the right side.
- **Light + dark must both work.** Every canvas with a Tweaks panel
  ships a `mode: 'light' | 'dark'` knob. Read colors via
  `TOKENS[mode]`, never hardcode hex.
- **No emoji** as iconography. Use the geometric glyphs already in use
  (`◐ ◉ ⊘ ⇕ ✎` etc.) or ask for an icon set.
- **No gradient backgrounds, no rounded-corner-with-left-border-accent
  cards, no SVG illustrations.** The aesthetic is flat, quiet, dense.
- When adding tweakable canvases, use the `tweaks-panel.jsx` helpers
  (`TweaksPanel`, `useTweaks`, `TweakRadio`, etc.) and wrap defaults in
  the `/*EDITMODE-BEGIN*/.../*EDITMODE-END*/` markers so they persist.
- **"Module-rail" = widget-tile feed, NOT a side nav rail.** When you
  see `landing-modulerail.jsx` / `Today (Module Rail).html` / "module-
  rail" in any design doc, the term refers to the vertical column of
  widget tiles on the landing surface — module previews stacked in a
  scroll. Direction C navigation uses a drawer (per `nav.jsx` lock),
  not a rail.

---

## 6. When in doubt

1. Open `TilesApp Theming.html` first.
2. Grep `tokens.js` for the value you need.
3. Find the closest existing screen and match its rhythm.
4. Ask before introducing a new pattern, hue, or layout idiom.
