import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { periodCount } from '../periodCount';

function seedItem(db: DB, id: string): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
     VALUES (?, 'u-1', ?, '["completable"]', '{}', 0, 'regular', '2026-05-17T00:00:00.000Z')`
  ).run(id, id);
  return {
    id,
    user_id: 'u-1',
    name: id,
    behaviors: ['completable'],
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

function tap(db: DB, item_id: string, actioned_at: string): void {
  db.prepare(
    `INSERT INTO action_logs
       (id, item_id, user_id, actioned_at, created_at, event_type, source,
        occurrence_id, property_def_id)
     VALUES (?, ?, 'u-1', ?, ?, 'field_set', 'manual', ?, 'pd-tap')`
  ).run(`log-${actioned_at}`, item_id, actioned_at, actioned_at, `occ-${actioned_at}`);
}

describe('periodCount', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    // 2026-05-17 is a Sunday. The Monday of its ISO week is 2026-05-11.
    ctx = { db: betterSqliteAsExpoApiAdapter(db), asof: '2026-05-17T15:00:00.000Z' };
  });

  afterEach(() => {
    db.close();
  });

  test('day period counts only taps in the same UTC date', async () => {
    const item = seedItem(db, 'it-1');
    tap(db, 'it-1', '2026-05-17T08:00:00.000Z');
    tap(db, 'it-1', '2026-05-17T20:00:00.000Z');
    tap(db, 'it-1', '2026-05-16T23:59:59.000Z');
    tap(db, 'it-1', '2026-05-18T00:00:01.000Z');
    expect(await periodCount.compute(item, ctx, 'day')).toBe(2);
  });

  test('week period counts taps Monday->Sunday (ISO week) — Monday-of-week math correct', async () => {
    const item = seedItem(db, 'it-1');
    // ISO week containing 2026-05-17 is Mon 2026-05-11 -> Sun 2026-05-17.
    tap(db, 'it-1', '2026-05-11T00:00:00.000Z'); // Monday — inclusive start
    tap(db, 'it-1', '2026-05-14T12:00:00.000Z'); // Thursday
    tap(db, 'it-1', '2026-05-17T23:59:59.000Z'); // Sunday — inclusive end
    tap(db, 'it-1', '2026-05-10T23:59:59.000Z'); // Sunday prev — excluded
    tap(db, 'it-1', '2026-05-18T00:00:01.000Z'); // Monday next — excluded
    expect(await periodCount.compute(item, ctx, 'week')).toBe(3);
  });

  test('week period — asof on a Monday counts that Monday as start of week', async () => {
    const item = seedItem(db, 'it-1');
    // 2026-05-11 IS a Monday.
    const mondayCtx: DerivContext = {
      db: betterSqliteAsExpoApiAdapter(db),
      asof: '2026-05-11T12:00:00.000Z',
    };
    tap(db, 'it-1', '2026-05-11T00:00:00.000Z'); // Monday — inclusive
    tap(db, 'it-1', '2026-05-10T23:59:59.000Z'); // Sunday prev — excluded
    expect(await periodCount.compute(item, mondayCtx, 'week')).toBe(1);
  });

  test('month period counts taps within the same UTC year-month', async () => {
    const item = seedItem(db, 'it-1');
    tap(db, 'it-1', '2026-05-01T00:00:00.000Z');
    tap(db, 'it-1', '2026-05-31T23:59:59.000Z');
    tap(db, 'it-1', '2026-04-30T23:59:59.000Z');
    tap(db, 'it-1', '2026-06-01T00:00:01.000Z');
    expect(await periodCount.compute(item, ctx, 'month')).toBe(2);
  });

  test('ignores other pds (only pd-tap field_set rows counted)', async () => {
    const item = seedItem(db, 'it-1');
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id, value_text)
       VALUES ('log-n', 'it-1', 'u-1', '2026-05-17T08:00:00.000Z',
               '2026-05-17T08:00:00.000Z', 'field_set', 'manual', 'occ-n',
               'pd-notes', 'hi')`
    ).run();
    expect(await periodCount.compute(item, ctx, 'day')).toBe(0);
  });

  test('returns 0 when no taps', async () => {
    const item = seedItem(db, 'it-1');
    expect(await periodCount.compute(item, ctx, 'day')).toBe(0);
  });

  test('declares appliesTo and dependsOn', () => {
    expect(periodCount.name).toBe('periodCount');
    expect(periodCount.appliesTo).toEqual(['completable', 'countable', 'per-log-fields']);
    expect(periodCount.dependsOn).toContain('action_logs');
  });
});
