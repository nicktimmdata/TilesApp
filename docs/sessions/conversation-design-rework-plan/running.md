# Conversation: design-rework-plan

Started: 2026-05-18
Last resumed: 2026-05-18

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Children: design-workflow (started 2026-05-18) · design-foundation-impl (started 2026-05-18)

Plan full design rework before next feature sprint. User concern: incrementally applying design = two mental models live simultaneously (old code + new design) → drift, rework, inconsistency. Landing page especially sets nav contracts everything else inherits — needs holistic treatment.

**Working hypothesis (to validate this thread):**
1. Close M1-S6.11 foundation sprint as planned (scope already defined).
2. Dedicate next sprint (M1-S6.12 candidate) as **design-freeze sprint** — no code. Output = locked handoff bundle in `docs/design/project/` + ADR(s) on nav/landing contracts.
3. Subsequent sprints implement against frozen spec.

**Open questions to work through here:**
- Scope of "full design rework" — landing only, or full surface inventory (Dashboard, ListDetail, Calendar, Settings, Build-a-Tracker, etc.)? Many new `.html` / `.jsx` files in `docs/design/project/` untracked — need inventory pass to see what's already shaped vs still TBD.
- ADR boundary — one big nav/landing ADR, or split (nav, landing, theming, picker each their own)?
- Relationship to existing locked design decisions ([dec-0003](docs/decisions/0003-interaction-model.md) interaction model, [dec-0009](docs/decisions/0009-new-picker-bottom-sheet.md) picker). Are those still binding or revisited?
- Implementation order after freeze — landing first (sets nav), or rip out worst-friction surface first?
- Risk: design freeze ≠ design done. What's "frozen enough" to start implementing without rework-the-rework?

**Pre-existing context:**
- `docs/design/project/` has ~30 untracked `.html` + `.jsx` files (Build-a-Tracker, Calendar, Create Item, Item Detail, Notes Landing, Settings Drawer, Theming standalone, Today Module Rail, Views, drawer-explorations, picker-v2, etc.) — design work already in motion, not yet reconciled.
- CLAUDE.md Design section already locks: dense rows layout, Direction C navigation (drawer + module-led), tokens via `src/theme/tokens.ts`.

---

## Parked

_(none)_

---

## Drafts

### Design file audit — `docs/design/project/` (2026-05-18)

42 files + `uploads/` subdir (10 ref specs, ~404KB).

**Grouped by surface:**

- **Landing/Dashboard** — `Today (Module Rail).html`, `landing-modulerail.jsx`, `directions.jsx` (3 dashboard variants — Quiet Grid / Dense Rows / D3)
- **Item Detail** — `Item Detail.html`, `itemdetail-modules.jsx`, `itemdetail-flavors.jsx`, `screens-v2.jsx` (locked v2 per README)
- **Create / Picker** — `Create Item.html`, `create-screens.jsx`, `picker-v2.jsx` (competing variant)
- **Build-a-Tracker** — `Build-a-Tracker.html` (v2), `builder-core.jsx`, `builder-entry.jsx`, `builder-flows.jsx`, `builder-simple.jsx`, `builder-screens.jsx` + v1 archive
- **Calendar** — `Calendar.html`, `calendar-screens.jsx`
- **Notes** — `Notes Landing.html`, `notes-screens.jsx`, `notes-data.js`
- **Nav/Drawer** — `nav.jsx` (locked Direction C), `drawer-explorations.jsx` (4 variants), `drawer-variants.jsx` (refinement option), `menu-shared.jsx`, `menu-surfaces.jsx` + nav-directions/Menus archives
- **Settings + Pin/Checklist** — `Settings Drawer.html`, `settings-core.jsx`, `settings-screens.jsx`, `Pin and Checklist.html`, `pin-checklist.jsx`
- **Views** — `Views.html`, `views-screens.jsx`
- **Theming/System** — `TilesApp Theming.html` (v3 canonical), `foundations.jsx`, `tokens.js` (canonical token spec) + v1/v2/standalone archives
- **Infra/Utility** — `tiles-components.jsx`, `android-frame.jsx`, `design-canvas.jsx`, `tweaks-panel.jsx`, `mock-data.js`, `.design-canvas.state.json`
- **Meta** — `M1 Reconciliation.html`, `CLAUDE.md`

**Overlap / competing options flagged ⚠:**

