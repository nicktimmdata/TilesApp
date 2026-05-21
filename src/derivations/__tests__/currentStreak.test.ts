import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';
import * as goalsDao from '../../db/goalsDao';
import * as writePath from '../../db/writePath';
import { currentStreak } from '../currentStreak';
import type { Item } from '../../types';

jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

function makeItem(): Item {
  return { id: 'it-s', user_id: 'u-1', name: 'Water', behaviors: ['per-log-fields'], behavior_config: {}, is_archived: false, created_at: '2026-05-01T00:00:00.000Z' } as Item;
}

async function tap(item_id: string, when: string) {
  await writePath.recordAction({
    item_id, user_id: 'u-1', source: 'manual', actioned_at: when,
    fields: [{ property_def_id: 'pd-tap', value_num: 1 }],
  });
}

async function setSkipReasonOnOccurrence(db: DB, item_id: string, original_slot: string, reason: 'wont_do' | 'excused') {
  // Materialize an occurrence row with skip_reason on it. Simulates what
  // QuickActionSheet's Won't-do/Excused button writes via writePath.recordAction
  // (Task 13). For currentStreak tests we side-load the row + the field_set.
  const occ_id = `occ-${original_slot}`;
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, origin_id, original_slot, created_at)
           VALUES ('${occ_id}', 'u-1', 'Water-occ', '[]', '{}', 0, 'occurrence', '${item_id}', '${original_slot}', '${original_slot}')`);
  await writePath.recordAction({
    item_id: occ_id, user_id: 'u-1', source: 'manual', actioned_at: original_slot,
    fields: [{ property_def_id: 'pd-skip_reason', value_text: reason }],
  });
}

describe('currentStreak', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-s', 'u-1', 'Water', '["per-log-fields"]', '{}', 0, '2026-05-01T00:00:00.000Z')`);
  });

  afterEach(() => { goalsDao.__clearTestDb(); writePath.__clearTestDb(); db.close(); });

  test('3 consecutive met days → streak=3', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    await tap('it-s', '2026-05-21T10:00:00.000Z');
    await tap('it-s', '2026-05-20T10:00:00.000Z');
    await tap('it-s', '2026-05-19T10:00:00.000Z');
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(3);
  });

  test('current period met → streak=1 (semantic lock per s7_phone_smoke_findings #3)', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    await tap('it-s', '2026-05-21T10:00:00.000Z');
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T15:00:00.000Z' };
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(1);
  });

  test('miss yesterday → streak=0 (current period not met yet doesn\'t start the count)', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    // No taps anywhere
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(0);
  });

  test('wont_do yesterday breaks streak (always)', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true, excused_mode_enabled: true });
    await tap('it-s', '2026-05-21T10:00:00.000Z');
    await setSkipReasonOnOccurrence(db, 'it-s', '2026-05-20T00:00:00.000Z', 'wont_do');
    await tap('it-s', '2026-05-19T10:00:00.000Z');
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    // 2026-05-21 met (+1=1). 2026-05-20 wont_do → BREAK. Streak = 1.
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(1);
  });

  test('excused yesterday w/ excused_mode_enabled=true → streak continues over it', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true, excused_mode_enabled: true });
    await tap('it-s', '2026-05-21T10:00:00.000Z');
    await setSkipReasonOnOccurrence(db, 'it-s', '2026-05-20T00:00:00.000Z', 'excused');
    await tap('it-s', '2026-05-19T10:00:00.000Z');
    await tap('it-s', '2026-05-18T10:00:00.000Z');
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    // 2026-05-21 met (+1=1). 2026-05-20 excused → CONTINUE. 2026-05-19 met (+1=2). 2026-05-18 met (+1=3). 2026-05-17 no tap → BREAK. Streak = 3.
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(3);
  });

  test('excused yesterday w/ excused_mode_enabled=false → streak breaks (defensive)', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true, excused_mode_enabled: false });
    await tap('it-s', '2026-05-21T10:00:00.000Z');
    await setSkipReasonOnOccurrence(db, 'it-s', '2026-05-20T00:00:00.000Z', 'excused');
    await tap('it-s', '2026-05-19T10:00:00.000Z');
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    // excused row exists but goal.excused_mode_enabled=false → treat as miss → break. Streak = 1.
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(1);
  });

  test('no active goal → 0', async () => {
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(0);
  });

  test('365-day cap — does not loop indefinitely', async () => {
    await goalsDao.createGoal({ item_id: 'it-s', user_id: 'u-1', period: 'day', target: 1, direction: 'higher', is_default: true });
    // Tap every day for 400 days — streak should cap at 365
    const dayMs = 86400_000;
    const start = new Date('2026-05-21T10:00:00.000Z').getTime();
    for (let i = 0; i < 400; i++) {
      await tap('it-s', new Date(start - i * dayMs).toISOString());
    }
    const ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-21T23:00:00.000Z' };
    expect(await currentStreak.compute(makeItem(), ctx)).toBe(365);
  });
});
