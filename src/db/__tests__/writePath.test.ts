import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules that don't load in jest's node env. writePath
// imports getDatabase (expo-sqlite -> react-native) and newId (expo-crypto)
// — neither is exercised when the test seam is used, but module-load
// resolution still walks them. Mocking these is a TEST-boundary concession,
// not a production change.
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
import * as behaviorConfigCache from '../behaviorConfigCache';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  // R4 chokepoint — recordAction now calls regenBehaviorConfig inside its tx,
  // so the regen test seam must be wired too.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
  // Seed one item for the tests below.
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-w1', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
});

afterAll(() => {
  writePath.__clearTestDb();
  behaviorConfigCache.__clearTestDb();
  db.close();
});

describe('recordAction', () => {
  test('zero-field call writes zero rows (and returns no log_ids)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [],
    });
    const after = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    expect(after - before).toBe(0);
    expect(result.log_ids).toEqual([]);
    expect(result.occurrence_id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test('single text field writes one field_set row + upserts item_properties', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [{ property_def_id: 'pd-notes', value_text: 'felt sluggish' }],
    });
    expect(result.log_ids).toHaveLength(1);
    const log = db
      .prepare('SELECT * FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as Record<string, unknown>;
    expect(log.event_type).toBe('field_set');
    expect(log.property_def_id).toBe('pd-notes');
    expect(log.value_text).toBe('felt sluggish');
    expect(log.occurrence_id).toBe(result.occurrence_id);

    const prop = db
      .prepare('SELECT value_text FROM item_properties WHERE item_id = ? AND property_def_id = ?')
      .get('it-w1', 'pd-notes') as { value_text: string };
    expect(prop.value_text).toBe('felt sluggish');
  });

  test('number / date / json types round-trip', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-count_target', value_num: 8 },
        { property_def_id: 'pd-start_datetime', value_json: { at: '2026-06-01T00:00:00.000Z' } },
        { property_def_id: 'pd-recurrence', value_json: [{ id: 'rule-1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] }] },
      ],
    });
    expect(result.log_ids).toHaveLength(3);
    expect(new Set(result.log_ids).size).toBe(3);

    const numLog = db
      .prepare("SELECT value_num FROM action_logs WHERE id = ?")
      .get(result.log_ids[0]) as { value_num: number };
    expect(numLog.value_num).toBe(8);

    const dtProp = db
      .prepare("SELECT value_json FROM item_properties WHERE property_def_id = 'pd-start_datetime' AND item_id = 'it-w1'")
      .get() as { value_json: string };
    expect(JSON.parse(dtProp.value_json)).toEqual({ at: '2026-06-01T00:00:00.000Z' });

    const jsonProp = db
      .prepare("SELECT value_json FROM item_properties WHERE property_def_id = 'pd-recurrence' AND item_id = 'it-w1'")
      .get() as { value_json: string };
    expect(JSON.parse(jsonProp.value_json)).toEqual([{ id: 'rule-1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] }]);
  });

  test('all rows in one call share one occurrence_id', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      fields: [
        { property_def_id: 'pd-notes', value_text: 'a' },
        { property_def_id: 'pd-cadence', value_text: 'daily' },
      ],
    });
    const occs = db
      .prepare(`SELECT DISTINCT occurrence_id FROM action_logs WHERE id IN (?, ?)`)
      .all(result.log_ids[0], result.log_ids[1]) as Array<{ occurrence_id: string }>;
    expect(occs).toHaveLength(1);
    expect(occs[0].occurrence_id).toBe(result.occurrence_id);
  });

  test('lifecycle_payload writes exactly one lifecycle row (fields ignored)', async () => {
    const result = await writePath.recordAction({
      item_id: 'it-w1',
      user_id: 'local-user',
      source: 'manual',
      lifecycle_payload: { action: 'archived', reason: 'aged_out' },
      fields: [{ property_def_id: 'pd-notes', value_text: 'should be ignored' }],
    });
    expect(result.log_ids).toHaveLength(1);
    const log = db
      .prepare('SELECT event_type, payload, property_def_id, value_text FROM action_logs WHERE id = ?')
      .get(result.log_ids[0]) as { event_type: string; payload: string; property_def_id: string | null; value_text: string | null };
    expect(log.event_type).toBe('lifecycle');
    expect(JSON.parse(log.payload)).toEqual({ action: 'archived', reason: 'aged_out' });
    expect(log.property_def_id).toBeNull();
    expect(log.value_text).toBeNull();
  });
});

