import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

// Mock RN/Expo-native modules that don't load in jest's node env. writePath
// imports getDatabase (expo-sqlite -> react-native) and newId (expo-crypto).
// Neither is exercised when __setTestDb is active, but module-load resolution
// still walks them.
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

import * as writePath from '../writePath';
import * as actionLogsDao from '../actionLogsDao';
import { listFieldSetRows } from '../actionLogsDao';
import * as itemsDao from '../itemsDao';
import * as templatesDao from '../templatesDao';
import * as handler from '../materializationHandler';
import * as behaviorConfigCache from '../behaviorConfigCache';
import * as goalsDao from '../goalsDao';
import { catalog } from '../../derivations';
import { lastLogged } from '../../derivations/lastLogged';
import { effectiveConfig } from '../../derivations/effectiveConfig';
import { effectiveProperty } from '../../derivations/effectiveProperty';
import { periodCount } from '../../derivations/periodCount';

// Rebuild canary — phase 1 (S6.6 scope: field_set handler).
//
// Invariant under test (dec-0014 R'): the item_properties cache is fully
// reconstructible from the action_logs field_set stream. Wiping the cache
// and replaying every field_set row in actioned_at order MUST produce a
// snapshot identical to what the live write path produced.
//
// Phase 2 (lifecycle:cloned 3 modes + lifecycle:label_assigned + archived)
// lands in S6.7. Phase 3 (derivation re-resolution) lands in S6.8.

