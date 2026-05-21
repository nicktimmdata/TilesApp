import { Asset } from 'expo-asset';
import { getDatabase } from './db';

interface Migration {
  name: string;
  asset: number;
  /**
   * When true (default), the runner wraps the SQL in withTransactionAsync.
   * Set false for the SQLite copy-and-swap pattern (and any other migration
   * that needs to toggle a connection-level PRAGMA). Contract:
   *
   *   - When to set `false`: the migration needs to toggle a connection-level
   *     PRAGMA (e.g. `foreign_keys=OFF` for ALTER-via-rebuild), which SQLite
   *     treats as a no-op inside a transaction.
   *
   *   - .sql file responsibility: when `wrapInTransaction: false`, the .sql
   *     file MUST contain its own `BEGIN; ... COMMIT;` to maintain atomicity,
   *     PLUS any required PRAGMA toggles wrapping the BEGIN/COMMIT pair
   *     (PRAGMA before BEGIN, restore after COMMIT). For copy-and-swap also
   *     assert `pragma_foreign_key_check` is empty inside the BEGIN/COMMIT
   *     (SQLite's RAISE() is trigger-only, so the canonical pattern is a
   *     temp table with `CHECK (violation_count = 0)` — see mig 018 step 8).
   *     A non-empty result will fail the INSERT and roll back the migration.
   *
   *   - Replay safety: see the defensive comment near runner line ~70 (the
   *     `wrapInTransaction === false` branch in runMigrations below). The
   *     runner cannot atomically bind the SQL execution to the `_migrations`
   *     INSERT in this mode, so a crash between the two can leave the
   *     schema migrated but unrecorded. Migrations using
   *     `wrapInTransaction: false` MUST be idempotent or replay-safe
   *     (e.g. CREATE TABLE IF NOT EXISTS, or detect the post-migration
   *     shape and exit early).
   */
  wrapInTransaction?: boolean;
}

// Append-only. Never edit a migration after it has run on a device — add a new
// numbered file (002, 003, ...) and a new entry below.
const MIGRATIONS: Migration[] = [
  { name: '001_init', asset: require('../../migrations/sqlite/migration_001_init.sql') },
  { name: '002_seed_behavior_types', asset: require('../../migrations/sqlite/migration_002_seed_behavior_types.sql') },
  { name: '003_seed_label_types', asset: require('../../migrations/sqlite/migration_003_seed_label_types.sql') },
  { name: '004_b_prime_tables_and_renames', asset: require('../../migrations/sqlite/migration_004_b_prime_tables_and_renames.sql') },
  { name: '005_items_lineage', asset: require('../../migrations/sqlite/migration_005_items_lineage.sql') },
  { name: '006_behaviors_reshape', asset: require('../../migrations/sqlite/migration_006_behaviors_reshape.sql') },
  { name: '007_action_logs_reshape', asset: require('../../migrations/sqlite/migration_007_action_logs_reshape.sql') },
  { name: '008_seed_pd_regular', asset: require('../../migrations/sqlite/migration_008_seed_pd_regular.sql') },
  { name: '008b_seed_pd_occurrence', asset: require('../../migrations/sqlite/migration_008b_seed_pd_occurrence.sql') },
  { name: '009_lt_scope_label', asset: require('../../migrations/sqlite/migration_009_lt_scope_label.sql') },
  { name: '010_templates', asset: require('../../migrations/sqlite/migration_010_templates.sql') },
  { name: '011_action_logs_idempotency_index', asset: require('../../migrations/sqlite/migration_011_action_logs_idempotency_index.sql') },
  { name: '012_ui_objects', asset: require('../../migrations/sqlite/migration_012_ui_objects.sql') },
  { name: '013_people', asset: require('../../migrations/sqlite/migration_013_people.sql') },
  { name: '014_seed_pd_complete', asset: require('../../migrations/sqlite/migration_014_seed_pd_complete.sql') },
  { name: '015_expand_pd_tap_actioned_at_kinds', asset: require('../../migrations/sqlite/migration_015_expand_pd_tap_actioned_at_kinds.sql') },
  { name: '016_seed_practice_organizer', asset: require('../../migrations/sqlite/migration_016_seed_practice_organizer.sql') },
  { name: '017_pd_datetime_collapse', asset: require('../../migrations/sqlite/migration_017_pd_datetime_collapse.sql') },
  // 018 toggles PRAGMA foreign_keys around a copy-and-swap of property_defs;
  // PRAGMA foreign_keys cannot toggle inside a transaction, so this migration
  // runs raw and uses BEGIN/COMMIT inside the .sql file to stay atomic.
  { name: '018_property_defs_ownership', asset: require('../../migrations/sqlite/migration_018_property_defs_ownership.sql'), wrapInTransaction: false },
  { name: '019_goals_skip_reason', asset: require('../../migrations/sqlite/migration_019_goals_skip_reason.sql') },
];

async function loadSql(assetModule: number): Promise<string> {
  const asset = Asset.fromModule(assetModule);
  await asset.downloadAsync();
  if (!asset.localUri) {
    throw new Error('Migration asset has no localUri after download');
  }
  const res = await fetch(asset.localUri);
  return await res.text();
}

export async function runMigrations(): Promise<void> {
  const db = await getDatabase();

  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL);'
  );

  const appliedRows = await db.getAllAsync<{ name: string }>(
    'SELECT name FROM _migrations'
  );
  const applied = new Set(appliedRows.map((r) => r.name));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    const sql = await loadSql(migration.asset);
    if (migration.wrapInTransaction === false) {
      // Migration manages its own atomicity (PRAGMA toggles can't run inside a
      // transaction). The .sql file is responsible for BEGIN/COMMIT.
      //
      // NOTE: when wrapInTransaction=false, the runner cannot atomically bind
      // the SQL execution to the _migrations INSERT — they run in separate
      // transactions (the mig's own BEGIN/COMMIT, then a separate runAsync).
      // If the process dies between them, the schema migration applied but
      // went unrecorded; on next launch the runner replays the same SQL file.
      // Migrations using wrapInTransaction=false MUST be idempotent or
      // replay-safe (e.g., guard with CREATE TABLE IF NOT EXISTS, or check
      // for the post-migration shape before mutating). The wrap=true path
      // doesn't have this gap because both writes commit together.
      // See migration 018 for the canonical example.
      await db.execAsync(sql);
      await db.runAsync(
        'INSERT INTO _migrations (name, applied_at) VALUES (?, ?)',
        migration.name,
        new Date().toISOString()
      );
    } else {
      await db.withTransactionAsync(async () => {
        await db.execAsync(sql);
        await db.runAsync(
          'INSERT INTO _migrations (name, applied_at) VALUES (?, ?)',
          migration.name,
          new Date().toISOString()
        );
      });
    }
  }
}
