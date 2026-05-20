// Mock RN/Expo-native modules that don't load in jest's node env. Transitively
// imported by itemsDao, writePath, materializationHandler, and tapDispatcher.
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

import * as dispatcher from '../tapDispatcher';
import * as itemsDao from '../itemsDao';
import * as writePath from '../writePath';
import * as handler from '../materializationHandler';
import * as behaviorConfigCache from '../behaviorConfigCache';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';

function setDbForAll(adapter: ReturnType<typeof betterSqliteAsExpoApiAdapter>): void {
  itemsDao.__setTestDb(adapter as unknown as Parameters<typeof itemsDao.__setTestDb>[0]);
  writePath.__setTestDb(adapter as unknown as Parameters<typeof writePath.__setTestDb>[0]);
  handler.__setTestDb(adapter as unknown as Parameters<typeof handler.__setTestDb>[0]);
  dispatcher.__setTestDb(adapter as unknown as Parameters<typeof dispatcher.__setTestDb>[0]);
  // R4 chokepoint — createItem / recordAction run regen inside their tx.
  behaviorConfigCache.__setTestDb(adapter as unknown as Parameters<typeof behaviorConfigCache.__setTestDb>[0]);
}
function clearAll(): void {
  itemsDao.__clearTestDb();
  writePath.__clearTestDb();
  handler.__clearTestDb();
  handler.__resetQueue();
  dispatcher.__clearTestDb();
  behaviorConfigCache.__clearTestDb();
}

describe('tapDispatcher — completable branch', () => {
  test('non-recurring completable: direct mark on parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Buy milk',
      behaviors: ['completable'],
    });

    const result = await dispatcher.dispatchTap({
      item_id: todo.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(todo.id);
    expect(result.behavior).toBe('completable');
    const fieldPdIds = result.fields.map((f) => f.property_def_id);
    expect(fieldPdIds).toContain('pd-tap');
    expect(result.lifecycle_payload).toBeUndefined();

    clearAll();
    db.close();
  });

  test('recurring completable, tap inside ±3% of slot → materialize past slot', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    // Daily 7am vitamin. Recurrence interval = 86_400_000 ms.
    // 3% window = ±2_592_000 ms = ±43.2 minutes around the slot.
    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Tap at 6:30am — 30 minutes before the 7am slot. Within ±43.2 min window.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T06:30:00.000Z',
      gesture: 'right_half_tap',
    });

    expect(result.target_item_id).not.toBeNull();
    expect(result.target_item_id).not.toBe(parent.id); // a materialized child
    const child = await itemsDao.getItemById(result.target_item_id!);
    expect(child!.kind).toBe('occurrence');
    expect(child!.original_slot).toBe('2026-05-17T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('recurring completable, tap OUTSIDE ±3% → next slot (no backfill)', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Tap at 9:00am — 2hr after 7am slot. Outside the ±43.2-min (3%) window.
    // Expected: bind to NEXT slot (tomorrow 7am), backfilling treats today's
    // 7am as missed.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T09:00:00.000Z',
      gesture: 'right_half_tap',
    });

    expect(result.target_item_id).not.toBeNull();
    const child = await itemsDao.getItemById(result.target_item_id!);
    expect(child!.original_slot).toBe('2026-05-18T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('completable already-completed past slot → tap maps to next slot', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Vitamin daily 7am',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['07:00'],
          rule_id: 'rule-7am-daily',
          interval_ms: 86_400_000,
        },
      },
    });

    // Pre-materialize today's slot AND mark it completed.
    const child_id = await handler.materializeIfNeeded({
      user_id: 'u-1',
      origin_id: parent.id,
      rule_id: 'rule-7am-daily',
      original_slot: '2026-05-17T07:00:00.000Z',
    });
    await writePath.recordAction({
      item_id: child_id,
      user_id: 'u-1',
      source: 'manual',
      behavior: 'completable',
      actioned_at: '2026-05-17T07:05:00.000Z',
      fields: [
        { property_def_id: 'pd-actioned_at', value_date: '2026-05-17T07:05:00.000Z' },
        { property_def_id: 'pd-tap', value_text: 'manual' },
      ],
    });

    // Tap again at 6:30am the same day — today's slot is already complete,
    // expected: bind to TOMORROW's slot, NOT re-complete today's.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T06:30:00.000Z',
      gesture: 'right_half_tap',
    });

    const newChild = await itemsDao.getItemById(result.target_item_id!);
    expect(newChild!.original_slot).toBe('2026-05-18T07:00:00.000Z');

    clearAll();
    db.close();
  });

  test('nextSlotAfter with unsorted slots returns correct minimum next slot', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    // Slots stored unsorted: 22:00 before 07:00. Tap at 9am.
    // nextSlotAfter should find 22:00 today (the true minimum next slot),
    // not 22:00 then stop — it must collect all candidates and take Math.min.
    const parent = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Two-slot item unsorted',
      behaviors: ['scheduled', 'completable'],
      behavior_config: {
        scheduled: {
          recurrence: 'daily',
          slots: ['22:00', '07:00'], // intentionally unsorted
          rule_id: 'rule-two-slots',
          interval_ms: 86_400_000,
        },
      },
    });

    // Tap at 9:00am. Both today's 22:00 and tomorrow's 07:00 are after tap.
    // Minimum next slot = today 22:00.
    const result = await dispatcher.dispatchTap({
      item_id: parent.id,
      tap_timestamp: '2026-05-17T09:00:00.000Z',
      gesture: 'right_half_tap',
    });

    expect(result.target_item_id).not.toBeNull();
    const child = await itemsDao.getItemById(result.target_item_id!);
    expect(child!.original_slot).toBe('2026-05-17T22:00:00.000Z');

    clearAll();
    db.close();
  });
});

