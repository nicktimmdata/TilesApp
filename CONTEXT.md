# TilesApp — Project Context

> Consolidated from the design conversation in `AndroidAppDevelopment.pdf`.
> Working name in this document: **TilesApp** (PDF used "recurr" as a placeholder).
> Phase-1 platform: **Android, fully local, no cloud, no web**.

---

## 1. The Vision in One Sentence

A **recurring-event tracker with stateful timers and multi-channel triggers** — not a to-do app. Every "item" represents something that happens repeatedly in your life, and the core interaction is *tapping to log that it just happened*, which resets the timer and writes an immutable history entry.

### Why it exists

Existing habit / todo apps handle "did I do this thing recently?" poorly. Examples:

- **Condiments** — "How long ago did I open this jar of banana peppers?" Tap when you buy/open, see "300 days" on a widget, tap again to log re-purchase.
- **Medications** — "Did I take my antibiotic at noon?" Tap a tile (or NFC sticker on the bottle) when taken; a missed dose triggers a notification.
- **Habits with goals** — Drink water 8x/day. Tap each glass. Daily goal of 8 with weekly fallback of 40, plus a custom "Disney trip = 12/day" override that auto-deactivates on its end date.
- **Anything with frequency** — change air filter every 90 days, deep-clean the fridge monthly, etc.

### The mechanic that makes it different

> **One tap = one log entry. State is always derived from the log, never overwritten.**

This single rule is what makes everything else possible: history, undo, analytics, multi-source triggers (NFC, widget, voice, automation), and "did I hit my goal" calculations that work for any past date.

---

## 2. Phase 1 Scope (the part Claude Code is building first)

**Goal:** A working Android app you use *for real* on your own phone for at least a week, before any cloud/web work begins.

### In scope for Phase 1
- Android-only Expo app (single self-contained project)
- **SQLite** for all persistence (`expo-sqlite`) — no Supabase, no Postgres, no API server
- Item CRUD with the **behaviors** model (recurring habit, checklist, scheduled, etc.)
- Tap-to-log on item cards
- **NFC tag registration + scan-to-log** (`react-native-nfc-manager`)
- Local push notifications (no server scheduler)
- Lists (which are themselves items — see §4)
- Labels (tags / folders / priority — all driven by the same three-table system)
- Goals (daily / weekly / custom-period targets with date-bounded overrides)
- A **JSON export** function so the local DB can later be uploaded to the cloud version

### Explicitly out of scope for Phase 1
- Web app, iOS, monorepo, shared packages
- Supabase / Postgres / any hosted DB
- Auth (single-user device)
- Real-time sync, multi-device
- Google Home / Alexa / IFTTT / HomeAssistant integrations
- Server-scheduled notifications
- Smart-home anything

### Why local-first
The schema and behavior model are the genuinely novel parts of this app, and they're going to evolve as you actually use it. Iterating against SQLite means schema changes are a single file edit, not a remote migration. Cloud comes later, *after* the local version has earned its design.

### The NFC-as-integration-simulator trick
Once an NFC scan writes to `action_logs` with `source = 'nfc'`, you can stick a tag labeled "Tell Alexa" on something and tap it as a stand-in for any future voice/automation integration. Every future trigger source — Alexa, IFTTT, HomeAssistant, widget — ends up calling the same function the NFC handler calls. **Build NFC in Phase 1 and you've simulated half of Phase 4.**

---

## 3. Architectural Principles (the load-bearing decisions)

These are the calls worth getting right before any code is written. Everything else can change.

