// Integration: every EntryId → preset behaviors → createItem persists the
// expected behaviors[] for that entry. Confirms picker→DAO roundtrip without
// touching React. Covers regression #1 from the Xa smoke list (each preset
// stores correctly when CreateItem.handleSave fires).

jest.mock('expo-crypto', () => ({
  randomUUID: () => `id-${Math.random().toString(36).slice(2, 10)}`,
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when __setTestDb is active');
  }),
}));

import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';
import * as itemsDao from '../itemsDao';
import * as writePath from '../writePath';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { PICKER_PRESETS } from '../../lib/pickerPresets';
import type { EntryId } from '../../components/picker/PickerEntries';
import type { BehaviorName, Item } from '../../types';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  const adapter = betterSqliteAsExpoApiAdapter(db);
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  // R4 chokepoint — createItem / recordAction now invoke regen inside their tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
});

afterAll(() => {
  itemsDao.__clearTestDb();
  writePath.__clearTestDb();
  behaviorConfigCache.__clearTestDb();
  db.close();
});

const ALL_ENTRIES: readonly EntryId[] = [
  'note',
  'todo',
  'event',
  'list',
  'reminder',
  'routine',
  'tracker',
  'habit',
];

const EXPECTED: Record<EntryId, BehaviorName[]> = {
  note: [],
  todo: ['completable'],
  event: ['scheduled', 'alertable'],
  list: ['list'],
  reminder: ['alertable'],
  routine: ['scheduled', 'completable'],
  tracker: ['per-log-fields'],
  habit: ['per-log-fields'],
};

describe('createItem with picker presets', () => {
  for (const id of ALL_ENTRIES) {
    test(`entry='${id}' persists preset behaviors`, async () => {
      const preset = PICKER_PRESETS[id];
      const row = await itemsDao.createItem({
        user_id: 'local-user',
        name: `smoke ${id}`,
        behaviors: preset.behaviors,
      });
      expect(row.behaviors).toEqual(EXPECTED[id]);

      const stored = db
        .prepare('SELECT behaviors FROM items WHERE id = ?')
        .get(row.id) as { behaviors: string };
      expect(JSON.parse(stored.behaviors)).toEqual(EXPECTED[id]);
    });
  }

  test('note saves notes column when body provided', async () => {
    const row = await itemsDao.createItem({
      user_id: 'local-user',
      name: 'note w/ body',
      notes: 'body content',
      behaviors: [],
    });
    const stored = db
      .prepare('SELECT notes FROM items WHERE id = ?')
      .get(row.id) as { notes: string | null };
    expect(stored.notes).toBe('body content');
  });

  test('tracker preset carries intent=tracker (Xa: in-memory only)', () => {
    expect(PICKER_PRESETS.tracker.intent).toBe('tracker');
  });

  test('habit preset carries intent=habit (Xa: in-memory only)', () => {
    expect(PICKER_PRESETS.habit.intent).toBe('habit');
  });

  test('round-trip returned Item matches DB row shape', async () => {
    const preset = PICKER_PRESETS.routine;
    const row: Item = await itemsDao.createItem({
      user_id: 'local-user',
      name: 'roundtrip routine',
      behaviors: preset.behaviors,
    });
    expect(row.kind).toBe('regular');
    expect(row.is_archived).toBe(false);
    expect(row.behavior_config).toEqual({});
    expect(row.behaviors).toEqual(['scheduled', 'completable']);
  });
});
