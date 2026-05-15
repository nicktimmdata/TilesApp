---
id: US-007
title: Working with lists
date: 2026-05-14
sprint: M1-S5
status: resolved
resolution: shipped
---

# Working with lists

A user wants to group related items, drill into them, edit the list itself, and log members from inside the list view. Lists can contain other lists.

## Child stories

- **Open a list.** Same dashboard interaction as items, but the destination is List Detail.
- **Sub-lists.** Lists nest — "Everyday" → "Medications" → individual items.
- **Edit list properties.** Rename and re-label the list itself.
- **Log members in-context.** Current list silently captured alongside the log.

## Paths

### Path: Open a list from the dashboard
**Path Goal:** Browse a list's members.

Dashboard → tap list-style row → List Detail opens (members sortable, ⋯ menu with "Edit properties" / "Remove items").

---

### Path: Drill into a sub-list
**Path Goal:** Navigate from a parent list down to a nested list.

List Detail (Everyday) → tap Medications row → List Detail (Medications) opens → hardware back → Everyday.

---

### Path: Edit a list's properties
**Path Goal:** Rename a list or change its label assignments.

List Detail → ⋯ → Edit properties → EditItem opens → rename / change labels → Save → List Detail reflects changes.

---

### Path: Log a member while inside a list
**Path Goal:** Log an item without leaving the list view, while preserving list context for analytics.

List Detail → arm member row → tap right half → row pulses green → log recorded with current list silently captured.
