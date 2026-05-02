# TilesApp — Project Context

> Consolidated from the design conversation in `AndroidAppDevelopment.pdf`, updated with `dev-plan.md` (2026-05-02).
> Working name: **TilesApp** (PDF used "recurr" as a placeholder).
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
- **`behavior_types` table** for centralized behavior metadata, defaults, JSON Schema validation, and UI hints
- Tap-to-log on item cards
- **NFC tag registration + scan-to-log** (`react-native-nfc-manager`)
- Local push notifications (no server scheduler)
- Lists (which are themselves items — see §4)
- Labels (tags / folders / priority — all driven by the same three-table system)
- Goals (daily / weekly / custom-period targets with date-bounded overrides)
- Views (saved filter/display configurations)
- A **JSON export/import** function so the local DB can be snapshot and later uploaded to the cloud version

### Explicitly out of scope for Phase 1
- Web app, iOS, monorepo, shared packages
- Supabase / Postgres / any hosted DB
- Auth (single-user device)
- Real-time sync, multi-device
- Google Home / Alexa / IFTTT / HomeAssistant integrations
- Server-scheduled notifications
- Smart-home anything

### Why local-first
- The schema and behavior model are the genuinely novel parts of this app, and they're going to evolve as you actually use it. Iterating against SQLite means schema changes are a single file edit, not a remote migration.
- NFC testing requires a physical device. Building the Android app first lets you iterate on NFC workflows, tap-to-log UX, and behavior shapes without the overhead of a web UI and cloud infra.
- SQLite is lightweight, fast, and easy to iterate on. It supports migrations and is straightforward to later map to Postgres schema.
- Cloud comes later, *after* the local version has earned its design.

### The NFC-as-integration-simulator trick
Once an NFC scan writes to `action_logs` with `source = 'nfc'`, you can stick a tag labeled "Tell Alexa" on something and tap it as a stand-in for any future voice/automation integration. Every future trigger source — Alexa, IFTTT, HomeAssistant, widget — ends up calling the same function the NFC handler calls. **Build NFC in Phase 1 and you've simulated half of Phase 4.**

---

## 3. Architectural Principles (the load-bearing decisions)

These are the calls worth getting right before any code is written. Everything else can change.

| # | Principle | Why it matters |
|---|---|---|
| 1 | **Items are universal** — there is no separate `lists` table. A list is just an item with a `list` behavior. Habits, tasks, lists, containers — all one table. | Removes a whole category of edge cases. An item can both be a list *and* be tappable as a habit ("did I review my meds list today?"). |
| 2 | **Behaviors: hybrid approach.** Per-item `behavior_config` JSON for instance-specific settings, plus a central `behavior_types` table for canonical metadata, defaults, JSON Schema validation, and UI hints. Labels carry no logic — they only affect appearance and grouping. | Centralized behavior definitions give validation and consistent defaults without normalizing per-item behavior instances into their own table. The clean test: changing a behavior changes how the app *functions*; changing a label changes how it *looks*. |
| 3 | **Memberships are a graph, not a tree.** An item exists once. Lists are *lenses* that observe items, not containers that own them. Amoxicillin can appear under "Medications", "Everyday", *and* "Priority" — same row, three edges. | Tapping it from any context fires the same event on the same item. State never diverges between "copies." |
| 4 | **Everything is event-sourced through `action_logs`.** Every tap writes an immutable row. Current state (`period_count`, "last actioned") is derived by querying the log, never by mutating a field. | Free history, free analytics, undo is trivial, and any future trigger source plugs into a system that already exists. |
| 5 | **The three-layer pattern: type -> instance -> assignment.** Used for labels (`label_types` -> `labels` -> `label_assignments`). Each layer exists when the thing to its right is *shared* by many things to its left. | Renaming a label updates one row, not 40. |
| 6 | **Constraints in code, not the database.** Behavior-combination rules ("a checklist can't also be countable at the same level") and label-type rules (`allows_multiple = false`) live in TypeScript validation functions. The DB just stores the data. | These rules will change. Migrations are painful; editing a function is not. |

---

## 4. The Data Schema

**Ten tables** in the initial migration. `attachments` is purely additive and doesn't need to exist for the first milestone.

