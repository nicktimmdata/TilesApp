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
import * as propertyDefsDao from '../propertyDefsDao';
import * as actionLogsDao from '../actionLogsDao';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { createItem } from '../itemsDao';
import { regenBehaviorConfig } from '../behaviorConfigCache';
import { logTap } from '../../lib/tapLog';
import { resolveLogFields } from '../../lib/logFieldsResolve';
import { customFieldValueToRow } from '../../lib/customFieldTypes';
import type { Item } from '../../types';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db) as unknown;
  writePath.__setTestDb(adapter as Parameters<typeof writePath.__setTestDb>[0]);
  tapDispatcher.__setTestDb(adapter as Parameters<typeof tapDispatcher.__setTestDb>[0]);
  itemsDao.__setTestDb(adapter as Parameters<typeof itemsDao.__setTestDb>[0]);
  propertyDefsDao.__setTestDb(adapter as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
  actionLogsDao.__setTestDb(adapter as Parameters<typeof actionLogsDao.__setTestDb>[0]);
  behaviorConfigCache.__setTestDb(adapter as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
});

afterAll(() => {
  writePath.__clearTestDb();
  tapDispatcher.__clearTestDb();
  itemsDao.__clearTestDb();
  propertyDefsDao.__clearTestDb();
  actionLogsDao.__clearTestDb();
  behaviorConfigCache.__clearTestDb();
  db.close();
});

describe('Disney 12x end-to-end (NS-7/NS-8 sprint test)', () => {
  test('Habit with count_target + custom ride_count field → tap → bottom-sheet → 12 captured', async () => {
    // 1. Create Habit "Disney rides" with per-log-fields behavior + count_target=20.
    const habit = await createItem({
      user_id: 'u',
      name: 'Disney rides',
      behaviors: ['per-log-fields'],
    });

    // 2. Write pd-intent=habit + pd-count_target=20 via writePath.
    await writePath.recordAction({
      item_id: habit.id,
      user_id: 'u',
      source: 'manual',
      behavior: 'per-log-fields',
      fields: [
        { property_def_id: 'pd-intent', value_text: 'habit' },
        { property_def_id: 'pd-count_target', value_num: 20 },
      ],
    });

    // 3. Create a scoped custom field "ride_count" (number) on this habit.
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-ride_count',
      name: 'ride_count',
      type: 'number',
      parent_item_id: habit.id,
      validation: { fieldType: 'number', unit: 'rides' },
    });
    expect(pd.parent_item_id).toBe(habit.id);
    expect(pd.locked_to_parent).toBe(true);

    // 4. Add ride_count to the habit's tracked_properties.
    await writePath.recordAction({
      item_id: habit.id,
      user_id: 'u',
      source: 'manual',
      behavior: 'per-log-fields',
      fields: [
        { property_def_id: 'pd-tracked_properties', value_json: ['pd-ride_count'] },
      ],
    });

    // 5. Regen behavior_config so dispatchTap sees up-to-date config.
    await regenBehaviorConfig(habit.id);

    // 6. Re-read the item — its behavior_config now reflects per-log-fields.tracked_properties=[pd-ride_count].
    const itemRow = db.prepare(`SELECT * FROM items WHERE id = ?`).get(habit.id) as {
      id: string; user_id: string; name: string; behaviors: string; behavior_config: string; is_archived: number; kind: string; created_at: string;
    };
    const item: Item = {
      id: itemRow.id, user_id: itemRow.user_id, name: itemRow.name,
      behaviors: JSON.parse(itemRow.behaviors),
      behavior_config: JSON.parse(itemRow.behavior_config),
      is_archived: itemRow.is_archived === 1,
      kind: itemRow.kind as 'regular',
      created_at: itemRow.created_at,
    };
    expect((item.behavior_config['per-log-fields'] as { tracked_properties: string[] })?.tracked_properties)
      .toEqual(['pd-ride_count']);

    // 7. Verify resolveLogFields surfaces the ride_count field.
    const fields = await resolveLogFields(item.id);
    expect(fields).toHaveLength(1);
    expect(fields[0].fieldType).toBe('number');
    expect(fields[0].name).toBe('ride_count');

    // 8. Tap via NFC; promptForFields returns 12 (simulating the user typing 12 in the sheet).
    const result = await logTap({
      item,
      gesture: 'nfc',
      source: 'nfc',
      tap_timestamp: '2026-05-20T15:00:00.000Z',
      promptForFields: async (_it, _tracked) => {
        const promptedFields = await resolveLogFields(_it.id);
        return promptedFields.map(f => ({
          property_def_id: f.property_def_id,
          ...customFieldValueToRow(f.config, 12),
        }));
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.reason);

    // 9. Assert: single occurrence_id, 3 field_set rows (pd-tap, pd-actioned_at, pd-ride_count).
    const rows = db.prepare(`SELECT property_def_id, value_num, value_text FROM action_logs WHERE occurrence_id = ? ORDER BY id`).all(result.occurrence_id) as Array<{ property_def_id: string; value_num: number | null; value_text: string | null }>;
    const pdIds = rows.map(r => r.property_def_id).sort();
    expect(pdIds).toEqual(['pd-actioned_at', 'pd-ride_count', 'pd-tap']);

    const countRow = rows.find(r => r.property_def_id === 'pd-ride_count')!;
    expect(countRow.value_num).toBe(12);

    // 10. item_properties has pd-ride_count=12.
    const cacheRow = db.prepare(`SELECT value_num FROM item_properties WHERE item_id = ? AND property_def_id = ?`).get(habit.id, 'pd-ride_count') as { value_num: number };
    expect(cacheRow.value_num).toBe(12);
  });

  test('user cancels the sheet → no log row written', async () => {
    const before = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs`).get() as { n: number }).n;
    const itemRow = db.prepare(`SELECT * FROM items WHERE name = 'Disney rides' LIMIT 1`).get() as {
      id: string; user_id: string; name: string; behaviors: string; behavior_config: string; is_archived: number; kind: string; created_at: string;
    };
    const item: Item = {
      id: itemRow.id, user_id: itemRow.user_id, name: itemRow.name,
      behaviors: JSON.parse(itemRow.behaviors),
      behavior_config: JSON.parse(itemRow.behavior_config),
      is_archived: itemRow.is_archived === 1,
      kind: itemRow.kind as 'regular',
      created_at: itemRow.created_at,
    };
    const result = await logTap({
      item,
      gesture: 'nfc',
      source: 'nfc',
      tap_timestamp: '2026-05-20T16:00:00.000Z',
      promptForFields: async () => null,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected cancellation');
    expect(result.reason).toBe('cancelled');
    const after = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs`).get() as { n: number }).n;
    expect(after).toBe(before);
  });
});
