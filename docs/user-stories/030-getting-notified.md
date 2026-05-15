---
id: US-030
title: Getting notified
date: 2026-05-14
sprint: M1-S8
status: planned
related_to:
  - dec-0018
---

# Getting notified

A user wants the app to nudge them when too much time has passed since they last logged an alertable item. Notifications fire from the device locally (no server scheduler).

## Child stories

- **Notification fires.** User reminded an alertable item is overdue.
- **Acting on a notification.** Tap takes them somewhere useful; logging satisfies the alert.
- **Configure the threshold.** Set how many hours before "overdue" kicks in (M1-S8.2).

## Paths

### Path: Receive an overdue notification
**Path Goal:** Be reminded when an alertable item is overdue.

Threshold elapses → push notification: "Time to log Amoxicillin" → tap notification → app opens (dashboard or Item Detail — TBD).

---

### Path: Log after a notification
**Path Goal:** Satisfy the alert by logging the action.

App open (from notification) → arm item row → tap right half → log → alert satisfied → no further notification until next threshold breach.

---

### Path: Configure an alert threshold
**Path Goal:** Set how long without a log counts as overdue.

Item Detail → ⋯ → Edit item → EditItem → Reminder section → enter threshold ("8 hours") → Save → next alert scheduled from latest log.
