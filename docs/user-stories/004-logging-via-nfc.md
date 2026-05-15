---
id: US-004
title: Logging via NFC
date: 2026-05-14
sprint: M1-S4
status: resolved
resolution: shipped
related_to:
  - dec-0008
---

# Logging via NFC

A user wants to log by tapping a physical NFC sticker (on a pill bottle, jar, etc.) instead of opening the app and finding the row. Foreground, cold-start, and edge cases (unbound, orphan) all funnel through the same pipeline as a right-half tap.

## Child stories

- **Scan a known tag while app is open.** Should feel like a tap with no UI ceremony.
- **Scan an unknown tag.** Prompt to register.
- **Scan a tag whose item is gone.** Inform without crashing.
- **Cold-start scan.** Tag launches the app; the scan still gets processed.

## Paths

### Path: Foreground scan — bound tag
**Path Goal:** Log an item by tapping its sticker, no UI ceremony.

App open on dashboard → tap phone to NFC sticker → matching item row pulses green, timestamp refreshes → no nav.

---

### Path: Foreground scan — unbound tag
**Path Goal:** Be offered a way to register a tag that hasn't been linked.

App open → tap phone to unbound tag → alert: "This tag isn't linked to any item. Register it now?" → tap Register → Register NFC Tag opens with UID pre-filled.

---

### Path: Foreground scan — orphan tag (item deleted/archived)
**Path Goal:** Find out the tag's item is gone without breakage.

App open → tap phone to orphan tag → alert explains item is gone → dismiss → no nav, no log.

---

### Path: Cold-start scan
**Path Goal:** Use a tag to launch the app and log in one motion.

App closed → tap phone to tag → Android launches app → DB initializes → dashboard loads → launch tag processed (same outcomes as foreground: green pulse / register prompt / orphan alert).
