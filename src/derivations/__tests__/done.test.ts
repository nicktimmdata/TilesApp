import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { done } from '../done';

function seedItem(
  db: DB,
  id: string,
  behaviors: string[],
  config: object = {},
  kind: 'regular' | 'occurrence' = 'regular'
): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, ?, ?, 0, ?, '2026-05-17T00:00:00.000Z')`
  ).run(id, id, JSON.stringify(behaviors), JSON.stringify(config), kind);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: behaviors as Item['behaviors'],
    behavior_config: config as Item['behavior_config'],
    is_archived: false,
    kind,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function setComplete(db: DB, item_id: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
     VALUES (?, 'pd-complete', 'true', '2026-05-17T00:00:00.000Z')`
  ).run(item_id);
}

function seedRecurrence(db: DB, item_id: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
     VALUES (?, 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
  ).run(item_id, JSON.stringify([{ id: 'r1', freq: 'daily' }]));
}

// pd-complete is not seeded in migration_008 as of S6.7 (verified
// 2026-05-17). Seed it locally so effectiveProperty's allowed_kinds gate
// passes for the self-complete branch. When pd-complete graduates into a
// migration seed (separate backlog), this local seed can be removed.
function seedPdComplete(db: DB): void {
  db.prepare(
    `INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, is_system, created_at)
     VALUES ('pd-complete', 'complete', 'text', '["regular","occurrence"]', '["regular"]', 1, '2026-05-17T00:00:00.000Z')`
  ).run();
}

describe('done', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    seedPdComplete(db);
    ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-18T20:00:00.000Z' };
  });

  afterEach(() => {
    db.close();
  });

  test('returns false when item has no pd-complete and no recurrence', async () => {
    const item = seedItem(db, 'it-1', ['completable']);
    expect(await done.compute(item, ctx)).toBe(false);
  });

  test('returns true when pd-complete is set on item', async () => {
    const item = seedItem(db, 'it-1', ['completable']);
    setComplete(db, 'it-1');
    expect(await done.compute(item, ctx)).toBe(true);
  });

  test('regular item with pd-complete=true via effectiveProperty reads as done', async () => {
    const item = seedItem(db, 'it-regular', ['completable']);
    setComplete(db, 'it-regular');
    expect(await done.compute(item, ctx)).toBe(true);
  });

  test('child overlay — recurring parent with archived child in current period reads as done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    // Materialized + archived occurrence for the current period.
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind,
          origin_id, original_slot, created_at)
       VALUES ('c1', 'u-1', 'c1', '[]', '{}', 1, 'occurrence', 'parent',
               '2026-05-18T07:00:00.000Z', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(await done.compute(parent, ctx)).toBe(true);
  });

  test('child overlay — recurring parent with non-archived child reads as not done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind,
          origin_id, original_slot, created_at)
       VALUES ('c1', 'u-1', 'c1', '[]', '{}', 0, 'occurrence', 'parent',
               '2026-05-18T07:00:00.000Z', '2026-05-17T00:00:00.000Z')`
    ).run();
    expect(await done.compute(parent, ctx)).toBe(false);
  });

  test('child overlay — recurring parent with no children for current period reads as not done', async () => {
    const parent = seedItem(db, 'parent', ['scheduled'], {
      scheduled: { recurrence: 'daily', slots: ['07:00'] },
    });
    seedRecurrence(db, 'parent');
    expect(await done.compute(parent, ctx)).toBe(false);
  });

  test('partial implementation — bound-met branches return false until S6.9+', async () => {
    // count-bounded item with count_target met SHOULD still be done in full
    // implementation, but S6.8 returns false until targetReached lands.
    const item = seedItem(db, 'it-bound', ['count-bounded'], {
      'count-bounded': { count_target: 1 },
    });
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id)
       VALUES ('log-1', 'it-bound', 'u-1', '2026-05-17T08:00:00.000Z',
               '2026-05-17T08:00:00.000Z', 'field_set', 'manual', 'occ-1',
               'pd-tap')`
    ).run();
    expect(await done.compute(item, ctx)).toBe(false);
  });

  test('declares appliesTo and dependsOn', () => {
    expect(done.name).toBe('done');
    expect(done.appliesTo).toEqual(['completable', 'scheduled', 'date-bounded', 'count-bounded']);
    expect(done.dependsOn).toEqual(
      expect.arrayContaining(['items', 'item_properties'])
    );
  });
});
