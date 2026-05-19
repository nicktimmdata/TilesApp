import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { effectiveOccurrences } from '../effectiveOccurrences';

function seedParent(db: DB, id: string, slots: string[], freq: 'daily' | 'weekly'): Item {
  const config = { scheduled: { recurrence: freq, slots } };
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '["scheduled"]', ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(config));
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
     VALUES (?, 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
  ).run(id, JSON.stringify([{ id: 'r1', freq, slots: slots.map(hhmm => ({ kind: 'specific', hhmm })) }]));
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: ['scheduled'],
    behavior_config: config,
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function seedOccurrence(
  db: DB,
  child_id: string,
  origin_id: string,
  original_slot: string,
  is_archived = false
): void {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', ?, 'occurrence', ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(child_id, child_id, is_archived ? 1 : 0, origin_id, original_slot);
}

describe('effectiveOccurrences', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns pure rule output when no materialized children exist', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toHaveLength(3);
    expect(got[0]).toMatchObject({
      rule_id: 'r1',
      original_slot: '2026-05-17T07:00:00.000Z',
      item_id: null,
      is_archived: false,
    });
  });

  test('child overlay replaces rule slot when materialized child exists', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    seedOccurrence(db, 'c-day2', 'p1', '2026-05-18T07:00:00.000Z', false);
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toHaveLength(3);
    const day2 = got.find((o) => o.original_slot === '2026-05-18T07:00:00.000Z');
    expect(day2?.item_id).toBe('c-day2');
    const day1 = got.find((o) => o.original_slot === '2026-05-17T07:00:00.000Z');
    expect(day1?.item_id).toBeNull();
  });

  test('child overlay surfaces is_archived (skip semantics)', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    seedOccurrence(db, 'c-skipped', 'p1', '2026-05-18T07:00:00.000Z', true);
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    const skipped = got.find((o) => o.item_id === 'c-skipped');
    expect(skipped?.is_archived).toBe(true);
  });

  test('parentActiveOn filter excludes slots outside parent date bounds', async () => {
    const parent = seedParent(db, 'p1', ['07:00'], 'daily');
    // Set up grandparent (membership parent of p1) with end_date=2026-05-18.
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('gp', 'u-1', 'gp', '["scheduled","list"]', ?, 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run(JSON.stringify({ scheduled: { end_date: '2026-05-18' } }));
    db.prepare(
      `INSERT INTO item_memberships (id, parent_id, child_id, sort_order, display_config, added_at)
       VALUES ('e1', 'gp', 'p1', 0, '{}', '2026-05-17T00:00:00.000Z')`
    ).run();
    const got = await effectiveOccurrences.compute(parent, ctx, {
      start: '2026-05-17',
      end: '2026-05-20',
    });
    // Only 17 and 18 survive (18 is the inclusive end).
    const dates = got.map((o) => o.original_slot.slice(0, 10));
    expect(dates).toEqual(['2026-05-17', '2026-05-18']);
  });

  test('returns empty array when item has no pd-recurrence set', async () => {
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES ('p-nopd', 'u-1', 'p-nopd', '["scheduled"]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
    ).run();
    const item: Item = {
      id: 'p-nopd',
      user_id: 'u-1',
      name: 'p-nopd',
      behaviors: ['scheduled'],
      behavior_config: {},
      is_archived: false,
      kind: 'regular',
      created_at: '2026-05-17T00:00:00.000Z',
    };
    const got = await effectiveOccurrences.compute(item, ctx, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toEqual([]);
  });

  test('declares appliesTo (scheduled) and dependsOn', () => {
    expect(effectiveOccurrences.name).toBe('effectiveOccurrences');
    expect(effectiveOccurrences.appliesTo).toEqual(['scheduled']);
    expect(effectiveOccurrences.dependsOn).toEqual(
      expect.arrayContaining(['items', 'item_properties', 'item_memberships'])
    );
  });
});
