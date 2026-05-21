import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';
import * as goalsDao from '../../db/goalsDao';
import * as writePath from '../../db/writePath';
import { goalProgressPct } from '../goalProgressPct';
import type { Item } from '../../types';

jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

function makeItem(): Item {
  return { id: 'it-p', user_id: 'u-1', name: 'Water', behaviors: ['per-log-fields'], behavior_config: {}, is_archived: false, created_at: '2026-05-20T00:00:00.000Z' } as Item;
}

describe('goalProgressPct', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-p', 'u-1', 'Water', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
  });

  afterEach(() => { goalsDao.__clearTestDb(); writePath.__clearTestDb(); db.close(); });

  test('higher direction: count/target', async () => {
    await goalsDao.createGoal({ item_id: 'it-p', user_id: 'u-1', period: 'day', target: 8, direction: 'higher', is_default: true });
    for (let i = 0; i < 3; i++) {
      await writePath.recordAction({
        item_id: 'it-p', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T0${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalProgressPct.compute(makeItem(), ctx)).toBeCloseTo(0.375);
  });

  test('higher direction: clamps to 1 when exceeded', async () => {
    await goalsDao.createGoal({ item_id: 'it-p', user_id: 'u-1', period: 'day', target: 2, direction: 'higher', is_default: true });
    for (let i = 0; i < 5; i++) {
      await writePath.recordAction({
        item_id: 'it-p', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T0${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalProgressPct.compute(makeItem(), ctx)).toBe(1);
  });

  test('lower direction: 1 - count/target (closer to 0 = better)', async () => {
    await goalsDao.createGoal({ item_id: 'it-p', user_id: 'u-1', period: 'day', target: 4, direction: 'lower', is_default: true });
    for (let i = 0; i < 2; i++) {
      await writePath.recordAction({
        item_id: 'it-p', user_id: 'u-1', source: 'manual',
        actioned_at: `2026-05-21T0${i}:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalProgressPct.compute(makeItem(), ctx)).toBeCloseTo(0.5);
  });

  test('no active goal → 0', async () => {
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalProgressPct.compute(makeItem(), ctx)).toBe(0);
  });

  test('zero target — defensive (returns 0, no NaN)', async () => {
    await goalsDao.createGoal({ item_id: 'it-p', user_id: 'u-1', period: 'day', target: 0, direction: 'higher', is_default: true });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalProgressPct.compute(makeItem(), ctx)).toBe(0);
  });
});
