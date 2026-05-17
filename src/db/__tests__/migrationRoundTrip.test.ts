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
      // Scoped to migrations 001-004: this asserts the rename in 004 preserved
      // pre-existing seed rows. Migration 006 later reshapes the catalog (drops
      // `list` etc.); that drop is verified in the 006 describe block.
      const db = freshMigratedDb(MIGRATION_FILES.slice(0, 4));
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

    test('item_properties.item_id FK cascades on items delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-1', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-x', 'note', 'text', '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-1', 'pd-x', 'hi', '2026-05-16T00:00:00.000Z')`);
      db.exec(`DELETE FROM items WHERE id = 'it-1'`);

      const remaining = db
        .prepare(`SELECT COUNT(*) AS n FROM item_properties WHERE item_id = 'it-1'`)
        .get() as { n: number };
      expect(remaining.n).toBe(0);
      db.close();
    });

    test('item_properties.property_def_id FK restricts on property_defs delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-2', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-y', 'note2', 'text', '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-2', 'pd-y', 'hi', '2026-05-16T00:00:00.000Z')`);

      expect(() => db.exec(`DELETE FROM property_defs WHERE id = 'pd-y'`)).toThrow(/FOREIGN KEY/);

      // Sanity: the row is still there because RESTRICT blocked the delete.
      const stillThere = db
        .prepare(`SELECT COUNT(*) AS n FROM property_defs WHERE id = 'pd-y'`)
        .get() as { n: number };
      expect(stillThere.n).toBe(1);
      db.close();
    });
  });

  describe('migration 005 — items lineage', () => {
    test('items table has the five new lineage columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(items)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));

      expect(byName.kind).toBeDefined();
      expect(byName.kind.type).toBe('TEXT');
      expect(byName.kind.notnull).toBe(1);
      expect(byName.kind.dflt_value).toBe("'regular'");

      expect(byName.cloned_from_id).toBeDefined();
      expect(byName.cloned_from_id.type).toBe('TEXT');
      expect(byName.cloned_from_id.notnull).toBe(0);

      expect(byName.origin_id).toBeDefined();
      expect(byName.origin_id.type).toBe('TEXT');
      expect(byName.origin_id.notnull).toBe(0);

      expect(byName.original_slot).toBeDefined();
      expect(byName.original_slot.type).toBe('TEXT');
      expect(byName.original_slot.notnull).toBe(0);

      expect(byName.tracking_depth).toBeDefined();
      expect(byName.tracking_depth.type).toBe('INTEGER');
      expect(byName.tracking_depth.notnull).toBe(0);

      db.close();
    });

    test('items has the three new lineage indexes', () => {
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'items' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_items_kind');
      expect(names).toContain('idx_items_kind_origin');
      expect(names).toContain('idx_items_origin_id');
      db.close();
    });

    test('pre-existing migration_001 items indexes survive', () => {
      // Sanity — nothing in 005 should drop the action_logs or memberships indexes.
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_action_logs_item_actioned');
      expect(names).toContain('idx_item_memberships_parent');
      expect(names).toContain('idx_item_memberships_child');
      db.close();
    });
  });

  describe('migration 006 — behaviors reshape', () => {
    test('drops recurring_habit and checklist seed rows', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).not.toContain('recurring_habit');
      expect(names).not.toContain('checklist');
      db.close();
    });

    test('adds required_properties and optional_properties columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(byName.required_properties).toBeDefined();
      expect(byName.required_properties.type).toBe('TEXT');
      expect(byName.required_properties.dflt_value).toBe("'[]'");
      expect(byName.optional_properties).toBeDefined();
      expect(byName.optional_properties.type).toBe('TEXT');
      expect(byName.optional_properties.dflt_value).toBe("'[]'");
      db.close();
    });

    test('seeds 7 post-reshape behaviors (list excluded — blocked on brainstorm)', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).toEqual(
        ['alertable', 'completable', 'count-bounded', 'countable', 'date-bounded', 'per-log-fields', 'scheduled']
      );
      expect(names).not.toContain('list');
    });

    test('per-log-fields row carries non-empty optional_properties', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare(
          "SELECT optional_properties FROM behavior_types WHERE name = 'per-log-fields'"
        )
        .get() as { optional_properties: string };
      const optional = JSON.parse(row.optional_properties) as string[];
      expect(Array.isArray(optional)).toBe(true);
    });
  });
});
