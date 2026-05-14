# Design Handoff Draft — Settings Drawer + Global Settings Nest

**Status:** Draft for commissioning Claude Design pass.
**Source convo:** `docs/sessions/conversation-claude-design-executions/running.md`
**Coverage:** ~10/31 user stories explicitly touch a settings surface (label management, NFC management, export, modules, display mode). Many more reach drawer for navigation.
**Stability:** Direction C nav (drawer + module-led) LOCKED 2026-05-03; labels + NFC surfaces shipped M1-S5/S6. Lowest churn risk of the three bundles.

---

## What we're commissioning

A design for the **drawer + Global Settings tree** — the navigation surface and the settings hub it opens. End-state: user can reach every "manage X" surface from one consistent place, with a clear tree structure that scales as modules and integrations land in M2.

## User mental model

Drawer = navigation home. Global Settings = the "Settings" entry inside the drawer that opens a tree of management surfaces. The drawer itself is for *nav*; settings tree is for *config*.

**Drawer contents (Direction C — locked):**
- App brand / user identity (placeholder for M2 multi-profile).
- Module list (M1: just Dashboard; M2+: Meal Plan, Shopping, etc.).
- Saved views (M1-S10 — placeholder slot for now).
- Global Settings (entry into settings tree).
- About / Help (footer).

**Global Settings tree (M1 scope):**
- **Labels** → Tags / Priority / Status / (M2: custom axes).
- **NFC** → Manage NFC Tags.
- **Data** → Export Data (JSON).
- **Display** → Theme (light/dark/system) · Display Mode (M2 kiosk placeholder).
- **About** → version, ADR link (dev mode).

## Surface contents

### Drawer

Slides in from left edge. Opaque overlay over main content. Tap-outside or back to dismiss.

- **Header** — app name + light/dark toggle (or system default).
- **Module list** — currently `Dashboard` (selected). Each row = icon + label. M2: more modules added below.
- **Divider.**
- **Saved Views** — placeholder section, dimmed copy "Save your first view in Filters →" until S10 ships.
- **Divider.**
- **Global Settings** — single row, settings gear icon.
- **Footer** — About / Help / Send Feedback (optional M1; M2+ likely).

### Global Settings — top level

Entered from drawer. Vertical list of sections, each row navigates to its sub-surface:

- **Labels** (chip cluster preview: "Tags · Priority · Status")
- **NFC** ("X bound tags" stat sub-text)
- **Data** ("Last exported: never" sub-text)
- **Display** ("System theme · Default density" sub-text)
- **About**

### Sub-surfaces

#### Labels → Tags / Priority / Status

Each axis = own screen reached from Labels top.

- List of existing values w/ color swatch + count of items using that value.
- "Add" CTA → small subform: name, color picker, save.
- Tap existing → edit subform (rename, recolor, delete-with-confirm).
- Order: drag-to-reorder (for Priority, ordering matters; for Tags, optional sort).

#### NFC → Manage NFC Tags

- List of bound tags w/ UID + bound-item name + last-scanned timestamp.
- "Add" CTA → Register NFC Tag screen (already shipped M1-S5; design must match existing or propose update).
- Tap existing → Edit binding (change item) or Unbind.

#### Data → Export

- Single screen. "Export Data" CTA → triggers JSON snapshot generation → system share sheet.
- Last-exported timestamp (per dec-pending; may be implementation detail).
- Hint copy: "JSON file. Open in any text editor or migrate to a future cloud sync."

#### Display

- Theme: System · Light · Dark (radio).
- Density: Compact · Comfortable (M2 — placeholder).
- Display Mode: Phone · Family Kiosk (M2 — placeholder, greyed-out).

#### About

- App version, build, environment.
- Link to ADR corpus (dev mode only).
- Open-source attribution.

## Drawer ↔ Settings ↔ Sub-surface nav model

- Drawer slides in from edge anywhere in app.
- Drawer → Global Settings → push (back returns to drawer? or to underlying screen?). Design call.
- Sub-surface → back returns to Global Settings top.
- Hardware back is the universal return.

**Open Q (for agent to surface via design):** should Global Settings open as full-screen push (Direction C-style module surface, treated as a virtual module) OR as a modal stack overlaying current screen (preserves working context for "quick check" mid-task)? Agent should mock both candidates and let the user pick from a designed comparison rather than a written description.

## Locked architecture this design can rely on

- **Direction C nav** — drawer + module-led, locked v3 2026-05-03 per `docs/design/chats/chat2.md`. Drawer's role is settled.
- **Labels (dec-0001-0002, dec-0004):** Priority / Tags / Status are the three axes; "label" word never appears in UI per dec-0001.
- **NFC schema + flows** shipped M1-S5; UI exists, design pass may refine.
- **Tokens, dense rows, type, spacing** — see `docs/design/README.md` and `tokens.js`. Settings surfaces use same neutral palette.
- **Labels color palette** — coordinates w/ existing label color picker; don't conflict w/ behavior hues.

## Open Qs for design agent (small — fold into design pass)

1. **Where does theme toggle live?** Drawer header (1-tap) vs Display sub-surface (3-tap). Lean: drawer header for system/light/dark cycle + Display sub for fine-grained.
2. **Saved Views placeholder behavior** in drawer until S10 ships — visible-dim with explainer, or hidden until first view saved? Lean: visible-dim, signals what's coming.
3. **Module list visual** — full-bleed rows w/ icon, or compact icon-only grid? Direction C chats lean rows.
4. **Help / About copy and depth** — single screen w/ version + ADR link, or full FAQ? Lean: minimal for M1, expand M2.
5. **Color picker** in Add/Edit label form — chip swatch grid? Free-color HSL picker? Lean: 12-16 pre-set chips matching label palette; advanced HSL picker M2.
6. **Confirm-delete-label** UX when label is in use on items — show count, force re-confirm, or block? Lean: warn + show count + require explicit "Delete anyway."

## Out of scope for this bundle

- Module discovery / install (M2+).
- Multi-profile / family-member primitive (M2+).
- Backup-to-cloud / sync surfaces (Phase 2+).
- Notification permission flow (M1-S8.1).
- Reminder management (M1-S8.2 — own bundle).
- Filter / Saved View management (M1-S10 — own bundle).
- Module-specific settings (e.g., per-module preferences) — punt to M2.

## Deliverables expected

- HTML/CSS/JS prototype of:
  - Drawer at rest (closed), opening, fully-open states.
  - Global Settings top level w/ section preview text.
  - Each sub-surface: Tags list, Priority list, Status list, Manage NFC Tags, Export Data, Display, About.
  - Add-label / Edit-label subform (one example for Tags, design uses same for Priority/Status).
- Light + dark mode renders for at least the drawer + Global Settings top.
- Token references from `tokens.js`.

## Stories to read for context (for design agent)

- `docs/user-stories.md` — "Registering an NFC tag" (S5), "Labeling items" (S7), "Exporting data" (S29).
- `docs/design/chats/chat2.md` — Direction C nav rationale; **required reading** before drawer design.
