// Mock RN/Expo-native modules that don't load in jest's node env.
jest.mock('expo-crypto', () => ({
  randomUUID: () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    }),
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when __setTestDb is active');
  }),
}));

import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as writePath from '../writePath';
import * as handler from '../materializationHandler';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
  // R4 chokepoint — createItem / recordAction run regen inside their tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  templatesDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
  behaviorConfigCache.__clearTestDb();
}

async function seedParentWithChildren(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>) {
  const parent = await itemsDao.createItem({
    user_id: 'u-1',
    name: 'Vitamin daily',
    behaviors: ['scheduled', 'completable'],
  });
  // Past slot
  const pastChildId = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'rule-x',
    original_slot: '2026-05-15T07:00:00.000Z',
  });
  // Future slot
  const futureChildId = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'rule-x',
    original_slot: '2026-05-19T07:00:00.000Z',
  });
  // Action log on the past child (for the stats=drop test)
  await writePath.recordAction({
    item_id: pastChildId,
    user_id: 'u-1',
    source: 'manual',
    behavior: 'completable',
    actioned_at: '2026-05-15T07:05:00.000Z',
    fields: [{ property_def_id: 'pd-actioned_at', value_date: '2026-05-15T07:05:00.000Z' }],
  });
  return { parent, pastChildId, futureChildId };
}

describe('itemsDao.deleteItem — cascade matrix', () => {
  // The frozen "now" for the boundary between past + future occurrences in
  // these tests. The DAO derives "future" by comparing original_slot > now.
  const NOW = '2026-05-17T12:00:00.000Z';

  test('past=keep, stats=preserve (default): past children stay; future children archived', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId, futureChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'keep', stats: 'preserve', now: NOW });

    const reread = await itemsDao.getItemById(parent.id);
    expect(reread!.is_archived).toBe(true);

    const past = await itemsDao.getItemById(pastChildId);
    expect(past).not.toBeNull();
    expect(past!.is_archived).toBe(false);

    const future = await itemsDao.getItemById(futureChildId);
    expect(future!.is_archived).toBe(true);

    // Stats preserved.
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs.length).toBeGreaterThan(0);

    clearAll();
    db.close();
  });

  test('past=drop, stats=preserve: past children archived; logs kept', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'drop', stats: 'preserve', now: NOW });

    const past = await itemsDao.getItemById(pastChildId);
    expect(past!.is_archived).toBe(true);
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs.length).toBeGreaterThan(0);

    clearAll();
    db.close();
  });

  test('past=drop, stats=drop: past children archived AND logs deleted', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, pastChildId } = await seedParentWithChildren(adapter);

    await itemsDao.deleteItem(parent.id, { past: 'drop', stats: 'drop', now: NOW });

    const past = await itemsDao.getItemById(pastChildId);
    expect(past!.is_archived).toBe(true);
    const logs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE item_id = ?`,
      pastChildId
    );
    expect(logs).toHaveLength(0);

    clearAll();
    db.close();
  });

  test('invalid combo past=keep + stats=drop: throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent } = await seedParentWithChildren(adapter);

    await expect(
      itemsDao.deleteItem(parent.id, { past: 'keep', stats: 'drop', now: NOW })
    ).rejects.toThrow(/past=keep.*stats=preserve/);

    clearAll();
    db.close();
  });

  test('non-recurring item (no children): just archives parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({ user_id: 'u-1', name: 'Buy milk' });
    await itemsDao.deleteItem(todo.id, { past: 'keep', stats: 'preserve', now: NOW });

    const after = await itemsDao.getItemById(todo.id);
    expect(after!.is_archived).toBe(true);

    clearAll();
    db.close();
  });
});
