import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item, JSONObject } from '../../types';
import type { DerivContext } from '../types';
import { effectiveConfig } from '../effectiveConfig';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  behavior_config: JSONObject,
  origin_id: string | null = null,
  kind: 'regular' | 'occurrence' = 'regular',
  original_slot: string | null = null
): Item {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, ?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(
    id,
    id,
    JSON.stringify(behaviors),
    JSON.stringify(behavior_config),
    kind,
    origin_id,
    original_slot
  );
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config,
    is_archived: false,
    kind,
    origin_id,
    original_slot,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

describe('effectiveConfig', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('reads from item own behavior_config when present', async () => {
    const item = seedItem(db, 'it-1', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['08:00'] },
    });
    expect(await effectiveConfig.compute(item, ctx, 'scheduled', 'recurrence')).toBe('daily');
  });

  test('falls back to origin parent when absent on item', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {
      scheduled: { recurrence: 'weekly' },
    });
    const child = seedItem(db, 'it-child', ['scheduled'], {}, 'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBe('weekly');
  });

  test('returns null when missing at both levels', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {});
    const child = seedItem(db, 'it-child', ['scheduled'], {}, 'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBeNull();
  });

  test('returns null when item has no origin and own config missing', async () => {
    const item = seedItem(db, 'it-orphan', ['scheduled'], {});
    expect(await effectiveConfig.compute(item, ctx, 'scheduled', 'recurrence')).toBeNull();
  });

  test('own value takes precedence over origin value (no walk past hit)', async () => {
    seedItem(db, 'it-parent', ['scheduled'], {
      scheduled: { recurrence: 'weekly' },
    });
    const child = seedItem(db, 'it-child', ['scheduled'],
      { scheduled: { recurrence: 'daily' } },
      'it-parent', 'occurrence', '2026-05-18T07:00:00.000Z');
    expect(await effectiveConfig.compute(child, ctx, 'scheduled', 'recurrence')).toBe('daily');
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(effectiveConfig.name).toBe('effectiveConfig');
    expect(effectiveConfig.appliesTo).toEqual([]);
    expect(effectiveConfig.dependsOn).toContain('items');
  });
});