### Core state
```
items                  -- everything: habits, tasks, lists, goals-containers
                       -- behaviors[] is what makes it act like one or another
item_memberships       -- directed graph edges (parent_id must have 'list' behavior)
behavior_types         -- canonical behavior metadata, defaults, validation schemas
goals                  -- success criteria attached to items via item_id directly
                       -- (no junction table — each goal is owned by one item)
```

### Events
```
action_logs            -- immutable record of "I did a thing in my life"
                       -- has source ('manual', 'nfc', 'widget', 'api')
                       -- has behavior (which behavior was triggered)
```

### Labels (the three-layer pattern)
```
label_types            -- "folder is single-select", "tag allows multiple"
labels                 -- "Health" (green), "Work" (blue), "Critical" (red)
label_assignments      -- entity_id + entity_type -> label_id
                       -- entity_type lets the same table tag items, lists, anything
```

### NFC
```
nfc_tags               -- maps NFC tag UIDs to items for scan-to-log
```

### Views
```
views                  -- saved filter trees + display configs (smart lists)
```

### Add when needed
```
attachments            -- files/photos/audio hanging off any entity
```

### The `items` row

```sql
items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  notes TEXT,
  behaviors TEXT,             -- JSON array stored as TEXT, e.g. '["recurring_habit","alertable"]'
  behavior_config TEXT,       -- JSON object stored as TEXT, keyed by behavior name
  is_archived INTEGER DEFAULT 0,
  created_at TEXT
)
```

`behavior_config` example for a 3x/day habit:
```json
{
  "recurring_habit": { "action_unit": "dose", "increment": 1 },
  "alertable":       { "threshold_hours": 20, "channels": ["push"] }
}
```

### The `behavior_types` row

```sql
behavior_types (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  default_config TEXT,        -- JSON: default behavior_config values for this type
  schema TEXT,                -- JSON Schema as TEXT for validating behavior_config
  ui_schema TEXT,             -- JSON: UI hints for rendering config forms
  created_at TEXT
)
```

**Behavior merging:** when creating or displaying an item, merge `default_config` from the item's `behavior_types` entries with the item's per-instance `behavior_config`. Per-item values override defaults.

### The `item_memberships` row

```sql
item_memberships (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,    -- references items.id; parent must have 'list' behavior
  child_id TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  display_config TEXT,        -- JSON stored as TEXT
  added_at TEXT
)
```

### The `goals` row

```sql
goals (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  name TEXT,
  period TEXT NOT NULL,       -- 'day', 'week', 'month', 'custom'
  target REAL NOT NULL,       -- 8, 40, 12
  direction TEXT NOT NULL,    -- 'higher' = more is better, 'lower' = less is better
  starts_at TEXT,
  ends_at TEXT,               -- null = active forever; bounded = temporary override
  is_default INTEGER DEFAULT 0,
  created_at TEXT
)
```

**Active-goal resolution** happens in code at *read* time — for a given period, return the goal whose `direction` favors it (highest if `higher`, lowest if `lower`) among rows whose date window includes `now()`. The "Disney goal" naturally falls out when its `ends_at` passes. Nothing to clean up.

### The `action_logs` row

```sql
action_logs (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  actioned_at TEXT,
  behavior TEXT NOT NULL,     -- which behavior fired ('recurring_habit', 'checklist')
  source TEXT NOT NULL,       -- 'manual' | 'nfc' | 'widget' | 'api'
  note TEXT,
  metadata TEXT               -- JSON stored as TEXT, e.g. { "count": 1, "dose": "morning" }
)
```

### The `nfc_tags` row

```sql
nfc_tags (
  id TEXT PRIMARY KEY,
  tag_uid TEXT UNIQUE,
  item_id TEXT,               -- references items.id
  label TEXT,
  created_at TEXT
)
```

### The `views` row

```sql
views (
  id TEXT PRIMARY KEY,
  name TEXT,
  filter_config TEXT,         -- JSON stored as TEXT
  display_config TEXT,        -- JSON stored as TEXT
  created_at TEXT
)
```

### Label tables

