---
id: US-026
title: Capturing details when I log
date: 2026-05-14
status: shaped
related_to:
  - US-025
  - US-027
---

# Capturing details when I log

When a user logs an event, often they want to capture more than just "it happened." A migraine has a strength. A workout has a duration. A meal has a portion size. A purchase has a quantity. The user wants to attach these details to the single log entry — not to the item, the log. And they want to define what details an item should ask for, so the next time they log a migraine the strength field is already there.

## Child stories

- **Capture detail at log time.** Strength 7, dose 200mg, mood 3 — recorded on the log entry.
- **Define the fields once per item.** Pick what an item collects so future logs prompt for them.
- **Reuse values later.** Per-log fields show up in history, charts, exports.

## Paths

### Path: Log with a custom field
**Path Goal:** Record migraine strength alongside the log.

Arm Migraine → tap right half → log form expands → enter strength: 7 → Save.

---

### Path: Define what fields an item collects
**Path Goal:** Add a "strength" field to the Migraine item so future logs ask for it.

Item Detail → ⋯ → "Add custom tracking fields" → field name: strength → type: 1-10 scale → Save → next log of this item shows the field on the form.

---

### Path: Review past logs with detail
**Path Goal:** See strength values across past migraines.

Item Detail → history → list shows each log with its captured fields → optional chart of strength over time.

---

**Gaps surfaced:**
1. Per-log structured fields — `action_logs.note` is unstructured text; need typed fields (number / scale / tag / text).
2. Field-definition storage — per-item field schema. New table or `behavior_config` JSON.
3. Log-form rendering — arm+tap is single-step today; structured fields require an expanded form.
4. Charting / history surface respecting custom fields — generic count chart insufficient.
5. Foundation for tracker modules ("Installing a tracker module") — modules sit on top of this primitive.
