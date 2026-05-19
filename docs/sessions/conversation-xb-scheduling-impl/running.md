# Conversation: xb-scheduling-impl

Started: 2026-05-19

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Retro-open. M1-S6.13 (Xb Scheduling) sprint-start walk landed all locks; ready for **Path A — superpowers:writing-plans** dispatch in a fresh chat. Sprint-prep doc holds full lock paper-trail at `docs/sessions/M1-S6.13-prep.md` Resolution-status section (entries dated 2026-05-18 + 2026-05-19).

**What's already done this thread:**
- `/pm-sprint-start M1-S6.13` ran Steps 0-4.5 (Step 5 + 6 not run — handoff for fresh chat).
- Step 0: sprint detected, prep doc verified.
- Step 1: CLAUDE.md, CONTEXT.md, NORTHSTAR, prep doc, 6 open decisions, design README, invariants loaded.
- Step 2: Open-decision triage — all 6 defer-able vs Xb; no blockers.
- Bundle 3 hard-gate ABORTED initial dispatch (slot picker + threshold_hours both missing). Closed via:
  - Time Picker.html + time-picker.jsx fetched from claude.ai/design handoff (2026-05-18) — D Hybrid variant locked.
  - threshold_hours scope-shifted Xb → S6.14+ (dec-0024 Amendment queued).
  - 2nd design pass (2026-05-19) delivered Recurrence Sub-pickers.html + Multi-slot Routine.html + 3 jsx siblings. All landed in `docs/design/project/`. README updated.
- Step 3: Code plan sketched, all 7 unknowns + 3 forks locked (see prep doc Step 3+3.5 locks block).
- Step 3.5: Design map locked (CQ-A Weekly B + Monthly B + Custom; CQ-B Display A + Anytime C + SlotEditor; CQ-C uniform DateTimeRow).
- Step 4: No remaining plan-spawned decisions to walk; 4 ADR amendments queued for sprint commits.
- Step 4.5: Plan format = Path A (superpowers:writing-plans heavy).

**Where we are right now:**
- Handoff to fresh chat to invoke `superpowers:writing-plans` w/ prep-doc Step 3+3.5 locks block + this conversation's State as input. New-chat entry: see `## Working artifact` block below for paste-ready brief.

