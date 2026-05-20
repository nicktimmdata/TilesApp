// Mock RN/Expo-native modules that don't load in jest's node env.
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
import * as handler from '../materializationHandler';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
  // R4 chokepoint — createItem / recordAction run regen inside their tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  templatesDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
  behaviorConfigCache.__clearTestDb();
}

async function seed(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>) {
  const parent = await itemsDao.createItem({
    user_id: 'u-1',
    name: 'Vitamin daily',
    behaviors: ['scheduled', 'completable'],
  });
  const past = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'r-1',
    original_slot: '2026-05-15T07:00:00.000Z',
  });
  const future = await handler.materializeIfNeeded({
    user_id: 'u-1',
    origin_id: parent.id,
    rule_id: 'r-1',
    original_slot: '2026-05-19T07:00:00.000Z',
  });
  return { parent, past, future };
}

describe('itemsDao.editAncestor — cascade matrix', () => {
  const NOW = '2026-05-17T12:00:00.000Z';

  test('cascade=forward (default): future children renamed; past children NOT renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'Vitamin C daily' },
      { cascade: 'forward', cutoff: NOW }
    );

    const pAfter = await itemsDao.getItemById(parent.id);
    expect(pAfter!.name).toBe('Vitamin C daily');

    const pastAfter = await itemsDao.getItemById(past);
    expect(pastAfter!.name).toBe('Vitamin daily'); // unchanged

    const futureAfter = await itemsDao.getItemById(future);
    expect(futureAfter!.name).toBe('Vitamin C daily');

    clearAll();
    db.close();
  });

  test('cascade=all: past AND future renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'NewName' },
      { cascade: 'all', cutoff: NOW }
    );

    expect((await itemsDao.getItemById(past))!.name).toBe('NewName');
    expect((await itemsDao.getItemById(future))!.name).toBe('NewName');

    clearAll();
    db.close();
  });

  test('cascade=none: only ancestor renamed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, past, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { name: 'Only-ancestor' },
      { cascade: 'none' }
    );

    expect((await itemsDao.getItemById(parent.id))!.name).toBe('Only-ancestor');
    expect((await itemsDao.getItemById(past))!.name).toBe('Vitamin daily');
    expect((await itemsDao.getItemById(future))!.name).toBe('Vitamin daily');

    clearAll();
    db.close();
  });

  test('behavior_config change cascades correctly', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);
    const { parent, future } = await seed(adapter);

    await itemsDao.editAncestor(
      parent.id,
      { behavior_config: { scheduled: { interval_ms: 43_200_000 } } },
      { cascade: 'forward', cutoff: NOW }
    );

    const futureAfter = await itemsDao.getItemById(future);
    const cfg = futureAfter!.behavior_config.scheduled as { interval_ms: number };
    expect(cfg.interval_ms).toBe(43_200_000);

    clearAll();
    db.close();
  });
});
