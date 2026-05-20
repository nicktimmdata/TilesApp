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
- **Routines with goals** — Drink water 8x/day. Tap each glass. Daily goal of 8 with weekly fallback of 40, plus a custom "Disney trip = 12/day" override that auto-deactivates on its end date.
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
- Item CRUD with the **behaviors** model (`per-log-fields`, `completable`, `scheduled`, etc. — see §4 for the 8-entry user-facing creation picker these compose into per [dec-0017](docs/decisions/0017-user-facing-creation-taxonomy.md))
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
| 1 | **Items are universal** — there is no separate `lists` table. A list is just an item with a `list` behavior. Routines, trackers, habits, tasks, lists, containers — all one table. | Removes a whole category of edge cases. An item can both be a list *and* be tappable as a routine ("did I review my meds list today?"). |
| 2 | **Behaviors: hybrid approach.** Per-item `behavior_config` JSON for instance-specific settings, plus a central `behavior_types` table for canonical metadata, defaults, JSON Schema validation, and UI hints. Labels carry no logic — they only affect appearance and grouping. | Centralized behavior definitions give validation and consistent defaults without normalizing per-item behavior instances into their own table. The clean test: changing a behavior changes how the app *functions*; changing a label changes how it *looks*. |
| 3 | **Memberships are a graph, not a tree.** An item exists once. Lists are *lenses* that observe items, not containers that own them. Amoxicillin can appear under "Medications", "Everyday", *and* "Priority" — same row, three edges in `item_memberships`. Cycle detection (BFS up the parent chain) runs in the DAO before any list-to-list edge is written. | Tapping it from any context fires the same event on the same item. State never diverges between "copies." |
| 4 | **Everything is event-sourced through `action_logs`.** Every tap writes an immutable row. Current state ("period count," "last actioned") is derived by querying the log, never by mutating a field. Domain events (`action_logs`) and system events (entity creation/edits) are different streams — when an audit trail is needed, it goes in a separate `audit_log`, never mixed in. | Free history, free analytics, undo is trivial, and any future trigger source (NFC, widget, webhook, voice) plugs into a system that already exists. |
| 5 | **The three-layer pattern: type → instance → assignment.** Used for labels (`label_types` → `labels` → `label_assignments`). Each layer exists when the thing to its right is *shared* by many things to its left. Goals deliberately do *not* use this pattern — each goal is owned by exactly one item, so the join would be waste. | Renaming a label updates one row, not 40. The corollary keeps the schema honest: don't apply this pattern by analogy when nothing is actually shared. |
| 6 | **Constraints in code, not the database.** Behavior-combination rules ("a checklist can't also be countable at the same level"), label-type rules (`allows_multiple = false`), and cycle detection on list memberships all live in TypeScript validation functions. The DB just stores the data. | These rules will change. Migrations are painful; editing a function is not. |
| 7 | **Display config resolves through a waterfall.** When an item is rendered inside a list, its visible config is composed from most-specific to least-specific: `item_memberships.display_config` → parent list's `behavior_config.list` → the item's own `behavior_config` → behavior-type defaults. The canonical state lives on the item; lists override only what they need. | One item can look different in every list it appears in, while every tap still hits the same canonical row. Display variation never causes state divergence. |

---

## 4. The Data Schema

> **Column-level schema lives in [`docs/data-model.md`](docs/data-model.md)** — Mermaid diagram + paste-ready DBML block (with status notes for current vs S6.5 proposed shape) + entity blurbs. Update there when migrations land. This section keeps the **design rationale** behind the columns: why each table exists, what invariants it carries, what NOT to normalize until a query demands it. SQL DDL is intentionally not duplicated here.

### User-facing creation picker (8 entries)

Eight distinct entries in the "+ New" picker; each maps to a backend behavior composition. Locked per [dec-0017](docs/decisions/0017-user-facing-creation-taxonomy.md) (accepted 2026-05-15). Full table w/ composition extensions + user mental model lives in [`docs/data-model.md`](docs/data-model.md) §"User-facing creation picker"; condensed view here:

| Picker entry | Default behaviors | Intent |
|---|---|---|
| **Note** | _(text only)_ | — |
| **To-Do** | `completable` | — |
| **Calendar Event** | `scheduled` (single) + `alertable` | — |
| **List** | `list` | — |
| **Reminder** | _(UX route — creates Note + `alertable`)_ | — |
| **Routine** | `scheduled + completable` | — (schedule is differentiator) |
| **Tracker** | `per-log-fields` | `pd-intent=tracker` |
| **Habit** | `per-log-fields` | `pd-intent=habit` |

