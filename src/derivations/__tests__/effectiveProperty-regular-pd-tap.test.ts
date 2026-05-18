// F3 regression — pd-tap on regular-kind items.
// tapDispatcher writes pd-tap to parent regular items in 3 branches
// (completable non-recurring, per-log-fields, countable). Pre-migration 015,
// pd-tap.allowed_kinds=["occurrence"] caused effectiveProperty's allowed_kinds
// gate (effectiveProperty.ts:42-43) to silently return null. Post-migration:
// allowed_kinds=["regular","occurrence"] — the read returns the row.

import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
  MIGRATION_FILES,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { effectiveProperty } from '../effectiveProperty';

function seedRegular(db: DB, id: string): Item {
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '[]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: [],
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function writePdTap(db: DB, item_id: string, source: string): void {
  db.prepare(
    `INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
     VALUES (?, 'pd-tap', ?, '2026-05-17T00:00:00.000Z')`
  ).run(item_id, source);
}

describe('effectiveProperty — pd-tap on regular items (F3 regression)', () => {
  test('post-migration_015: returns pd-tap row written to regular item', async () => {
    const db = freshMigratedDb();
    const ctx: DerivContext = { db: betterSqliteAsExpoApiAdapter(db) };
    const item = seedRegular(db, 'it-regular');
    writePdTap(db, 'it-regular', 'manual');
    const got = await effectiveProperty.compute(item, ctx, 'pd-tap');
    expect(got).not.toBeNull();
    expect(got!.value_text).toBe('manual');
    expect(got!.item_id).toBe('it-regular');
    db.close();
  });

  test('post-migration_015: pd-actioned_at also readable on regular items', async () => {
    const db = freshMigratedDb();
    const ctx: DerivContext = { db: betterSqliteAsExpoApiAdapter(db) };
    const item = seedRegular(db, 'it-regular');
    db.prepare(
      `INSERT INTO item_properties (item_id, property_def_id, value_date, updated_at)
       VALUES ('it-regular', 'pd-actioned_at', '2026-05-17T12:00:00.000Z', '2026-05-17T00:00:00.000Z')`
    ).run();
    const got = await effectiveProperty.compute(item, ctx, 'pd-actioned_at');
    expect(got).not.toBeNull();
    expect(got!.value_date).toBe('2026-05-17T12:00:00.000Z');
    db.close();
  });

  test('pre-migration_015 (sanity baseline): allowed_kinds gate blocks pd-tap on regular', async () => {
    // Apply migrations up through 014 only — proves the bug existed.
    const upToFourteen = MIGRATION_FILES.filter(
      (f) => !f.startsWith('migration_015_')
    );
    const db = freshMigratedDb(upToFourteen);
    const ctx: DerivContext = { db: betterSqliteAsExpoApiAdapter(db) };
    const item = seedRegular(db, 'it-regular');
    writePdTap(db, 'it-regular', 'manual');
    const got = await effectiveProperty.compute(item, ctx, 'pd-tap');
    expect(got).toBeNull();
    db.close();
  });
});
