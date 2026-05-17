import { freshMigratedDb } from './testDbHelper';

describe('migration_014_seed_pd_complete', () => {
  test('seeds pd-complete property_def w/ locked shape', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT * FROM property_defs WHERE id = ?')
      .get('pd-complete') as
      | {
          name: string;
          type: string;
          validation: string | null;
          allowed_kinds: string;
          defaulted_active_kinds: string;
          is_system: number;
        }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.name).toBe('complete');
    expect(row!.type).toBe('number');
    expect(JSON.parse(row!.validation!)).toEqual({ min: 0, max: 1 });
    expect(JSON.parse(row!.allowed_kinds)).toEqual(['regular', 'occurrence']);
    expect(JSON.parse(row!.defaulted_active_kinds)).toEqual(['regular']);
    expect(row!.is_system).toBe(1);
    db.close();
  });
});