```sql
label_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  allows_multiple INTEGER DEFAULT 1,
  created_at TEXT
)

labels (
  id TEXT PRIMARY KEY,
  label_type_id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT,
  created_at TEXT
)

label_assignments (
  id TEXT PRIMARY KEY,
  label_id TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,  -- 'item', 'list', etc.
  created_at TEXT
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
| Testing | jest + @testing-library/react-native |
| Editor | VS Code with Expo Tools, ESLint, Prettier extensions |
| DAO layer | Handwritten TypeScript to isolate SQL and ease future Postgres porting |

**Anti-stack** (don't add yet): Turborepo, Supabase client, Next.js, Redis, BullMQ, any auth library beyond what Expo gives.

---

## 6. Pre-Code Setup — COMPLETE (2026-05-01)

All toolchain setup is finished. Verified end-to-end: Expo dev server -> QR code -> Expo Go on phone -> hot reload.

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

## 7. Local Migration Strategy

- Keep SQL migration files under `migrations/sqlite/`. Start with `migration_001_init.sql` to create all 10 tables in SQLite-compatible SQL.
- Build a TypeScript migration runner (`src/db/migrate.ts`) that runs pending migrations against the local SQLite DB using `expo-sqlite`.
- Migrations are **append-only** — never edit a migration after it's run on your device. Add new numbered files (`migration_002_*.sql`, `migration_003_*.sql`).
- When ready to move to Postgres, write Postgres-compatible migration files under `migrations/postgres/`. Many SQL statements are identical; handle differences (data types, JSON functions) in dedicated migration steps.
- **JSON in SQLite = `TEXT` columns.** `JSON.stringify` on write, `JSON.parse` on read. Keep payloads modest. Promote a hot field to a real column if a query starts hurting.

---

## 8. Dev Plan — Sprints and Claude Code Sessions

The philosophy: **each session is small enough to fit in one Claude Code conversation, ends with a working app on the phone, and can be tested before the next session starts.** Don't queue up multiple sessions before testing.

### Sprint 0 — Prep — COMPLETE (2026-05-01)
- Toolchain installed (Node LTS, Expo CLI, Android Studio, VS Code)
- NFC tags on hand, test Android device ready
- CLAUDE.md and CONTEXT.md in place
- Project scaffolded with Expo (TypeScript)

### Sprint 1 — Local scaffolding + migration runner + item model (3-5 days)

| Session | Goal | Touches |
|---|---|---|
| **S1** | `migration_001_init.sql` + migration runner. App starts, opens DB, runs migration, shows "DB ready" on screen. | `migrations/sqlite/migration_001_init.sql`, `src/db/db.ts`, `src/db/migrate.ts` |
| **S2** | Items DAO — create/read/update/delete operations against SQLite. | `src/db/itemsDao.ts` |
| **S3** | Items list UI + create item form. Item appears on dashboard with name and behavior selection. | `src/screens/Dashboard.tsx`, `src/screens/CreateItem.tsx` |

### Sprint 2 — action_logs + tap-to-log + behavior_types (3-5 days)

| Session | Goal | Touches |
|---|---|---|
| **S4** | Tap-to-log. Tapping an item card writes a row to `action_logs`. | `src/lib/actions.ts`, update `Dashboard.tsx` |
| **S5** | `behavior_types` seed data + merge helper. Seed `recurring_habit` and `list` types. Implement config merging (defaults + per-item overrides). | `migrations/sqlite/` (seed data), `src/lib/behavior.ts` |
| **S6** | Item detail screen + action history. Show `action_logs` history for an item and derive status (last actioned, progress) from the log. | `src/screens/ItemDetail.tsx` |

### Sprint 3 — NFC (3-6 days)

| Session | Goal | Touches |
|---|---|---|
| **S7** | NFC register flow. UI on item detail to register an NFC tag -> item mapping in `nfc_tags`. | `src/screens/ItemDetail.tsx` (NFC section) |
| **S8** | NFC scan handler (foreground). Scan a tag -> look up item -> call `logAction` with `source: 'nfc'`. | `src/lib/nfc.ts` |
| **S9** | NFC background intent wiring. Android Intent handler for background tag scans. If managed workflow can't support it, outline dev-client build steps. | Expo config or `android/` manifest |

### Sprint 4 — Labels, goals, and export (3-6 days)

| Session | Goal | Touches |
|---|---|---|
| **S10** | Labels. Three-layer system end-to-end: create label types, create labels, assign to items, render colored chips. | `src/db/labelsDao.ts`, label management screen, chip component |
| **S11** | Goals. Add/edit goals on items. Dashboard card shows progress (e.g. `2 / 3`) for today. Active-goal resolution query. | `src/db/goalsDao.ts`, progress query, goals UI |
| **S12** | Export/Import. JSON snapshot of all tables to device file. Share-sheet integration. | `src/lib/export.ts` |

### Sprint 5 — Notifications, tests, and polish (2-4 days)

| Session | Goal | Touches |
|---|---|---|
| **S13** | Local notifications. When an `alertable` item passes its `threshold_hours`, fire a local notification via `expo-notifications`. | `src/lib/notifications.ts` |
| **S14** | Unit tests for DAOs and core logic (progress resolution, behavior merging, goal resolution). | Jest config, test files |
| **S15** | Polish pass. UX fixes from dogfooding, document migration steps to Postgres. | Various |

**Total: 2-4 weeks depending on intensity.**

**Stop. Use the app for a week.** Notice what's annoying. Those notes become M2.

### Milestone 2 — "Now I know what I actually want"

Don't plan this in detail yet. After a week of real use, M2 might be:
- Saved views / smart lists (the `views` table filtering)
- Widgets (Android home-screen tiles)
- Attachments (photos on items or on individual log entries)
- Lists feature (item memberships CRUD, cycle detection)
- A different card layout you didn't know you needed
- Backfill: log an action with a past timestamp ("I forgot to tap when I took it")

**Reality writes the M2 backlog. Not planning.**

### Milestone 3+ — "Cloud, multi-device, integrations"

Only meaningful after M1 and M2 are done. The order is roughly:
1. Stand up Supabase locally via the Supabase CLI; port migrations to Postgres dialect; import the JSON export.
2. Add Supabase auth + Row Level Security.
3. Build a Next.js web app pointed at the same Supabase backend.
4. Webhooks endpoint that mimics what NFC already does (so IFTTT / HomeAssistant / Alexa-via-IFTTT all work).
5. Native integrations: Google Home action, Alexa skill, HomeKit-via-HomeAssistant.

---

## 9. Migration Path to Supabase/Postgres

When ready to sync to cloud:
1. Run tests and export JSON snapshot from local app.
2. Create Supabase project and apply Postgres migrations (under `migrations/postgres/`).
3. Import snapshot via an import script that maps SQLite TEXT JSON fields to Postgres JSONB columns.
4. Turn on RLS and move scheduled jobs (pg_cron) or Edge Functions.

---

## 10. Working Effectively With Claude Code on This Project

1. **Start each session by reading `CONTEXT.md`.** It has the schema (section 4), architectural principles (section 3), and dev plan (section 8).
2. **One session = one working feature on the phone.** If a session is dragging on, the scope was too big — cut it, ship what works, retry the rest fresh.
3. **Tests for critical logic.** Write Jest tests for DAOs and core logic, especially goal resolution and behavior merging.
4. **Migrations are append-only.** Never edit a migration after it's run on your device. Add new numbered files.
5. **JSON in SQLite = `TEXT` columns.** `JSON.stringify` on write, `JSON.parse` on read.
6. **Stay inside Expo's managed workflow.** Only suggest ejecting or dev clients when a feature genuinely requires native code Expo Go can't run.
7. **Cite this file.** Every Claude Code session can be told "see `CONTEXT.md` in this folder for the full design rationale."

---

## 11. Open Questions for Future-You

Worth being honest about — these aren't blockers, but they'll come up:

- **Status rollup for nested items.** If a parent list is `recurring_habit` and its 3 children are too, what does the parent's status mean? Tap parent -> tap all children? Complete all children -> parent auto-resets? **Decide based on what feels right when building lists.**
- **Multi-period display.** When water has a daily goal of 8 and a weekly goal of 40, show one or both? Stacked progress bars or just the most-granular? **Display question, not schema question — pick what looks right and change it later.**
- **Notification quiet hours.** `alertable` config has `quiet_start` / `quiet_end` placeholders, but Phase 1 might not need them. **Defer to M2.**
- **When to introduce `audit_log`.** The first time you find yourself wondering "why is this item's recurrence set to 14 days?" — that's the trigger. Until then, don't build it.

---

*This document is the consolidated source of truth from the design conversation and dev plan. Update it when major decisions change. Keep it under version control.*
