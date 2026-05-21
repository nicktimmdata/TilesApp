// Pure-Node test helper for the migration round-trip + constraint tests.
// Reads .sql files from migrations/sqlite/ and applies them in order to an
// in-memory better-sqlite3 DB. NOT used by production runtime — production
// loads .sql files as Metro assets via src/db/migrate.ts.

import Database, { type Database as DB } from 'better-sqlite3';
import * as fs from 'fs';
import * as path from 'path';

const MIGRATIONS_DIR = path.join(__dirname, '..', '..', '..', 'migrations', 'sqlite');

// Filenames in apply order. Must stay in sync with src/db/migrate.ts MIGRATIONS array.
// Append one entry per new migration file as Tasks 2-3 land them.
export const MIGRATION_FILES: readonly string[] = [
  'migration_001_init.sql',
  'migration_002_seed_behavior_types.sql',
  'migration_003_seed_label_types.sql',
  'migration_004_b_prime_tables_and_renames.sql',
  'migration_005_items_lineage.sql',
  'migration_006_behaviors_reshape.sql',
  'migration_007_action_logs_reshape.sql',
  'migration_008_seed_pd_regular.sql',
  'migration_008b_seed_pd_occurrence.sql',
  'migration_009_lt_scope_label.sql',
  'migration_010_templates.sql',
  'migration_011_action_logs_idempotency_index.sql',
  'migration_012_ui_objects.sql',
  'migration_013_people.sql',
  'migration_014_seed_pd_complete.sql',
  'migration_015_expand_pd_tap_actioned_at_kinds.sql',
  'migration_016_seed_practice_organizer.sql',
  'migration_017_pd_datetime_collapse.sql',
  'migration_018_property_defs_ownership.sql',
  'migration_019_goals_skip_reason.sql',
];

export function openTestDb(): DB {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  return db;
}

export function applyMigrations(db: DB, files: readonly string[] = MIGRATION_FILES): void {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    db.exec(sql);
  }
}

export function freshMigratedDb(files: readonly string[] = MIGRATION_FILES): DB {
  const db = openTestDb();
  applyMigrations(db, files);
  return db;
}

// Test-only adapter — presents the expo-sqlite Async surface used by DAOs
// (runAsync / getFirstAsync / getAllAsync / withTransactionAsync) backed by
// a better-sqlite3 instance.
//
// withTransactionAsync uses explicit BEGIN/COMMIT/ROLLBACK because
// better-sqlite3's `transaction()` wrapper does not await async fn bodies
// — the outer await resumes before the inner microtasks drain, causing
// partial writes. Production uses expo-sqlite's real withTransactionAsync
// which does await correctly. This adapter is test-only.
//
// Callers MUST cast on injection due to DAO modules typing __setTestDb
// against the full SQLiteDatabase surface:
//   writePath.__setTestDb(
//     betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof writePath.__setTestDb>[0]
//   );
export function betterSqliteAsExpoApiAdapter(better: DB): {
  runAsync: (sql: string, ...params: unknown[]) => Promise<void>;
  getFirstAsync: <T>(sql: string, ...params: unknown[]) => Promise<T | null>;
  getAllAsync: <T>(sql: string, ...params: unknown[]) => Promise<T[]>;
  withTransactionAsync: (fn: () => Promise<void>) => Promise<void>;
} {
  return {
    runAsync: async (sql, ...params) => {
      better.prepare(sql).run(...(params as never[]));
    },
    getFirstAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return (better.prepare(sql).get(...(params as never[])) as T) ?? null;
    },
    getAllAsync: async <T,>(sql: string, ...params: unknown[]) => {
      return better.prepare(sql).all(...(params as never[])) as T[];
    },
    withTransactionAsync: async (fn) => {
      better.exec('BEGIN');
      try {
        await fn();
        better.exec('COMMIT');
      } catch (err) {
        better.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
