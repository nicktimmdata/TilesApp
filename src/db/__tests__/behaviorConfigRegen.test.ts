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

  test('pd-intent populates behavior_config["per-log-fields"].intent', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-intent', 'u', 'Disney rides', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
             VALUES ('it-intent', 'pd-intent', 'habit', '2026-05-20T00:00:00.000Z')`);

    await regenBehaviorConfig('it-intent');

    const row = db.prepare(`SELECT behavior_config FROM items WHERE id = 'it-intent'`).get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config['per-log-fields']).toBeDefined();
    expect(config['per-log-fields'].intent).toBe('habit');
  });

  test('pd-tracker_cadences populates behavior_config["per-log-fields"].tracker_cadences as array', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-cad', 'u', 'Multi-cad', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
             VALUES ('it-cad', 'pd-tracker_cadences', '["daily","weekly"]', '2026-05-20T00:00:00.000Z')`);

    await regenBehaviorConfig('it-cad');

    const row = db.prepare(`SELECT behavior_config FROM items WHERE id = 'it-cad'`).get() as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config['per-log-fields'].tracker_cadences).toEqual(['daily', 'weekly']);
  });
});

// R4 chokepoint — itemsDao.createItem + writePath.recordAction must regen
// behavior_config automatically so UI writers don't have to remember. NS-5
// "constraints in code". This test exercises BOTH chokepoints end-to-end
// WITHOUT calling regenBehaviorConfig explicitly.
describe('R4 chokepoint — implicit regen on write paths', () => {
  test('createItem + recordAction(pd-recurrence) populates behavior_config without explicit regen', async () => {
    // Seed via itemsDao.createItem (createItem itself does NOT regen — fresh
    // item has zero item_properties, regen would clobber any explicit
    // behavior_config legacy seed). The real chokepoint effect lands on the
    // recordAction below, where the pd-recurrence write projects through
    // PD_TO_BEHAVIOR_KEY and triggers regen as the last tx statement.
    const itemsDao = await import('../itemsDao');
    itemsDao.__setTestDb(
      betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof itemsDao.__setTestDb>[0]
    );

    const item = await itemsDao.createItem({
      user_id: 'local-user',
      name: 'chokepoint-recurrence',
      behaviors: ['scheduled'],
    });

    const rule = [{ id: 'rule-cp1', freq: 'daily' }];
    await writePath.recordAction({
      item_id: item.id,
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-recurrence', value_json: rule }],
    });

    // NO explicit regenBehaviorConfig call. The chokepoint must enforce it.
    const row = db
      .prepare('SELECT behavior_config FROM items WHERE id = ?')
      .get(item.id) as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config.scheduled).toBeDefined();
    expect(config.scheduled.recurrence).toEqual(rule);

    itemsDao.__clearTestDb();
  });

  test('recordAction(pd-count_target) reflects in behavior_config without explicit regen', async () => {
    const itemsDao = await import('../itemsDao');
    itemsDao.__setTestDb(
      betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof itemsDao.__setTestDb>[0]
    );

    const item = await itemsDao.createItem({
      user_id: 'local-user',
      name: 'chokepoint-count',
      behaviors: ['scheduled', 'count-bounded'],
    });

    await writePath.recordAction({
      item_id: item.id,
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-count_target', value_num: 7 }],
    });

    const row = db
      .prepare('SELECT behavior_config FROM items WHERE id = ?')
      .get(item.id) as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config['count-bounded']).toBeDefined();
    expect(config['count-bounded'].count_target).toBe(7);

    itemsDao.__clearTestDb();
  });

  test('lifecycle-only recordAction (no fields) is a no-op for behavior_config', async () => {
    // Lifecycle branch writes one action_logs row but does NOT touch
    // item_properties — so a regen call here is harmless (idempotent) and
    // produces the same behavior_config as before. We just confirm it doesn't
    // throw or corrupt state.
    const itemsDao = await import('../itemsDao');
    itemsDao.__setTestDb(
      betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof itemsDao.__setTestDb>[0]
    );

    const item = await itemsDao.createItem({
      user_id: 'local-user',
      name: 'chokepoint-lifecycle',
      behaviors: [],
    });
    const before = db
      .prepare('SELECT behavior_config FROM items WHERE id = ?')
      .get(item.id) as { behavior_config: string };

    await writePath.recordAction({
      item_id: item.id,
      user_id: 'local-user',
      source: 'manual',
      behavior: null,
      lifecycle_payload: { reason: 'test_lifecycle' },
    });

    const after = db
      .prepare('SELECT behavior_config FROM items WHERE id = ?')
      .get(item.id) as { behavior_config: string };
    expect(after.behavior_config).toBe(before.behavior_config);

    itemsDao.__clearTestDb();
  });

  test('non-PD-mapped fields (pd-tap, pd-actioned_at) do NOT clobber legacy behavior_config seed', async () => {
    // Regression: writePath.recordAction's chokepoint guard must only fire
    // regen when at least one written field projects through PD_TO_BEHAVIOR_KEY.
    // Otherwise a tap-log (pd-tap + pd-actioned_at, both non-PD-mapped) will
    // overwrite an item's legacy direct behavior_config seed (e.g., the
    // {scheduled: {slots, rule_id, interval_ms}} shapes used by tapDispatcher
    // tests) with '{}' — because regenBehaviorConfig has no skip-if-unchanged
    // and unconditionally rewrites behavior_config from item_properties.
    const seed = { scheduled: { slots: [{ kind: 'specific', hhmm: '07:00' }], rule_id: 'rule-x', interval_ms: 86400000 } };
    db.exec(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
       VALUES ('it-legacy', 'local-user', 'legacy-seed',
               '["scheduled"]', '${JSON.stringify(seed).replace(/'/g, "''")}', 0, '2026-05-16T00:00:00.000Z')`
    );

    await writePath.recordAction({
      item_id: 'it-legacy',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-tap', value_text: '1' },
        { property_def_id: 'pd-actioned_at', value_date: '2026-05-20T12:00:00.000Z' },
      ],
    });

    const row = db
      .prepare('SELECT behavior_config FROM items WHERE id = ?')
      .get('it-legacy') as { behavior_config: string };
    const config = JSON.parse(row.behavior_config);
    expect(config).toEqual(seed);
  });
});

