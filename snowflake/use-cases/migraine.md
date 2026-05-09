# Use case: migraine

> **Writers:** user (plain-language input). Agent reads this verbatim as its run guidance — do not edit after the agent has started.
> **Reader:** smoke-test agent assigned this use case. Translates each scenario's `Insert intent` to SQL, executes, runs the `Question` query, records outcome in the run log.

## Metadata

- **Use case slug:** `migraine` (DB `TILES_MIGRAINE`, run log `snowflake/runs/migraine-run.md`)
- **Anchor behaviors:** `loggable`
- **Properties expected:**
  - `severity` (number, 1-10) — value varies per attack, lives in event payload
  - `trigger` (text, multi-value possible) — value varies per attack
  - `duration_min` (number) — value varies per attack
  - `meds_taken` (text or json_array) — value varies per attack
  - `notes` (text) — free-form per attack
  - `barometric_pressure` (number) — invented mid-life at scenario 7
- **Complexity flag:** high — exercises B′ on per-event vs per-item value distinction, retro-edit on old events, custom property added mid-life

## Story narrative

I'm a PM who gets migraines — roughly weekly, sometimes clustered. I want to log each attack as it happens, capture severity (1-10), what I think triggered it (often more than one), how long it lasted, and what I took. Sometimes I'm too out of it to log mid-attack and need to retro-log later, sometimes by hours, sometimes by days. I edit past entries when I remember more (or remember wrong). I want to look back constantly — am I getting worse, what triggers correlate, do meds help, did the new dietary change move the needle. Pattern-finding is the whole point.

## Scenarios

### Scenario 1 — Set up the tracker

**Setup:** Fresh DB. Baseline schema applied. Behavior_types and property_defs seeded.

**Insert intent:** User creates a migraine tracker item. Names it "Migraine". Tags `loggable` behavior. Declares the properties they'll track per attack: `severity`, `trigger`, `duration_min`, `meds_taken`, `notes`. (Agent decides whether these become property_defs registered now or surface lazily on first use — note the choice in the run log.)

**Question:** "Show me my tracker setup — what behaviors and properties are wired to it?"

---

### Scenario 2 — Log first migraine, mid-attack

**Setup:** Tracker exists from scenario 1. No log events yet.

**Insert intent:** Mid-attack, user logs immediately. Severity 7. Trigger: "stress". Started ~30 min ago (so duration so far ~30 but attack ongoing, leave duration_min unset). No meds yet. No notes.

**Question:** "Show my most recent migraine with all properties captured."

---

### Scenario 3 — Update earlier log when more info known

**Setup:** Scenario 2 logged. Attack now resolved — 90 minutes after onset. User took 600mg ibuprofen 30 min in.

**Insert intent:** User edits the scenario-2 log: set `duration_min`=90, set `meds_taken`="ibuprofen 600mg". Each field update should write its own `field_set` event referencing the original tap event's id (or item id with timestamp pointer — agent decides).

**Question:** "Show the full edit history of my most recent migraine entry — I want to see what I knew when."

---

### Scenario 4 — Retro-log yesterday's

**Setup:** One complete entry from scenarios 2-3.

**Insert intent:** Yesterday morning had a moderate migraine — severity 5, trigger "weather change", duration ~2 hours, took ibuprofen. User logs it now (the next day) as a single retro-log. The event's `actioned_at` should be yesterday's actual time, not now.

**Question:** "Show me all migraines from the last 7 days, ordered by when they actually happened (not when I logged them)."

---

### Scenario 5 — Multi-value trigger

**Setup:** Two entries from scenarios 2-4.

**Insert intent:** Today, severity 8, started at lunch. Trigger is two things: "stress" AND "screen time". Duration 4 hours. No meds (ran out). User wants both triggers to be queryable independently — not just a comma-separated string.

**Question:** "How many migraines this month listed 'stress' as a trigger? (Should pick up multi-value entries too.)"

---

### Scenario 6 — Tap-only, no properties

**Setup:** Three entries.