describe('tapDispatcher — per-log-fields branch', () => {
  test('non-recurring tracker: log goes directly on parent', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Cucumbers purchased',
      behaviors: ['per-log-fields'],
      behavior_config: { 'per-log-fields': { intent: 'tracker' } },
    });

    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T15:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(tracker.id);
    expect(result.behavior).toBe('per-log-fields');
    expect(result.reject_reason).toBeUndefined();
    expect(result.fields.find((f) => f.property_def_id === 'pd-tap')).toBeDefined();

    clearAll();
    db.close();
  });

  test('recurring per-log-fields IN RANGE: log allowed', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    // A water-tracker style item: 06:00–22:00 daily window.
    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Water intake',
      behaviors: ['scheduled', 'per-log-fields'],
      behavior_config: {
        scheduled: {
          range_start: '06:00',
          range_end: '22:00',
          recurrence: 'daily',
        },
        'per-log-fields': { intent: 'tracker' },
      },
    });

    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T12:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBe(tracker.id);
    expect(result.behavior).toBe('per-log-fields');

    clearAll();
    db.close();
  });

  test('recurring per-log-fields OUTSIDE RANGE: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const tracker = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Water intake',
      behaviors: ['scheduled', 'per-log-fields'],
      behavior_config: {
        scheduled: {
          range_start: '06:00',
          range_end: '22:00',
          recurrence: 'daily',
        },
      },
    });

    // 03:00 — before range starts.
    const result = await dispatcher.dispatchTap({
      item_id: tracker.id,
      tap_timestamp: '2026-05-17T03:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('out_of_range');

    clearAll();
    db.close();
  });
});

describe('tapDispatcher — countable branch', () => {
  test('every tap is a fresh tally event on the parent item', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const counter = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Pushup count',
      behaviors: ['countable'],
    });

    const a = await dispatcher.dispatchTap({
      item_id: counter.id,
      tap_timestamp: '2026-05-17T08:00:00.000Z',
      gesture: 'log_button',
    });
    const b = await dispatcher.dispatchTap({
      item_id: counter.id,
      tap_timestamp: '2026-05-17T08:00:01.000Z',
      gesture: 'log_button',
    });

    expect(a.target_item_id).toBe(counter.id);
    expect(b.target_item_id).toBe(counter.id);
    expect(a.behavior).toBe('countable');
    // No slot-matching, no materialization — each call returns a fresh
    // dispatch result. Caller mints a new occurrence_id via writePath.
    expect(a.lifecycle_payload).toBeUndefined();

    clearAll();
    db.close();
  });
});

describe('tapDispatcher — precedence', () => {
  test('item with completable + countable picks completable', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const todo = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Read 30 pages',
      behaviors: ['completable', 'countable'],
    });

    const result = await dispatcher.dispatchTap({
      item_id: todo.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.behavior).toBe('completable');

    clearAll();
    db.close();
  });

  test('item with no recognized behavior: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const note = await itemsDao.createItem({
      user_id: 'u-1',
      name: 'Just a note',
      behaviors: [],
    });

    const result = await dispatcher.dispatchTap({
      item_id: note.id,
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('no_behavior_handler');

    clearAll();
    db.close();
  });

  test('non-existent item: reject', async () => {
    const db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    setDbForAll(adapter);

    const result = await dispatcher.dispatchTap({
      item_id: 'itm-does-not-exist',
      tap_timestamp: '2026-05-17T10:00:00.000Z',
      gesture: 'log_button',
    });

    expect(result.target_item_id).toBeNull();
    expect(result.reject_reason).toBe('item_not_found');

    clearAll();
    db.close();
  });
});