**Critical files for fresh-chat re-entry:**
- `docs/sessions/M1-S6.13-prep.md` — full lock paper-trail (re-read entirely)
- `CLAUDE.md`, `CONTEXT.md` §4 + §7, `docs/NORTHSTAR.md`
- `docs/decisions/0024-capture-surfaces-sequencing.md` (Xb scope key_lock #3)
- `docs/decisions/0014-item-property-storage-architecture.md` (write-path contract R')
- `docs/decisions/0019-occurrence-as-item.md` (RuleObj fragment grammar — Slot[] amendment needed)
- `docs/decisions/0018-notification-trigger-architecture.md` (pd-alert_at drop amendment needed)
- `docs/design/project/Time Picker.html` + `Multi-slot Routine.html` + `Recurrence Sub-pickers.html` + their .jsx siblings

---

## Parked

_(none — all forks resolved in this thread)_

---

## Drafts

_(superseded — see Step 3+3.5 locks in M1-S6.13-prep.md)_

---

## Working artifact

### Fresh-chat re-entry brief (paste verbatim)

```
M1-S6.13 (Xb Scheduling) — Path A writing-plans dispatch.

Sprint-start completed Steps 0-4.5 in prior chat. All locks captured at
docs/sessions/M1-S6.13-prep.md (Resolution status, Step 3+3.5 locks block,
2026-05-18 + 2026-05-19 entries) and docs/sessions/conversation-xb-scheduling-impl/running.md.

Invoke superpowers:writing-plans now with these inputs:
- Spec: docs/sessions/M1-S6.13-prep.md (scope + locks).
- Plan save target: docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md
- Standard re-reads at start of every step: CLAUDE.md, CONTEXT.md §4 + §7, NORTHSTAR.md.

Sprint scope (locked):
1. Time/date pd taxonomy collapse + json_object shape — mig 017:
   - Rename pd-start_date → pd-start_datetime (date → json_object); migrate value_date → value_json {at}.
   - Same for pd-end_date → pd-end_datetime.
   - Seed pd-due_datetime.
   - UPDATE action_logs.property_def_id + value cols.
   - UPDATE item_properties.property_def_id + value cols.
   - UPDATE behavior_types.optional_properties JSON arrays.
   value_json shape across all 3: {at: ISO, token?: string}.
2. RuleObj.slots grammar amendment — Slot[] discriminated union:
   `Slot = {kind:'specific', hhmm: string, reminder_offset_min?: number} | {kind:'anytime'}`.
   M1-S8 wires reminder_offset_min (deferred pd-alert_offset territory).
3. 5 new UI components:
   - SlotEditorSheet.tsx — bucket-seeds-HH:MM + ±5min nudge + reminder-offset chip row (M1-S8 stub) + 'Save as Anytime' radio. Port routine-slots.jsx SlotEditor.
   - DateTimePickerSheet.tsx — wrapper for @react-native-community/datetimepicker (Android-native).
   - WeeklySubPicker.tsx — Weekly B (presets Every/Weekdays/Weekends + 7-day chips write-through).
   - MonthlySubPicker.tsx — Monthly B (segmented dom/dow + grid or ordinal+weekday selectors).
   - CustomRecurrenceScreen.tsx — full-screen escape (interval + period + sub-picker + Ends).
4. 3 new lib helpers (pure, Jest-tested per CR9):
   - timeBuckets.ts — hhmmToBucket() pure helper.
   - recurrenceBuild.ts — form state → RuleObj[].
   - quickPickResolve.ts — quick-pick token ('tonight', 'today', 'in15') → ISO at save.
5. Wire CreateItem.tsx:
   - Routine: multi-slot list (Display A) + SlotEditor mount + Weekly/Monthly sub-pickers inline-reveal + Custom… full-screen route.
   - Calendar Event: DateTimePickerSheet for Starts + optional Ends + recurrence sub-pickers.
   - Reminder: DateTimePickerSheet for When (writes pd-start_datetime — same pd as Event start; dec-0018 amendment drops pd-alert_at).
   - To-Do: DateTimePickerSheet for Deadline (writes pd-due_datetime) + quick-pick chips with save-time ISO resolution.
6. App-wide audit step (BEFORE mig 017 lands code):
   - Grep all references to pd-start_date / pd-end_date / pd-alert_at (string literals + identifiers) across migrations/, src/, src/**/*.test.*, docs/.
   - Grep behavior_config JSON-key references to start_date/end_date/alert_at.
   - Update behavior_types optional_properties via mig 017 UPDATE statements (mig 006 cannot edit).
   - Emit MIGRATION_NOTES.md listing every changed reference for sprint-wrap diff verification.
7. ADR work (paper-trail; lands alongside code):
   - ADR 0019 Amendment — RuleObj.slots Slot[] discriminated union.
   - dec-0018 Amendment — drop pd-alert_at from Option A.
   - dec-0014 / data-model.md update — pd taxonomy collapse + json_object shape.
   - dec-0024 Amendment — threshold_hours scope shift Xb → S6.14+.

Won't-do this sprint (explicit, per Bundle 3 + scope locks):
- threshold_hours input (Xc/S6.14+).
- List add-members at-create (forward-plan note carries to Xc evaluation).
- pd-alert_offset / pd-follow_up_offset writes (M1-S8).
- Notification scheduling consumer (M1-S8).
- Materialization on save (M1-S6.14+; Xb just writes pd-recurrence).
- generateOccurrences monthly+custom slot generation (per dec-0013 S6.8 Q1 lock).
- Tracker reset-cadence DB write (Xc).

Implementation gate per CR8: dev-client APK on phone, manual smoke of
amox 3x/day Routine before /pm-sprint-wrap.
```

---

## Held

_(none)_
