import { freshMigratedDb } from './testDbHelper';

describe('migration_012_ui_objects', () => {
  test('creates objects table with expected columns', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(objects)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['type']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['name']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['user_id']).toMatchObject({ type: 'TEXT', notnull: 0 });
    expect(byName['created_at']).toMatchObject({ type: 'TEXT', notnull: 1 });
    db.close();
  });

  test('creates object_settings table with nullable item_id + object_id', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(object_settings)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['key']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['value_text']).toMatchObject({ notnull: 0 });
    expect(byName['value_num']).toMatchObject({ type: 'REAL', notnull: 0 });
    expect(byName['value_json']).toMatchObject({ notnull: 0 });
    expect(byName['item_id']).toMatchObject({ notnull: 0 });
    expect(byName['object_id']).toMatchObject({ notnull: 0 });
    db.close();
  });

  test('object_settings.item_id FK cascades on items hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', 'it-1', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(
      db.prepare(`SELECT COUNT(*) AS c FROM object_settings WHERE id = 'os-1'`).get()
    ).toEqual({ c: 1 });
    db.prepare(`DELETE FROM items WHERE id = 'it-1'`).run();
    expect(
      db.prepare(`SELECT COUNT(*) AS c FROM object_settings WHERE id = 'os-1'`).get()
    ).toEqual({ c: 0 });
    db.close();
  });

  test('object_settings.object_id FK cascades on objects hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO objects (id, type, name, user_id, created_at)
       VALUES ('obj-1', 'dashboard', 'Home', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', NULL, 'obj-1', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM objects WHERE id = 'obj-1'`).run();
    expect(
      db.prepare(`SELECT COUNT(*) AS c FROM object_settings WHERE id = 'os-1'`).get()
    ).toEqual({ c: 0 });
    db.close();
  });

  test('object_settings does NOT cascade on items soft-delete (is_archived=1)', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO object_settings (id, key, value_text, item_id, object_id, created_at)
       VALUES ('os-1', 'k', 'v', 'it-1', NULL, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`UPDATE items SET is_archived = 1 WHERE id = 'it-1'`).run();
    expect(
      db.prepare(`SELECT COUNT(*) AS c FROM object_settings WHERE id = 'os-1'`).get()
    ).toEqual({ c: 1 });
    db.close();
  });
});
