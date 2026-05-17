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
import * as peopleDao from '../peopleDao';

describe('peopleDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    peopleDao.__setTestDb(adapter as unknown as Parameters<typeof peopleDao.__setTestDb>[0]);
  });

  afterEach(() => {
    peopleDao.__clearTestDb();
    db.close();
  });

  test('migration_013 seeds person-self; list() returns it', async () => {
    const rows = await peopleDao.list();
    expect(rows).toEqual([
      expect.objectContaining({
        id: 'person-self',
        display_name: 'Me',
        is_self: true,
        user_id: null,
        color: null,
      }),
    ]);
  });

  test('create round-trips and getById returns the row', async () => {
    const p = await peopleDao.create({
      id: 'p-alice',
      display_name: 'Alice',
      color: '#aabbcc',
      user_id: null,
      is_self: false,
    });
    expect(p.display_name).toBe('Alice');
    expect(p.is_self).toBe(false);
    const fetched = await peopleDao.getById('p-alice');
    expect(fetched).toEqual(p);
  });

  test('list returns all rows ordered by created_at ASC', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'A', is_self: false });
    await peopleDao.create({ id: 'p-2', display_name: 'B', is_self: false });
    const rows = await peopleDao.list();
    expect(rows.map((r) => r.id)).toEqual(['person-self', 'p-1', 'p-2']);
  });

  test('update changes display_name + color', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'Old', is_self: false });
    await peopleDao.update('p-1', { display_name: 'New', color: '#112233' });
    const row = await peopleDao.getById('p-1');
    expect(row?.display_name).toBe('New');
    expect(row?.color).toBe('#112233');
  });

  test('delete removes the row', async () => {
    await peopleDao.create({ id: 'p-1', display_name: 'A', is_self: false });
    await peopleDao.delete('p-1');
    expect(await peopleDao.getById('p-1')).toBeNull();
  });

  test('getById returns null for unknown id', async () => {
    expect(await peopleDao.getById('p-missing')).toBeNull();
  });
});