| # | Principle | Why it matters |
|---|---|---|
| 1 | **Items are universal** — there is no separate `lists` table. A list is just an item with a `list` behavior. Habits, tasks, lists, containers — all one table. | Removes a whole category of edge cases. An item can both be a list *and* be tappable as a habit ("did I review my meds list today?"). |
| 2 | **Behaviors drive logic, labels drive display.** `behaviors[]` on an item is a composable trait array (`['recurring_habit', 'alertable']`). Labels (tags, folders, priority) carry no logic — they only affect appearance and grouping. | The clean test: changing a behavior changes how the app *functions*; changing a label changes how it *looks*. Mixing the two is what makes most schemas painful to refactor. |
| 3 | **Memberships are a graph, not a tree.** An item exists once. Lists are *lenses* that observe items, not containers that own them. Amoxicillin can appear under "Medications", "Everyday", *and* "Priority" — same row, three edges. | Tapping it from any context fires the same event on the same item. State never diverges between "copies." |
| 4 | **Everything is event-sourced through `action_logs`.** Every tap writes an immutable row. Current state (`period_count`, "last actioned") is derived by querying the log, never by mutating a field. | Free history, free analytics, undo is trivial, and any future trigger source plugs into a system that already exists. |
| 5 | **The three-layer pattern: type → instance → assignment.** Used for labels (`label_types` → `labels` → `label_assignments`). Each layer exists when the thing to its right is *shared* by many things to its left. | Renaming a label updates one row, not 40. Same pattern is available for goals/behaviors *if and when* sharing emerges — but goals don't need it today (each goal is owned by one item). |
| 6 | **Constraints in code, not the database.** Behavior-combination rules ("a checklist can't also be countable at the same level") and label-type rules (`allows_multiple = false`) live in TypeScript validation functions. The DB just stores the data. | These rules will change. Migrations are painful; editing a function is not. |

---

## 4. The Data Schema (final form)

**Nine tables.** Two (`views`, `attachments`) are purely additive and don't need to exist for the first milestone.

### Core state
```
items                  -- everything: habits, tasks, lists, goals-containers
                       -- behaviors[] is what makes it act like one or another
item_memberships       -- directed graph edges (parent_id must have 'list' behavior)
goals                  -- success criteria attached to items via item_id directly
                       -- (no junction table — each goal is owned by one item)
```

### Events
```
action_logs            -- immutable record of "I did a thing in my life"
                       -- has source ('manual', 'nfc', 'widget', future: 'alexa')
                       -- has behavior (which behavior was triggered)
```

### Labels (the three-layer pattern)
```
label_types            -- "folder is single-select", "tag allows multiple"
labels                 -- "Health" (green), "Work" (blue), "Critical" (red)
label_assignments      -- entity_id + entity_type → label_id
                       -- entity_type lets the same table tag items, lists, anything
```

### Add when needed
```
views                  -- saved filter trees + display configs (smart lists)
attachments            -- files/photos/audio hanging off any entity
```

### The `items` row, in detail

```ts
type Item = {
  id: string;
  user_id: string;          // single-user in Phase 1, but keep the column
  name: string;
  notes?: string;
  behaviors: string[];      // e.g. ['recurring_habit', 'alertable']
  behavior_config: Record<string, unknown>; // keyed by behavior name
  created_at: string;
  is_archived: boolean;
}
```

`behavior_config` example for a 3x/day habit:
```json
{
  "recurring_habit": { "last_actioned_at": "2026-05-01T08:00:00Z", "action_unit": "dose", "increment": 1 },
  "alertable":       { "threshold_hours": 20, "channels": ["push"] }
}
```

### The `goals` row

```sql
goals (
  id, item_id, name,
  period text,            -- 'day', 'week', 'month', 'custom'
  target numeric,         -- 8, 40, 12
  direction text,         -- 'higher' = more is better, 'lower' = less is better
  starts_at, ends_at,     -- null = active forever; bounded = temporary override
  is_default boolean
)
```

**Active-goal resolution** happens in SQL at *read* time — for a given period, return the goal whose `direction` favors it (highest if `higher`, lowest if `lower`) among rows whose date window includes `now()`. The "Disney goal" naturally falls out when its `ends_at` passes. Nothing to clean up.

### The `action_logs` row

```sql
action_logs (
  id, item_id, user_id,
  actioned_at,
  behavior text,          -- which behavior fired ('recurring_habit', 'checklist')
  source text,            -- 'manual' | 'nfc' | 'widget' | future: 'alexa'|'ifttt'
  source_list_id,         -- optional: which list view was open (analytics)
  note text,
  metadata jsonb          -- e.g. { count: 1, dose: 'morning' }
)
```

