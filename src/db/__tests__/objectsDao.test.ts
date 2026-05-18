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
import * as objectsDao from '../objectsDao';

describe('objectsDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
  });

  afterEach(() => {
    objectsDao.__clearTestDb();
    db.close();
  });

  test('create round-trips and getById returns the row', async () => {
    const obj = await objectsDao.create({
      id: 'obj-home',
      type: 'dashboard',
      name: 'Home',
      user_id: null,
    });
    expect(obj.type).toBe('dashboard');
    expect(obj.name).toBe('Home');
    expect(await objectsDao.getById('obj-home')).toEqual(obj);
  });

  test('list returns all rows; list({type}) filters', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D1' });
    await objectsDao.create({ id: 'obj-2', type: 'mode', name: 'M1' });
    await objectsDao.create({ id: 'obj-3', type: 'dashboard', name: 'D2' });
    const all = await objectsDao.list();
    const testIds = all.map((o) => o.id).filter((id) => ['obj-1', 'obj-2', 'obj-3'].includes(id));
    expect(testIds.sort()).toEqual(['obj-1', 'obj-2', 'obj-3']);
    expect((await objectsDao.list({ type: 'dashboard' })).map((o) => o.id).sort()).toEqual([
      'obj-1',
      'obj-3',
    ]);
    expect((await objectsDao.list({ type: 'mode' })).map((o) => o.id)).toEqual(['obj-2']);
  });

  test('update changes name', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'Old' });
    await objectsDao.update('obj-1', { name: 'New' });
    const row = await objectsDao.getById('obj-1');
    expect(row?.name).toBe('New');
  });

  test('delete removes the row', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectsDao.delete('obj-1');
    expect(await objectsDao.getById('obj-1')).toBeNull();
  });

  test('getById returns null for unknown id', async () => {
    expect(await objectsDao.getById('obj-missing')).toBeNull();
  });
});
