import { applyMigrations, freshMigratedDb, MIGRATION_FILES, openTestDb } from './testDbHelper';

describe('migration round-trip', () => {
  test('all migrations apply forward on a clean DB without error', () => {
    const db = freshMigratedDb();
    expect(() => db.exec('SELECT 1')).not.toThrow();
    db.close();
  });

  describe('migration 004 — renames + B′ tables', () => {
    test('behavior_types.schema is renamed to schema_json (column gone, new column present)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{ name: string }>;
      const names = cols.map((c) => c.name);
      expect(names).toContain('schema_json');
      expect(names).not.toContain('schema');
      db.close();
    });

    test('seeded behavior_types rows survive the rename (column data preserved)', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT id, name, schema_json FROM behavior_types WHERE name = 'list'")
        .get() as { id: string; name: string; schema_json: string | null };
      expect(row).toBeDefined();
      expect(row.id).toBe('bt-list');
      // schema column was NULL in migration_002 — preserved as NULL after rename.
      expect(row.schema_json).toBeNull();
      db.close();
    });

    test('views table is renamed to app_views (old name absent, new name present)', () => {
      const db = freshMigratedDb();
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>;
      const names = tables.map((t) => t.name);
      expect(names).toContain('app_views');
      expect(names).not.toContain('views');
      db.close();
    });

    test('property_defs table exists with expected columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        [
          'allowed_kinds',
          'allowed_values',
          'created_at',
          'defaulted_active_kinds',
          'id',
          'is_system',
          'name',
          'type',
          'validation',
        ].sort()
      );
      expect(byName.id.type).toBe('TEXT');
      expect(byName.name.notnull).toBe(1);
      expect(byName.allowed_kinds.notnull).toBe(1);
      expect(byName.allowed_kinds.dflt_value).toBe("'[]'");
      expect(byName.defaulted_active_kinds.dflt_value).toBe("'[]'");
      db.close();
    });

    test('property_defs.name has a UNIQUE constraint', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-a', 'duplicated', 'text', '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO property_defs (id, name, type, created_at)
                 VALUES ('pd-b', 'duplicated', 'text', '2026-05-16T00:00:00.000Z')`)
      ).toThrow(/UNIQUE/);
      db.close();
    });

    test('item_properties table exists with composite PK on (item_id, property_def_id)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(item_properties)`).all() as Array<{
        name: string;
        type: string;
        pk: number;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        ['item_id', 'property_def_id', 'updated_at', 'value_date', 'value_json', 'value_num', 'value_text'].sort()
      );
      // pk > 0 means part of primary key; the two PK columns will have pk in {1, 2}.
      expect(byName.item_id.pk).toBeGreaterThan(0);
      expect(byName.property_def_id.pk).toBeGreaterThan(0);
      expect(byName.value_num.pk).toBe(0);
      db.close();
    });
  });
});
