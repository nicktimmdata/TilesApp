# TilesApp — Project Context

> Consolidated source of truth for design rationale, schema, and dev plan. Pairs with `src/types/index.ts` (canonical TypeScript types) and `CLAUDE.md` (behavioral rules). The original design transcript is preserved under `docs/archive/` for reference.
> Working name: **TilesApp**.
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
| 3 | **Memberships are a graph, not a tree.** An item exists once. Lists are *lenses* that observe items, not containers that own them. Amoxicillin can appear under "Medications", "Everyday", *and* "Priority" — same row, three edges in `item_memberships`. Cycle detection (BFS up the parent chain) runs in the DAO before any list-to-list edge is written. | Tapping it from any context fires the same event on the same item. State never diverges between "copies." |
| 4 | **Everything is event-sourced through `action_logs`.** Every tap writes an immutable row. Current state ("period count," "last actioned") is derived by querying the log, never by mutating a field. Domain events (`action_logs`) and system events (entity creation/edits) are different streams — when an audit trail is needed, it goes in a separate `audit_log`, never mixed in. | Free history, free analytics, undo is trivial, and any future trigger source (NFC, widget, webhook, voice) plugs into a system that already exists. |
| 5 | **The three-layer pattern: type → instance → assignment.** Used for labels (`label_types` → `labels` → `label_assignments`). Each layer exists when the thing to its right is *shared* by many things to its left. Goals deliberately do *not* use this pattern — each goal is owned by exactly one item, so the join would be waste. | Renaming a label updates one row, not 40. The corollary keeps the schema honest: don't apply this pattern by analogy when nothing is actually shared. |
| 6 | **Constraints in code, not the database.** Behavior-combination rules ("a checklist can't also be countable at the same level"), label-type rules (`allows_multiple = false`), and cycle detection on list memberships all live in TypeScript validation functions. The DB just stores the data. | These rules will change. Migrations are painful; editing a function is not. |
| 7 | **Display config resolves through a waterfall.** When an item is rendered inside a list, its visible config is composed from most-specific to least-specific: `item_memberships.display_config` → parent list's `behavior_config.list` → the item's own `behavior_config` → behavior-type defaults. The canonical state lives on the item; lists override only what they need. | One item can look different in every list it appears in, while every tap still hits the same canonical row. Display variation never causes state divergence. |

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
                       -- has source ('manual'|'nfc'|'widget'|'webhook'|'email'|'api')
                       -- has behavior (which behavior was triggered, since items
                       --   can have multiple)
                       -- has optional source_list_id (which lens was open at log time)
```

### Labels (the three-layer pattern)
```
label_types            -- "folder is single-select", "tag allows multiple"
                       -- carries applies_to[], display_context[], is_system
