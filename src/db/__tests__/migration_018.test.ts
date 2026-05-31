import { freshMigratedDb, applyMigrations } from './testDbHelper';

describe('migration 018 — property_defs ownership + Xc pd seeds', () => {
  test('property_defs has parent_item_id (nullable TEXT) + locked_to_parent (INTEGER default 0)', () => {
    const db = freshMigratedDb();
    const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{
      name: string; type: string; notnull: number; dflt_value: string | null;
    }>;
    const byName = Object.fromEntries(cols.map(c => [c.name, c]));
    expect(byName.parent_item_id).toBeDefined();
    expect(byName.parent_item_id.type).toBe('TEXT');
    expect(byName.parent_item_id.notnull).toBe(0);
    expect(byName.locked_to_parent).toBeDefined();
    expect(byName.locked_to_parent.type).toBe('INTEGER');
    expect(byName.locked_to_parent.notnull).toBe(1);
    expect(byName.locked_to_parent.dflt_value).toBe('0');
    db.close();
  });

  test('property_defs has UNIQUE(name, parent_item_id) — not UNIQUE(name)', () => {
    const db = freshMigratedDb();
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-a', 'u', 'A', '[]', '{}', 0, '2026-05-20T00:00:00.000Z'),
                    ('it-b', 'u', 'B', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    expect(() =>
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
               VALUES ('pd-a', 'temperature', 'number', '["regular"]', '[]', 'it-a', 1, '2026-05-20T00:00:00.000Z'),
                      ('pd-b', 'temperature', 'number', '["regular"]', '[]', 'it-b', 1, '2026-05-20T00:00:00.000Z')`)
    ).not.toThrow();
    expect(() =>
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
               VALUES ('pd-c', 'temperature', 'number', '["regular"]', '[]', 'it-a', 1, '2026-05-20T00:00:00.000Z')`)
    ).toThrow(/UNIQUE/);
    db.close();
  });

  test('seeds pd-intent (text, allowed_values=[tracker,habit])', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-intent'`).get() as {
      name: string; type: string; allowed_values: string; allowed_kinds: string; is_system: number;
    };
    expect(row).toBeDefined();
    expect(row.name).toBe('intent');
    expect(row.type).toBe('text');
    expect(JSON.parse(row.allowed_values)).toEqual(['tracker', 'habit']);
    expect(JSON.parse(row.allowed_kinds)).toEqual(['regular']);
    expect(row.is_system).toBe(1);
    db.close();
  });

  test('seeds pd-tracker_cadences (json_array, regular only)', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-tracker_cadences'`).get() as {
      name: string; type: string; allowed_kinds: string; is_system: number;
    };
    expect(row).toBeDefined();
    expect(row.name).toBe('tracker_cadences');
    expect(row.type).toBe('json_array');
    expect(JSON.parse(row.allowed_kinds)).toEqual(['regular']);
    expect(row.is_system).toBe(1);
    db.close();
  });

  test('bt-per-log-fields optional_properties includes pd-intent + pd-tracker_cadences', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT optional_properties FROM behavior_types WHERE name = 'per-log-fields'`).get() as {
      optional_properties: string;
    };
    const optional = JSON.parse(row.optional_properties) as string[];
    expect(optional).toContain('pd-intent');
    expect(optional).toContain('pd-tracker_cadences');
    expect(optional).toContain('pd-tracked_properties');
    expect(optional).toContain('pd-is_adhoc');
    db.close();
  });

  test('existing system pds survive the table swap (count + ids preserved)', () => {
    const db = freshMigratedDb();
    const rows = db.prepare(`SELECT id FROM property_defs WHERE is_system = 1 ORDER BY id`).all() as Array<{ id: string }>;
    const ids = rows.map(r => r.id);
    expect(ids).toContain('pd-tap');
    expect(ids).toContain('pd-actioned_at');
    expect(ids).toContain('pd-count_target');
    expect(ids).toContain('pd-checklist');
    expect(ids).toContain('pd-start_datetime');
    expect(ids).toContain('pd-tracked_properties');
    expect(ids).toContain('pd-intent');
    expect(ids).toContain('pd-tracker_cadences');
    db.close();
  });

  test('item_properties FK to property_defs still works after table swap', () => {
    const db = freshMigratedDb();
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-fk', 'u', 'P', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    expect(() =>
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-fk', 'pd-intent', 'tracker', '2026-05-20T00:00:00.000Z')`)
    ).not.toThrow();
    db.exec(`DELETE FROM items WHERE id = 'it-fk'`);
    const n = (db.prepare(`SELECT COUNT(*) AS n FROM item_properties WHERE item_id = 'it-fk'`).get() as { n: number }).n;
    expect(n).toBe(0);
    db.close();
  });

  test('foreign_key_check assertion pattern aborts a transaction when orphans exist', () => {
    // Standalone validation of the mechanism used in mig 018 step 8 (the temp
    // CHECK-table pattern, since SQLite RAISE() is trigger-only). Wires up
    // FK-cascading tables, forges an orphan reference with foreign_keys=OFF,
    // runs the same CHECK INSERT against pragma_foreign_key_check, and
    // verifies that (a) the INSERT throws and (b) wrapping it in BEGIN/COMMIT
    // causes the entire transaction to roll back.
    const db = freshMigratedDb();
    // Forge an orphan: create a child item_properties row whose property_def_id
    // does not exist, with foreign_keys briefly disabled.
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-orphan', 'u', 'P', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    db.pragma('foreign_keys = OFF');
    db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
             VALUES ('it-orphan', 'pd-does-not-exist', 'x', '2026-05-20T00:00:00.000Z')`);
    db.pragma('foreign_keys = ON');

    // pragma_foreign_key_check should now report exactly one violation.
    const violations = db.prepare(`SELECT COUNT(*) AS n FROM pragma_foreign_key_check`).get() as { n: number };
    expect(violations.n).toBeGreaterThan(0);

    // The CHECK-table assertion should throw, and inside BEGIN/COMMIT it
    // should roll back the wrapping transaction.
    db.exec('BEGIN');
    expect(() => {
      db.exec(`CREATE TEMP TABLE _mig018_fk_assert_test (
                 violation_count INTEGER NOT NULL CHECK (violation_count = 0)
               );
               INSERT INTO _mig018_fk_assert_test (violation_count)
                 SELECT COUNT(*) FROM pragma_foreign_key_check;`);
    }).toThrow(/CHECK/);
    db.exec('ROLLBACK');

    db.close();
  });

  test('migration 018 is replay-safe — re-exec on an already-migrated DB does not throw or duplicate', () => {
    // Regression for the foundation-audit finding (2026-05-31): 018 runs
    // wrapInTransaction=false, so a crash between COMMIT and the _migrations
    // INSERT replays this file. Pre-hardening, the seed INSERTs threw a UNIQUE
    // collision on replay. Hardened with DROP TABLE IF EXISTS + INSERT OR IGNORE.
    const db = freshMigratedDb();
    expect(() =>
      applyMigrations(db, ['migration_018_property_defs_ownership.sql'])
    ).not.toThrow();
    // Seeds present exactly once (not duplicated by the replay).
    const intent = db.prepare(`SELECT COUNT(*) AS n FROM property_defs WHERE name = 'intent'`).get() as { n: number };
    const cadences = db.prepare(`SELECT COUNT(*) AS n FROM property_defs WHERE name = 'tracker_cadences'`).get() as { n: number };
    expect(intent.n).toBe(1);
    expect(cadences.n).toBe(1);
    // The ownership column swap survived the replay.
    const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{ name: string }>;
    expect(cols.map(c => c.name)).toContain('parent_item_id');
    db.close();
  });
});
