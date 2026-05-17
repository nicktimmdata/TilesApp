// Mock RN/Expo-native modules that don't load in jest's node env. templatesDao
// imports getDatabase (expo-sqlite -> react-native) and newId (expo-crypto)
// — neither is exercised when the test seam is used, but module-load
// resolution still walks them.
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

import * as templatesDao from '../templatesDao';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function seedItem(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>, id: string, name: string): Promise<void> {
  return adapter.runAsync(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, '2026-05-17T00:00:00.000Z')`,
    id, name
  );
}

describe('templatesDao', () => {
  test('promoteToTemplate creates one row per item, idempotent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-recipe', 'Pizza recipe');

    const first = await templatesDao.promoteToTemplate('itm-recipe');
    expect(first.item_id).toBe('itm-recipe');
    expect(first.clone_count).toBe(0);
    expect(first.last_cloned_at).toBeNull();

    // Idempotent: second call returns the existing template row.
    const second = await templatesDao.promoteToTemplate('itm-recipe');
    expect(second.id).toBe(first.id);

    templatesDao.__clearTestDb();
    db.close();
  });

  test('demoteFromTemplate deletes the row', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-x', 'Stuff');
    await templatesDao.promoteToTemplate('itm-x');
    expect(await templatesDao.getTemplateByItemId('itm-x')).not.toBeNull();
    await templatesDao.demoteFromTemplate('itm-x');
    expect(await templatesDao.getTemplateByItemId('itm-x')).toBeNull();
    templatesDao.__clearTestDb();
    db.close();
  });

  test('bumpCloneCount increments clone_count and sets last_cloned_at', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-y', 'Template');
    await templatesDao.promoteToTemplate('itm-y');
    const now = '2026-05-17T08:00:00.000Z';
    await templatesDao.bumpCloneCount('itm-y', now);
    const row = await templatesDao.getTemplateByItemId('itm-y');
    expect(row!.clone_count).toBe(1);
    expect(row!.last_cloned_at).toBe(now);

    const later = '2026-05-17T09:00:00.000Z';
    await templatesDao.bumpCloneCount('itm-y', later);
    const row2 = await templatesDao.getTemplateByItemId('itm-y');
    expect(row2!.clone_count).toBe(2);
    expect(row2!.last_cloned_at).toBe(later);
    templatesDao.__clearTestDb();
    db.close();
  });

  test('bumpCloneCount on non-template item throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-z', 'Not a template');
    await expect(templatesDao.bumpCloneCount('itm-z', '2026-05-17T08:00:00.000Z'))
      .rejects.toThrow(/not a template/i);
    templatesDao.__clearTestDb();
    db.close();
  });

  test('FK cascade — deleting the item drops its template row', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    await seedItem(adapter, 'itm-a', 'Doomed');
    await templatesDao.promoteToTemplate('itm-a');
    await adapter.runAsync(`DELETE FROM items WHERE id = ?`, 'itm-a');
    expect(await templatesDao.getTemplateByItemId('itm-a')).toBeNull();
    templatesDao.__clearTestDb();
    db.close();
  });
});
