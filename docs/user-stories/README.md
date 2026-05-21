# User Stories — TilesApp

Per-story narrative files. General-user voice ("a user…"). One H1 per file, paths inside.

**Writers:** `/pm-user-story-add` (new story → default `status: new`) · `/pm-user-story-explore` (refine + graduate status).

**Status vocab.**

| Status | Meaning | Required extras |
|---|---|---|
| `new` | drafted, not yet reviewed | — |
| `shaped` | narrative reviewed + locked (workshop-iteration semantic) | — |
| `planned` | assigned to sprint | `sprint:` filled |
| `held` | paused, waiting on external | `held_for:` |
| `resolved` | terminal | `resolution: shipped \| dropped \| superseded` |

**Frontmatter (min):** `id`, `title`, `date`, `status`. Conditional: `sprint`, `held_for`, `resolution`. Optional: `related_to` — list of tags mixing `dec-NNNN` (decisions), `M{X}-S{N}` (sprints), `US-NNN` (other stories).

---

## Index

| ID | Title | Status | Sprint | Notes |
|---|---|---|---|---|
| [US-001](001-first-launch.md) | First launch | resolved | M1-S1 | shipped |
| [US-002](002-creating-an-item.md) | Creating an item | resolved | M1-S2 | shipped |
| [US-003](003-the-daily-logging-loop.md) | The daily logging loop | resolved | M1-S3 | shipped |
| [US-004](004-logging-via-nfc.md) | Logging via NFC | resolved | M1-S4 | shipped |
| [US-005](005-registering-an-nfc-tag.md) | Registering an NFC tag | resolved | M1-S4 | shipped |
| [US-006](006-drilling-into-an-item.md) | Drilling into an item | resolved | M1-S5 | shipped |
| [US-007](007-working-with-lists.md) | Working with lists | resolved | M1-S5 | shipped |
| [US-008](008-labeling-items.md) | Labeling items | resolved | M1-S6 | shipped |
| [US-009](009-friday-logoff-ad-hoc-weekend-work-goals.md) | Friday logoff: ad-hoc weekend work goals | shaped | — | — |
| [US-010](010-migraine-tracking-and-reporting.md) | Migraine tracking and reporting | shaped | — | — |
| [US-011](011-family-chores-on-a-kitchen-display.md) | Family chores on a kitchen display | held | — | M2 — needs People primitive |
| [US-012](012-basic-meal-planning.md) | Basic meal planning | shaped | — | dec-0017 catalog composition |
| [US-013](013-grocery-shopper-companion.md) | Grocery shopper companion | shaped | — | dec-0017 catalog composition |
| [US-014](014-completing-a-scheduled-recurring-item-early.md) | Completing a scheduled recurring item early | shaped | — | `pd-allow_early` seeded during M1-S6.5+ foundation phase |
| [US-015](015-pausing-a-habit-without-tanking-stats.md) | Pausing a habit without tanking stats | shaped | — | Interruption Event M2 candidate |
| [US-016](016-backfilling-past-logs.md) | Backfilling past logs | shaped | — | architecture resolved via dec-0014 |
| [US-017](017-customizing-per-day-times-on-a-recurring-item.md) | Customizing per-day times on a recurring item | shaped | — | fragment-array reframe (brainstorm) |
| [US-018](018-custom-recurrence-intervals.md) | Custom recurrence intervals | shaped | — | absorbed by US-017 fragment-array |
| [US-019](019-editing-one-instance-vs-the-whole-series.md) | Editing one instance vs the whole series | shaped | — | absorbed by US-017 fragment-array |
| [US-020](020-date-bounded-course.md) | Date-bounded course | shaped | — | — |
| [US-021](021-count-bounded-goal.md) | Count-bounded goal | shaped | — | — |
| [US-022](022-time-and-count-goal.md) | Time-and-count goal (either-bounded) | shaped | — | — |
| [US-023](023-tracking-repeated-courses-with-a-lifetime-aggregate.md) | Tracking repeated courses with a lifetime aggregate | shaped | — | — |
| [US-024](024-organizing-a-project.md) | Organizing a project | shaped | — | project-module brainstorm queued |
| [US-025](025-installing-a-tracker-module.md) | Installing a tracker module | shaped | — | M2+ module catalog primitive |
| [US-026](026-capturing-details-when-i-log.md) | Capturing details when I log | shaped | — | per-log structured fields foundation |
| [US-027](027-follow-up-data-on-a-logged-event.md) | Follow-up data on a logged event | shaped | — | dec-0018 |
| [US-028](028-child-stats-tracking.md) | Child stats tracking | shaped | — | single-number tracker preset (backlog) |
| [US-029](029-setting-and-tracking-goals.md) | Setting and tracking goals | resolved | M1-S7 | shipped 2026-05-21 |
| [US-030](030-getting-notified.md) | Getting notified | planned | M1-S8 | — |
| [US-031](031-exporting-data.md) | Exporting data | planned | M1-S9 | — |
| [US-032](032-filtering-and-views.md) | Filtering and views | planned | M1-S10 | — |
