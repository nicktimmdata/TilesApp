import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { lastLogged } from '../lastLogged';

function seedItem(db: DB, id: string): Item {
  db.prepare(
    `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
     VALUES (?, 'u-1', ?, '["completable"]', '{}', 0, '2026-05-17T00:00:00.000Z')`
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

function insertTap(db: DB, item_id: string, actioned_at: string): void {
  db.prepare(
    `INSERT INTO action_logs
       (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
        source, occurrence_id, property_def_id)
     VALUES (?, ?, 'u-1', ?, ?, 'field_set', NULL, 'manual', ?, 'pd-tap')`
  ).run(`log-${actioned_at}`, item_id, actioned_at, actioned_at, `occ-${actioned_at}`);
}

describe('lastLogged', () => {
  let db: DB;
  let ctx: DerivContext;

  beforeEach(() => {
    db = freshMigratedDb();
    ctx = { db: betterSqliteAsExpoApiAdapter(db) };
  });

  afterEach(() => {
    db.close();
  });

  test('returns null when no taps logged', async () => {
    const item = seedItem(db, 'it-1');
    expect(await lastLogged.compute(item, ctx)).toBeNull();
  });

  test('returns most recent actioned_at of pd-tap field_set rows', async () => {
    const item = seedItem(db, 'it-2');
    insertTap(db, 'it-2', '2026-05-17T08:00:00.000Z');
    insertTap(db, 'it-2', '2026-05-17T12:00:00.000Z');
    insertTap(db, 'it-2', '2026-05-17T10:00:00.000Z');
    expect(await lastLogged.compute(item, ctx)).toBe('2026-05-17T12:00:00.000Z');
  });

  test('ignores other pd field_set rows', async () => {
    const item = seedItem(db, 'it-3');
    db.prepare(
      `INSERT INTO action_logs
         (id, item_id, user_id, actioned_at, created_at, event_type, source,
          occurrence_id, property_def_id, value_text)
       VALUES ('log-n', 'it-3', 'u-1', '2026-05-17T11:00:00.000Z',
               '2026-05-17T11:00:00.000Z', 'field_set', 'manual', 'occ-n',
               'pd-notes', 'hi')`
    ).run();
    expect(await lastLogged.compute(item, ctx)).toBeNull();
  });

  test('declares appliesTo and dependsOn', () => {
    expect(lastLogged.name).toBe('lastLogged');
    expect(lastLogged.appliesTo).toEqual(['completable', 'countable', 'per-log-fields']);
    expect(lastLogged.dependsOn).toContain('action_logs');
  });
});
