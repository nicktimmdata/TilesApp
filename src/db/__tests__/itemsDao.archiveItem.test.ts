// F1 — archiveItem cascade (also_archive flat list).
// Locked 2026-05-17 in M1-S6.10-prep.md.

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

import type { Database as DB } from 'better-sqlite3';
import * as itemsDao from '../itemsDao';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

type Adapter = ReturnType<typeof betterSqliteAsExpoApiAdapter>;

function setDb(adapter: Adapter): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  // R4 chokepoint — createItem runs regen inside its tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
}

function getArchived(db: DB, id: string): number | undefined {
  const row = db.prepare('SELECT is_archived FROM items WHERE id = ?').get(id) as
    | { is_archived: number }
    | undefined;
  return row?.is_archived;
}

describe('archiveItem', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    setDb(betterSqliteAsExpoApiAdapter(db));
  });

  afterEach(() => {
    itemsDao.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });

  test('bare call archives only the named item', async () => {
    const a = await itemsDao.createItem({ user_id: 'u-1', name: 'A' });
    const b = await itemsDao.createItem({ user_id: 'u-1', name: 'B' });

    await itemsDao.archiveItem(a.id);

    expect(getArchived(db, a.id)).toBe(1);
    expect(getArchived(db, b.id)).toBe(0);
  });

  test('also_archive archives parent plus listed items in one tx', async () => {
    const parent = await itemsDao.createItem({ user_id: 'u-1', name: 'parent' });
    const m1 = await itemsDao.createItem({ user_id: 'u-1', name: 'm1' });
    const m2 = await itemsDao.createItem({ user_id: 'u-1', name: 'm2' });
    const m3 = await itemsDao.createItem({ user_id: 'u-1', name: 'm3' });
    const unrelated = await itemsDao.createItem({ user_id: 'u-1', name: 'unrelated' });

    await itemsDao.archiveItem(parent.id, {
      also_archive: [m1.id, m2.id, m3.id],
    });

    expect(getArchived(db, parent.id)).toBe(1);
    expect(getArchived(db, m1.id)).toBe(1);
    expect(getArchived(db, m2.id)).toBe(1);
    expect(getArchived(db, m3.id)).toBe(1);
    expect(getArchived(db, unrelated.id)).toBe(0);
  });

  test('empty also_archive array behaves like bare call', async () => {
    const a = await itemsDao.createItem({ user_id: 'u-1', name: 'A' });
    const b = await itemsDao.createItem({ user_id: 'u-1', name: 'B' });

    await itemsDao.archiveItem(a.id, { also_archive: [] });

    expect(getArchived(db, a.id)).toBe(1);
    expect(getArchived(db, b.id)).toBe(0);
  });

  test('atomicity: throw inside tx rolls back parent UPDATE', async () => {
    const parent = await itemsDao.createItem({ user_id: 'u-1', name: 'parent' });
    const m1 = await itemsDao.createItem({ user_id: 'u-1', name: 'm1' });

    const real = betterSqliteAsExpoApiAdapter(db);
    let calls = 0;
    const poisoned: Adapter = {
      ...real,
      runAsync: async (sql, ...params) => {
        calls += 1;
        // First call inside tx = parent UPDATE (succeed). Second = also_archive
        // UPDATE — throw to force rollback. (Outer setup createItem calls
        // already finished before the count starts; reset count via fresh
        // adapter swap below.)
        if (calls === 2) throw new Error('boom');
        return real.runAsync(sql, ...params);
      },
    };
    setDb(poisoned);

    await expect(
      itemsDao.archiveItem(parent.id, { also_archive: [m1.id] })
    ).rejects.toThrow('boom');

    expect(getArchived(db, parent.id)).toBe(0);
    expect(getArchived(db, m1.id)).toBe(0);
  });
});
