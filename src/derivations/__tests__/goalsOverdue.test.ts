import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';
import * as goalsDao from '../../db/goalsDao';
import * as writePath from '../../db/writePath';
import { goalsOverdue } from '../goalsOverdue';
import type { Item } from '../../types';

jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

function makeItem(): Item {
  return { id: 'it-o', user_id: 'u-1', name: 'Water', behaviors: ['per-log-fields'], behavior_config: {}, is_archived: false, created_at: '2026-05-15T00:00:00.000Z' } as Item;
}

describe('goalsOverdue', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-o', 'u-1', 'Water', '["per-log-fields"]', '{}', 0, '2026-05-15T00:00:00.000Z')`);
  });

  afterEach(() => { goalsDao.__clearTestDb(); writePath.__clearTestDb(); db.close(); });

  test('past-period unmet → true', async () => {
    await goalsDao.createGoal({ item_id: 'it-o', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    // No taps on 2026-05-20 — past unmet
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalsOverdue.compute(makeItem(), ctx)).toBe(true);
  });

  test('past-period met → false', async () => {
    await goalsDao.createGoal({ item_id: 'it-o', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    await writePath.recordAction({
      item_id: 'it-o', user_id: 'u-1', source: 'manual', actioned_at: '2026-05-20T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalsOverdue.compute(makeItem(), ctx)).toBe(false);
  });

  test('current period unmet does NOT trigger overdue', async () => {
    await goalsDao.createGoal({ item_id: 'it-o', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    await writePath.recordAction({
      item_id: 'it-o', user_id: 'u-1', source: 'manual', actioned_at: '2026-05-20T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    // 2026-05-21 (current) has no taps. Should NOT trigger overdue.
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalsOverdue.compute(makeItem(), ctx)).toBe(false);
  });

  test('no active goal → false', async () => {
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalsOverdue.compute(makeItem(), ctx)).toBe(false);
  });

  test('goal w/ starts_at in past — only checks since starts_at', async () => {
    await goalsDao.createGoal({
      item_id: 'it-o', user_id: 'u-1', period: 'day', target: 1, direction: 'higher',
      starts_at: '2026-05-20T00:00:00.000Z',
    });
    // 2026-05-19 had no taps but goal didn't exist yet → not overdue
    // 2026-05-20 had no taps → overdue
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    expect(await goalsOverdue.compute(makeItem(), ctx)).toBe(true);
  });
});
