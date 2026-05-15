---
id: US-002
title: Creating an item
date: 2026-05-14
sprint: M1-S2
status: resolved
resolution: shipped
related_to:
  - dec-0004
---

# Creating an item

A user wants to add a new thing to track. The shape of "thing" varies — routine, tracker, habit, multi-behavior item, list, or something with labels assigned at creation. The form is the same entry point in every case.

## Child stories

- **Set behaviors at creation.** Pick one or more behaviors so the item acts the right way from day one.
- **Assign labels at creation.** Priority / Tags / Status on the form rather than as a follow-up edit ([decision 0004](../decisions/0004-label-surfaces.md), NS-8).
- **Create a list.** A list is just an item with the List behavior; the user thinks of it as a folder/group but the create flow is the same.

## Paths

### Path: Create a simple routine
**Path Goal:** Add a routine to track ("Morning coffee") with the default behavior.

Dashboard → tap "+" FAB → type "Morning coffee" → Save → new row on dashboard.

---

### Path: Create an item with multiple behaviors
**Path Goal:** Add an item that needs routine-tracking and overdue alerts ("Amoxicillin").

Dashboard → tap "+" FAB → type "Amoxicillin" → select Routine + Alertable → Save → new row on dashboard.

---

### Path: Create a list
**Path Goal:** Make a folder-style container ("Medications") for grouping items.

Dashboard → tap "+" FAB → type "Medications" → select List behavior → Save → list-style row on dashboard (tap navigates into List Detail rather than arming).

---

### Path: Assign labels at creation
**Path Goal:** Set Priority and Tags on a new item up-front.

Dashboard → tap "+" FAB → type name → set Priority: High → add Tag: Health → Save → row appears with chips visible.