**Insert intent:** Sudden onset attack. User taps the log button (acknowledges it's happening) but is too out of it to fill any properties. Pure tap event, no field_set events.

**Question:** "Show me all migraines this month, including ones with no severity recorded — they shouldn't disappear."

---

### Scenario 7 — Add custom property mid-life

**Setup:** Four entries.

**Insert intent:** User reads about barometric pressure correlation. Decides to track it going forward. Adds new property_def `barometric_pressure` (type=number) to the system. Wires it to the migraine item's tracked properties list. No backfill — past entries don't get the property.

**Question:** "Show me my tracker setup — barometric_pressure should be in the properties list now."

---

### Scenario 8 — Log with new property in the mix

**Setup:** Five entries; barometric_pressure now wired.

**Insert intent:** New attack today. Severity 6, trigger "weather change", barometric_pressure 1003 (mb), duration 60 min, ibuprofen worked. Five field_set events for one tap.

**Question:** "Show all migraines from the last 30 days where I recorded barometric pressure — and what the values were."

---

### Scenario 9 — Bulk retro-log a clustered week

**Setup:** Six entries.

**Insert intent:** Sunday catch-up. User had 3 migraines last week they didn't log in real time. Adds them all now: Mon severity 6 / weather, Wed severity 8 / stress + skipped meal, Fri severity 4 / unknown. Each with rough times. Three separate tap events with their respective field_sets, all with backdated `actioned_at`.

**Question:** "Show me migraines from last week (Mon-Sun) — frequency and severity trend across the week."

---

### Scenario 10 — Add free-form note

**Setup:** Nine entries (six initial + three from cluster).

**Insert intent:** Most recent migraine — user adds a note: "started taking magnesium in the morning this week, this one felt shorter." Single field_set on the `notes` property.

**Question:** "Show all migraines where I left a note, with the note text."

---

### Scenario 11 — Edit the note

**Setup:** Note exists from scenario 10.

**Insert intent:** User refines the note: "started taking magnesium last Mon — this one and the previous two felt shorter than baseline." Another field_set on `notes` (overwrites previous).

**Question:** "Show the edit history on the most recent migraine's note."

---

### Scenario 12 — Edit a 3-week-old entry

**Setup:** Nine entries with various dates spanning ~3 weeks.

**Insert intent:** User remembers an early entry (logged severity 5) was actually worse — they were in denial. Corrects severity to 7. Single field_set on the old event, but the field_set's own `actioned_at` is now (correction is happening today), while the value applies to the old tap.

**Question:** "Show me migraines where my recorded severity changed after the fact — and what the original vs corrected values were."

---

### Scenario 13 — Pattern question: weekly count

**Setup:** ~9 entries spanning ~3 weeks of varying density.

**Insert intent:** No new data. User opens the retrospective view.

**Question:** "Show me migraine counts per week for the last 8 weeks (weeks with zero should appear as zero, not be missing)."

---

### Scenario 14 — Pattern question: trigger correlation

**Setup:** Same as scenario 13.

**Insert intent:** No new data.

**Question:** "Group all my migraines by trigger and show average severity per trigger — multi-value triggers should count for each trigger they listed."

---

### Scenario 15 — Pattern question: meds effectiveness

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Compare average duration of migraines where I took meds vs migraines where I didn't — and show counts in each group."

---

### Scenario 16 — Pattern question: trend over time

**Setup:** Same.

**Insert intent:** No new data.

**Question:** "Plot average severity per week over the last 8 weeks — am I getting better or worse?"

## Notes / open questions for the agent

- **Per-event vs per-item properties.** `severity`, `trigger`, `duration_min`, `meds_taken`, `notes` all vary per attack — the value lives in the event payload (or a field_set's payload), NOT in `item_properties` for the migraine item. `item_properties` may be empty or hold meta (e.g., default tracking depth, the property list itself). Agent should surface friction if the schema makes this awkward — does B′'s `item_properties` cache have any meaningful contents for this use case? If not, that's worth noting.
- **Retro-log timestamps.** Distinguish `actioned_at` (when the migraine actually happened) from `created_at` (when the log row was written). Both must be queryable independently.
- **Edit history.** Field_set events on the same property accumulate — querying the latest value vs the full history should both be cheap.
- **Multi-value triggers.** Agent decides shape (json_array? comma-separated? trigger as a label, not a property?). Whichever path, "how many entries listed stress" should not require parsing strings.

## Out of scope

- Migraine medication itself as a separate tracker (that'd be amoxicillin-style course tracking — different use case).
- Calendar event integration (e.g., "show migraines that happened during meetings") — out of M1 scope.
- Multi-user (partner's separate log) — Phase 2.

## Run log pointer

- `snowflake/runs/migraine-run.md` (filled in at run time)
