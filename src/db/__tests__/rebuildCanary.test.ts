import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules that don't load in jest's node env. writePath
// imports getDatabase (expo-sqlite -> react-native) and newId (expo-crypto).
// Neither is exercised when __setTestDb is active, but module-load resolution
// still walks them.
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
import * as actionLogsDao from '../actionLogsDao';
import { listFieldSetRows } from '../actionLogsDao';

// Rebuild canary — phase 1 (S6.6 scope: field_set handler).
//
// Invariant under test (dec-0014 R'): the item_properties cache is fully
// reconstructible from the action_logs field_set stream. Wiping the cache
// and replaying every field_set row in actioned_at order MUST produce a
// snapshot identical to what the live write path produced.
//
// Phase 2 (lifecycle:cloned 3 modes + lifecycle:label_assigned + archived)
// lands in S6.7. Phase 3 (derivation re-resolution) lands in S6.8.

describe('rebuild canary phase 1 — field_set handler', () => {
  let db: DB;

  beforeAll(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    actionLogsDao.__setTestDb(adapter as unknown as Parameters<typeof actionLogsDao.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-c1', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
  });

  afterAll(() => {
    writePath.__clearTestDb();
    actionLogsDao.__clearTestDb();
    db.close();
  });

  test('replay field_set rows reproduces item_properties exactly', async () => {
    // Drive writes through the canonical write path.
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-notes', value_text: 'first' }],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T11:00:00.000Z',
      fields: [
        { property_def_id: 'pd-notes', value_text: 'second (overwrites first)' },
        { property_def_id: 'pd-count_target', value_num: 5 },
      ],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T12:00:00.000Z',
      fields: [{ property_def_id: 'pd-recurrence', value_json: [{ id: 'r1', freq: 'weekly' }] }],
    });

    // Snapshot live cache.
    const liveCache = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');

    // Wipe cache.
    db.exec(`DELETE FROM item_properties WHERE item_id = 'it-c1'`);
    expect(
      (db.prepare('SELECT COUNT(*) AS n FROM item_properties WHERE item_id = ?').get('it-c1') as { n: number }).n
    ).toBe(0);

    // Replay field_set rows in actioned_at order.
    const rows = await listFieldSetRows();
    for (const row of rows) {
      if (!row.property_def_id) continue;
      db.prepare(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`
      ).run(
        row.item_id,
        row.property_def_id,
        row.value_text ?? null,
        row.value_num ?? null,
        row.value_date ?? null,
        row.value_json === null || row.value_json === undefined ? null : JSON.stringify(row.value_json),
        row.actioned_at
      );
    }

    // Compare rebuilt cache against snapshot.
    const rebuilt = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');
    expect(rebuilt).toEqual(liveCache);
  });
});
