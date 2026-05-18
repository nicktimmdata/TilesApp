// F5 — Practice Organizer dogfood seed integrity + resolver round-trip.

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'noop',
}));
jest.mock('../db', () => ({
  getDatabase: jest.fn(() => {
    throw new Error('getDatabase should not be called when __setTestDb is active');
  }),
}));

import type { Database as DB } from 'better-sqlite3';
import { freshMigratedDb, betterSqliteAsExpoApiAdapter } from './testDbHelper';
import * as objectSettingsDao from '../objectSettingsDao';
import { resolveUiSetting } from '../../lib/uiSettingsResolver';

const MEMBER_IDS = [
  'it-saw-weird-thing',
  'it-filled-tires',
  'it-practice-plan',
  'it-availability-email',
  'it-equipment-packed',
  'it-positive',
  'it-negative',
] as const;

const ACCENT_BY_MEMBER: Record<string, string> = {
  'it-saw-weird-thing': '#a855f7',
  'it-filled-tires': '#3b82f6',
  'it-practice-plan': '#22c55e',
  'it-availability-email': '#eab308',
  'it-equipment-packed': '#84cc16',
  'it-positive': '#10b981',
  'it-negative': '#ef4444',
};

describe('migration_016_seed_practice_organizer', () => {
  let db: DB;

  beforeEach(() => {
    db = freshMigratedDb();
    const adapter = betterSqliteAsExpoApiAdapter(db);
    objectSettingsDao.__setTestDb(
      adapter as unknown as Parameters<typeof objectSettingsDao.__setTestDb>[0]
    );
  });

  afterEach(() => {
    objectSettingsDao.__clearTestDb();
    db.close();
  });

  test('seeds 1 widget object with type=widget', () => {
    const row = db
      .prepare('SELECT * FROM objects WHERE id = ?')
      .get('obj-practice-widget') as
      | { type: string; name: string; user_id: string }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.type).toBe('widget');
    expect(row!.name).toBe('Practice Widget');
  });

  test('seeds 1 list item + 7 members (all kind=regular, original_slot NULL)', () => {
    const list = db
      .prepare('SELECT * FROM items WHERE id = ?')
      .get('it-practice-organizer') as
      | { name: string; behaviors: string; kind: string; original_slot: string | null }
      | undefined;
    expect(list).toBeDefined();
    expect(list!.name).toBe('Practice Organizer');
    expect(JSON.parse(list!.behaviors)).toEqual(['list', 'scheduled']);
    expect(list!.kind).toBe('regular');
    expect(list!.original_slot).toBeNull();

    for (const id of MEMBER_IDS) {
      const row = db
        .prepare('SELECT kind, original_slot FROM items WHERE id = ?')
        .get(id) as { kind: string; original_slot: string | null } | undefined;
      expect(row).toBeDefined();
      expect(row!.kind).toBe('regular');
      expect(row!.original_slot).toBeNull();
    }
  });

  test('seeds 7 item_memberships under Practice Organizer', () => {
    const rows = db
      .prepare(
        'SELECT child_id, sort_order FROM item_memberships WHERE parent_id = ? ORDER BY sort_order'
      )
      .all('it-practice-organizer') as { child_id: string; sort_order: number }[];
    expect(rows).toHaveLength(7);
    expect(rows.map((r) => r.child_id)).toEqual([...MEMBER_IDS]);
  });

  test('seeds lt-scope label_assignments: 2 external, 5 internal', () => {
    const external = db
      .prepare(
        `SELECT entity_id FROM label_assignments
          WHERE label_id = 'label-scope-external' AND entity_type = 'item'`
      )
      .all() as { entity_id: string }[];
    expect(external.map((r) => r.entity_id).sort()).toEqual(
      ['it-saw-weird-thing', 'it-filled-tires'].sort()
    );

    const internal = db
      .prepare(
        `SELECT entity_id FROM label_assignments
          WHERE label_id = 'label-scope-internal' AND entity_type = 'item'`
      )
      .all() as { entity_id: string }[];
    expect(internal.map((r) => r.entity_id).sort()).toEqual(
      [
        'it-practice-plan',
        'it-availability-email',
        'it-equipment-packed',
        'it-positive',
        'it-negative',
      ].sort()
    );
  });

  test('seeds 10 object_settings rows w/ expected scoping', () => {
    const total = db
      .prepare(`SELECT COUNT(*) AS n FROM object_settings`)
      .get() as { n: number };
    expect(total.n).toBe(10);

    const hide = db
      .prepare(
        `SELECT value_num FROM object_settings
          WHERE key = 'hide_completed_on_surface'
            AND item_id = 'it-practice-organizer'
            AND object_id = 'obj-practice-widget'`
      )
      .get() as { value_num: number } | undefined;
    expect(hide?.value_num).toBe(1);

    const accents = db
      .prepare(
        `SELECT item_id, value_text FROM object_settings
          WHERE key = 'accent_color' AND object_id = 'obj-practice-widget'`
      )
      .all() as { item_id: string; value_text: string }[];
    expect(accents).toHaveLength(7);
    for (const row of accents) {
      expect(row.value_text).toBe(ACCENT_BY_MEMBER[row.item_id]);
    }

    const cwl = db
      .prepare(
        `SELECT item_id FROM object_settings
          WHERE key = 'completable_within_list' AND object_id IS NULL`
      )
      .all() as { item_id: string }[];
    expect(cwl.map((r) => r.item_id).sort()).toEqual(
      ['it-saw-weird-thing', 'it-filled-tires'].sort()
    );
  });

  test('seeds pd-checklist field_set log + materialized item_properties row', () => {
    const log = db
      .prepare(
        `SELECT event_type, property_def_id, value_json FROM action_logs
          WHERE id = 'al-po-checklist-seed'`
      )
      .get() as
      | { event_type: string; property_def_id: string; value_json: string }
      | undefined;
    expect(log).toBeDefined();
    expect(log!.event_type).toBe('field_set');
    expect(log!.property_def_id).toBe('pd-checklist');
    expect(JSON.parse(log!.value_json)).toEqual([
      'tent',
      'cones',
      'balls',
      'water',
      'first-aid kit',
    ]);

    const prop = db
      .prepare(
        `SELECT value_json FROM item_properties
          WHERE item_id = 'it-equipment-packed' AND property_def_id = 'pd-checklist'`
      )
      .get() as { value_json: string } | undefined;
    expect(prop).toBeDefined();
    expect(JSON.parse(prop!.value_json)).toEqual([
      'tent',
      'cones',
      'balls',
      'water',
      'first-aid kit',
    ]);
  });

  test('resolver returns expected accent_color per (member × widget)', async () => {
    for (const id of MEMBER_IDS) {
      const got = await resolveUiSetting({
        key: 'accent_color',
        ctx: { item_id: id, object_id: 'obj-practice-widget' },
        default: null as string | null,
      });
      expect(got).toBe(ACCENT_BY_MEMBER[id]);
    }
  });

  test('resolver returns hide_completed_on_surface=1 when keyed (list × widget)', async () => {
    const got = await resolveUiSetting({
      key: 'hide_completed_on_surface',
      ctx: { item_id: 'it-practice-organizer', object_id: 'obj-practice-widget' },
      default: 0,
    });
    expect(got).toBe(1);
  });

  test('resolver falls back to default when key absent on home surface (no object_id)', async () => {
    const got = await resolveUiSetting({
      key: 'accent_color',
      ctx: { item_id: 'it-practice-plan', object_id: null },
      default: null as string | null,
    });
    expect(got).toBeNull();
  });
});
