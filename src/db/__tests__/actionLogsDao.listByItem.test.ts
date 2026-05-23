import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules — same pattern as writePath.test.ts.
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

import * as actionLogsDao from '../actionLogsDao';

let db: DB;

const ITEM_A = 'it-A';
const ITEM_B = 'it-B';
const USER = 'local-user';

function insertLog(args: {
  id: string;
  item_id: string;
  actioned_at: string;
  event_type?: 'field_set' | 'lifecycle';
  source?: string;
}): void {
  db.prepare(
    `INSERT INTO action_logs
       (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
        source, occurrence_id, property_def_id, value_text, value_num,
        value_date, value_json, payload)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, NULL, NULL, NULL, NULL, NULL)`,
  ).run(
    args.id,
    args.item_id,
    USER,
    args.actioned_at,
    args.actioned_at,
    args.event_type ?? 'field_set',
    args.source ?? 'manual',
    `occ-${args.id}`,
  );
}

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db);
  actionLogsDao.__setTestDb(
    adapter as unknown as Parameters<typeof actionLogsDao.__setTestDb>[0],
  );

  db.exec(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at) VALUES
       ('${ITEM_A}', '${USER}', 'item A', '[]', '{}', 0, '2026-05-01T00:00:00.000Z'),
       ('${ITEM_B}', '${USER}', 'item B', '[]', '{}', 0, '2026-05-01T00:00:00.000Z')`,
  );

  // 5 logs for item A across distinct timestamps (newest last).
  insertLog({ id: 'la-1', item_id: ITEM_A, actioned_at: '2026-05-10T08:00:00.000Z' });
  insertLog({ id: 'la-2', item_id: ITEM_A, actioned_at: '2026-05-11T08:00:00.000Z' });
  insertLog({ id: 'la-3', item_id: ITEM_A, actioned_at: '2026-05-12T08:00:00.000Z' });
  insertLog({ id: 'la-4', item_id: ITEM_A, actioned_at: '2026-05-13T08:00:00.000Z' });
  insertLog({ id: 'la-5', item_id: ITEM_A, actioned_at: '2026-05-14T08:00:00.000Z' });

  // 2 logs for item B — scope guard.
  insertLog({ id: 'lb-1', item_id: ITEM_B, actioned_at: '2026-05-13T09:00:00.000Z' });
  insertLog({ id: 'lb-2', item_id: ITEM_B, actioned_at: '2026-05-14T09:00:00.000Z' });
});

afterAll(() => {
  actionLogsDao.__clearTestDb();
  db.close();
});

describe('actionLogsDao.listByItem', () => {
  test('returns empty array when item has no logs', async () => {
    const rows = await actionLogsDao.listByItem('it-nonexistent');
    expect(rows).toEqual([]);
  });

  test('returns all rows for item DESC by actioned_at', async () => {
    const rows = await actionLogsDao.listByItem(ITEM_A);
    expect(rows.map((r) => r.id)).toEqual(['la-5', 'la-4', 'la-3', 'la-2', 'la-1']);
  });

  test('respects limit param', async () => {
    const rows = await actionLogsDao.listByItem(ITEM_A, { limit: 2 });
    expect(rows.map((r) => r.id)).toEqual(['la-5', 'la-4']);
  });

  test('respects offset param (skips most-recent rows)', async () => {
    const rows = await actionLogsDao.listByItem(ITEM_A, { limit: 2, offset: 2 });
    expect(rows.map((r) => r.id)).toEqual(['la-3', 'la-2']);
  });

  test('scopes results to item_id — does NOT leak other items rows', async () => {
    const rows = await actionLogsDao.listByItem(ITEM_A);
    expect(rows.every((r) => r.item_id === ITEM_A)).toBe(true);
    expect(rows.some((r) => r.id === 'lb-1' || r.id === 'lb-2')).toBe(false);
  });

  test('joins item_name for rendering convenience', async () => {
    const rows = await actionLogsDao.listByItem(ITEM_A, { limit: 1 });
    expect(rows[0].item_name).toBe('item A');
  });
});
