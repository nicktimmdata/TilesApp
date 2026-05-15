---
id: US-008
title: Labeling items
date: 2026-05-14
sprint: M1-S6
status: resolved
resolution: shipped
related_to:
  - dec-0001
  - dec-0002
  - dec-0004
---

# Labeling items

A user wants Tags, Priority, and Status assignments — a quick-glance signal of what an item is, how urgent it is, and where it stands. Per [decision 0001](../decisions/0001-labels-are-developer-concept.md) the word "label" doesn't appear in the UI; these read as three distinct features.

## Child stories

- **Assign at creation.** Set values up-front on the Create form.
- **Assign via QuickActionSheet.** Long-press a row, change values inline.
- **Assign via EditItem.** Full-form edit with all label sections visible.
- **Manage available values.** Settings → Manage Tags / Priority / Status to create/rename/recolor/delete.

## Paths

### Path: Assign labels at creation
**Path Goal:** Set Tags / Priority / Status on a new item without a follow-up edit.

(See "Creating an item — assign labels at creation.")

---

### Path: Change labels via QuickActionSheet
**Path Goal:** Edit an item's labels without leaving the dashboard.

Dashboard → long-press row → QuickActionSheet → toggle tags / change priority / change status → dismiss → chips update on row.

---

### Path: Change labels via EditItem
**Path Goal:** Edit labels in the full edit form.

Item Detail → ⋯ → Edit item → EditItem (Tags / Priority / Status sections) → change values → Save → Item Detail reflects new chips.

---

### Path: Create a new tag value
**Path Goal:** Add a new tag option to the available set.

Drawer → Global Settings → Tags → Manage Tags → tap "+" → type name → pick color → Save → new tag available.

---

### Path: Create a new Priority or Status value
**Path Goal:** Add a new Priority or Status option to the available set.

Drawer → Global Settings → Priority (or Status) → "+" → type name → pick color → Save.
