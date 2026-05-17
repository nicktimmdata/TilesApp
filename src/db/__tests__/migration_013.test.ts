import { freshMigratedDb } from './testDbHelper';

const ALL_ROLES = ['owner', 'editor', 'logger', 'viewer', 'subject', 'actor'] as const;

describe('migration_013_people', () => {
  test('creates people table w/ expected columns', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(people)').all() as Array<{
      name: string;
      type: string;
      notnull: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['id']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['display_name']).toMatchObject({ type: 'TEXT', notnull: 1 });
    expect(byName['color']).toMatchObject({ notnull: 0 });
    expect(byName['user_id']).toMatchObject({ notnull: 0 });
    expect(byName['is_self']).toMatchObject({ type: 'INTEGER', notnull: 1 });
    expect(byName['created_at']).toMatchObject({ type: 'TEXT', notnull: 1 });
    db.close();
  });

  test('creates item_people table w/ composite PK', () => {
    const db = freshMigratedDb();
    const cols = db.prepare('PRAGMA table_info(item_people)').all() as Array<{
      name: string;
      pk: number;
    }>;
    const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
    expect(byName['item_id'].pk).toBe(1);
    expect(byName['person_id'].pk).toBe(2);
    expect(byName['role'].pk).toBe(3);
    db.close();
  });

  test('seeds person-self row', () => {
    const db = freshMigratedDb();
    const row = db.prepare('SELECT * FROM people WHERE id = ?').get('person-self') as
      | { display_name: string; is_self: number; user_id: string | null }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.display_name).toBe('Me');
    expect(row!.is_self).toBe(1);
    expect(row!.user_id).toBeNull();
    db.close();
  });

  test('item_people accepts all six valid roles', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    for (const role of ALL_ROLES) {
      db.prepare(
        `INSERT INTO item_people (item_id, person_id, role, created_at)
         VALUES ('it-1', 'person-self', ?, '2026-05-17T00:00:00.000Z')`
      ).run(role);
    }
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people WHERE item_id = ?').get('it-1')).toEqual({ c: 6 });
    db.close();
  });

  test('item_people rejects an invalid role via CHECK constraint', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(() =>
      db.prepare(
        `INSERT INTO item_people (item_id, person_id, role, created_at)
         VALUES ('it-1', 'person-self', 'foobar', '2026-05-17T00:00:00.000Z')`
      ).run()
    ).toThrow(/CHECK/);
    db.close();
  });

  test('item_people.item_id FK cascades on items hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO item_people (item_id, person_id, role, created_at)
       VALUES ('it-1', 'person-self', 'owner', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM items WHERE id = 'it-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people').get()).toEqual({ c: 0 });
    db.close();
  });

  test('item_people.person_id FK cascades on people hard-delete', () => {
    const db = freshMigratedDb();
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('it-1', 'u-1', 'I1', '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO people (id, display_name, color, user_id, is_self, created_at)
       VALUES ('p-1', 'Alice', NULL, NULL, 0, '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(
      `INSERT INTO item_people (item_id, person_id, role, created_at)
       VALUES ('it-1', 'p-1', 'subject', '2026-05-17T00:00:00.000Z')`
    ).run();
    db.prepare(`DELETE FROM people WHERE id = 'p-1'`).run();
    expect(db.prepare('SELECT COUNT(*) AS c FROM item_people').get()).toEqual({ c: 0 });
    db.close();
  });
});
