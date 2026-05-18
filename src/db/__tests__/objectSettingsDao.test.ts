// Mock expo-sqlite (and its react-native transitive deps) which can't load in Jest node env.
// getDatabase is never called when __setTestDb is active; the mock just satisfies module load.
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when __setTestDb is active');
  }),
}));

// expo-crypto (randomUUID) can't run in the Jest node env — mock with a simple counter.
let _idCounter = 0;
jest.mock('../../lib/id', () => ({
  newId: () => `test-id-${++_idCounter}`,
}));

import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from './testDbHelper';
import * as objectSettingsDao from '../objectSettingsDao';
import * as objectsDao from '../objectsDao';

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('objectSettingsDao', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectSettingsDao.__setTestDb(adapter as unknown as Parameters<typeof objectSettingsDao.__setTestDb>[0]);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
  });

  afterEach(() => {
    objectSettingsDao.__clearTestDb();
    objectsDao.__clearTestDb();
    db.close();
  });

  test('upsert + get with item_id scope', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({
      key: 'density',
      item_id: 'it-1',
      object_id: null,
      value_text: 'compact',
    });
    const got = await objectSettingsDao.get({ key: 'density', item_id: 'it-1', object_id: null });
    expect(got?.value_text).toBe('compact');
  });

  test('upsert replaces value for same (key, item_id, object_id)', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({ key: 'density', item_id: 'it-1', object_id: null, value_text: 'compact' });
    await objectSettingsDao.upsert({ key: 'density', item_id: 'it-1', object_id: null, value_text: 'spacious' });
    const got = await objectSettingsDao.get({ key: 'density', item_id: 'it-1', object_id: null });
    expect(got?.value_text).toBe('spacious');
    const all = db
      .prepare(`SELECT COUNT(*) AS c FROM object_settings WHERE item_id = 'it-1'`)
      .get() as { c: number };
    expect(all.c).toBe(1);
  });

  test('upsert with object_id scope only', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectSettingsDao.upsert({
      key: 'theme',
      item_id: null,
      object_id: 'obj-1',
      value_text: 'dark',
    });
    const got = await objectSettingsDao.get({ key: 'theme', item_id: null, object_id: 'obj-1' });
    expect(got?.value_text).toBe('dark');
  });

  test('upsert with both item_id AND object_id (per-(surface × item) override)', async () => {
    seedItem(db, 'it-1');
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
    await objectSettingsDao.upsert({
      key: 'pin',
      item_id: 'it-1',
      object_id: 'obj-1',
      value_num: 1,
    });
    const got = await objectSettingsDao.get({ key: 'pin', item_id: 'it-1', object_id: 'obj-1' });
    expect(got?.value_num).toBe(1);
  });

  test('upsert with value_json round-trips through JSON.stringify/parse', async () => {
    seedItem(db, 'it-1');
    await objectSettingsDao.upsert({
      key: 'cfg',
      item_id: 'it-1',
      object_id: null,
      value_json: { mode: 'auto', threshold: 7 },
    });
    const got = await objectSettingsDao.get({ key: 'cfg', item_id: 'it-1', object_id: null });
    expect(got?.value_json).toEqual({ mode: 'auto', threshold: 7 });
  });

  test('upsert rejects multi-value input (more than one of value_text/value_num/value_json)', async () => {
    seedItem(db, 'it-1');
    await expect(
      objectSettingsDao.upsert({
        key: 'k',
        item_id: 'it-1',
        object_id: null,
        value_text: 'a',
        value_num: 1,
      })
    ).rejects.toThrow(/exactly one/i);
  });

  test('upsert rejects when neither item_id nor object_id set (no scope)', async () => {
    await expect(
      objectSettingsDao.upsert({
        key: 'k',
        item_id: null,
        object_id: null,
        value_text: 'a',
      })
    ).rejects.toThrow(/scope/i);
  });

  test('get returns null when no matching row', async () => {
    seedItem(db, 'it-1');
    expect(await objectSettingsDao.get({ key: 'missing', item_id: 'it-1', object_id: null })).toBeNull();
  });

  test('deleteByItem removes only settings with matching item_id', async () => {
    seedItem(db, 'it-1');
    seedItem(db, 'it-2');
    await objectSettingsDao.upsert({ key: 'k1', item_id: 'it-1', object_id: null, value_text: 'a' });
    await objectSettingsDao.upsert({ key: 'k2', item_id: 'it-2', object_id: null, value_text: 'b' });
    await objectSettingsDao.deleteByItem('it-1');
    expect(await objectSettingsDao.get({ key: 'k1', item_id: 'it-1', object_id: null })).toBeNull();
    expect(
      (await objectSettingsDao.get({ key: 'k2', item_id: 'it-2', object_id: null }))?.value_text
    ).toBe('b');
  });

  test('deleteByObject removes only settings with matching object_id', async () => {
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D1' });
    await objectsDao.create({ id: 'obj-2', type: 'dashboard', name: 'D2' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'a' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-2', value_text: 'b' });
    await objectSettingsDao.deleteByObject('obj-1');
    expect(await objectSettingsDao.get({ key: 'k', item_id: null, object_id: 'obj-1' })).toBeNull();
    expect((await objectSettingsDao.get({ key: 'k', item_id: null, object_id: 'obj-2' }))?.value_text).toBe('b');
  });
});