describe('rebuild canary phase 1 — field_set handler', () => {
  let db: DB;

  beforeAll(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    actionLogsDao.__setTestDb(adapter as unknown as Parameters<typeof actionLogsDao.__setTestDb>[0]);
    // R4 chokepoint — recordAction now runs regen inside its tx.
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-c1', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
  });

  afterAll(() => {
    writePath.__clearTestDb();
    actionLogsDao.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });

  test('replay field_set rows reproduces item_properties exactly', async () => {
    // Drive writes through the canonical write path.
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T10:00:00.000Z',
      fields: [{ property_def_id: 'pd-notes', value_text: 'first' }],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T11:00:00.000Z',
      fields: [
        { property_def_id: 'pd-notes', value_text: 'second (overwrites first)' },
        { property_def_id: 'pd-count_target', value_num: 5 },
      ],
    });
    await writePath.recordAction({
      item_id: 'it-c1',
      user_id: 'local-user',
      source: 'manual',
      actioned_at: '2026-05-16T12:00:00.000Z',
      fields: [{ property_def_id: 'pd-recurrence', value_json: [{ id: 'r1', freq: 'weekly' }] }],
    });

    // Snapshot live cache.
    const liveCache = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');

    // Wipe cache.
    db.exec(`DELETE FROM item_properties WHERE item_id = 'it-c1'`);
    expect(
      (db.prepare('SELECT COUNT(*) AS n FROM item_properties WHERE item_id = ?').get('it-c1') as { n: number }).n
    ).toBe(0);

    // Replay field_set rows in actioned_at order.
    const rows = await listFieldSetRows();
    for (const row of rows) {
      if (!row.property_def_id) continue;
      db.prepare(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`
      ).run(
        row.item_id,
        row.property_def_id,
        row.value_text ?? null,
        row.value_num ?? null,
        row.value_date ?? null,
        row.value_json === null || row.value_json === undefined ? null : JSON.stringify(row.value_json),
        row.actioned_at
      );
    }

    // Compare rebuilt cache against snapshot.
    const rebuilt = db
      .prepare('SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC')
      .all('it-c1');
    expect(rebuilt).toEqual(liveCache);
  });
});

describe('rebuild canary phase 2 — lifecycle:cloned modes', () => {
  test('replay materialize_occurrence reconstructs occurrence items', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Daily',
      behaviors: ['scheduled'],
    });
    const slots = [
      '2026-05-17T07:00:00.000Z',
      '2026-05-18T07:00:00.000Z',
      '2026-05-19T07:00:00.000Z',
    ];
    const expected: Array<{ origin_id: string; original_slot: string }> = [];
    for (const slot of slots) {
      const child_id = await handler.materializeIfNeeded({
        user_id: 'u-1',
        origin_id: parent.id,
        rule_id: 'r-1',
        original_slot: slot,
      });
      const child = await itemsDao.getItemById(child_id);
      expected.push({ origin_id: child!.origin_id!, original_slot: child!.original_slot! });
    }

    // Snapshot the canonical occurrence rows.
    const before = await adapter.getAllAsync<{ origin_id: string; original_slot: string }>(
      `SELECT origin_id, original_slot FROM items
        WHERE kind = 'occurrence' AND origin_id = ?
        ORDER BY original_slot ASC`,
      parent.id
    );
    expect(before).toEqual(expected);

    // Capture events BEFORE deleting occurrences — action_logs rows for
    // occurrence items cascade-delete with the items row (ON DELETE CASCADE).
    // In a real rebuild the log is replayed from an external snapshot or a
    // backup of the log itself, not from the live DB after deletion.
    const events = await adapter.getAllAsync<{
      item_id: string;
      actioned_at: string;
      payload: string;
    }>(
      `SELECT item_id, actioned_at, payload FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') = 'materialize_occurrence'
        ORDER BY actioned_at ASC`
    );

    // Drop the occurrences (simulate cache loss — action_logs rows cascade too).
    await adapter.runAsync(
      `DELETE FROM items WHERE kind = 'occurrence' AND origin_id = ?`,
      parent.id
    );
    for (const ev of events) {
      const p = JSON.parse(ev.payload);
      // Replay must NOT call materializeIfNeeded (that would re-find via the
      // OTHER lifecycle row that still exists). Instead, INSERT the row at
      // its original item_id from the event so identity is preserved.
      await adapter.runAsync(
        `INSERT INTO items
           (id, user_id, name, behaviors, behavior_config, is_archived,
            kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
         VALUES (?, ?, ?, '["scheduled"]', '{}', 0,
                 'occurrence', ?, ?, ?, NULL, ?)`,
        ev.item_id,
        'u-1',
        'Daily',
        parent.id,
        parent.id,
        p.original_slot,
        ev.actioned_at
      );
    }

    const after = await adapter.getAllAsync<{ origin_id: string; original_slot: string }>(
      `SELECT origin_id, original_slot FROM items
        WHERE kind = 'occurrence' AND origin_id = ?
        ORDER BY original_slot ASC`,
      parent.id
    );
    expect(after).toEqual(before);

    itemsDao.__clearTestDb();
    writePath.__clearTestDb();
    handler.__clearTestDb();
    handler.__resetQueue();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });

  test('replay use-template + duplicate reconstructs clones (lineage cols only)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    templatesDao.__setTestDb(adapter as unknown as Parameters<typeof templatesDao.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const source = await itemsDao.createItem({ user_id: 'u-1', name: 'Recipe' });
    await templatesDao.promoteToTemplate(source.id);
    const c1 = await itemsDao.clone(source.id, 'use-template', { user_id: 'u-1' });
    const c2 = await itemsDao.clone(source.id, 'duplicate', { user_id: 'u-1' });

    const snapshot = await adapter.getAllAsync<{ id: string; cloned_from_id: string; origin_id: string }>(
      `SELECT id, cloned_from_id, origin_id FROM items
        WHERE cloned_from_id = ? ORDER BY id ASC`,
      source.id
    );
    expect(snapshot).toHaveLength(2);

    // Capture events BEFORE deleting clones — action_logs cascade-deletes with items.
    const events = await adapter.getAllAsync<{
      item_id: string;
      payload: string;
      actioned_at: string;
    }>(
      `SELECT item_id, payload, actioned_at FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.mode') IN ('use-template','duplicate')
        ORDER BY actioned_at ASC`
    );

    await adapter.runAsync(`DELETE FROM items WHERE id IN (?, ?)`, c1.id, c2.id);
    for (const ev of events) {
      const p = JSON.parse(ev.payload);
      await adapter.runAsync(
        `INSERT INTO items
           (id, user_id, name, behaviors, behavior_config, is_archived,
            kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
         VALUES (?, ?, ?, '[]', '{}', 0, 'regular', ?, ?, NULL, NULL, ?)`,
        ev.item_id,
        'u-1',
        'Recipe',
        p.source_item_id,
        p.source_item_id,
        ev.actioned_at
      );
    }

    const after = await adapter.getAllAsync<{ id: string; cloned_from_id: string; origin_id: string }>(
      `SELECT id, cloned_from_id, origin_id FROM items
        WHERE cloned_from_id = ? ORDER BY id ASC`,
      source.id
    );
    expect(after).toEqual(snapshot);

    itemsDao.__clearTestDb();
    writePath.__clearTestDb();
    templatesDao.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });
});

describe('rebuild canary phase 2 — lifecycle:archived', () => {
  test('replay archived events reconstructs is_archived', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const item = await itemsDao.createItem({ user_id: 'u-1', name: 'Doomed' });
    // Emit a lifecycle:archived event.
    await writePath.recordAction({
      item_id: item.id,
      user_id: 'u-1',
      source: 'manual',
      behavior: null,
      lifecycle_payload: { reason: 'user_initiated' },
    });
    // Update is_archived to reflect the event (this is what production does
    // alongside the lifecycle write).
    await adapter.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', item.id);

    // Cache wipe: reset is_archived to 0.
    await adapter.runAsync('UPDATE items SET is_archived = 0 WHERE id = ?', item.id);

    // Replay: any item with a lifecycle:archived event → is_archived = 1.
    const archived = await adapter.getAllAsync<{ item_id: string }>(
      `SELECT DISTINCT item_id FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.reason') IS NOT NULL
          AND behavior IS NULL`
    );
    // Note: replay rule here is intentionally narrow — the production
    // distinguisher for lifecycle:archived vs other lifecycle types is the
    // payload shape. This test exercises the rebuild possibility, not the
    // exact production replayer.
    for (const row of archived) {
      await adapter.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', row.item_id);
    }

    const after = await itemsDao.getItemById(item.id);
    expect(after!.is_archived).toBe(true);

    itemsDao.__clearTestDb();
    writePath.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });
});

describe('rebuild canary phase 2 — lifecycle:label_assigned', () => {
  test('replay label_assigned events reconstructs label_assignments', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const item = await itemsDao.createItem({ user_id: 'u-1', name: 'Tagged' });
    // Seed a label under the migration-seeded 'lt-tag' label_type (already exists in schema).
    await adapter.runAsync(
      `INSERT INTO labels (id, user_id, label_type_id, name, color, created_at)
       VALUES ('lbl-health','local-user','lt-tag','health',NULL,'2026-05-17T00:00:00.000Z')`
    );

    // label_assignments PK is (label_id, entity_id, entity_type) — no id column.
    // assignment_id is stored in the lifecycle:label_assigned payload for idempotency lookup.
    const assignment_id = 'la-1';
    await writePath.recordAction({
      item_id: item.id,
      user_id: 'u-1',
      source: 'manual',
      behavior: null,
      lifecycle_payload: {
        label_id: 'lbl-health',
        assignment_id,
        direction: 'attached',
      },
    });
    // Mirror to the cache.
    await adapter.runAsync(
      `INSERT INTO label_assignments (label_id, entity_id, entity_type, assigned_at)
       VALUES ('lbl-health', ?, 'item', '2026-05-17T00:00:00.000Z')`,
      item.id
    );

    // Wipe + replay.
    await adapter.runAsync(
      `DELETE FROM label_assignments WHERE label_id = 'lbl-health' AND entity_id = ?`,
      item.id
    );
    const events = await adapter.getAllAsync<{ item_id: string; payload: string; actioned_at: string }>(
      `SELECT item_id, payload, actioned_at FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.label_id') IS NOT NULL`
    );
    for (const ev of events) {
      const p = JSON.parse(ev.payload);
      if (p.direction === 'attached') {
        await adapter.runAsync(
          `INSERT INTO label_assignments (label_id, entity_id, entity_type, assigned_at)
           VALUES (?, ?, 'item', ?)`,
          p.label_id,
          ev.item_id,
          ev.actioned_at
        );
      }
    }

    const reread = await adapter.getFirstAsync<{ label_id: string }>(
      `SELECT label_id FROM label_assignments WHERE label_id = 'lbl-health' AND entity_id = ?`,
      item.id
    );
    expect(reread).not.toBeNull();

    itemsDao.__clearTestDb();
    writePath.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });
});

