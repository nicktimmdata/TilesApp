---
id: US-010
title: Migraine tracking and reporting
date: 2026-05-14
status: shaped
related_to:
  - US-025
  - US-026
---

# Migraine tracking and reporting

A person with chronic migraines wants to log when migraines happen, capture suspected triggers and medications, see patterns over time, and produce a summary for their neurologist.

## Child stories

- **Log a migraine fast, mid-attack.** One motion.
- **Mark when it ends.** Migraines have duration, not just a timestamp.
- **Log triggers opportunistically.** Wine, missed meal, bad sleep, etc. Each is its own item.
- **Log rescue meds.** Sumatriptan / ibuprofen — when, ideally dose.
- **Daily preventative check-in.** Daily-recurring + alert if missed.
- **Spot patterns.** Did wine precede migraines more than chance?
- **Report to doctor.** 90-day summary in a readable shape.

## Paths

### Path: Set up tracking
**Path Goal:** Get items in place before the next attack.

Dashboard → "+" FAB → create "Migraine" (Tracker) → repeat for triggers and meds → optional: "Migraine log" list grouping them.

---

### Path: Log a migraine in the moment
**Path Goal:** Record onset with minimum effort.

Arm "Migraine" → tap right half → logged. *(Severity/aura capture: TBD.)*

---

### Path: Mark a migraine as ended
**Path Goal:** Record duration.

*(TBD — no primitive for start/end pair or editing past logs.)*

---

### Path: Log a trigger
**Path Goal:** Capture a suspected trigger when it happens.

Arm trigger row → tap right half → logged. *(Or NFC sticker on wine bottle.)*

---

### Path: Log rescue medication
**Path Goal:** Record meds taken during an attack.

Arm "Sumatriptan" → tap right half → logged. *(Dose: TBD.)*

---

### Path: Daily preventative check-in
**Path Goal:** Take daily med, get nudged if missed.

Arm "Topiramate" → tap right half → logged. Missed → notification → tap → log. *(Notif: M1-S8.)*

---

### Path: Spot patterns
**Path Goal:** Check whether a trigger correlates with migraines.

Open analytics (TBD) → select Migraine → cross-reference with triggers. *(Correlation UI: not in M1.)*

---

### Path: Generate doctor report
**Path Goal:** Hand neurologist a 90-day summary.

Settings → Export Data → JSON. *(JSON ≠ readable. Doctor-friendly format: gap.)*

---

**Gaps surfaced:**
1. Metadata capture at log time (severity, dose, mood).
2. Start/end duration pairing.
3. Editing past log entries.
4. Correlation / co-occurrence analytics.
5. Doctor-readable export (vs. raw JSON).
6. Per-event notes UI (`action_logs.note` exists in schema).
