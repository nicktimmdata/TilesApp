// Mock expo-sqlite (and its react-native transitive deps) which can't load in Jest node env.
// getDatabase is never called when __setTestDb is active; the mock just satisfies module load.
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when __setTestDb is active');
  }),
}));

import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as itemPeopleDao from '../itemPeopleDao';
import * as peopleDao from '../peopleDao';
import type { RoleName } from '../../types';

const ALL_ROLES: RoleName[] = ['owner', 'editor', 'logger', 'viewer', 'subject', 'actor'];

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('itemPeopleDao', () => {
  let db: DB;

  beforeEach(async () => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemPeopleDao.__setTestDb(adapter as unknown as Parameters<typeof itemPeopleDao.__setTestDb>[0]);
    peopleDao.__setTestDb(adapter as unknown as Parameters<typeof peopleDao.__setTestDb>[0]);
    seedItem(db, 'it-1');
    await peopleDao.create({ id: 'p-alice', display_name: 'Alice', is_self: false });
  });

  afterEach(() => {
    itemPeopleDao.__clearTestDb();
    peopleDao.__clearTestDb();
    db.close();
  });

  test('assign + queryByItem round-trip', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toEqual([
      expect.objectContaining({ item_id: 'it-1', person_id: 'p-alice', role: 'subject' }),
    ]);
  });

  test('assign is idempotent — duplicate assign does not throw, row count stays 1', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toHaveLength(1);
  });

  test('one item × 6 roles × mixed people round-trips', async () => {
    await peopleDao.create({ id: 'p-bob', display_name: 'Bob', is_self: false });
    await itemPeopleDao.assign('it-1', 'person-self', 'owner');
    await itemPeopleDao.assign('it-1', 'person-self', 'actor');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-bob', 'editor');
    await itemPeopleDao.assign('it-1', 'p-bob', 'logger');
    await itemPeopleDao.assign('it-1', 'p-bob', 'viewer');
    const rows = await itemPeopleDao.queryByItem('it-1');
    const roleByPerson: Record<string, string[]> = {};
    for (const r of rows) {
      (roleByPerson[r.person_id] ??= []).push(r.role);
    }
    expect(roleByPerson['person-self'].sort()).toEqual(['actor', 'owner']);
    expect(roleByPerson['p-alice']).toEqual(['subject']);
    expect(roleByPerson['p-bob'].sort()).toEqual(['editor', 'logger', 'viewer']);
    expect(rows).toHaveLength(6);
  });

  test('assign throws on invalid role (CHECK constraint)', async () => {
    await expect(
      itemPeopleDao.assign('it-1', 'p-alice', 'foobar' as RoleName)
    ).rejects.toThrow(/CHECK/);
  });

  test('unassign removes one (item, person, role) row only', async () => {
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-1', 'p-alice', 'actor');
    await itemPeopleDao.unassign('it-1', 'p-alice', 'subject');
    const rows = await itemPeopleDao.queryByItem('it-1');
    expect(rows).toEqual([
      expect.objectContaining({ person_id: 'p-alice', role: 'actor' }),
    ]);
  });

  test('queryByPerson returns all items × roles for a person', async () => {
    seedItem(db, 'it-2');
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-2', 'p-alice', 'owner');
    const rows = await itemPeopleDao.queryByPerson('p-alice');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => `${r.item_id}:${r.role}`).sort()).toEqual([
      'it-1:subject',
      'it-2:owner',
    ]);
  });

  test('queryByRole returns all (item, person) pairs for that role', async () => {
    seedItem(db, 'it-2');
    await peopleDao.create({ id: 'p-bob', display_name: 'Bob', is_self: false });
    await itemPeopleDao.assign('it-1', 'p-alice', 'subject');
    await itemPeopleDao.assign('it-2', 'p-bob', 'subject');
    await itemPeopleDao.assign('it-1', 'p-bob', 'owner');
    const rows = await itemPeopleDao.queryByRole('subject');
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => `${r.item_id}:${r.person_id}`).sort()).toEqual([
      'it-1:p-alice',
      'it-2:p-bob',
    ]);
  });

  test('unassign on missing row is no-op (does not throw)', async () => {
    await expect(itemPeopleDao.unassign('it-1', 'p-alice', 'subject')).resolves.toBeUndefined();
  });
});
