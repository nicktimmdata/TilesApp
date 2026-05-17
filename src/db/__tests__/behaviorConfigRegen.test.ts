import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules that don't load in jest's node env. Both
// writePath (under test for setup) and behaviorConfigCache import
// getDatabase + newId — neither is exercised when __setTestDb is active, but
// module-load still walks them.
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

import * as writePath from '../writePath';
import {
  regenBehaviorConfig,
  __setTestDb as setRegenDb,
  __clearTestDb as clearRegenDb,
} from '../behaviorConfigCache';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  setRegenDb(adapter as unknown as Parameters<typeof setRegenDb>[0]);

  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-r1', 'local-user', 'p',
                   '["scheduled"]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
});

afterAll(() => {
  writePath.__clearTestDb();
  clearRegenDb();
  db.close();
});

describe('regenBehaviorConfig', () => {
  test('pd-recurrence write surfaces in behavior_config.scheduled.recurrence', async () => {
    const rule = [{ id: 'rule-r1', freq: 'daily' }];
    await writePath.recordAction({
      item_id: 'it-r1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-recurrence', value_json: rule }],
    });
    await regenBehaviorConfig('it-r1');
    const row = db
      .prepare("SELECT behavior_config FROM items WHERE id = 'it-r1'")
      .get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config.scheduled).toBeDefined();
    expect(config.scheduled.recurrence).toEqual(rule);
  });

  test('pd-count_target write surfaces in behavior_config.count-bounded.count_target', async () => {
    db.exec(`UPDATE items SET behaviors = '["scheduled","count-bounded"]' WHERE id = 'it-r1'`);
    await writePath.recordAction({
      item_id: 'it-r1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-count_target', value_num: 12 }],
    });
    await regenBehaviorConfig('it-r1');
    const row = db
      .prepare("SELECT behavior_config FROM items WHERE id = 'it-r1'")
      .get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config['count-bounded']).toBeDefined();
    expect(config['count-bounded'].count_target).toBe(12);
  });
});

