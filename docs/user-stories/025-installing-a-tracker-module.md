---
id: US-025
title: Installing a tracker module
date: 2026-05-14
status: shaped
related_to:
  - US-010
  - US-026
---

# Installing a tracker module

A user wants single-purpose-tracker UX inside TilesApp without it being a separate app. Same shape across domains: migraines, bird sightings, periods, moods, sleep. Each module is a bundle that pre-wires a tracker item with the right per-log metadata fields, a saved view tuned to the domain, and a custom render. The user picks a module and the surfaces appear ready-made.

## Child stories

- **Pick a module from a catalog.** Migraine, Bird, Period, Mood, Sleep, etc.
- **Module spawns its tracker item.** Behaviors + tags + per-log fields auto-configured.
- **Log captures domain metadata.** Severity / species / cycle phase / mood scale / sleep hours at log time, not just count.
- **Module view is custom.** Timeline, correlation heatmap, or domain-shaped chart instead of a generic count graph.
- **User-creatable modules.** Power users define their own (per-log fields + view) and share them. *(M2+.)*

## Paths

### Path: Install a module
**Path Goal:** Add a Migraine tracker without configuring fields by hand.

Drawer → Modules → catalog → tap "Migraine" → preview (fields: severity 1-10, suspected triggers, rescue med; view: timeline + heatmap) → Install → tracker item appears on dashboard.

---

### Path: Log with module-specific fields
**Path Goal:** Capture severity and triggers when logging.

Dashboard → arm Migraine → tap right half → log form expands inline (severity slider, trigger tags, optional note) → Save → log written with metadata.

---

### Path: Open the module view
**Path Goal:** See the domain-tuned view instead of a generic count.

Tap module item → custom render: timeline of episodes color-coded by severity, trigger frequency strip, rescue-med overlay.

---

### Path: Apply the same shape to a different domain
**Path Goal:** Install Bird and get the same module-mechanic with different fields.

Modules → "Bird sightings" → fields: species, location, count → view: life-list + species frequency. Same flow, different content.

---

### Path: Create your own module
**Path Goal:** Define a new module shape for a personal domain.

Modules → "Create" → name → add fields (text / number / scale / tag) → pick view template → Save → custom module available alongside built-ins. *(M2+.)*

---

**Gaps surfaced:**
1. Per-log metadata primitive — `action_logs` has a `note` column but no structured per-domain fields. New schema or JSON field.
2. Module catalog + install flow — no concept today.
3. Custom render surface — domain-shaped views layered over generic item detail.
4. Module = behavior or convention? — behavior bundle, tag-with-config, or a separate `modules` table that wires items.
5. User-defined modules + sharing — open-ended; M2+.
6. Overlap with "Migraine tracking and reporting" story — that story surfaced gaps; this story names the abstraction over those gaps.