Routine / Tracker / Habit = recurring-event intent split within the 8-entry picker (per [dec-0015 Amendment 2026-05-15](docs/decisions/0015-intent-routine-tracker-habit-split.md)). Trackers + Habits share `per-log-fields`; `pd-intent` property (single value, `tracker XOR habit`, user-picked at creation, editable) is the distinguisher. Goal-presence does NOT make a Tracker into a Habit (bird-watching tracker w/ "100 species this year" goal stays a Tracker). Intent does not compose on one item; for both surfaces, create two items and nest via `item_memberships`. Habit-only features (streaks, accountability, progress-to-target) and Tracker-only features (trigger correlation, heatmaps, life-list) gate by `pd-intent`.

**`loggable` behavior DROPPED** (dec-0017 lock #5): tap-to-log = pass-through dispatch over composed behaviors (`completable` / `countable` / `per-log-fields`), gated by gesture-context (right-half tap, NFC, log button) per [dec-0014 Amendment 2026-05-15](docs/decisions/0014-item-property-storage-architecture.md).

**Behavior catalog post-reshape (8 behaviors):** `scheduled`, `completable`, `list`, `alertable`, `countable`, `date-bounded`, `count-bounded`, `per-log-fields`. (`recurring_habit` + `checklist` + `loggable` DROPPED; `list` seed BLOCKED on brainstorm "List behavior — full management surface" per Window B story 24.)

### The `items` row

`behavior_config` example for a 3x/day routine (denormalized read cache per dec-0014 R′; canonical values live as `pd-*` `property_defs` w/ `field_set` events):
```json
{
  "scheduled":       { "recurrence": "daily", "slots": ["08:00", "14:00", "20:00"] },
  "alertable":       { "threshold_hours": 20, "channels": ["push"] }
}
```

### The `behavior_types` row

**Behavior merging:** when creating or displaying an item, merge `default_config` from the item's `behavior_types` entries with the item's per-instance `behavior_config`. Per-item values override defaults.

**Per-behavior UI surfaces.** Beyond `ui_schema` (which drives config forms), each behavior eventually contributes two render fragments tied to the gesture model (CLAUDE.md → Design → Interaction model):

1. **Quick details (back-side of a row/tile)** — shown via long-press. `scheduled` shows streak/period count (for recurring) or time-remaining (for single-event); `alertable` shows next-fire + last ack; `countable` shows running totals; `per-log-fields` shows latest captured field values; etc.
2. **Full detail / dashboard view** — shown via the left-half tap. The item's full screen, with reporting and editing surfaces shaped by the behavior (a routine's calendar/streak vs. a date-timer's countdown UI vs. a list's child status grid; trackers and habits further specialize the `per-log-fields` surface per `pd-intent`).

These don't live in the schema — they belong in a per-behavior render registry (TBD, likely keyed on `behavior_types.name` with composable fragments when an item has multiple behaviors). The gesture wiring lands in S4 with stubbed destinations; per-behavior surfaces fill in across later milestones.

**When (not) to normalize behaviors into their own table.** Today, per-item behavior data lives in `items.behavior_config` JSON. Promote to a dedicated `item_behaviors` table only when concrete pressure forces it:

- A query that filters or sorts on a behavior key is on a hot path and an expression/GIN index isn't enough.
- Behavior instances need their own lifecycle (audit, permissions, sharing across items).
- `behavior_config` JSON is large enough to cause TOAST/WAL pressure on frequent updates.
- Validation rules require row-level constraints the JSON can't express.

Until one of those is true, the JSON column wins on iteration speed. The migration path is non-disruptive when the time comes: add `item_behaviors(item_id, behavior_name, config)`, backfill from existing `behavior_config` keys, write to both tables during a transition window, then deprecate the JSON keys. No data loss, no downtime.

### The `item_memberships` row

**Cycle detection (app-layer).** Because lists can contain other lists (Everyday → Medications → Amoxicillin), adding a membership edge where the child is itself a `list` item must run a cycle check first: walk up from `parent_id` through existing memberships and reject the write if `child_id` appears in the ancestry. This is BFS up the parent chain, runs on writes only, and lives in the DAO/validation layer — not the database.

**Display-config resolution waterfall.** When an item is rendered inside a list, its visible config is resolved from most-specific to least-specific:

