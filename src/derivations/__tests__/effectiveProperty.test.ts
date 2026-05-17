import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { effectiveProperty } from '../effectiveProperty';

function seedItem(
  db: DB,
  id: string,
  kind: 'regular' | 'occurrence',
  origin_id: string | null
): Item {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind,
        origin_id, original_slot, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, ?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(
    id,
    id,
    kind,
    origin_id,
    kind === 'occurrence' ? '2026-05-18T07:00:00.000Z' : null
  );
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: [],
    behavior_config: {},
    is_archived: false,
    kind,
    origin_id,
    original_slot: kind === 'occurrence' ? '2026-05-18T07:00:00.000Z' : null,
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function setProp(db: DB, item_id: string, pd_id: string, text: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
     VALUES (?, ?, ?, '2026-05-17T00:00:00.000Z')`
  ).run(item_id, pd_id, text);
}

describe('effectiveProperty', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns own value when set on item', async () => {
    const item = seedItem(db, 'it-1', 'regular', null);
    setProp(db, 'it-1', 'pd-notes', 'mine');
    const got = await effectiveProperty.compute(item, ctx, 'pd-notes');
    expect(got?.value_text).toBe('mine');
  });

  test('walks origin chain when missing on item (occurrence -> parent)', async () => {
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    setProp(db, 'it-parent', 'pd-notes', 'inherited');
    const got = await effectiveProperty.compute(child, ctx, 'pd-notes');
    expect(got?.value_text).toBe('inherited');
    expect(got?.item_id).toBe('it-parent');
  });

  test('returns null when missing at every level of chain', async () => {
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    const got = await effectiveProperty.compute(child, ctx, 'pd-notes');
    expect(got).toBeNull();
  });

  test('allowed_kinds filter — returns null when item kind not in allowed_kinds', async () => {
    // pd-recurrence has allowed_kinds=["regular"] per migration_008_seed_pd_regular.sql.
    // An occurrence child querying pd-recurrence must return null even if a
    // parent has it set (the rule belongs to the parent, not its slots).
    seedItem(db, 'it-parent', 'regular', null);
    const child = seedItem(db, 'it-child', 'occurrence', 'it-parent');
    db.prepare(
      `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
       VALUES ('it-parent', 'pd-recurrence', ?, '2026-05-17T00:00:00.000Z')`
    ).run(JSON.stringify([{ id: 'r1', freq: 'daily' }]));
    const got = await effectiveProperty.compute(child, ctx, 'pd-recurrence');
    expect(got).toBeNull();
  });

  test('returns null when property_def does not exist', async () => {
    const item = seedItem(db, 'it-1', 'regular', null);
    const got = await effectiveProperty.compute(item, ctx, 'pd-nonexistent');
    expect(got).toBeNull();
  });

  test('declares appliesTo (universal) and dependsOn', () => {
    expect(effectiveProperty.name).toBe('effectiveProperty');
    expect(effectiveProperty.appliesTo).toEqual([]);
    expect(effectiveProperty.dependsOn).toContain('item_properties');
    expect(effectiveProperty.dependsOn).toContain('property_defs');
  });
});
