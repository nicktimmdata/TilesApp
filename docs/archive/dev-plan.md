Recurring Tracker — Android-local-first Plan (Claude Code friendly)

Scope and goals (updated)

- Target: Android-only local app for personal/home use. No web app, no remote/cloud database in Phase 1. The mobile app will be built with Expo and run locally on an Android device. NFC is a core feature and must work on a physical Android device.
- Core primitive: single canonical Item with behaviors driving runtime logic, local Goals, Labels, Views, and an immutable local action_logs event store.
- Persistence: local SQLite (expo-sqlite or a lightweight RN SQLite wrapper) for Phase 1 to allow fast iteration and schema migrations without cloud dependencies.

High-level decisions (short)

- Behaviors: hybrid approach — keep per-item behavior_config as JSON in a local SQLite column, and maintain a local behavior_types table that centralizes canonical behavior metadata, defaults, JSON Schema for validation, and UI hints. This gives quick iteration and centralized control without cloud.
- Local persistence: use SQLite (via expo-sqlite or better-sqlite3 in a dev-only node helper). Implement a small migration runner (JS) to apply SQL migrations against the local DB. Maintain SQL migration files in the repo so we can port them to Supabase/Postgres later.
- No cloud in Phase 1: do not provision Supabase or other cloud services until the local schema and app UX are validated.
- Export/import: add a simple JSON export/import feature so you can snapshot your local data and later import into a cloud DB when ready.

Why Android-local-first makes sense

- NFC testing requires a physical device. Building the Android app first lets you iterate on NFC workflows, tap-to-log UX, and behavior shapes without the overhead of a web UI and cloud infra.
- SQLite is lightweight, fast, and easy to iterate on. It supports migrations and is straightforward to later map to Postgres schema.
- Once the mobile experience and schema are stable, port or sync migrations to Supabase/Postgres for multi-device sync and integrations.

Core local schema (SQLite-focused; later maps to Postgres)

We will implement the following tables in SQLite for Phase 1. These mimic the final Postgres schema but avoid RLS and Postgres-specific features until later.

1. items
- id TEXT PRIMARY KEY
- user_id TEXT NOT NULL -- single-user in Phase 1, kept for forward compat (CONTEXT.md §4)
- name TEXT NOT NULL
- notes TEXT
- behaviors TEXT -- JSON array stored as TEXT
- behavior_config TEXT -- JSON object stored as TEXT
- is_archived INTEGER DEFAULT 0
- created_at TEXT

2. item_memberships
- id TEXT PRIMARY KEY
- parent_id TEXT NOT NULL -- references items.id (logical)
- child_id TEXT NOT NULL
- sort_order INTEGER DEFAULT 0
- display_config TEXT
- added_at TEXT

3. behavior_types
- id TEXT PRIMARY KEY
- name TEXT UNIQUE NOT NULL
- default_config TEXT
- schema TEXT -- JSON Schema as TEXT
- ui_schema TEXT
- created_at TEXT

4. goals
- id TEXT PRIMARY KEY
- item_id TEXT NOT NULL
- user_id TEXT NOT NULL
- name TEXT
- period TEXT NOT NULL -- 'day','week','month','custom'
- target REAL NOT NULL
- direction TEXT NOT NULL -- 'higher' | 'lower'
- starts_at TEXT
- ends_at TEXT
- is_default INTEGER DEFAULT 0
- created_at TEXT

5. action_logs
- id TEXT PRIMARY KEY
- item_id TEXT NOT NULL
- user_id TEXT NOT NULL
- actioned_at TEXT
- behavior TEXT NOT NULL
- source TEXT NOT NULL -- 'manual','nfc','widget','webhook','email','api'
- source_list_id TEXT -- which list view was open when logged (analytics only)
- note TEXT
- metadata TEXT -- JSON stored as TEXT

6. label_types, labels, label_assignments (same three-layer pattern)

7. views (filter_config and display_config stored as JSON TEXT)

8. nfc_tags
- id TEXT PRIMARY KEY
- tag_uid TEXT UNIQUE
- item_id TEXT
- user_id TEXT NOT NULL
- label TEXT
- created_at TEXT

Local migration strategy

- Keep SQL migration files under /migrations/sqlite. Start with migration_001_init.sql to create all tables above in SQLite-compatible SQL.
- Build a tiny JS migration runner (migrate.js) that runs pending migrations against the local SQLite DB (using `expo-sqlite` or `better-sqlite3` when running in Node). This avoids relying on Supabase CLI during Phase 1.
- When ready to move to Postgres, write Postgres-compatible migration files under /migrations/postgres. Many SQL statements are identical; handle differences (e.g., datatype names, JSON handling) in dedicated migration steps.

Local dev stack and tools (Phase 1)

- Expo (managed) — primary app runtime. Use the Expo dev client and QR tunnel for device testing.
- expo-sqlite (or react-native-sqlite-storage) — local SQLite storage.
- react-native-nfc-manager — NFC support.
- TypeScript and a small ORM/DAO layer (handwritten) to isolate SQL statements and make porting to Postgres easier.
- jest + @testing-library/react-native — unit tests for logic and components.

Phase 1 timeline (Android-only, local-only) — 2–3 weeks (aggressive) or 4 weeks (relaxed)

