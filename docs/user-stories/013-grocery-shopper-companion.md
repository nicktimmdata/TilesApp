---
id: US-013
title: Grocery shopper companion
date: 2026-05-14
status: shaped
related_to:
  - dec-0017
  - US-012
---

# Grocery shopper companion

A user at the store wants their phone to act as a shopping companion in three layers: a shopping list to check off, the week's meal plan as a live reference (swap or skip mid-trip), and a par list of pantry staples with stock level + last-purchased date — both to remember things that weren't on the written list and to settle in-the-moment questions like "did I buy that 7 days ago or 11?" when an ingredient has a short shelf life.

## Child stories

- **Check off the shopping list.** Pre-added items (manual or auto from meal plan).
- **Glance at the meal plan in-store.** Confirm or adjust if an ingredient's out or something's on sale.
- **Browse the par list.** Pantry staples with par level + last-purchased; catches what wasn't pre-listed.
- **Look up last-purchased on demand.** Mid-aisle answer to "is this still fresh enough to skip?"
- **Log a purchase from the par list.** Tap to record bought-now, refreshes last-purchased.
- **Add an unplanned item.** Quick-add mid-trip and remember it next time.

## Paths

### Path: Open shopping mode
**Path Goal:** Get a one-screen companion at the store.

Drawer → Shopping (TBD) → three sections: List, Meal Plan, Par List.

---

### Path: Check off a list item
**Path Goal:** Mark "Milk" as in the cart.

Shopping mode → List section → tap "Milk" → row dims, check appears, log written. *(Bought = log? new behavior? TBD.)*

---

### Path: Adjust the meal plan in-store
**Path Goal:** Swap Wed's meal because chicken's not in stock.

Shopping mode → Meal Plan section → tap Wed slot → pick alternate meal → Save → List section re-aggregates (delta items added/removed). *(Live re-aggregation: TBD.)*

---

### Path: Browse the par list
**Path Goal:** Remember pantry staples that weren't on the written list.

Shopping mode → Par List section → rows show name, par level, last purchased ("Peanut butter — par 2, last bought 12d ago") → tap row → arm → tap right half → logged as purchased; last-purchased refreshes; the item also appears in the List section as already-completed for this trip. *(User-feel: "I added it and bought it." Implementation: List section is a view over this trip's purchase logs, no separate write.)*

---

### Path: Look up last-purchased mid-aisle
**Path Goal:** Decide whether to rebuy a short-shelf-life ingredient.

Shopping mode → search/scan "Cilantro" → row shows last-purchased ("8d ago") → user judges against shelf life → either log purchase now or skip.

---

### Path: Add an unplanned item
**Path Goal:** Capture an item picked up off-plan.

Shopping mode → "+" → type "Cilantro" → optional: add to Par list → log purchase now → item shows in the List section as already-completed for this trip. *(Same user-feel as par list path: "I added it and bought it." List section is a view over the trip's purchase logs.)*

---

**Gaps surfaced:**
1. Stock count primitive — par level, current count, increment/decrement.
2. Purchase event vs. usage event — `action_logs` is single-stream; need to distinguish "bought" from "used."
3. Last-purchased query — DAO must filter logs by event type.
4. Live re-aggregation when meal plan edits mid-trip — depends on grocery-list aggregation gap from meal-planning story.
5. Shopping mode surface — no bundled in-store view in M1.
6. Quantity in logs — `action_logs` is eventful with no count field; par list needs "+1 jar" / "-1 jar."
7. Search/lookup of an arbitrary item mid-trip (not just par-list rows) — no global item search surface.

## Suggested architecture (2026-05-12, type-behavior-from-stories review)

Composition over dec-0017 catalog — **no new behaviors**. Aligned w/ story 12 ingredient primitive.

- **Par-list item = Tracker** (`per-log-fields` + intent=tracker) + `countable` (stock-count tile). Same item shape as story 12 ingredient.
- **Shopping list = List**.
- **Shopping-mode = M2 bundled surface** (parallels meal-plan module). Not a primitive.
- **`stockable` behavior rejected** — collapses to property_defs.

**Property_defs (NEW, M2-deferred — not seeded in S6.5):**
- per_item: `pd-par_level` (number).
- per_event: `pd-quantity` (number, unsigned — Option B).
- per_event: `pd-purchase_kind` (text enum: purchase | usage). Canonical name; cross-story w/ story 12.
- optional per_event: `pd-store` (text).

**Derivations (M2-deferred):**
- `currentStock` (Σ purchase_qty − Σ usage_qty by `pd-purchase_kind`)
- `lastPurchasedAt` (latest purchase event)
- `daysSincePurchase`
- `parDeficit` (par_level − currentStock)
- Shopping-mode list = derived view over trip's purchase logs (NS-4 ✓, no separate write).

**Open UX calls (M2 shopping module):**
1. `pd-quantity` default value on auto-emit (+1 vs require input).
2. Global item search mid-trip — whole `items` vs scoped.
3. Auto-add-to-par toggle on unplanned-item add.

**Status:** **NEW PROPERTY (M2-deferred).** No M1 catalog change. Migration 008 seed pattern validated (per_event property_defs are the extension surface).
