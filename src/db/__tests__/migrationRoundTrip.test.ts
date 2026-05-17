import { applyMigrations, openTestDb } from './testDbHelper';

describe('test DB helper — sanity check', () => {
  test('applies the three existing migrations against an in-memory DB', () => {
    const db = openTestDb();
    applyMigrations(db, [
      'migration_001_init.sql',
      'migration_002_seed_behavior_types.sql',
      'migration_003_seed_label_types.sql',
    ]);

    const behaviorCount = db
      .prepare('SELECT COUNT(*) AS n FROM behavior_types')
      .get() as { n: number };
    expect(behaviorCount.n).toBe(6);

    db.close();
  });
});
