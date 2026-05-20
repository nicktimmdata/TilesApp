// Mock RN/Expo-native modules that don't load in jest's node env. This file
// transitively imports itemsDao, templatesDao, writePath, and
// materializationHandler — all import getDatabase (expo-sqlite) and newId
// (expo-crypto). Neither is exercised when the test seam is active, but
// module-load resolution walks them.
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

import * as handler from '../materializationHandler';
import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as writePath from '../writePath';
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

describe('materializationHandler.materializeIfNeeded', () => {
  test('first call materializes a new occurrence child', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
    });

    const child_id = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-7am-daily',
      original_slot: '2026-05-17T07:00:00.000Z',
    });

    const child = await itemsDao.getItemById(child_id);
    expect(child).not.toBeNull();
    expect(child!.kind).toBe('occurrence');
    expect(child!.origin_id).toBe(parent.id);
    expect(child!.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('second call w/ same (origin_id, rule_id, slot) returns SAME child_id (idempotent)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });

    const a = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-x',
      original_slot: '2026-05-17T07:00:00.000Z',
    });
    const b = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-x',
      original_slot: '2026-05-17T07:00:00.000Z',
    });

    expect(b).toBe(a);

    // One child row, one lifecycle:cloned event.
    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    const events = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') = 'materialize_occurrence'
          AND json_extract(payload, '$.rule_id') = ?
          AND json_extract(payload, '$.original_slot') = ?`,
      'rule-x',
      '2026-05-17T07:00:00.000Z'
    );
    expect(events).toHaveLength(1);

    clearAll();
    db.close();
  });

  test('different rule_ids at same slot legitimately produce two children', async () => {
    // Stacked rules: vitamin 7am daily + Tue/Thu extra dose, both fire same slot.
    // Per dec-0019 amendment 2026-05-16 + dec-0023 idempotency key, rule_id
    // discriminates — 2 children, no collision.
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin',
      behaviors: ['scheduled'],
    });
    const c1 = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-daily-7am',
      original_slot: '2026-05-19T07:00:00.000Z',
    });
    const c2 = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-tue-thu-extra',
      original_slot: '2026-05-19T07:00:00.000Z',
    });

    expect(c2).not.toBe(c1);
    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(2);

    clearAll();
    db.close();
  });

  test('race: 2 concurrent calls on same (origin, rule, slot) → 1 child', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });

    const inputs = {
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-race',
      original_slot: '2026-05-17T07:00:00.000Z',
    };

    // Fire both before awaiting either — they enqueue back-to-back on the
    // global Promise chain. Per dec-0023, the queue serializes the scan→
    // clone sequence; the second call sees the first's lifecycle:cloned
    // row and returns its child_id.
    const [a, b] = await Promise.all([
      handler.materializeIfNeeded(inputs),
      handler.materializeIfNeeded(inputs),
    ]);

    expect(b).toBe(a);

    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    const events = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') = 'materialize_occurrence'`
    );
    expect(events).toHaveLength(1);

    clearAll();
    db.close();
  });

  test('race: 10 concurrent calls all return the same child_id', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });
    const inputs = {
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-storm',
      original_slot: '2026-05-17T08:00:00.000Z',
    };

    const results = await Promise.all(
      Array.from({ length: 10 }, () => handler.materializeIfNeeded(inputs))
    );
    expect(new Set(results).size).toBe(1);

    const children = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE origin_id = ? AND kind = 'occurrence'`,
      parent.id
    );
    expect(children).toHaveLength(1);

    clearAll();
    db.close();
  });
});