labels                 -- "Health" (green), "Work" (blue), "Critical" (red)
label_assignments      -- entity_id + entity_type -> label_id
                       -- entity_type ∈ {'item','goal','view'} (lists are items)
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
  user_id TEXT NOT NULL,      -- single-user in Phase 1, kept for forward compat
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
  name TEXT UNIQUE NOT NULL,  -- 'list' | 'recurring_habit' | 'checklist' | 'alertable' | 'scheduled' | 'countable'
  description TEXT,
  default_config TEXT,        -- JSON: default behavior_config values for this type
  schema TEXT,                -- JSON Schema as TEXT for validating behavior_config
  ui_schema TEXT,             -- JSON: UI hints for rendering config forms
  created_at TEXT
)
```

**Behavior merging:** when creating or displaying an item, merge `default_config` from the item's `behavior_types` entries with the item's per-instance `behavior_config`. Per-item values override defaults.

**Per-behavior UI surfaces.** Beyond `ui_schema` (which drives config forms), each behavior eventually contributes two render fragments tied to the gesture model (CLAUDE.md → Design → Interaction model):

1. **Quick details (back-side of a row/tile)** — shown via long-press. `recurring_habit` shows streak/period count; `scheduled` (date-timer) shows time-remaining; `alertable` shows next-fire + last ack; `countable` shows running totals; etc.
2. **Full detail / dashboard view** — shown via the left-half tap. The item's full screen, with reporting and editing surfaces shaped by the behavior (a habit's calendar heatmap vs. a date-timer's countdown UI vs. a checklist's child status grid).

These don't live in the schema — they belong in a per-behavior render registry (TBD, likely keyed on `behavior_types.name` with composable fragments when an item has multiple behaviors). The gesture wiring lands in S4 with stubbed destinations; per-behavior surfaces fill in across later milestones.

**When (not) to normalize behaviors into their own table.** Today, per-item behavior data lives in `items.behavior_config` JSON. Promote to a dedicated `item_behaviors` table only when concrete pressure forces it:

- A query that filters or sorts on a behavior key is on a hot path and an expression/GIN index isn't enough.
- Behavior instances need their own lifecycle (audit, permissions, sharing across items).
- `behavior_config` JSON is large enough to cause TOAST/WAL pressure on frequent updates.
- Validation rules require row-level constraints the JSON can't express.

Until one of those is true, the JSON column wins on iteration speed. The migration path is non-disruptive when the time comes: add `item_behaviors(item_id, behavior_name, config)`, backfill from existing `behavior_config` keys, write to both tables during a transition window, then deprecate the JSON keys. No data loss, no downtime.

### The `item_memberships` row

```sql
item_memberships (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL,    -- references items.id; parent must have 'list' behavior
  child_id TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  display_config TEXT,        -- JSON stored as TEXT, overrides for this list context
  added_at TEXT
)
```

**Cycle detection (app-layer).** Because lists can contain other lists (Everyday → Medications → Amoxicillin), adding a membership edge where the child is itself a `list` item must run a cycle check first: walk up from `parent_id` through existing memberships and reject the write if `child_id` appears in the ancestry. This is BFS up the parent chain, runs on writes only, and lives in the DAO/validation layer — not the database.

**Display-config resolution waterfall.** When an item is rendered inside a list, its visible config is resolved from most-specific to least-specific:

1. `item_memberships.display_config` — overrides for this item *in this list context*
2. parent list item's `behavior_config.list` — defaults for items shown in this list
3. child item's own `behavior_config` — the canonical config on the item
4. behavior-type defaults — fallback from `behavior_types.default_config`

This is what lets the same Amoxicillin item show "compact, count only" inside Everyday but "full card with notes" inside Medications, while a single tap from any context still writes one row to `action_logs` for the same item.

### The `goals` row

```sql
goals (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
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

**No junction table.** Goals attach to items via `item_id` directly. Each goal is owned by exactly one item — there's no shared "goal definition" to protect against update anomalies, so the three-layer pattern that earned its keep on labels would be waste here.

**Active-goal resolution** happens in code at *read* time — for a given period, return the goal whose `direction` favors it (highest if `higher`, lowest if `lower`) among rows whose date window includes `now()`. The "Disney goal" naturally falls out when its `ends_at` passes. Nothing to clean up.

**Multiple goals per item, per period.** Water can have a daily goal of 8, a weekly goal of 40, and a date-bounded "Disney trip" daily goal of 12 — all rows in this table. Resolution per (item, period) picks one winner, but the others remain queryable for analytics ("did I hit my Disney goal on March 28?" is computable months later because the bounds are preserved).

### The `action_logs` row

```sql
action_logs (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  actioned_at TEXT,
  behavior TEXT NOT NULL,     -- which behavior fired ('recurring_habit', 'checklist', 'countable', ...)
  source TEXT NOT NULL,       -- 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api'
  source_list_id TEXT,        -- which list view was open when logged (analytics only, optional)
  note TEXT,
  metadata TEXT               -- JSON stored as TEXT, e.g. { "count": 1, "dose": "morning" }
)
```

**Why `behavior` is on every log row.** An item can have multiple behaviors (e.g. `['recurring_habit', 'alertable']`). The log row records *which* behavior triggered, so a tap on a `recurring_habit` and a checklist completion on the same item are distinguishable in history and analytics.

**Why `source_list_id` is optional.** It's the lens (list) the user was viewing when they tapped — useful for "do I take my meds more reliably from Everyday or from Priority?" Pure analytics, never affects correctness, never required by the write path.

### The `nfc_tags` row

```sql
nfc_tags (
  id TEXT PRIMARY KEY,
  tag_uid TEXT UNIQUE,
  item_id TEXT,               -- references items.id
  user_id TEXT NOT NULL,
  label TEXT,
  created_at TEXT
)
```

### The `views` row

```sql
views (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  scope_type TEXT NOT NULL,   -- 'global' | 'list' | 'label'
  scope_id TEXT,              -- null if global; list_id or label_id otherwise
  filter_config TEXT,         -- JSON stored as TEXT — recursive AND/OR condition tree
  display_config TEXT,        -- JSON stored as TEXT — layout, group_by, sort, visible_fields
  is_system INTEGER DEFAULT 0,
  is_pinned INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT
)
```

**`filter_config` is a recursive condition tree, not a flat list.** Filters compose with AND/OR, so the structure has to nest:

```jsonc
{
  "operator": "AND",
  "conditions": [
    { "field": "behaviors", "op": "contains", "value": "recurring_habit" },
    { "field": "is_archived", "op": "eq", "value": false },
    {
      "operator": "OR",
      "conditions": [
        { "field": "label", "label_type": "tag", "op": "includes_any", "value": ["health"] },
        { "field": "goal_status", "op": "eq", "value": "overdue" }
      ]
    }
  ]
}
```

Each node is either a *condition* (leaf with `field` / `op` / `value`) or a *group* (`operator` + `conditions[]` of nested nodes). The DAO compiles this tree into SQL at read time. `display_config` is independent — it controls layout, grouping, sort, density, visible fields — and never affects the query.

**Lists vs. views.** A list (item with `list` behavior) is a *static* collection — explicit membership via `item_memberships`. A view is a *dynamic* collection — implicit membership via filter conditions. Both surface in the same UI; the difference is whether membership is hand-curated (playlist) or rule-driven (smart playlist). Internally a list query is just `WHERE id IN (SELECT child_id FROM item_memberships WHERE parent_id = ?)`; a view query compiles `filter_config` to whatever WHERE clause it expresses.

### Label tables

```sql
label_types (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,           -- 'folder' | 'tag' | 'filter' | 'priority' | 'status' | ...
  allows_multiple INTEGER DEFAULT 1,
  applies_to TEXT,              -- JSON array, e.g. '["item","goal","view"]'
  display_context TEXT,         -- JSON array, e.g. '["card","sidebar","widget","filter_bar"]'
  is_system INTEGER DEFAULT 0,  -- 1 = app-shipped (priority, status); 0 = user-created
  created_at TEXT
)

labels (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  label_type_id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT
)

label_assignments (
  label_id TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,    -- 'item' | 'goal' | 'view'  (lists are items, so no separate value)
  assigned_at TEXT,
  PRIMARY KEY (label_id, entity_id, entity_type)
)
```

**How the layers earn their existence.** Each table to the right is shared by many things to the left, so the join lets one row drive many places: rename a `labels` row from "Health" → "Wellness" and every assignment instantly reads the new name; flip a `label_types` row's `display_context` from `['card']` to `['card','widget']` and every label of that type starts surfacing on widgets. If the middle layer didn't exist, the same change would touch dozens of rows.

**Why `display_context` is data, not a code branch.** "Folder shows in the sidebar; tag shows on cards; priority shows on widgets" is not three special cases in the UI — it's the same render code asking each label type "do you show here?" via its `display_context`. New label-type behavior is a row insert, not a UI change.

**`allows_multiple` enforced in code.** Setting `allows_multiple = false` on a `label_types` row (e.g. `priority`, `folder`) is enforced by the DAO when assigning a label, not by a database constraint. This is the same "constraints in code" rule from §3 — these rules will evolve, and editing a validation function is cheaper than running a migration.

### Audit / system events
**Don't build yet.** When you eventually need "why did this item get a weird recurrence setting?", add a separate `audit_log` table for *system* events (creating a list, renaming an item, changing a goal target). Domain events (`action_logs`) and system events (`audit_log`) are different streams and should stay separate.

---

## 5. Tech Stack — Phase 1

| Layer | Choice |
|---|---|
| Framework | **React Native + Expo** (managed workflow, TypeScript template) |
| Language | TypeScript |
| Persistence | **SQLite** via `expo-sqlite` (JSON columns stored as `TEXT`, parsed in app code) |
| NFC | `react-native-nfc-manager` + custom config plugin `plugins/withNfcIntentFilter.js` (registers `android.nfc.action.TAG_DISCOVERED` for cold-start dispatch — see §11 for the Expo `intentFilters` workaround it replaces) |
| Notifications | `expo-notifications` (local-only in Phase 1) |
| Dev client | `expo-dev-client` (M1-S4.6 onward — Expo Go can't load `react-native-nfc-manager`) |
| Test loop | dev-client APK on phone, Metro hot-reload via Wi-Fi (`npx expo start --dev-client`); EAS Build for APK rebuilds (`eas build --profile development --platform android`) |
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

## 7. Migration Strategy & Implementation Conventions

### Migration strategy
- Keep SQL migration files under `migrations/sqlite/`. Start with `migration_001_init.sql` to create all 10 tables in SQLite-compatible SQL.
- Build a TypeScript migration runner (`src/db/migrate.ts`) that runs pending migrations against the local SQLite DB using `expo-sqlite`. Track applied migrations in a `_migrations` table (`name TEXT PRIMARY KEY, applied_at TEXT`).
- Migrations are **append-only** — never edit a migration after it's run on your device. Add new numbered files (`migration_002_*.sql`, `migration_003_*.sql`).
- When ready to move to Postgres, write Postgres-compatible migration files under `migrations/postgres/`. Many SQL statements are identical; handle differences (data types, JSON functions) in dedicated migration steps.

### Implementation conventions

These are the choices `migration_001_init.sql` and the DAO layer should commit to upfront. They're easy to follow from session 1 and painful to retrofit later.

**Foreign keys.** Run `PRAGMA foreign_keys = ON;` as the very first statement after every `openDb()` — SQLite ships with FKs *off* by default and silently allows orphan rows otherwise. Re-enable on every connection (it's per-connection state, not per-database). Then declare real `REFERENCES` clauses in the DDL: `parent_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE`, etc. The cycle-detection logic from §3 is still app-layer because FKs can't express acyclicity.

**ID generation.** Use `expo-crypto`'s `Crypto.randomUUID()` (UUID v4) for every primary key. Centralize in `src/lib/id.ts` so future-you can swap implementations in one place. Don't roll your own, don't use timestamps, don't use auto-increment integers — UUIDs survive the eventual JSON export → Postgres import without collision.

**Timestamps.** ISO 8601 UTC strings everywhere: `new Date().toISOString()` produces them, they sort lexically (so `ORDER BY actioned_at DESC` works), and they survive timezone changes. Convert to local time only at display. Never store unix epoch numbers or local-time strings.

**JSON in SQLite = `TEXT` columns.** `JSON.stringify` on write, `JSON.parse` on read — both at the DAO boundary, never in screens. Keep payloads modest. Promote a hot field to a real column if a query starts hurting.

**Index strategy for `migration_001_init.sql`.** Create only the indexes the M1 query patterns actually need:

```sql
CREATE INDEX idx_action_logs_item_actioned    ON action_logs(item_id, actioned_at DESC);
CREATE INDEX idx_item_memberships_parent      ON item_memberships(parent_id, sort_order);
CREATE INDEX idx_item_memberships_child       ON item_memberships(child_id);
CREATE INDEX idx_goals_item_period            ON goals(item_id, period);
CREATE INDEX idx_label_assignments_entity     ON label_assignments(entity_id, entity_type);
```

`nfc_tags.tag_uid` is `UNIQUE` already (implicit index). Anything else waits until a real query proves it's needed.

**Seed data lives in numbered migrations.** `migration_002_seed_behavior_types.sql` (and similar) holds `INSERT INTO behavior_types ...` rows for the six canonical behaviors (`list`, `recurring_habit`, `checklist`, `alertable`, `scheduled`, `countable`). The migration runner applies seeds exactly once, version-controls them with the schema, and ports cleanly to Postgres. Don't seed at runtime on first launch — it bypasses migration tracking and creates drift between dev and prod.

---

## 8. Dev Plan — Sprints and Claude Code Sessions

The philosophy: **each session is small enough to fit in one Claude Code conversation, ends with a working app on the phone, and can be tested before the next session starts.** Don't queue up multiple sessions before testing.

### Sprint 0 — Prep — COMPLETE (2026-05-01)
- Toolchain installed (Node LTS, Expo CLI, Android Studio, VS Code)
- NFC tags on hand, test Android device ready
- CLAUDE.md and CONTEXT.md in place
- Project scaffolded with Expo (TypeScript)

### M1 session plan

The active session ordering lives in **CLAUDE.md → Milestone Plan (M1 Sessions)**. It supersedes the original 5-sprint breakdown that previously lived here, which got out of sync as priorities reordered (notably: NFC moved earlier to ship a second input source before list/label/goal layers depend on it). When the two ever drift again, **CLAUDE.md wins.**

**Stop. Use the app for a week.** Notice what's annoying. Those notes become M2.

### Milestone 2 — "Now I know what I actually want"

Don't plan this in detail yet. After a week of real use, M2 might be:
- Saved views / smart lists (the `views` table filtering — `filter_config` + `display_config` already designed in §4)
- Widgets (Android home-screen tiles)
- Attachments (photos on items or on individual log entries)
- A different card layout you didn't know you needed
- Backfill: log an action with a past timestamp ("I forgot to tap when I took it")
- Quiet hours for `alertable` notifications
- Promoting hot `behavior_config` keys to columns or splitting into `item_behaviors` (only if real query metrics demand it — see §4)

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
- **Reconsider: NFC tag binding cardinality + mutability.** `nfc_tags.tag_uid` is `UNIQUE`; one tag = one item; rebind silently overwrites. **Triggers (now active, deferred to S4.7):** S6 surfaced both — (a) user wanted multi-target ("tap one sticker, log multiple items"), (b) edit-tag UX is genuinely confusing because the form represents *one binding* but the screen looks like it represents *the physical tag*. **Migration path:** split into `nfc_tags(id, tag_uid UNIQUE, label)` + `nfc_tag_bindings(id, tag_id, item_id, started_at, ended_at)` — same date-bounded shape as `goals` (§4). Solves the original history-loss concern for free. **UX after split:** ManageNFCTags row = one tag (UID + label); tap to "Edit bindings" screen with multi-select item picker; UID is non-editable (physical sticker ID). New UIDs only at "Register new". `handleScan(uid)` loops over `nfc_tag_bindings WHERE tag_id = ?` and writes one `action_log` per binding.
- **Reconsider: `Alert.alert` for the "+ New" picker.** The dashboard FAB opens a native Android `AlertDialog` ("New item / Register NFC tag / Cancel"). Works, but native dialogs have inconsistent back-button behavior across RN versions (had to add explicit `cancelable: true` in S4.5). **Trigger to revisit:** when the picker grows past 3 options (Android `AlertDialog` is hard-capped at 3), or when the back-button quirk recurs. **Migration path:** small Modal-based bottom sheet — the design's `BottomSheet` primitive (`docs/design/project/menu-surfaces.jsx`) is the spec.
- **Reconsider: custom route stack vs. `react-navigation`.** App.tsx currently runs a `Route[]` stack with `push` / `back` / `resetToRoot` helpers and an Android `BackHandler`. Fine for the current 5-route graph; will hurt once any of these lands on the table: deep-linking, real slide transitions, shared headers across stacked screens, or modal-as-stack semantics.
- **Edge case to watch: race on push→pop transitions.** During S4.5 testing, a one-time error appeared after navigating ManageNFCTags → "+ New" → RegisterTag → back. Did not reproduce. Suspected: a pending DB fetch in ManageNFCTags resolving on a stale closure during the unmount/remount cycle. The `cancelled` flag in the `useEffect` should prevent state updates, so the visible error is unexpected. **Worth grabbing the actual stack trace if it returns.**
- **Reconsider: Expo `intentFilters` shorthand for non-`android.intent.*` actions.** Setting `{action: "android.nfc.action.TAG_DISCOVERED"}` in `app.json` produces a registered action of `android.intent.action.android.nfc.action.TAG_DISCOVERED` (verified via `adb shell dumpsys package <pkg>`) — Expo prepends the `android.intent.action.` prefix unconditionally. Real NFC dispatches never match the mangled action, so cold-start tag-tap fell through to the OS default tag info screen. **Workaround in tree:** custom config plugin `plugins/withNfcIntentFilter.js` writes the manifest XML directly. **Trigger to revisit:** when Expo SDK ships a fix, or when a second non-standard intent filter is needed (extend the plugin, don't fight `intentFilters`).
- **Edge case: scan-while-RegisterTag conflict prompt doesn't re-fire on identical re-scan.** If user cancels the "Tag already registered" prompt and immediately re-scans the same tag, `RegisterTag`'s `prefilledUid` `useEffect` skips (string equality on prop). Workaround today: scan a different tag, or back out and re-enter Manage NFC. Fix lands with the multi-binding redesign (form shape changes anyway).
- **Edge case: post-EAS-build APK install can wipe user data.** Same package name should default Android to "Update" (preserves SQLite); occasionally Android offers "Install" (wipes data). No in-app warning today. Worth a one-time dialog before EAS-build install, or accept the risk and document.
- **Tunable: 5s same-UID scan dedup window** (`SCAN_DEDUP_WINDOW_MS` in `App.tsx`). Currently 5000ms with confirm-on-conflict (per S6 user spec, "we can watch in testing"). Too short = nuisance prompts on slow re-taps; too long = duplicate-log risk feels real. Reassess after a week of dogfooding.
- **Right-tap on a list: log-only vs. cascade-children.** Today, right-half tap on a `list`-behavior item from the dashboard logs against the list itself (`behavior: 'list'`, no descent into children). Eventually this should be configurable per list — two modes: (a) mark-only (current behavior), (b) cascade — log against every direct child too. Underdeveloped on purpose; needs dogfooding to decide if cascade is wanted at all, and how it interacts with multi-behavior children. Lives in `behavior_config.list` when built.
- **Lists as a module.** Long-term framing — lists feel like they want their own drawer module rather than living entirely behind the dashboard's left-half-tap. Once the drawer grows past one module, "Lists" becomes a candidate top-level surface (or an Explore-style index of all `list`-behavior items). Punt until there's a second module to compare against.
- **Threading `source_list_id` from every surface.** `action_logs.source_list_id` is "the lens that was open when this log fired" — analytics-only, never affects correctness. Today it's set from inside `ListDetail` only. NFC scans, dashboard taps, and item-detail taps all currently leave it null. Worth backfilling from each surface as those screens evolve so the analytics question "where do I tap from?" is answerable.
- **Display-config waterfall: not built yet.** §3 #7 + §4 spell out the four-layer resolution (`item_memberships.display_config` → parent's `behavior_config.list` → child's `behavior_config` → behavior-type defaults). S5 ships only step #3 (rows in list-detail render via the child's own config). The resolver should land in the same session that adds a UI to set step #1 or #2 — building the resolver before that produces a function whose only job is to delegate to step #3, which is what `ItemRow` already does today.
- **Edge case: no UI for item archive/unarchive.** `itemsDao.archiveItem` and `unarchiveItem` exist and are honored everywhere (Dashboard list, list-detail join, NFC scan archived branch). No screen surfaces them yet, so archived items can only be created via DAO call. Trigger to build: when the user wants to retire a tracked item without losing its log history (the current alternative is hard-delete via dev console). Lands wherever item-management UI thickens — likely M2 dogfooding.

---

*This document is the consolidated source of truth from the design conversation and dev plan. Update it when major decisions change. Keep it under version control.*