1. `item_memberships.display_config` — overrides for this item *in this list context*
2. parent list item's `behavior_config.list` — defaults for items shown in this list
3. child item's own `behavior_config` — the canonical config on the item
4. behavior-type defaults — fallback from `behavior_types.default_config`

This is what lets the same Amoxicillin item show "compact, count only" inside Everyday but "full card with notes" inside Medications, while a single tap from any context still writes one row to `action_logs` for the same item.

### The `goals` row

**No junction table.** Goals attach to items via `item_id` directly. Each goal is owned by exactly one item — there's no shared "goal definition" to protect against update anomalies, so the three-layer pattern that earned its keep on labels would be waste here.

**Active-goal resolution** happens in code at *read* time — for a given period, return the goal whose `direction` favors it (highest if `higher`, lowest if `lower`) among rows whose date window includes `now()`. The "Disney goal" naturally falls out when its `ends_at` passes. Nothing to clean up.

**Multiple goals per item, per period.** Water can have a daily goal of 8, a weekly goal of 40, and a date-bounded "Disney trip" daily goal of 12 — all rows in this table. Resolution per (item, period) picks one winner, but the others remain queryable for analytics ("did I hit my Disney goal on March 28?" is computable months later because the bounds are preserved).

### The `action_logs` row

**Why `behavior` is on every log row.** An item can have multiple behaviors (e.g. `['scheduled', 'completable', 'alertable']`). The log row records *which* behavior triggered, so a `scheduled` tap and a `completable` mark-done on the same item are distinguishable in history and analytics.

**Why `source_list_id` is optional.** It's the lens (list) the user was viewing when they tapped — useful for "do I take my meds more reliably from Everyday or from Priority?" Pure analytics, never affects correctness, never required by the write path.

### The `nfc_tags` row

(Schema in `docs/data-model.md`. Today the model is 1:1 — one tag binds to one item; multi-binding is a backlog item, not yet earned.)

### The `property_defs` row

**Global property registry** (S6.5 NEW per dec-0014 B′). Named typed values that behaviors reference by `name` (via `behavior_types.required_properties` / `optional_properties` once S6.6 lands the column reseed). Per dec-0019 / ADR 0019 reframe, `cardinality` was dropped — `allowed_kinds` JSON now declares which `items.kind` values can carry the property; `defaulted_active_kinds` is the subset that auto-appears in the default UI. The same `pd-` def is reusable across kinds (e.g. `pd-notes` lives on both `regular` and `occurrence` items — NS-1 win).

Seeded system pds land across S6.6 (regular-kind: `pd-notes`, `pd-checklist`, `pd-recurrence`, `pd-cadence`, …) and S6.7 (occurrence-only: `pd-tap`, `pd-scheduled_at`, `pd-actioned_at`, `pd-aura`, `pd-severity`, …). S6.5 ships the table empty.

### The `item_properties` row

**Per-item value cache** (S6.5 NEW per dec-0014 B′). One row per (item × property_def). Exactly one of `value_text` / `value_num` / `value_date` / `value_json` is populated; the type is determined by the referenced `property_defs.type`. Derived from `action_logs` `field_set` events — rebuildable by dropping the cache and replaying the log (the dec-0014 write-path invariant). S6.5 ships the table empty; S6.6's uniform write path will upsert into it on every `field_set` event.

### Items lineage columns

The five S6.5 additions on `items`:

- `kind` — enum `regular` | `occurrence`, NOT NULL DEFAULT `regular`. Replaces the dropped `is_template` flag (template intent migrates to a side table in S6.7).
- `cloned_from_id` — FK to `items.id`. Immediate source clone OR parent of a materialized occurrence (kind disambiguates).
- `origin_id` — FK to `items.id`. Root of the lineage chain OR parent definition of a materialized occurrence.
- `original_slot` — ISO 8601 datetime, frozen rule-slot at materialization. NULL for `kind=regular`, NOT NULL for `kind=occurrence` (CHECK constraint enforces the pairing).
- `tracking_depth` — nullable integer; 1=basic, 2=detailed, etc.

Three new indexes: `idx_items_kind` (dashboard hot read), `idx_items_kind_origin` (calendar children of a parent), `idx_items_origin_id` (lineage aggregate).

No UNIQUE partial index on `(origin_id, original_slot)` — race-safety lives in the materialization handler (lands S6.7) per ADR 0019 Amendment 2026-05-16 (fragment grammar lock).

### The `app_views` row