describe('rebuild canary phase 3 — derivation re-resolution', () => {
  test('all first-citizen derivations recompute identically after log replay', async () => {
    // Set up — same shape as phase 1: a single regular item + a few field_set
    // events through writePath, plus a recurrence + materialized occurrence.
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    actionLogsDao.__setTestDb(adapter as unknown as Parameters<typeof actionLogsDao.__setTestDb>[0]);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'recurring',
      behaviors: ['scheduled', 'completable'],
    });
    await writePath.recordAction({
      item_id: parent.id,
      user_id: 'u-1',
      source: 'manual',
      actioned_at: '2026-05-17T00:00:00.000Z',
      fields: [{ property_def_id: 'pd-recurrence', value_json: [{ id: 'r1', freq: 'daily' }] }],
    });
    await writePath.recordAction({
      item_id: parent.id,
      user_id: 'u-1',
      source: 'manual',
      actioned_at: '2026-05-17T08:00:00.000Z',
      fields: [{ property_def_id: 'pd-tap', value_text: 'tapped' }],
    });
    await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'r1',
      original_slot: '2026-05-18T07:00:00.000Z',
    });

    const liveItem = await itemsDao.getItemById(parent.id);
    const ctx = { db: adapter, asof: '2026-05-17T20:00:00.000Z' };

    // Snapshot derivation outputs from the live DB.
    const liveSnap = {
      lastLogged: await lastLogged.compute(liveItem!, ctx),
      effectiveConfig: await effectiveConfig.compute(liveItem!, ctx, 'scheduled', 'recurrence'),
      effectiveProperty: await effectiveProperty.compute(liveItem!, ctx, 'pd-tap'),
      periodCount_day: await periodCount.compute(liveItem!, ctx, 'day'),
      periodCount_week: await periodCount.compute(liveItem!, ctx, 'week'),
      catalogSize: Object.keys(catalog).length,
    };
    expect(liveSnap.catalogSize).toBe(11);

    // Wipe item_properties cache (phase 1 invariant — rebuildable from logs).
    // behavior_config column also caches values; we leave it alone since
    // behaviorConfigCache.regenBehaviorConfig is exercised in phase 1's own
    // test. The derivations under test in phase 3 read either item_properties
    // directly (effectiveProperty, periodCount via action_logs, lastLogged
    // via action_logs) or behavior_config (effectiveConfig). Wiping
    // item_properties exercises the field_set replay path for the
    // item_properties consumers.
    db.exec(`DELETE FROM item_properties WHERE item_id = '${parent.id}'`);

    // Replay field_set rows in actioned_at order — same loop as phase 1.
    const rows = await listFieldSetRows();
    for (const row of rows) {
      if (!row.property_def_id) continue;
      if (row.item_id !== parent.id) continue;
      db.prepare(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`
      ).run(
        row.item_id,
        row.property_def_id,
        row.value_text ?? null,
        row.value_num ?? null,
        row.value_date ?? null,
        row.value_json === null || row.value_json === undefined ? null : JSON.stringify(row.value_json),
        row.actioned_at
      );
    }

    // Recompute derivations after replay — must match live snapshot.
    const replaySnap = {
      lastLogged: await lastLogged.compute(liveItem!, ctx),
      effectiveConfig: await effectiveConfig.compute(liveItem!, ctx, 'scheduled', 'recurrence'),
      effectiveProperty: await effectiveProperty.compute(liveItem!, ctx, 'pd-tap'),
      periodCount_day: await periodCount.compute(liveItem!, ctx, 'day'),
      periodCount_week: await periodCount.compute(liveItem!, ctx, 'week'),
      catalogSize: Object.keys(catalog).length,
    };
    expect(replaySnap).toEqual(liveSnap);

    writePath.__clearTestDb();
    actionLogsDao.__clearTestDb();
    itemsDao.__clearTestDb();
    handler.__clearTestDb();
    handler.__resetQueue();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });
});

describe('rebuild canary phase 3.5 — goal_* lifecycle replay reconstructs goals cache', () => {
  test('replay goal_created + goal_updated + goal_archived reproduces goals cache', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
    itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
    goalsDao.__setTestDb(adapter as unknown as Parameters<typeof goalsDao.__setTestDb>[0]);
    behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);

    const item = await itemsDao.createItem({ user_id: 'u-1', name: 'Water', behaviors: ['per-log-fields'] });
    const g1 = await goalsDao.createGoal({ item_id: item.id, user_id: 'u-1', period: 'day', target: 8, direction: 'higher', is_default: true });
    const g2 = await goalsDao.createGoal({
      item_id: item.id, user_id: 'u-1', name: 'Disney', period: 'day', target: 12, direction: 'higher',
      starts_at: '2026-05-20T00:00:00.000Z', ends_at: '2026-06-02T23:59:59.999Z',
    });
    await goalsDao.updateGoal({ goal_id: g1.id, user_id: 'u-1', changes: { target: 10, excused_mode_enabled: true } });
    await goalsDao.archiveGoal({ goal_id: g2.id, user_id: 'u-1' });

    // Snapshot live cache.
    const liveCache = db.prepare(`SELECT * FROM goals WHERE item_id = ? ORDER BY id ASC`).all(item.id);
    expect(liveCache).toHaveLength(1);   // g2 archived; g1 remains
    expect((liveCache[0] as { target: number }).target).toBe(10);

    // Capture goal_* lifecycle rows BEFORE wipe — action_logs cascade-deletes
    // w/ items so capture here.
    const events = await adapter.getAllAsync<{ item_id: string; payload: string; actioned_at: string }>(
      `SELECT item_id, payload, actioned_at FROM action_logs
        WHERE event_type = 'lifecycle'
          AND json_extract(payload, '$.action') IN ('goal_created','goal_updated','goal_archived')
        ORDER BY actioned_at ASC`
    );
    expect(events).toHaveLength(4);   // 2 created + 1 updated + 1 archived

    // Wipe goals cache.
    db.exec(`DELETE FROM goals WHERE item_id = '${item.id}'`);
    expect(db.prepare(`SELECT COUNT(*) AS n FROM goals WHERE item_id = ?`).get(item.id)).toEqual({ n: 0 });

    // Replay: apply each goal_* event in actioned_at order.
    for (const ev of events) {
      const p = JSON.parse(ev.payload);
      if (p.action === 'goal_created') {
        await adapter.runAsync(
          `INSERT INTO goals (id, item_id, user_id, name, period, target, direction, starts_at, ends_at, is_default, excused_mode_enabled, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p.goal_id, ev.item_id, 'u-1', p.name, p.period,
          p.target, p.direction, p.starts_at, p.ends_at,
          p.is_default ? 1 : 0, p.excused_mode_enabled ? 1 : 0, ev.actioned_at
        );
      } else if (p.action === 'goal_updated') {
        const setParts: string[] = [];
        const setArgs: unknown[] = [];
        for (const [k, v] of Object.entries(p.changes)) {
          const sqlVal = typeof v === 'boolean' ? (v ? 1 : 0) : v;
          setParts.push(`${k} = ?`);
          setArgs.push(sqlVal);
        }
        if (setParts.length > 0) {
          await adapter.runAsync(`UPDATE goals SET ${setParts.join(', ')} WHERE id = ?`, ...setArgs, p.goal_id);
        }
      } else if (p.action === 'goal_archived') {
        await adapter.runAsync(`DELETE FROM goals WHERE id = ?`, p.goal_id);
      }
    }

    // Compare modulo created_at — the lifecycle row's actioned_at is set by
    // recordAction (uses its own default) while the goals row's created_at is
    // set by createGoal a moment later. Sub-ms drift is irrelevant; the
    // rebuild invariant is that every cache field reconstructs, and
    // created_at would be sourced from the goal_created event's actioned_at
    // in a real rebuilder.
    const rebuilt = db.prepare(`SELECT * FROM goals WHERE item_id = ? ORDER BY id ASC`).all(item.id);
    const strip = (rows: unknown[]) =>
      rows.map((r) => {
        const { created_at: _ca, ...rest } = r as Record<string, unknown>;
        return rest;
      });
    expect(strip(rebuilt)).toEqual(strip(liveCache));

    writePath.__clearTestDb();
    itemsDao.__clearTestDb();
    goalsDao.__clearTestDb();
    behaviorConfigCache.__clearTestDb();
    db.close();
  });
});
