import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';
import * as goalsDao from '../../db/goalsDao';
import * as writePath from '../../db/writePath';
import { goalMet } from '../goalMet';
import type { Item } from '../../types';

jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

function makeItem(id = 'it-g', behaviors = ['per-log-fields', 'completable']): Item {
  return { id, user_id: 'u-1', name: 'Water', behaviors, behavior_config: {}, is_archived: false, created_at: '2026-05-20T00:00:00.000Z' } as Item;
}

describe('goalMet', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-g', 'u-1', 'Water', '["per-log-fields","completable"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
  });

  afterEach(() => {
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db.close();
  });

  test('higher direction: returns true when count >= target', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 3, direction: 'higher', is_default: true });
    // 3 taps on the test day
    for (let i = 0; i < 3; i++) {
      await writePath.recordAction({
        item_id: 'it-g', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T1${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-21T00:00:00.000Z')).toBe(true);
  });

  test('higher direction: returns false when count < target', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 5, direction: 'higher', is_default: true });
    for (let i = 0; i < 3; i++) {
      await writePath.recordAction({
        item_id: 'it-g', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T1${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-21T00:00:00.000Z')).toBe(false);
  });

  test('lower direction: returns true when count <= target', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 1, direction: 'lower', is_default: true });
    await writePath.recordAction({
      item_id: 'it-g', user_id: 'u-1', source: 'manual',
      actioned_at: '2026-05-21T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-21T00:00:00.000Z')).toBe(true);
  });

  test('lower direction: returns false when count > target', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 1, direction: 'lower', is_default: true });
    for (let i = 0; i < 3; i++) {
      await writePath.recordAction({
        item_id: 'it-g', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T1${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-21T00:00:00.000Z')).toBe(false);
  });

  test('past period — works for calendar look-back', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 2, direction: 'higher', is_default: true });
    for (let i = 0; i < 2; i++) {
      await writePath.recordAction({
        item_id: 'it-g', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-18T1${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-18T00:00:00.000Z')).toBe(true);
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-17T00:00:00.000Z')).toBe(false); // no taps that day
  });

  test('no active goal — returns false', async () => {
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-21T00:00:00.000Z')).toBe(false);
  });

  test('dated override beats default for the period_start asof', async () => {
    await goalsDao.createGoal({ item_id: 'it-g', user_id: 'u-1', period: 'day', target: 8, direction: 'higher', is_default: true });
    await goalsDao.createGoal({
      item_id: 'it-g', user_id: 'u-1', period: 'day', target: 12, direction: 'higher',
      starts_at: '2026-05-20T00:00:00.000Z', ends_at: '2026-06-02T23:59:59.999Z',
    });
    // 10 taps on a day inside the override window — meets default (>=8) but not override (>=12)
    for (let i = 0; i < 10; i++) {
      await writePath.recordAction({
        item_id: 'it-g', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-25T${String(i).padStart(2,'0')}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-25T23:00:00.000Z' };
    expect(await goalMet.compute(makeItem(), ctx, '2026-05-25T00:00:00.000Z')).toBe(false);  // override wins
  });
});
