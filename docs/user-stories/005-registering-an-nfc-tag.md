---
id: US-005
title: Registering an NFC tag
date: 2026-05-14
sprint: M1-S4
status: resolved
resolution: shipped
related_to:
  - dec-0008
---

# Registering an NFC tag

A user wants to bind a physical NFC sticker to an item so future scans on that sticker log that item. Reachable from Settings, from the alert on an unbound scan, or from editing an existing binding.

## Paths

### Path: Register from Manage NFC Tags
**Path Goal:** Set up a new tag binding from the settings screen.

Drawer → Global Settings → Manage NFC Tags → tap Add → Register NFC Tag opens → type/scan UID → select item → Save → binding appears in tag list.

---

### Path: Register during a scan (alert prompted)
**Path Goal:** Bind the tag the user just scanned, prefilled.

Alert (unbound scan) → tap Register → Register NFC Tag opens with UID pre-filled → select item → Save → tag is bound.

---

### Path: Edit an existing binding
**Path Goal:** Change which item a tag triggers.

Manage NFC Tags → tap Edit on a tag → Register NFC Tag opens with UID + item pre-filled → select different item → Save → binding updated.
