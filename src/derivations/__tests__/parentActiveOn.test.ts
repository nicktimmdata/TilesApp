import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item, JSONObject } from '../../types';
import type { DerivContext } from '../types';
import { parentActiveOn } from '../parentActiveOn';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  config: JSONObject
): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(behaviors), JSON.stringify(config));
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config: config,
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function addEdge(db: DB, parent: string, child: string): void {
  db.prepare(
    `INSERT INTO item_memberships (id, parent_id, child_id, sort_order, display_config, added_at)
     VALUES (?, ?, ?, 0, '{}', '2026-05-17T00:00:00.000Z')`
  ).run(`edge-${parent}-${child}`, parent, child);
}

describe('parentActiveOn', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns true when item has no membership parent', async () => {
    const item = seedItem(db, 'it-orphan', [], {});
    expect(await parentActiveOn.compute(item, ctx, '2026-05-18')).toBe(true);
  });

  test('returns true when parent has no date bounds in scheduled config', async () => {
    seedItem(db, 'parent', ['list'], {});
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('returns false when date is before parent start_date', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-06-01' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(false);
  });

  test('returns false when date is after parent end_date', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { end_date: '2026-05-15' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(false);
  });

  test('returns true when date is inside parent window', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-01', end_date: '2026-05-31' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('inclusive bounds — date equal to start_date is active', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-18', end_date: '2026-05-31' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('inclusive bounds — date equal to end_date is active', async () => {
    seedItem(db, 'parent', ['scheduled'], {
      scheduled: { start_date: '2026-05-01', end_date: '2026-05-18' },
    });
    const child = seedItem(db, 'child', [], {});
    addEdge(db, 'parent', 'child');
    expect(await parentActiveOn.compute(child, ctx, '2026-05-18')).toBe(true);
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(parentActiveOn.name).toBe('parentActiveOn');
    expect(parentActiveOn.appliesTo).toEqual([]);
    expect(parentActiveOn.dependsOn).toContain('item_memberships');
  });
});
