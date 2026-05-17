// Mock expo-sqlite (and its react-native transitive deps) which can't load in Jest node env.
// getDatabase is never called when __setTestDb is active; the mock just satisfies module load.
jest.mock('../../db/db', () => ({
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
} from '../../db/__tests__/testDbHelper';
import * as objectSettingsDao from '../../db/objectSettingsDao';
import * as objectsDao from '../../db/objectsDao';
import { PRECEDENCE, resolveUiSetting } from '../uiSettingsResolver';

function seedItem(db: DB, id: string): void {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
}

describe('uiSettingsResolver', () => {
  let db: DB;

  beforeEach(async () => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectSettingsDao.__setTestDb(adapter as unknown as Parameters<typeof objectSettingsDao.__setTestDb>[0]);
    objectsDao.__setTestDb(adapter as unknown as Parameters<typeof objectsDao.__setTestDb>[0]);
    seedItem(db, 'it-1');
    await objectsDao.create({ id: 'obj-1', type: 'dashboard', name: 'D' });
  });

  afterEach(() => {
    objectSettingsDao.__clearTestDb();
    objectsDao.__clearTestDb();
    db.close();
  });

  test('returns default when no setting exists', async () => {
    const v = await resolveUiSetting<string>({
      key: 'unset_key',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('fallback');
  });

  test('per-(item × object) override wins over item-only', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: 'obj-1', value_text: 'item-and-object' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-and-object');
  });

  test('item-only wins over object-only when no per-(item × object) override exists', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-only');
  });

  test('object-only used when no item override exists', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object-only');
  });

  test('value_num returns as number', async () => {
    await objectSettingsDao.upsert({ key: 'thresh', item_id: 'it-1', object_id: null, value_num: 7 });
    const v = await resolveUiSetting<number>({
      key: 'thresh',
      ctx: { item_id: 'it-1', object_id: null },
      default: 0,
    });
    expect(v).toBe(7);
  });

  test('value_json returns as parsed object', async () => {
    await objectSettingsDao.upsert({
      key: 'cfg',
      item_id: 'it-1',
      object_id: null,
      value_json: { mode: 'auto' },
    });
    const v = await resolveUiSetting<{ mode: string }>({
      key: 'cfg',
      ctx: { item_id: 'it-1', object_id: null },
      default: { mode: 'manual' },
    });
    expect(v).toEqual({ mode: 'auto' });
  });

  test('custom PRECEDENCE for a key takes effect', async () => {
    PRECEDENCE['object_first_key'] = ['object', 'item', 'default'];
    await objectSettingsDao.upsert({ key: 'object_first_key', item_id: 'it-1', object_id: null, value_text: 'item' });
    await objectSettingsDao.upsert({ key: 'object_first_key', item_id: null, object_id: 'obj-1', value_text: 'object' });
    const v = await resolveUiSetting<string>({
      key: 'object_first_key',
      ctx: { item_id: 'it-1', object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object');
    delete PRECEDENCE['object_first_key'];
  });

  test('ctx missing item_id skips item sources without failing', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: null, object_id: 'obj-1', value_text: 'object-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { object_id: 'obj-1' },
      default: 'fallback',
    });
    expect(v).toBe('object-only');
  });

  test('ctx missing object_id skips object sources without failing', async () => {
    await objectSettingsDao.upsert({ key: 'k', item_id: 'it-1', object_id: null, value_text: 'item-only' });
    const v = await resolveUiSetting<string>({
      key: 'k',
      ctx: { item_id: 'it-1' },
      default: 'fallback',
    });
    expect(v).toBe('item-only');
  });
});
