// Mock RN/Expo-native modules that don't load in jest's node env. itemsDao,
// templatesDao, and writePath all import getDatabase (expo-sqlite) and newId
// (expo-crypto) — neither is exercised when the test seam is active, but
// module-load resolution still walks them.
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

import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as writePath from '../writePath';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  // R4 chokepoint — createItem / recordAction now invoke regen inside their tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  templatesDao.__clearTestDb();
  writePath.__clearTestDb();
  behaviorConfigCache.__clearTestDb();
}

describe('itemsDao.clone', () => {
  test('use-template: makes a regular independent copy + bumps clone_count', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Pizza recipe',
      behaviors: ['per-log-fields'],
      behavior_config: { 'per-log-fields': { intent: 'tracker' } },
    });
    await templatesDao.promoteToTemplate(source.id);

    const child = await itemsDao.clone(source.id, 'use-template', {
      user_id: 'u-1',
    });
    expect(child.kind).toBe('regular');
    expect(child.cloned_from_id).toBe(source.id);
    expect(child.origin_id).toBe(source.id);
    expect(child.original_slot).toBeNull();
    expect(child.name).toBe(source.name);
    expect(child.behaviors).toEqual(source.behaviors);

    const tpl = await templatesDao.getTemplateByItemId(source.id);
    expect(tpl!.clone_count).toBe(1);
    expect(tpl!.last_cloned_at).not.toBeNull();

    const logs = await adapter.getAllAsync<{
      event_type: string;
      payload: string;
    }>(`SELECT event_type, payload FROM action_logs WHERE item_id = ?`, child.id);
    expect(logs).toHaveLength(1);
    expect(logs[0].event_type).toBe('lifecycle');
    const payload = JSON.parse(logs[0].payload);
    expect(payload.mode).toBe('use-template');
    expect(payload.source_item_id).toBe(source.id);

    clearAll();
    db.close();
  });

  test('duplicate: copies source even when source is NOT a template (no bump)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'One-off' });
    const child = await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });
    expect(child.cloned_from_id).toBe(source.id);
    expect(child.origin_id).toBe(source.id);
    expect(await templatesDao.getTemplateByItemId(source.id)).toBeNull();

    clearAll();
    db.close();
  });

  test('duplicate: bumps clone_count when source IS a template', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'Tpl' });
    await templatesDao.promoteToTemplate(source.id);
    await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });
    const tpl = await templatesDao.getTemplateByItemId(source.id);
    expect(tpl!.clone_count).toBe(1);

    clearAll();
    db.close();
  });

  test('materialize_occurrence: child kind=occurrence + original_slot + origin_id chain', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
    });
    await templatesDao.promoteToTemplate(parent.id);

    const child = await itemsDao.clone(parent.id, 'materialize_occurrence', {
      user_id: 'u-1',
      original_slot: '2026-05-17T07:00:00.000Z',
      rule_id: 'rule-abc',
    });
    expect(child.kind).toBe('occurrence');
    expect(child.original_slot).toBe('2026-05-17T07:00:00.000Z');
    expect(child.origin_id).toBe(parent.id);

    // Per spec line 80: materialize_occurrence does NOT bump clone_count.
    const tpl = await templatesDao.getTemplateByItemId(parent.id);
    expect(tpl!.clone_count).toBe(0);

    const logs = await adapter.getAllAsync<{
      event_type: string;
      payload: string;
    }>(`SELECT event_type, payload FROM action_logs WHERE item_id = ?`, child.id);
    expect(logs).toHaveLength(1);
    const payload = JSON.parse(logs[0].payload);
    expect(payload.mode).toBe('materialize_occurrence');
    expect(payload.rule_id).toBe('rule-abc');
    expect(payload.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('materialize_occurrence chains origin_id (grandchild points at root)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const root = await itemsDao.createItem({ user_id: 'u-1', name: 'Root' });
    const mid = await itemsDao.clone(root.id, 'duplicate', { user_id: 'u-1' });
    // mid.origin_id = root.id by duplicate-mode contract.
    const grand = await itemsDao.clone(mid.id, 'materialize_occurrence', {
      user_id: 'u-1',
      original_slot: '2026-05-17T08:00:00.000Z',
      rule_id: 'rule-x',
    });
    expect(grand.cloned_from_id).toBe(mid.id);
    expect(grand.origin_id).toBe(root.id); // chained through mid.origin_id

    clearAll();
    db.close();
  });

  test('materialize_occurrence without original_slot throws', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({ user_id: 'u-1', name: 'Daily' });
    await expect(
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore — deliberate missing required field.
      itemsDao.clone(parent.id, 'materialize_occurrence', { user_id: 'u-1' })
    ).rejects.toThrow(/original_slot/);

    clearAll();
    db.close();
  });

  test('atomicity: no child row if bumpCloneCount throws (templates table dropped mid-clone)', async () => {
    // Verify that the outer withTransactionAsync rolls back the items INSERT and
    // action_logs INSERT when bumpCloneCount fails. Simulates the orphan-lineage
    // failure mode that T7 (materializationHandler) can trigger under concurrency.
    const db = freshMigratedDb();

    // Wrap adapter so we can DROP templates between the source promote and the clone call.
    // We intercept withTransactionAsync to drop templates just before bumpCloneCount
    // would run. Since bumpCloneCount calls getTemplateByItemId (SELECT) then runAsync
    // (UPDATE), dropping the table causes the UPDATE to throw — which propagates out
    // of the outer withTransactionAsync and triggers ROLLBACK.
    //
    // Simpler approach: promote source to template, then DROP the templates table
    // before calling clone(). bumpCloneCount's SELECT will return null (table gone),
    // causing it to throw "item X is not a template" — which rolls back the outer tx.
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'Tpl' });
    await templatesDao.promoteToTemplate(source.id);

    // Drop templates AFTER promote so promoteToTemplate succeeds, but bumpCloneCount will fail.
    db.exec('DROP TABLE templates');

    await expect(
      itemsDao.clone(source.id, 'use-template', { user_id: 'u-1' })
    ).rejects.toThrow();

    // No child item row should exist — the transaction rolled back. Scope to
    // this test's user_id to avoid counting migration_016 dogfood seed items.
    const allItems = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM items WHERE user_id = 'u-1' AND id != ?`,
      source.id
    );
    expect(allItems).toHaveLength(0);

    // No action_logs row for any child should exist (scoped to this user).
    const allLogs = await adapter.getAllAsync<{ id: string }>(
      `SELECT id FROM action_logs WHERE user_id = 'u-1'`
    );
    expect(allLogs).toHaveLength(0);

    clearAll();
    db.close();
  });
});
