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
