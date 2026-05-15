---
id: US-011
title: Family chores on a kitchen display
date: 2026-05-14
status: held
held_for: M2-needs-people-primitive
---

# Family chores on a kitchen display

A user wants to run household chores from an always-on wall/counter touchscreen — the Skylight/Hearth/Cozyla pattern. Chores get assigned per kid, kids tap the display to mark done, a parent reviews progress over time. Optional star/reward loop keeps kids engaged.

## Child stories

- **Set up a recurring chore for a kid.** Assigned to one person, recurs daily/weekly.
- **Kid completes from the display.** One tap on the wall tablet, visible feedback.
- **Kiosk mode.** App launches in a no-chrome dashboard tuned for a wall display.
- **Per-person view.** Display groups or filters by assignee.
- **Parent reviews weekly.** Completion rate per kid at a glance.
- **Reward loop.** Stars accumulate, threshold triggers an allowance/treat. *(Primitive: TBD.)*

## Paths

### Path: Set up a recurring chore for a kid
**Path Goal:** Add "Take out trash" as a recurring item assigned to one kid.

Phone → Dashboard → "+" FAB → type "Take out trash" → select Routine → set weekly → assign person: "Aiden" *(People primitive: TBD — M2.)* → Tag: Chore → Save.

---

### Path: Kid completes from the kitchen display
**Path Goal:** Mark chore done with one tap on the wall touchscreen.

Wall tablet always-on → Aiden's tile shows "Take out trash" → tap right half → tile pulses green, star animates → log written. *(Reward animation: TBD.)*

---

### Path: Display in family kiosk mode
**Path Goal:** Show today's chores per kid, no edit chrome.

Drawer → Display Mode → Family Kiosk → screen filters Chore-tagged items grouped by assignee; FAB/drawer/settings hidden. *(Mode + layout: TBD — D3 widget surface, M2+.)*

---

### Path: Parent reviews weekly progress
**Path Goal:** See whose chores got done, whose slipped.

Phone → analytics (TBD) → filter Tag: Chore → group by assignee → completion rate per kid this week.

---

### Path: Reward threshold reached
**Path Goal:** Trigger a reward when a kid hits a star count.

Each completed chore adds 1 star → kid hits 10 → display surfaces "Reward earned!" → parent confirms → counter resets. *(Reward primitive: TBD.)*

---

**Gaps surfaced:**
1. People / assignee primitive (reserved in design tokens; not in M1 schema).
2. Reward / points aggregate-to-trigger (no current primitive).
3. Kiosk / family display mode (auto-launch, no-chrome dashboard).
4. Widget surface for tablet — D3 mixed-board reserved per CLAUDE.md, unbuilt.
5. Multi-user state on shared device (who tapped?) — no profile primitive.
6. Celebration animation beyond green pulse.
