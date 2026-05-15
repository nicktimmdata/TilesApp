---
id: US-027
title: Follow-up data on a logged event
date: 2026-05-14
status: shaped
related_to:
  - dec-0018
  - US-026
---

# Follow-up data on a logged event

A user wants to capture post-event measurements after the initial log — e.g., did the medication relieve the migraine four hours later, how was sleep that night. The follow-up attaches to the original event, not a new one.

## Child stories

- **Auto-prompted follow-up.** App schedules a push notification at a configured offset (e.g., 4h after a `pd-severity` log) asking for the follow-up field.
- **Manual late-entry.** User opens a past event and adds a field without a prompt.
- **In-notification quick entry.** *(Android expand vs iOS interactive: TBD per dec-0018.)*

## Paths

### Path: Auto-prompted follow-up via push
**Path Goal:** Answer a follow-up question pushed N hours after the original log.

Initial log lands → app schedules notification at `event.actioned_at + pd-follow_up_offset` *(global default vs per-item override: TBD per dec-0018.)* → notification fires → user taps → app opens occurrence-detail form pre-filled with the prompted field → user enters value → Save → row added with same `occurrence_id`, later `actioned_at`.

---

### Path: Manual late-entry from event history
**Path Goal:** Add a missed measurement to a past event without a prompt.

Open Item Detail → tap History → tap past event → "Add field" → pick property → enter value → Save → row added with same `occurrence_id`, later `actioned_at`.

---

### Path: In-notification quick entry *(M1-S8 capability TBD)*
**Path Goal:** Answer the follow-up without opening the app.

Notification fires → user expands notification *(Android expand vs iOS interactive: TBD per dec-0018.)* → enters value inline → Submit → app records the row in background → notification clears.

Gaps:
1. `pd-follow_up_offset` default vs override — single global default in `property_defs` vs per-item override via `item_properties`. (dec-0018 leaves open; cardinality enum dropped per ADR 0019, but the default-vs-override question remains.)
2. In-notification quick-entry mechanism — Android expanded vs iOS interactive vs both with capability detection. (dec-0018 leaves open.)
3. Follow-up discovery when notification dismissed without action — how does user find the unanswered prompt? (Inbox surface TBD, M1-S8.)
4. Multi-follow-up per event — relief at 4h + sleep impact at 24h. Single offset per property_def vs sequence of offsets. (TBD.)
