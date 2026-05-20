import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from '../../db/__tests__/testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }),
}));
jest.mock('../../db/db', () => ({
  getDatabase: jest.fn(() => { throw new Error('use test seam'); }),
}));

import * as propertyDefsDao from '../../db/propertyDefsDao';
import * as itemsDao from '../../db/itemsDao';
import { resolveLogFields } from '../logFieldsResolve';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  propertyDefsDao.__setTestDb(adapter as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
  itemsDao.__setTestDb?.(adapter as Parameters<NonNullable<typeof itemsDao.__setTestDb>>[0]);
});

afterAll(() => {
  propertyDefsDao.__clearTestDb();
  itemsDao.__clearTestDb?.();
  db.close();
});

describe('resolveLogFields', () => {
  test('returns empty when item has no tracked_properties', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-no-fields', 'u', 'Plain', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const fields = await resolveLogFields('it-no-fields');
    expect(fields).toEqual([]);
  });

  test('returns LogFieldDef[] in tracked_properties order', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-disney', 'u', 'Disney rides', '["per-log-fields"]',
                     '{"per-log-fields":{"tracked_properties":["pd-ride_count","pd-mood","pd-notes"]}}',
                     0, '2026-05-20T00:00:00.000Z')`);
    db.exec(`INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
      ('pd-ride_count', 'ride_count', 'number', '{"fieldType":"number","unit":"rides"}', NULL, '["regular"]', '[]', 0, 'it-disney', 1, '2026-05-20T00:00:00.000Z'),
      ('pd-mood',       'mood',       'number', '{"fieldType":"scale","min":1,"max":5}', NULL, '["regular"]', '[]', 0, 'it-disney', 1, '2026-05-20T00:00:00.000Z')`);

    const fields = await resolveLogFields('it-disney');

    expect(fields).toHaveLength(3);
    expect(fields[0].property_def_id).toBe('pd-ride_count');
    expect(fields[0].fieldType).toBe('number');
    expect(fields[0].config).toEqual({ type: 'number', unit: 'rides' });
    expect(fields[0].source).toBe('scoped');
    expect(fields[1].property_def_id).toBe('pd-mood');
    expect(fields[1].fieldType).toBe('scale');
    expect(fields[1].config).toEqual({ type: 'scale', min: 1, max: 5 });
    expect(fields[2].property_def_id).toBe('pd-notes');
    expect(fields[2].fieldType).toBe('text');
    expect(fields[2].source).toBe('system');
  });

  test('skips tracked_properties entries with no matching pd row (silently drops)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-bad', 'u', 'Bad', '["per-log-fields"]',
                     '{"per-log-fields":{"tracked_properties":["pd-does-not-exist","pd-notes"]}}',
                     0, '2026-05-20T00:00:00.000Z')`);
    const fields = await resolveLogFields('it-bad');
    expect(fields).toHaveLength(1);
    expect(fields[0].property_def_id).toBe('pd-notes');
  });
});
