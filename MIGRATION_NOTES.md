# M1-S6.13 Xb Scheduling — migration audit ledger

Pre-sprint grep of `pd-start_date` / `pd-end_date` / `pd-alert_at` across migrations/, src/, docs/.
Sprint-wrap pass re-greps to confirm every code ref migrated or intentionally retained.

## pd-start_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties JSON)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties JSON)
- migrations/sqlite/migration_008_seed_pd_regular.sql:29 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:17 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:356 (expectedPds)
- src/db/__tests__/writePath.test.ts:84 (writePath test fixture)
- src/db/__tests__/writePath.test.ts:97 (writePath test assertion)

## pd-end_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties)
- migrations/sqlite/migration_008_seed_pd_regular.sql:30 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:18 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:357 (expectedPds)

## pd-alert_at (NO code refs — ADR-only drop)

- docs/decisions/0018-notification-trigger-architecture.md (lines 10, 17, 53, 99 — body text; reframed by 2026-05-19 amendment)

## docs/data-model.md (drift target — Phase 6)

- :121 (scheduled behavior optional_properties)
- :125 (date-bounded behavior required_properties)
- :202 (pd-start_date row)
- :203 (pd-end_date row)
