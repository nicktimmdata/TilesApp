import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';
import * as goalsDao from '../../db/goalsDao';
import * as writePath from '../../db/writePath';
import { attendancePct } from '../lib/attendancePct';
import type { Item } from '../../types';

jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

function makeItem(): Item {
  return { id: 'it-a', user_id: 'u-1', name: 'Water', behaviors: ['per-log-fields'], behavior_config: {}, is_archived: false, created_at: '2026-05-15T00:00:00.000Z' } as Item;
}

describe('attendancePct', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-a', 'u-1', 'Water', '["per-log-fields"]', '{}', 0, '2026-05-15T00:00:00.000Z')`);
  });

  afterEach(() => { goalsDao.__clearTestDb(); writePath.__clearTestDb(); db.close(); });

  test('30-day range: 3/6 days met → 3/6 (range clamped to item.created_at=2026-05-15)', async () => {
    const goal = await goalsDao.createGoal({ item_id: 'it-a', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    // Days 15, 17, 19 met. Days 16, 18, 20 not met. Default goal has no starts_at,
    // so clamp falls back to item.created_at=2026-05-15 → 6 days (15-20), 3 met.
    for (const day of ['2026-05-15', '2026-05-17', '2026-05-19']) {
      await writePath.recordAction({
        item_id: 'it-a', user_id: 'u-1', source: 'manual', actioned_at: `${day}T10:00:00.000Z`,
        fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
      });
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    const pct = await attendancePct(makeItem(), ctx, {
      start: '2026-05-14T00:00:00.000Z',
      end:   '2026-05-20T23:59:59.999Z',
    }, goal);
    expect(pct).toBeCloseTo(3 / 6);
  });

  test('empty range → 0', async () => {
    const goal = await goalsDao.createGoal({ item_id: 'it-a', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    const pct = await attendancePct(makeItem(), ctx, {
      start: '2026-05-25T00:00:00.000Z',
      end:   '2026-05-24T23:59:59.999Z',  // end < start = empty
    }, goal);
    expect(pct).toBe(0);
  });

  test('null goal → 0', async () => {
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    const pct = await attendancePct(makeItem(), ctx, {
      start: '2026-05-14T00:00:00.000Z',
      end:   '2026-05-20T23:59:59.999Z',
    }, null);
    expect(pct).toBe(0);
  });

  test('multi-goal: uses passed goal, not whichever getActiveGoal resolves', async () => {
    // Repro for s7_phone_smoke #8 (100% → 25% after 2nd goal added).
    // Weekly goal w/ explicit starts_at=2026-05-19 + 1 tap on 2026-05-19 →
    // weekly attendance = 1/1 weeks = 100%. Then a daily goal w/ NULL starts_at
    // is added (would be the dao-resolved active goal). Calling attendancePct
    // with the WEEKLY goal must still compute weekly-shape (1/1 = 100%), not
    // the daily-shape result (~14%, 1 tap over 7 daily periods).
    const weekly = await goalsDao.createGoal({
      item_id: 'it-a', user_id: 'u-1', period: 'week', target: 1, direction: 'higher',
      starts_at: '2026-05-19T00:00:00.000Z', is_default: false,
    });
    await goalsDao.createGoal({
      item_id: 'it-a', user_id: 'u-1', period: 'day', target: 1, direction: 'higher',
      is_default: true,
    });
    await writePath.recordAction({
      item_id: 'it-a', user_id: 'u-1', source: 'manual',
      actioned_at: '2026-05-19T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    const pct = await attendancePct(
      makeItem(),
      ctx,
      { start: '2026-04-22T00:00:00.000Z', end: '2026-05-21T23:59:59.999Z' },
      weekly
    );
    // Clamp to 2026-05-19. asof in week of Monday 2026-05-18. 1 weekly period
    // bound = met (single tap 2026-05-19 inside the same week). 1/1 = 1.0.
    expect(pct).toBeCloseTo(1.0);
  });

  test('range clamped to goal.starts_at — new goal does not dilute w/ pre-existing zeros', async () => {
    // Goal starts 2026-05-19 (2 days before asof). Item created 2026-05-15.
    // 30-day attendance window: 2026-04-22 to 2026-05-21.
    // Without clamp: 30 period-starts, only 2 hits possible → small %.
    // With clamp: 3 period-starts (2026-05-19, 20, 21), 2 met = 2/3 = 0.667.
    const goal = await goalsDao.createGoal({
      item_id: 'it-a', user_id: 'u-1', period: 'day', target: 1, direction: 'higher',
      starts_at: '2026-05-19T00:00:00.000Z', is_default: false,
    });
    await writePath.recordAction({
      item_id: 'it-a', user_id: 'u-1', source: 'manual', actioned_at: '2026-05-19T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    await writePath.recordAction({
      item_id: 'it-a', user_id: 'u-1', source: 'manual', actioned_at: '2026-05-20T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
    });
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T20:00:00.000Z' };
    const pct = await attendancePct(makeItem(), ctx, {
      start: '2026-04-22T00:00:00.000Z',
      end:   '2026-05-21T23:59:59.999Z',
    }, goal);
    // Clamped to 2026-05-19 → 2026-05-21 = 3 days; 2 met = 2/3.
    expect(pct).toBeCloseTo(2 / 3, 4);
  });
});
