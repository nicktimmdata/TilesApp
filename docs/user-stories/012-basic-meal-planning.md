---
id: US-012
title: Basic meal planning
date: 2026-05-14
status: shaped
related_to:
  - dec-0017
  - US-013
  - US-025
---

# Basic meal planning

A user wants to plan dinners for the week — pick a meal per day, see the plan at a glance, get a grocery list from the planned meals.

## Child stories

- **Save a meal to a library.** Reusable item the user can drop into a plan.
- **Assign a meal to a day.** "Chicken stir-fry on Wed."
- **Set a recurring meal.** "Taco Tuesday" — same meal every Tue, no replanning each week.
- **See the week's plan.** Mon–Sun grid, recurring slots auto-filled.
- **Generate a grocery list.** Aggregate ingredients including recurring slots.
- **Mark tonight's meal cooked.** Close the loop with a log.

## Paths

### Path: Save a meal to the library
**Path Goal:** Add a reusable meal with ingredients.

Dashboard → "+" FAB → type "Chicken stir-fry" → Tag: Meal → Save → Item Detail → add ingredients. *(Ingredient primitive: TBD — sub-items vs. notes vs. structured field.)*

---

### Path: Plan a meal for a specific day
**Path Goal:** Schedule a saved meal to Wednesday dinner.

Weekly plan view (TBD) → tap Wed dinner slot → pick "Chicken stir-fry" from Meal-tagged library → Save → slot shows meal name.

---

### Path: Set a recurring meal
**Path Goal:** Lock "Tacos" to every Tuesday dinner so it auto-fills the plan.

Weekly plan → tap Tue dinner slot → pick "Tacos" → toggle "Repeat weekly" → Save → every future Tue dinner pre-filled with Tacos; user can override per-week without breaking the rule.

---

### Path: See the week's plan
**Path Goal:** Glance at all 7 dinners.

Drawer → Meal Plan (TBD location) → grid: Mon–Sun, dinner column → filled slots show meal names; empty slots blank.

---

### Path: Generate a grocery list
**Path Goal:** Get one shopping list from this week's planned meals.

Weekly plan → "Generate grocery list" → new List item created with aggregated ingredients → open → check off as bought. *(Aggregation logic: TBD.)*

---

### Path: Mark tonight's meal cooked
**Path Goal:** Log that tonight's planned meal happened.

Dashboard → tonight's meal tile → arm → tap right half → tile pulses green → log written.

---

**Gaps surfaced:**
1. Ingredient primitive — sub-items, notes, or structured field? No pattern yet.
2. Day-slot scheduling — `scheduled` covers single date; recurring meal slots TBD.
3. Weekly grid view — no surface in M1.
4. Grocery-list aggregation across items — no current operation.
5. Recipe richness (steps, video, source URL) — out of scope for "basic."
6. Recurring slot vs. recurring item — the meal item itself isn't recurring; the *slot assignment* is. New concept; no current primitive maps cleanly.

## Suggested architecture (2026-05-11, type-behavior-from-stories review)

Composition over dec-0017 catalog — **no new behaviors, no new tables**.

- **Ingredient = item** (FK-to-items). Each ingredient is a real `items` row, reusable across meals + grocery + stockable (story 13).
  - Behaviors: `per-log-fields` + `countable`.
  - Per_event: `pd-quantity` (unsigned), `pd-purchase_kind` (purchase | usage).
  - Per_item: `pd-par_level` (optional).
  - Derivations: `lastPurchased`, `currentStock` (Σ purchase − Σ usage), `lastUsed`.
  - Out-of-box ingredient template = preset behaviors + property_defs seeded at creation (module-install convention, story 25).
- **Meal = list** (contains ingredient items) + optional `scheduled` (recurring) + optional `per-log-fields` (per-cook capture).
- **Grocery list = derived view** over upcoming-week meals' ingredient unions. Read-only; user checks off = usage log w/ `event_type=purchase`.
- **Weekly grid = bespoke UI surface** filtered to scheduled meal items (no schema).
- **"Recurring slot" reframed:** scheduled meal IS the slot. No separate slot table.

**Open UX calls (M2 meal-plan module):**
1. Cook → auto-decrement ingredients (magical, brittle) vs manual usage log (honest, tedious).
2. Add-ingredient flow — inline-create-or-pick w/ template defaults.
3. Meal-as-list interaction — nav (story 7 default) vs arm-to-log-cook.

**Status:** OPEN → **NONE (composition)**. All M1-catalog. Surface work M2+ (grid, ingredient UX, aggregation query).