### Audit / system events
**Don't build yet.** When you eventually need "why did this item get a weird recurrence setting?", add a separate `audit_log` table for *system* events (creating a list, renaming an item, changing a goal target). Domain events (`action_logs`) and system events (`audit_log`) are different streams and should stay separate.

---

## 5. Tech Stack — Phase 1

| Layer | Choice |
|---|---|
| Framework | **React Native + Expo** (managed workflow, TypeScript template) |
| Language | TypeScript |
| Persistence | **SQLite** via `expo-sqlite` (JSON columns stored as `TEXT`, parsed in app code) |
| NFC | `react-native-nfc-manager` |
| Notifications | `expo-notifications` (local-only in Phase 1) |
| Test loop | Expo Go on a physical Android phone (QR scan, hot reload over Wi-Fi) |
| Editor | VS Code with Expo Tools, ESLint, Prettier extensions |

**Anti-stack** (don't add yet): Turborepo, Supabase client, Next.js, Redis, BullMQ, any auth library beyond what Expo gives.

---

## 6. Pre-Code Setup — COMPLETE (2026-05-01)

All toolchain setup is finished. Verified end-to-end: Expo dev server → QR code → Expo Go on phone → hot reload.

- Volta + Node 22.22.2 LTS
- npm, Git, VS Code
- JDK 17 (Microsoft OpenJDK 17.0.18)
- Android Studio + SDK Platform 35, build tools, platform-tools, emulator
- `ANDROID_HOME` set, `platform-tools` and `emulator` on PATH
- Expo Go on Android phone
- EAS CLI installed globally
- NFC stickers on hand
- Project scaffolded with `create-expo-app@3.5.3` (blank-typescript template)

---

## 7. Vibe-Coding Plan — Milestones Broken into Claude Code Sessions

The philosophy: **each session is small enough to fit in one Claude Code conversation, ends with a working app on the phone, and can be tested before the next session starts.** Don't queue up multiple sessions before testing.

Drop a copy of the **types** (`§4` schema as TypeScript interfaces) and the **architectural principles** (`§3`) into every session's first prompt. That's the shared context Claude Code needs to make consistent decisions.

### Milestone 1 — "I can tap a tile and it logs an event"

> Definition of done: you've used the app on your phone for a week, tapped real tiles for real things in your life, and have opinions about what's wrong.

| Session | Goal | Touches |
|---|---|---|
| **M1-S1** | Project skeleton + SQLite migration runner. App starts, opens DB, runs `001_init.sql`, shows "DB ready" on screen. | `src/db/db.ts`, `src/db/migrate.ts`, `migrations/001_init.sql` (the 9-table schema, minus `views` and `attachments`) |
| **M1-S2** | Seed `behavior_types` + create-item form. Can create an item with a name and one behavior. Item appears in a list on the dashboard. | `src/db/seeds/`, `src/screens/Dashboard.tsx`, `src/screens/CreateItem.tsx`, `src/db/itemsDao.ts` |
| **M1-S3** | Tap-to-log. Tapping an item card writes a row to `action_logs` and visually updates the card's "last actioned" / "X / target" indicator. | `src/lib/actions.ts` (`logAction`), update `Dashboard.tsx`, derive status from `action_logs` not from a stored field |
| **M1-S4** | Goals. Add/edit a daily goal on an item. Dashboard card shows progress (e.g. `2 / 3`) for today. Active-goal resolution query in `goalsDao.ts`. | `src/db/goalsDao.ts`, `src/screens/ItemDetail.tsx`, progress query SQL |
| **M1-S5** | Lists. Create an item with `behaviors: ['list']`. Add other items to it via `item_memberships`. Open the list to see its members. | `src/db/membershipsDao.ts`, list-detail screen, the cycle-detection guard for nested lists |
| **M1-S6** | Labels. The three-layer system end-to-end: create a label type ("tag"), create labels ("Health", "Work"), assign to items, render colored chips on cards. | All three label DAOs, label-management screen, chip component |
| **M1-S7** | NFC. Register a tag → item mapping (`nfc_tags` table — add via migration `002_nfc.sql`). Scan a tag → look up item → call the same `logAction` from M1-S3 with `source: 'nfc'`. | `src/lib/nfc.ts`, register-tag flow on `ItemDetail`, scan handler |
| **M1-S8** | Local notifications. When an `alertable` item passes its `threshold_hours`, fire a local notification. Use Expo's `expo-notifications` scheduling, no server. | `src/lib/notifications.ts`, hook into item updates |
| **M1-S9** | Export. A button that dumps every table to a single JSON file in the device's documents folder. This is your future "import to Supabase" payload. | `src/lib/export.ts`, share-sheet integration |

**Stop. Use the app for a week.** Notice what's annoying. Those notes become M2.

### Milestone 2 — "Now I know what I actually want"

Don't plan this in detail yet. After a week of real use, M2 might be:
- Saved views / smart lists (the `views` table from §4)
- Widgets (Android home-screen tiles)
- Attachments (photos on items or on individual log entries)
- A different card layout you didn't know you needed
- Backfill: log an action with a past timestamp ("I forgot to tap when I took it")

**Reality writes the M2 backlog. Not planning.**

### Milestone 3+ — "Cloud, multi-device, integrations"

Only meaningful after M1 and M2 are done. The order is roughly:
1. Stand up Supabase locally via the Supabase CLI; port `001_init.sql` to Postgres dialect; import the JSON export from M1-S9.
2. Add Supabase auth + Row Level Security.
3. Build a Next.js web app pointed at the same Supabase backend.
4. Webhooks endpoint that mimics what NFC already does (so IFTTT / HomeAssistant / Alexa-via-IFTTT all work).
5. Native integrations: Google Home action, Alexa skill, HomeKit-via-HomeAssistant. Each takes 2–4 weeks of approval, run them in parallel.

---

## 8. Working Effectively With Claude Code on This Project

A few session-shape rules that will make vibe coding feel less chaotic:

1. **Start each session by pasting the schema (§4) and the principles (§3).** Claude Code starts with no project memory; the schema is the shared vocabulary.
2. **One session = one working feature on the phone.** If a session is dragging on, the scope was too big — cut it, ship what works, retry the rest fresh.
3. **Tests before integrations.** When you build `goalsDao.getActiveGoal(itemId, period)`, ask Claude Code to write a Jest test against an in-memory SQLite DB *first*. The active-goal resolution query is the kind of thing that's easy to get subtly wrong.
4. **Migrations are append-only.** Never edit `001_init.sql` after it's run on your device. Add `002_*.sql`, `003_*.sql`. The migration runner just executes any new files in order.
5. **Don't normalize behaviors into their own table yet.** Stay with `behaviors[]` + `behavior_config` JSON. Only split when a real query proves it's needed (see PDF page 65 for the decision criteria).
6. **JSON in SQLite = `TEXT` columns.** `JSON.stringify` on write, `JSON.parse` on read. Keep payloads modest. Promote a hot field to a real column if a query starts hurting.
7. **Cite this file.** Every Claude Code session can be told "see `CONTEXT.md` in this folder for the full design rationale."

---

## 9. Open Questions for Future-You

Worth being honest about — these aren't blockers, but they'll come up:

- **Status rollup for nested items.** If a parent list is `recurring_habit` and its 3 children are too, what does the parent's status mean? Tap parent → tap all children? Complete all children → parent auto-resets? **Decide in M1-S5 based on what feels right.**
- **Multi-period display.** When water has a daily goal of 8 and a weekly goal of 40, show one or both? Stacked progress bars or just the most-granular? **Display question, not schema question — pick what looks right and change it later.**
- **Notification quiet hours.** `alertable` config has `quiet_start` / `quiet_end` placeholders, but Phase 1 might not need them. **Defer to M2.**
- **When to introduce `audit_log`.** The first time you find yourself wondering "why is this item's recurrence set to 14 days?" — that's the trigger. Until then, don't build it.

---

*This document is the consolidated source of truth from the design conversation. Update it when major decisions change. Keep it under version control once the project is in git.*
