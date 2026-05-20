import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }),
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => { throw new Error('use test seam'); }),
}));

import * as writePath from '../writePath';
import * as tapDispatcher from '../tapDispatcher';
import * as itemsDao from '../itemsDao';
import * as actionLogsDao from '../actionLogsDao';
import { logTap } from '../../lib/tapLog';
import type { Item } from '../../types';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  writePath.__setTestDb(adapter as Parameters<typeof writePath.__setTestDb>[0]);
  tapDispatcher.__setTestDb(adapter as Parameters<typeof tapDispatcher.__setTestDb>[0]);
  itemsDao.__setTestDb(adapter as Parameters<typeof itemsDao.__setTestDb>[0]);
  actionLogsDao.__setTestDb(adapter as Parameters<typeof actionLogsDao.__setTestDb>[0]);
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-tap', 'u', 'Disney rides', '["per-log-fields"]',
                   '{"per-log-fields":{"tracked_properties":["pd-ride_count"]}}',
                   0, '2026-05-20T00:00:00.000Z')`);
  db.exec(`INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
    ('pd-ride_count', 'ride_count', 'number', '{"fieldType":"number"}', NULL, '["regular"]', '[]', 0, 'it-tap', 1, '2026-05-20T00:00:00.000Z')`);
});

afterAll(() => {
  writePath.__clearTestDb();
  tapDispatcher.__clearTestDb();
  itemsDao.__clearTestDb();
  actionLogsDao.__clearTestDb();
  db.close();
});

describe('tapLog with promptForFields', () => {
  const item: Item = {
    id: 'it-tap', user_id: 'u', name: 'Disney rides',
    behaviors: ['per-log-fields'],
    behavior_config: { 'per-log-fields': { tracked_properties: ['pd-ride_count'] } },
    is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
  };

  test('calls promptForFields with item + tracked_property_ids', async () => {
    let receivedTracked: string[] | null = null;
    await logTap({
      item,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T12:00:00.000Z',
      promptForFields: async (_it, tracked) => {
        receivedTracked = tracked;
        return [{ property_def_id: 'pd-ride_count', value_num: 12 }];
      },
    });
    expect(receivedTracked).toEqual(['pd-ride_count']);
  });

  test('returned values merge into recordAction (single occurrence_id, fields appended)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await logTap({
      item,
      gesture: 'nfc',
      tap_timestamp: '2026-05-20T13:00:00.000Z',
      promptForFields: async () => [
        { property_def_id: 'pd-ride_count', value_num: 12 },
      ],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('logTap failed');
    const rows = db.prepare('SELECT property_def_id, value_num, value_text, occurrence_id FROM action_logs WHERE occurrence_id = ? ORDER BY id').all(result.occurrence_id) as Array<{ property_def_id: string; value_num: number | null; value_text: string | null; occurrence_id: string }>;
    expect(rows.length).toBe(3);
    expect(rows.map(r => r.property_def_id).sort()).toEqual(['pd-actioned_at', 'pd-ride_count', 'pd-tap']);
    const countRow = rows.find(r => r.property_def_id === 'pd-ride_count')!;
    expect(countRow.value_num).toBe(12);
    expect(new Set(rows.map(r => r.occurrence_id)).size).toBe(1);
    void before;
  });

  test('null return from promptForFields cancels the tap (no rows written)', async () => {
    const before = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    const result = await logTap({
      item,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T14:00:00.000Z',
      promptForFields: async () => null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected cancellation');
    expect(result.reason).toBe('cancelled');
    const after = (db.prepare('SELECT COUNT(*) AS n FROM action_logs').get() as { n: number }).n;
    expect(after).toBe(before);
  });

  test('hook NOT called when tracked_properties is empty (per-log-fields with no fields)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-empty', 'u', 'No fields', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const itemEmpty: Item = {
      id: 'it-empty', user_id: 'u', name: 'No fields',
      behaviors: ['per-log-fields'], behavior_config: {},
      is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
    };
    let called = false;
    const result = await logTap({
      item: itemEmpty,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T15:00:00.000Z',
      promptForFields: async () => { called = true; return []; },
    });
    expect(called).toBe(false);
    expect(result.ok).toBe(true);
  });

  test('hook NOT called when behavior is completable (not per-log-fields)', async () => {
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-todo', 'u', 'Buy milk', '["completable"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    const itemTodo: Item = {
      id: 'it-todo', user_id: 'u', name: 'Buy milk',
      behaviors: ['completable'], behavior_config: {},
      is_archived: false, kind: 'regular', created_at: '2026-05-20T00:00:00.000Z',
    };
    let called = false;
    await logTap({
      item: itemTodo,
      gesture: 'right_half_tap',
      tap_timestamp: '2026-05-20T16:00:00.000Z',
      promptForFields: async () => { called = true; return []; },
    });
    expect(called).toBe(false);
  });
});
