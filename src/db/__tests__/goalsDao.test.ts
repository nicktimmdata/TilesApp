import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules that don't load in jest's node env. goalsDao
// imports getDatabase (expo-sqlite -> react-native) and newId (expo-crypto)
// — neither is exercised when the test seam is used, but module-load
// resolution still walks them. Mocking is a TEST-boundary concession, not a
// production change.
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

import * as goalsDao from '../goalsDao';
import * as writePath from '../writePath';

describe('goalsDao.createGoal', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-1', 'u-1', 'Water', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
  });

  afterEach(() => {
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db.close();
  });

  test('writes goal row + lifecycle event in one transaction', async () => {
    const goal = await goalsDao.createGoal({
      item_id: 'it-1',
      user_id: 'u-1',
      period: 'day',
      target: 8,
      direction: 'higher',
      is_default: true,
      excused_mode_enabled: false,
    });
    expect(goal.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(goal.item_id).toBe('it-1');
    expect(goal.period).toBe('day');
    expect(goal.target).toBe(8);
    expect(goal.direction).toBe('higher');
    expect(goal.is_default).toBe(true);
    expect(goal.excused_mode_enabled).toBe(false);

    // goals row written.
    const row = db.prepare(`SELECT * FROM goals WHERE id = ?`).get(goal.id) as {
      item_id: string; period: string; target: number; direction: string;
      is_default: number; excused_mode_enabled: number;
    };
    expect(row).toBeDefined();
    expect(row.period).toBe('day');
    expect(row.target).toBe(8);
    expect(row.is_default).toBe(1);
    expect(row.excused_mode_enabled).toBe(0);

    // lifecycle event written.
    const logRow = db.prepare(`SELECT event_type, payload FROM action_logs WHERE item_id = 'it-1'`).get() as {
      event_type: string; payload: string;
    };
    expect(logRow.event_type).toBe('lifecycle');
    const p = JSON.parse(logRow.payload);
    expect(p.action).toBe('goal_created');
    expect(p.goal_id).toBe(goal.id);
    expect(p.period).toBe('day');
    expect(p.target).toBe(8);
  });

  test('with date range — starts_at + ends_at persist', async () => {
    const goal = await goalsDao.createGoal({
      item_id: 'it-1',
      user_id: 'u-1',
      name: 'Disney override',
      period: 'day',
      target: 12,
      direction: 'higher',
      starts_at: '2026-05-20T00:00:00.000Z',
      ends_at: '2026-06-02T23:59:59.999Z',
    });
    expect(goal.starts_at).toBe('2026-05-20T00:00:00.000Z');
    expect(goal.ends_at).toBe('2026-06-02T23:59:59.999Z');
    expect(goal.name).toBe('Disney override');
  });
});

describe('goalsDao.updateGoal', () => {
  test('writes goal_updated lifecycle event + applies changes', async () => {
    const db2 = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db2);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db2.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
              VALUES ('it-2', 'u-1', 'Water', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const goal = await goalsDao.createGoal({ item_id: 'it-2', user_id: 'u-1', period: 'day', target: 8, direction: 'higher' });
    const updated = await goalsDao.updateGoal({
      goal_id: goal.id, user_id: 'u-1', changes: { target: 10, excused_mode_enabled: true },
    });
    expect(updated.target).toBe(10);
    expect(updated.excused_mode_enabled).toBe(true);
    const events = db2.prepare(`SELECT payload FROM action_logs WHERE item_id = 'it-2' AND event_type = 'lifecycle' ORDER BY created_at`).all() as Array<{ payload: string }>;
    expect(events).toHaveLength(2);
    expect(JSON.parse(events[1].payload).action).toBe('goal_updated');
    expect(JSON.parse(events[1].payload).changes).toEqual({ target: 10, excused_mode_enabled: true });
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db2.close();
  });
});

describe('goalsDao.archiveGoal', () => {
  test('writes goal_archived lifecycle event + deletes goals row', async () => {
    const db3 = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db3);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db3.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
              VALUES ('it-3', 'u-1', 'Water', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const goal = await goalsDao.createGoal({ item_id: 'it-3', user_id: 'u-1', period: 'day', target: 8, direction: 'higher' });
    await goalsDao.archiveGoal({ goal_id: goal.id, user_id: 'u-1' });
    const row = db3.prepare(`SELECT id FROM goals WHERE id = ?`).get(goal.id);
    expect(row).toBeUndefined();
    const events = db3.prepare(`SELECT payload FROM action_logs WHERE item_id = 'it-3' AND event_type = 'lifecycle' ORDER BY created_at`).all() as Array<{ payload: string }>;
    expect(JSON.parse(events[1].payload).action).toBe('goal_archived');
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db3.close();
  });
});

describe('goalsDao.getActiveGoal', () => {
  test('returns most-specific active goal: dated override wins over default', async () => {
    const db4 = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db4);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db4.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
              VALUES ('it-4', 'u-1', 'Water', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    await goalsDao.createGoal({ item_id: 'it-4', user_id: 'u-1', period: 'day', target: 8, direction: 'higher', is_default: true });
    await goalsDao.createGoal({
      item_id: 'it-4', user_id: 'u-1', period: 'day', target: 12, direction: 'higher',
      starts_at: '2026-05-20T00:00:00.000Z', ends_at: '2026-06-02T23:59:59.999Z',
    });
    const active = await goalsDao.getActiveGoal('it-4', '2026-05-25T12:00:00.000Z');
    expect(active!.target).toBe(12);     // dated override beats default
    const future = await goalsDao.getActiveGoal('it-4', '2026-07-01T12:00:00.000Z');
    expect(future!.target).toBe(8);      // back to default after override ends
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db4.close();
  });
});

describe('goalsDao tx composability — skipTx', () => {
  test('createGoal w/ skipTx=true does not open its own tx', async () => {
    const db5 = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db5);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db5.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
              VALUES ('it-5', 'u-1', 'Water', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    await adapter.withTransactionAsync(async () => {
      await goalsDao.createGoal({ item_id: 'it-5', user_id: 'u-1', period: 'day', target: 8, direction: 'higher', skipTx: true });
    });
    const row = db5.prepare(`SELECT id FROM goals WHERE item_id = 'it-5'`).get();
    expect(row).toBeDefined();
    goalsDao.__clearTestDb();
    writePath.__clearTestDb();
    db5.close();
  });
});