Sprint 0 — Prep (1–2 days)
- Install tools: Node LTS, pnpm, Expo CLI, Android Studio, VS Code.
- Buy NFC tags and prepare test Android device.
- Create GitHub repo, add README and CLAUDE.md describing the Android-first approach and the "one-feature-per-session" rule.

Sprint 1 — Local scaffolding + migration runner + item model (3–5 days)
- Initialize Expo app (TypeScript): `npx create-expo-app apps/mobile --template expo-template-blank-typescript`.
- Add sqlite dependency and create migrate.js that loads /migrations/sqlite/migration_001_init.sql into local DB.
- Implement a simple data access layer (items DAO) with create/read/update/delete operations.
- Implement a minimal UI: list of items (local), create item form (name + behavior selection), and persist to SQLite.

Sprint 2 — action_logs + tap-to-log + behavior_types (3–5 days)
- Implement action_logs writes when tapping an item.
- Add behavior_types seed data in migrations for 'recurring_habit' and 'list'.
- Implement behavior merging helper: merge default_config from behavior_types with per-item behavior_config.
- Add item detail screen showing action_logs history for the item and basic progress calculation using local queries (in JS).

Sprint 3 — NFC registration + scan handling (3–6 days)
- Integrate react-native-nfc-manager. Implement Register NFC Tag flow on item detail.
- Implement scanning UX: when app is foregrounded and a tag is presented, match tag_uid to nfc_tags table and insert an action_log with source='nfc'.
- Implement basic background scanning support (Android Intent handler) to the extent Expo + NFC lib allows; if not possible in the managed workflow, switch temporarily to a dev client build.
- Test on physical Android device and iterate.

Sprint 4 — Labels, goals, views, and export/import (3–6 days)
- Implement label_types/labels UI and label assignments in local DB.
- Implement goals UI and local goal resolution logic for daily/weekly goals (compute progress from action_logs).
- Add JSON export/import to snapshot local DB to file (for cloud migration later).

Sprint 5 — Polish, tests, and plan for cloud transition (2–4 days)
- Add unit tests for DAOs and core logic (progress resolution, behavior merging).
- Document migration steps to Postgres/Supabase and create a placeholder migration for Postgres.
- Dogfood local app; collect UX changes and migration decisions.

Total: 2–4 weeks depending on intensity. The goal is a working Android-only app with NFC and a stable local schema that we can port to the cloud when ready.

Claude Code session list (Android-local-first) — one feature per session

Principles
- One file or small coherent change per session. Start each session by pasting src/types/index.ts to the model.
- Provide acceptance criteria and a small test plan.
- Commit after every successful session.

Sessions (1–3 hours each)
1. CLAUDE.md + repo skeleton
   - Files: CLAUDE.md, README.md
2. Expo app scaffold
   - Files: apps/mobile/App.tsx, package.json (scripts)
3. Migrations: migration_001_init.sql + migrate.js
   - Files: /migrations/sqlite/migration_001_init.sql, scripts/migrate.js
4. SQLite DAO: items DAO
   - Files: apps/mobile/src/db/itemsDao.ts
5. Items list UI + create item form
   - Files: apps/mobile/src/screens/Dashboard.tsx
6. Action log write on tap
   - Files: apps/mobile/src/lib/actions.ts
7. behavior_types seed + merge helper
   - Files: migrations seed, apps/mobile/src/lib/behavior.ts
8. Item detail + history UI
   - Files: apps/mobile/src/screens/ItemDetail.tsx
9. NFC register flow (UI)
   - Files: apps/mobile/src/screens/ItemDetail.tsx (NFC parts)
10. NFC scan handler (foreground)
   - Files: apps/mobile/src/lib/nfc.ts
11. NFC background intent wiring (AndroidManifest changes) — if using managed workflow, outline steps and implement managed-dev-client build files
   - Files: android/app/src/main/AndroidManifest.xml (or expo config)
12. Labels UI + DAO
   - Files: apps/mobile/src/db/labelsDao.ts, apps/mobile/src/screens/Labels.tsx
13. Goals UI + progress computation
   - Files: apps/mobile/src/db/goalsDao.ts, apps/mobile/src/screens/Goals.tsx
14. Export/Import JSON snapshot
   - Files: apps/mobile/src/lib/export.ts
15. Tests + polish
   - Files: jest config, tests for DAOs and core logic

Migration path to Supabase/Postgres (later)

- Keep all SQL migrations under /migrations. Make migration_001_init.sql SQLite-compatible. Add migration_002_postgres.sql when you port to Postgres (data types and JSON functions adjusted).
- When you are ready to sync to cloud:
  1) Run tests and export JSON snapshot from local app.
  2) Create Supabase project and apply Postgres migrations.
  3) Import snapshot via an import script that maps SQLite TEXT JSON fields to Postgres JSONB columns.
  4) Turn on RLS and move scheduled jobs (pg_cron) or Edge Functions.

Why this plan minimizes risk

- No cloud lock-in in Phase 1. You can iterate UX and schema locally until you are confident.
- Behavior_types table gives central definitions without forcing normalization of per-item behavior instances.
- SQLite local-first allows rapid iterations and easy snapshot/export for cloud migration.

Next immediate actions (15–30 minutes)

1) Confirm you want Android-only local-first and I will overwrite dev-plan.md to this Android-local-first version (done).
2) I will generate migration_001_init.sql (SQLite) and the migrate.js runner. Do you want me to create those files now? 