| Surface | Competing files | Decision needed |
|---|---|---|
| Drawer | `nav.jsx` (locked) vs `drawer-variants.jsx` (refinement w/ Saved Views + user slot) vs `landing-modulerail.jsx#MyDashboardsDrawer` (multi-dashboard switcher, surfaced post-lock) | ✅ **RESOLVED 2026-05-18: adopt #1 + #3, defer #2.** Identity slot (header avatar "Jamie / local · v0.1") + settings gear → footer row adopted. Rationale: lock accurate spacing now so header chrome doesn't reflow when M2 multi-user lands. Saved Views section (#2) deferred to S10 — seeding placeholder routes pre-feature = nav-to-nowhere. **Amendment 2026-05-18 (S6.12 prep §3):** Inventory pass for S6.12 Foundation Bundle surfaced a 3rd drawer body (`MyDashboardsDrawer` — multi-dashboard switcher) NOT on this lock-table when the row was written. Re-locked as **Option C (hybrid)**: port DrawerRefined chrome + add "My dashboards" section seeded with "Home" only. Multi-dashboard create/save/switch deferred to S10 alongside Saved Views (#2). Identity-slot M1 content sources locked (default glyph + "You" + "Local" + "v0.1" hardcoded). Drawer ↔ BottomSheet co-mount: picker auto-dismisses on drawer-open. Full spec: `docs/sessions/M1-S6.12-prep.md` Resolution status §§2–5. |
| Drawer layouts | `drawer-explorations.jsx` (4 variants) | All abandoned per README — pick one or delete |
| Picker | `create-screens.jsx` (order-first) vs `picker-v2.jsx` (name-first grid) | ✅ **RESOLVED 2026-05-18: v2 ships in S6.11.** Pre-resolves dec-0009 open_specific "v1 vs v2 variant selection (was: locks post-dogfood-week-1)". ADR amendment needed via `/pm-decision-explore 0009`. |
| Builder | 5 builder files (`simple` vs `core/entry/flows/screens`) | ✅ **RESOLVED 2026-05-18.** Canonical stack = `builder-core.jsx` (primitives) + `builder-entry.jsx` (entry points) + `builder-simple.jsx` (v2 Quieter shell) + Flow B from `builder-flows.jsx` (one-step bottom-sheet add-field). Kill `builder-screens.jsx` (V1/V2/V3 exploration done). Kill Flow A from `builder-flows.jsx`. V3 WYSIWYG considered + rejected (risk vs reward). **Watch:** Flow B sheet needs scrollable behavior when pre-shipped fields + type chips overflow viewport — backlogged as polish, not blocking. |
| Dashboard | `directions.jsx` 3 variants | ✅ **RESOLVED 2026-05-18 (no decision needed).** D2 dense rows already locked: canonical `TilesApp Theming.html` renders only `D2Dashboard`; `M1 Reconciliation.html` references it as canonical 4×. D1 + D3 only referenced by `TilesApp Theming v1.html` (archive). Dead-code strip from `directions.jsx` bundles w/ theming archive cleanup pass. |
| Theming | v1/v2 archives + 2 standalone bundles | Safe to delete archives |

**Safe to delete (archives):** Build-a-Tracker v1, Theming v1/v2, Theming standalone (both), Menus archive, nav-directions archive, M1 Reconciliation (if reconciled elsewhere).

**README cross-check:** locked direction matches inventory (dense rows + Direction C). Canonical files in README all present.

**Implication for freeze sprint scope:** can't freeze until 6 overlap decisions resolved (drawer, picker, builder, dashboard, theming-cleanup, drawer-explorations-cleanup). Each is a small ADR or `/pm-decision-explore` ticket.

---

## Working artifact

### Implementation sequencing — Option C locked 2026-05-18 → operationalized 2026-05-18 via dec-0024 Amendment

User confirmed hybrid implementation approach. Operationalized 2026-05-18 NOT as new ADR (user veto: "we don't need an ADR, we're just gonna plan the sprints") but as **amendment to dec-0024** (slot shift) + sprint prep docs.

**Foundation sprint — LANDED slot M1-S6.12** (post-Xa, pre-Xb):
- Drawer Direction C w/ identity slot + footer gear (`nav.jsx` + `drawer-variants.jsx` → RN)
- Landing module-rail (`landing-modulerail.jsx` → RN)
- ~~BottomSheet primitive~~ — dropped per user 2026-05-18 ("picker fine as-is"). No primitive extraction; Xa picker BottomSheet stays ad-hoc inside `src/components/picker/`.

Rationale: nav + landing contracts gate every other surface. Xb/Xc capture forms ship against this shell first-touch (no double-touch).

**Capture sprints — slot-shifted by Foundation insert:**
- S6.13 = Xb Scheduling (was S6.12 per dec-0024 original — shifted by Amendment 2026-05-18)
- S6.14 = Xc Quantity/Intent (was S6.13 per dec-0024 original — shifted by Amendment 2026-05-18)
- S7 Goals slides 1 sprint right (Xc → S7 hard-prereq still holds)

**Incremental swap sprints** (M1-S6.15+ as capacity allows):
- Item Detail v2 (`screens-v2.jsx` → RN)
- Calendar (`calendar-screens.jsx`)
- Notes (`notes-screens.jsx` + `notes-data.js`)
- Settings (`settings-core.jsx` + `settings-screens.jsx`)
- Pin + Checklist (`pin-checklist.jsx`)
- Views (`views-screens.jsx`)
- Build-a-Tracker shell + Flow B (`builder-simple.jsx` + `builder-core.jsx` + `builder-entry.jsx` + Flow B in `builder-flows.jsx`)

**Files landed 2026-05-18 operationalizing this lock:**
- `docs/decisions/0024-capture-surfaces-sequencing.md` — Amendment 2026-05-18 (design-foundation insert) added; frontmatter (summary, key_locks #3/#4/#5/#8 updated + new #9, open_specifics + affected_files extended); body Amendment block + slot table
- `docs/sessions/M1-S6.12-prep.md` — NEW: Foundation sprint scope (Drawer + Landing)
- `docs/sessions/M1-S6.13-prep.md` — RENAME from former S6.12-prep, Xb scope retained
- `docs/sessions/M1-S6.14-prep.md` — RENAME from former S6.13-prep, Xc scope retained
- `docs/milestone-plan.md` — slot table refresh (S6.12 Foundation; Xb/Xc shifted; S6.15+ incremental swaps; S7 slides)
- `CLAUDE.md` Current Status block — refresh pending ANNOUNCE-first confirm

---

## Held

_(none)_