(Table renamed from `views` in migration 004 — Snowflake reserved-word collision dodge; rationale per `M1-S6.5-prep.md` 2026-05-11 Light decision.)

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

**Per-item UI state goes in `pd-ui-*` property_defs.** When per-item UI preferences need to persist across sessions (aggregate-window selector, sort order, expanded panels, chart type, custom header copy), store them as property_defs with a `pd-ui-` name prefix and `allowed_kinds=[regular]` (or `[regular, occurrence]` if occurrence-context UI prefs apply; cardinality enum dropped per [ADR 0019](docs/decisions/0019-occurrence-as-item.md)). Same write path (`field_set` event), same read path (`item_properties` cache + 1-hop `origin_id` fallback), same lineage semantics as domain properties. Default state = in-memory React (zero cost); promote to `pd-ui-*` only when persistence is needed. Prevents scatter across React state / AsyncStorage / ad-hoc tables when UI prefs accumulate. (Convention locked 2026-05-12 in `conversation-type-behavior-from-stories` story-23 review.)

**`App.tsx` renders the entire route stack; non-top routes use `display: 'none'`.** The in-memory route stack in `App.tsx` keeps every pushed screen mounted — only the top route is visible (others render with `display: 'none'`). Required for state preservation across `push` → `back`: e.g. `CreateItem` pushes `CustomRecurrenceScreen`, which returns by firing `setState` on `CreateItem`. If non-top routes unmount on push, those setState calls land on a dying component and the update is swallowed. (Locked 2026-05-19 commit `5357b96` after M1-S6.13 Phase 7.2 phone smoke surfaced "Done in Custom recurrence didn't update parent chip-state" bug.) Future screens with expensive background work (long polls, video, etc.) should pause when not on top of the stack — check via `stack[stack.length - 1].kind === '<this-route>'` against a `useRef`d stack handle.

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

**DAOs that open their own `withTransactionAsync` must expose a `skipTx?: boolean` flag for tx-composability.** expo-sqlite's `withTransactionAsync` issues a literal `BEGIN`; nested `BEGIN` throws "cannot start a transaction within a transaction." Atomic multi-DAO orchestrators (e.g. CreateItem Save handler running `createItem → createScoped loop → recordAction → applyAssignmentToggle` in one outer `withTransactionAsync`) need DAOs that can run their body without opening their own tx. Pattern:

```ts
export async function fooDao(input: { ...; skipTx?: boolean }): Promise<void> {
  const db = await getDatabase();
  const body = async () => { /* SQL */ };
  if (input.skipTx) {
    await body();
  } else {
    await db.withTransactionAsync(body);
  }
}
```

Today `writePath.recordAction` + `labelsDao.applyAssignmentToggle` carry the flag. Audit task tracked in `docs/backlog.md` Needs-triage `dao_tx_composability_symmetric_skipTx` (2026-05-20 from S6.14 T12 fix; commit `c3855aa`).

---

## 8. Dev Plan — Sprints and Claude Code Sessions

The philosophy: **each session is small enough to fit in one Claude Code conversation, ends with a working app on the phone, and can be tested before the next session starts.** Don't queue up multiple sessions before testing.

The active session ordering lives in **[docs/milestone-plan.md](docs/milestone-plan.md)**. Per-sprint detail lives in `docs/sessions/M{X}-S{Y}-prep.md`. NFC moved earlier than originally planned so a second input source ships before list/label/goal layers depend on it.

**Stop. Use the app for a week.** Notice what's annoying. Those notes become M2.

### Milestone 2 — "Now I know what I actually want"

Don't plan this in detail yet. After a week of real use, M2 might be:
- Saved views / smart lists (the `app_views` table filtering — `filter_config` + `display_config` already designed in §4)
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

*This document is the consolidated source of truth from the design conversation and dev plan. Update it when major decisions change. Keep it under version control.*

*Carried-forward concerns (Needs-triage, build-when items, edge cases, tunables) live in [docs/backlog.md](docs/backlog.md). Architectural decisions — both pending (`status: open`) and resolved — live in [docs/decisions/](docs/decisions/), queryable by `summary:` / `key_locks:` / `open_specifics:` / `status:` / `sprint:` frontmatter (`docs/decisions/README.md` has grep recipes). Mushy "this might be a thing" framings live in [docs/brainstorm-queue.md](docs/brainstorm-queue.md). Behavioral rules and milestone plan live in [CLAUDE.md](CLAUDE.md). Operational workflow + skill catalog in [docs/workflow.md](docs/workflow.md).*
