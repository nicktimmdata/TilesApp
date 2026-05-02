import * as SQLite from 'expo-sqlite';

const DB_NAME = 'tiles.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// SQLite ships with foreign_keys OFF by default; the pragma is per-connection,
// so we re-enable it on every open. See CONTEXT.md §7.
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON;');
      return db;
    })();
  }
  return dbPromise;
}
