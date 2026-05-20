import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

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
    throw new Error('getDatabase should not be called when test seam is active');
  }),
}));

import * as propertyDefsDao from '../propertyDefsDao';

let db: DB;

beforeAll(() => {
  db = freshMigratedDb();
  propertyDefsDao.__setTestDb(betterSqliteAsExpoApiAdapter(db) as unknown as Parameters<typeof propertyDefsDao.__setTestDb>[0]);
  db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
           VALUES ('it-tracker-1', 'u', 'PSI Tracker', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z'),
                  ('it-tracker-2', 'u', 'Other Tracker', '["per-log-fields"]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
});

afterAll(() => {
  propertyDefsDao.__clearTestDb();
  db.close();
});

describe('createScoped', () => {
  test('writes parent_item_id + locked_to_parent=true', async () => {
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-psi-start',
      name: 'psi_start',
      type: 'number',
      parent_item_id: 'it-tracker-1',
    });
    expect(pd.parent_item_id).toBe('it-tracker-1');
    expect(pd.locked_to_parent).toBe(true);
    expect(pd.is_system).toBe(false);
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-psi-start'`).get() as {
      parent_item_id: string; locked_to_parent: number; is_system: number;
    };
    expect(row.parent_item_id).toBe('it-tracker-1');
    expect(row.locked_to_parent).toBe(1);
    expect(row.is_system).toBe(0);
  });

  test('allows same name on different parents', async () => {
    await expect(propertyDefsDao.createScoped({
      id: 'pd-psi-other',
      name: 'psi_start',
      type: 'number',
      parent_item_id: 'it-tracker-2',
    })).resolves.toBeDefined();
  });

  test('rejects duplicate name within same parent (UNIQUE collision)', async () => {
    await expect(propertyDefsDao.createScoped({
      id: 'pd-psi-dupe',
      name: 'psi_start',
      type: 'number',
      parent_item_id: 'it-tracker-1',
    })).rejects.toThrow(/UNIQUE/);
  });

  test('persists validation + allowed_values JSON', async () => {
    const pd = await propertyDefsDao.createScoped({
      id: 'pd-mood-1to5',
      name: 'mood',
      type: 'number',
      parent_item_id: 'it-tracker-1',
      validation: { min: 1, max: 5 },
    });
    expect(pd.validation).toEqual({ min: 1, max: 5 });
  });
});

describe('listForItem', () => {
  test('returns scoped pds for given itemId + shared-pool pds (system)', async () => {
    const list = await propertyDefsDao.listForItem('it-tracker-1');
    const ids = list.map(p => p.id);
    expect(ids).toContain('pd-psi-start');
    expect(ids).toContain('pd-mood-1to5');
    expect(ids).toContain('pd-notes');
    expect(ids).toContain('pd-count_target');
    expect(ids).not.toContain('pd-psi-other');
  });

  test('shared-pool only when itemId omitted', async () => {
    const list = await propertyDefsDao.listForItem(null);
    const ids = list.map(p => p.id);
    expect(ids).toContain('pd-notes');
    expect(ids).not.toContain('pd-psi-start');
    expect(ids).not.toContain('pd-psi-other');
  });
});
