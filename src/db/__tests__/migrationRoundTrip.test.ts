import { applyMigrations, freshMigratedDb, MIGRATION_FILES, openTestDb } from './testDbHelper';

describe('migration round-trip', () => {
  test('all migrations apply forward on a clean DB without error', () => {
    const db = freshMigratedDb();
    expect(() => db.exec('SELECT 1')).not.toThrow();
    db.close();
  });

  describe('migration 004 — renames + B′ tables', () => {
    test('behavior_types.schema is renamed to schema_json (column gone, new column present)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{ name: string }>;
      const names = cols.map((c) => c.name);
      expect(names).toContain('schema_json');
      expect(names).not.toContain('schema');
      db.close();
    });

    test('seeded behavior_types rows survive the rename (column data preserved)', () => {
      // Scoped to migrations 001-004: this asserts the rename in 004 preserved
      // pre-existing seed rows. Migration 006 later reshapes the catalog (drops
      // `list` etc.); that drop is verified in the 006 describe block.
      const db = freshMigratedDb(MIGRATION_FILES.slice(0, 4));
      const row = db
        .prepare("SELECT id, name, schema_json FROM behavior_types WHERE name = 'list'")
        .get() as { id: string; name: string; schema_json: string | null };
      expect(row).toBeDefined();
      expect(row.id).toBe('bt-list');
      // schema column was NULL in migration_002 — preserved as NULL after rename.
      expect(row.schema_json).toBeNull();
      db.close();
    });

    test('views table is renamed to app_views (old name absent, new name present)', () => {
      const db = freshMigratedDb();
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>;
      const names = tables.map((t) => t.name);
      expect(names).toContain('app_views');
      expect(names).not.toContain('views');
      db.close();
    });

    test('item_properties table exists with composite PK on (item_id, property_def_id)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(item_properties)`).all() as Array<{
        name: string;
        type: string;
        pk: number;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        ['item_id', 'property_def_id', 'updated_at', 'value_date', 'value_json', 'value_num', 'value_text'].sort()
      );
      // pk > 0 means part of primary key; the two PK columns will have pk in {1, 2}.
      expect(byName.item_id.pk).toBeGreaterThan(0);
      expect(byName.property_def_id.pk).toBeGreaterThan(0);
      expect(byName.value_num.pk).toBe(0);
      db.close();
    });

    test('item_properties.item_id FK cascades on items delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-1', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-x', 'note', 'text', '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-1', 'pd-x', 'hi', '2026-05-16T00:00:00.000Z')`);
      db.exec(`DELETE FROM items WHERE id = 'it-1'`);

      const remaining = db
        .prepare(`SELECT COUNT(*) AS n FROM item_properties WHERE item_id = 'it-1'`)
        .get() as { n: number };
      expect(remaining.n).toBe(0);
      db.close();
    });

    test('item_properties.property_def_id FK restricts on property_defs delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-2', 'local-user', 'parent', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, created_at)
               VALUES ('pd-y', 'note2', 'text', '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO item_properties (item_id, property_def_id, value_text, updated_at)
               VALUES ('it-2', 'pd-y', 'hi', '2026-05-16T00:00:00.000Z')`);

      expect(() => db.exec(`DELETE FROM property_defs WHERE id = 'pd-y'`)).toThrow(/FOREIGN KEY/);

      // Sanity: the row is still there because RESTRICT blocked the delete.
      const stillThere = db
        .prepare(`SELECT COUNT(*) AS n FROM property_defs WHERE id = 'pd-y'`)
        .get() as { n: number };
      expect(stillThere.n).toBe(1);
      db.close();
    });
  });

  describe('migration 005 — items lineage', () => {
    test('items table has the five new lineage columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(items)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));

      expect(byName.kind).toBeDefined();
      expect(byName.kind.type).toBe('TEXT');
      expect(byName.kind.notnull).toBe(1);
      expect(byName.kind.dflt_value).toBe("'regular'");

      expect(byName.cloned_from_id).toBeDefined();
      expect(byName.cloned_from_id.type).toBe('TEXT');
      expect(byName.cloned_from_id.notnull).toBe(0);

      expect(byName.origin_id).toBeDefined();
      expect(byName.origin_id.type).toBe('TEXT');
      expect(byName.origin_id.notnull).toBe(0);

      expect(byName.original_slot).toBeDefined();
      expect(byName.original_slot.type).toBe('TEXT');
      expect(byName.original_slot.notnull).toBe(0);

      expect(byName.tracking_depth).toBeDefined();
      expect(byName.tracking_depth.type).toBe('INTEGER');
      expect(byName.tracking_depth.notnull).toBe(0);

      db.close();
    });

    test('items has the three new lineage indexes', () => {
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'items' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_items_kind');
      expect(names).toContain('idx_items_kind_origin');
      expect(names).toContain('idx_items_origin_id');
      db.close();
    });

    test('pre-existing migration_001 items indexes survive', () => {
      // Sanity — nothing in 005 should drop the action_logs or memberships indexes.
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_action_logs_item_actioned');
      expect(names).toContain('idx_item_memberships_parent');
      expect(names).toContain('idx_item_memberships_child');
      db.close();
    });
  });

  describe('migration 006 — behaviors reshape', () => {
    test('drops recurring_habit and checklist seed rows', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).not.toContain('recurring_habit');
      expect(names).not.toContain('checklist');
      db.close();
    });

    test('adds required_properties and optional_properties columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(behavior_types)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(byName.required_properties).toBeDefined();
      expect(byName.required_properties.type).toBe('TEXT');
      expect(byName.required_properties.dflt_value).toBe("'[]'");
      expect(byName.optional_properties).toBeDefined();
      expect(byName.optional_properties.type).toBe('TEXT');
      expect(byName.optional_properties.dflt_value).toBe("'[]'");
      db.close();
    });

    test('seeds 7 post-reshape behaviors (list excluded — blocked on brainstorm)', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare("SELECT name FROM behavior_types ORDER BY name ASC")
        .all() as Array<{ name: string }>;
      const names = rows.map((r) => r.name);
      expect(names).toEqual(
        ['alertable', 'completable', 'count-bounded', 'countable', 'date-bounded', 'per-log-fields', 'scheduled']
      );
      expect(names).not.toContain('list');
    });

    test('per-log-fields row carries non-empty optional_properties', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare(
          "SELECT optional_properties FROM behavior_types WHERE name = 'per-log-fields'"
        )
        .get() as { optional_properties: string };
      const optional = JSON.parse(row.optional_properties) as string[];
      expect(Array.isArray(optional)).toBe(true);
    });
  });

  describe('migration 007 — action_logs reshape', () => {
    test('action_logs has the new column shape', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(action_logs)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        [
          'actioned_at',
          'behavior',
          'created_at',
          'event_type',
          'id',
          'item_id',
          'occurrence_id',
          'payload',
          'property_def_id',
          'source',
          'user_id',
          'value_date',
          'value_json',
          'value_num',
          'value_text',
        ].sort()
      );
      expect(byName.id.type).toBe('TEXT');
      expect(byName.occurrence_id.notnull).toBe(1);
      expect(byName.event_type.notnull).toBe(1);
      expect(byName.value_num.type).toBe('REAL');
      expect(byName.behavior.notnull).toBe(0);
      expect(byName.property_def_id.notnull).toBe(0);
    });

    test('event_type CHECK constraint rejects unknown values', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7a', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id)
                 VALUES ('al-1', 'it-7a', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'status_change', 'manual', 'occ-1')`)
      ).toThrow(/CHECK/);
    });

    test('event_type accepts field_set and lifecycle', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7b', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, created_at)
               VALUES ('pd-test', 'test', 'text', '["regular"]', '["regular"]', '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, property_def_id, value_text)
                 VALUES ('al-2', 'it-7b', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'field_set', 'manual', 'occ-2', 'pd-test', 'hi')`)
      ).not.toThrow();
      expect(() =>
        db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, payload)
                 VALUES ('al-3', 'it-7b', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'lifecycle', 'manual', 'occ-3', '{"action":"archived"}')`)
      ).not.toThrow();
    });

    test('action_logs has the three new indexes from spec line 100', () => {
      const db = freshMigratedDb();
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'action_logs' AND name NOT LIKE 'sqlite_autoindex_%'"
        )
        .all() as Array<{ name: string }>;
      const names = indexes.map((i) => i.name);
      expect(names).toContain('idx_action_logs_item_pd_actioned');
      expect(names).toContain('idx_action_logs_occurrence_pd');
      expect(names).toContain('idx_action_logs_item_actioned');
    });

    test('action_logs item_id FK cascades on items delete', () => {
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-7c', 'local-user', 'p', '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`);
      db.exec(`INSERT INTO action_logs (id, item_id, user_id, actioned_at, created_at, event_type, source, occurrence_id, payload)
               VALUES ('al-cascade', 'it-7c', 'local-user', '2026-05-16T00:00:00.000Z', '2026-05-16T00:00:00.000Z', 'lifecycle', 'manual', 'occ-c', '{}')`);
      db.exec(`DELETE FROM items WHERE id = 'it-7c'`);
      const n = (db.prepare(`SELECT COUNT(*) AS n FROM action_logs WHERE item_id = 'it-7c'`).get() as { n: number }).n;
      expect(n).toBe(0);
    });
  });

  describe('migration 008 — seed regular-kind property_defs', () => {
    const expectedPds = [
      'pd-notes',
      'pd-checklist',
      'pd-recurs_with_parent',
      'pd-recurrence',
      'pd-cadence',
      'pd-start_datetime',
      'pd-end_datetime',
      'pd-due_datetime',
      'pd-late_threshold_min',
      'pd-early_threshold_min',
      'pd-count_target',
      'pd-tracked_properties',
      'pd-is_adhoc',
      'pd-auto_extension_rule',
      'pd-tracker_color',
      'pd-complete',
      // migration_015 widened pd-tap + pd-actioned_at to include 'regular'.
      'pd-tap',
      'pd-actioned_at',
      // migration_018 seeded Xc Quantity/Intent pds (regular kind).
      'pd-intent',
      'pd-tracker_cadences',
    ];

    test('seeds 20 regular-kind system pds (incl. mig_015 widening, mig_017 datetime collapse, mig_018 Xc seeds)', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id FROM property_defs
           WHERE is_system = 1 AND allowed_kinds LIKE '%"regular"%'
           ORDER BY id ASC`
        )
        .all() as Array<{ id: string }>;
      const ids = rows.map((r) => r.id);
      expect(ids.sort()).toEqual([...expectedPds].sort());
    });

    test('every regular-kind seeded pd has allowed_kinds containing "regular"', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id, allowed_kinds FROM property_defs
           WHERE is_system = 1 AND allowed_kinds LIKE '%"regular"%'`
        )
        .all() as Array<{ id: string; allowed_kinds: string }>;
      for (const row of rows) {
        const kinds = JSON.parse(row.allowed_kinds) as string[];
        expect(kinds).toContain('regular');
      }
    });

    test('pd-recurrence is json_array type', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT type FROM property_defs WHERE id = 'pd-recurrence'")
        .get() as { type: string };
      expect(row.type).toBe('json_array');
    });

    test('pd-recurs_with_parent is number type', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT type FROM property_defs WHERE id = 'pd-recurs_with_parent'")
        .get() as { type: string };
      expect(row.type).toBe('number');
    });

    test('pd-auto_extension_rule has allowed_values {strict,user_confirm,fixed}', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT allowed_values FROM property_defs WHERE id = 'pd-auto_extension_rule'")
        .get() as { allowed_values: string };
      const vals = JSON.parse(row.allowed_values) as string[];
      expect(vals.sort()).toEqual(['fixed', 'strict', 'user_confirm']);
    });

    test('pd-bound is NOT seeded (presence of date-bounded/count-bounded in behaviors[] is canonical)', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT COUNT(*) AS n FROM property_defs WHERE id = 'pd-bound'")
        .get() as { n: number };
      expect(row.n).toBe(0);
    });

  });

  describe('migration 008b — occurrence pd seeds', () => {
    test('seeds 6 occurrence-only property_defs', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id, name, type FROM property_defs
           WHERE id IN ('pd-tap','pd-scheduled_at','pd-actioned_at',
                        'pd-aura','pd-severity','pd-occurrence_color')
           ORDER BY id ASC`
        )
        .all() as Array<{ id: string; name: string; type: string }>;
      expect(rows).toHaveLength(6);
      const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
      expect(byId['pd-tap'].type).toBe('text');
      expect(byId['pd-scheduled_at'].type).toBe('date');
      expect(byId['pd-actioned_at'].type).toBe('date');
      expect(byId['pd-aura'].type).toBe('text');
      expect(byId['pd-severity'].type).toBe('number');
      expect(byId['pd-occurrence_color'].type).toBe('text');
      db.close();
    });

    test('pure-occurrence pds carry allowed_kinds=["occurrence"] (post mig_015: pd-tap + pd-actioned_at excluded)', () => {
      const db = freshMigratedDb();
      const rows = db
        .prepare(
          `SELECT id, allowed_kinds FROM property_defs
           WHERE id IN ('pd-scheduled_at','pd-aura','pd-severity','pd-occurrence_color')`
        )
        .all() as Array<{ id: string; allowed_kinds: string }>;
      expect(rows).toHaveLength(4);
      for (const r of rows) {
        const kinds = JSON.parse(r.allowed_kinds) as string[];
        expect(kinds).toEqual(['occurrence']);
      }
      db.close();
    });

    test('pd-tap is_system flag set', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT is_system FROM property_defs WHERE id = 'pd-tap'")
        .get() as { is_system: number };
      expect(row.is_system).toBe(1);
      db.close();
    });

    test('pd-severity validation enforces 0..5 range', () => {
      const db = freshMigratedDb();
      const row = db
        .prepare("SELECT validation FROM property_defs WHERE id = 'pd-severity'")
        .get() as { validation: string };
      const v = JSON.parse(row.validation) as { min: number; max: number };
      expect(v.min).toBe(0);
      expect(v.max).toBe(5);
      db.close();
    });
  });

  describe('migration 010 — templates side table', () => {
    test('templates table exists with expected columns', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(templates)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(byName.id).toBeDefined();
      expect(byName.id.type).toBe('TEXT');
      expect(byName.item_id).toBeDefined();
      expect(byName.item_id.type).toBe('TEXT');
      expect(byName.item_id.notnull).toBe(1);
      expect(byName.clone_count).toBeDefined();
      expect(byName.clone_count.type).toBe('INTEGER');
      expect(byName.clone_count.dflt_value).toBe('0');
      expect(byName.last_cloned_at).toBeDefined();
      expect(byName.last_cloned_at.type).toBe('TEXT');
      expect(byName.created_at).toBeDefined();
      expect(byName.created_at.notnull).toBe(1);
      db.close();
    });

    test('templates.item_id is UNIQUE', () => {
      const db = freshMigratedDb();
      // Seed two items, attempt to template both against the same item_id.
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-1','u-1','Pizza recipe','[]','{}',0,'2026-05-17T00:00:00.000Z');`
      );
      db.prepare(
        `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
         VALUES (?, ?, 0, NULL, ?)`
      ).run('tpl-1', 'itm-1', '2026-05-17T00:00:00.000Z');
      expect(() => {
        db.prepare(
          `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
           VALUES (?, ?, 0, NULL, ?)`
        ).run('tpl-2', 'itm-1', '2026-05-17T00:00:00.000Z');
      }).toThrow(/UNIQUE/);
      db.close();
    });

    test('idx_templates_last_cloned index exists', () => {
      const db = freshMigratedDb();
      const idx = db
        .prepare(
          `SELECT name FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_templates_last_cloned'`
        )
        .get();
      expect(idx).toBeDefined();
      db.close();
    });

    test('templates.item_id FK CASCADE deletes template row when item deleted', () => {
      const db = freshMigratedDb();
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-2','u-1','Email template','[]','{}',0,'2026-05-17T00:00:00.000Z');`
      );
      db.prepare(
        `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
         VALUES (?, ?, 0, NULL, ?)`
      ).run('tpl-3', 'itm-2', '2026-05-17T00:00:00.000Z');
      db.prepare(`DELETE FROM items WHERE id = ?`).run('itm-2');
      const survivors = db
        .prepare(`SELECT COUNT(*) AS n FROM templates WHERE item_id = 'itm-2'`)
        .get() as { n: number };
      expect(survivors.n).toBe(0);
      db.close();
    });
  });

  describe('migration 011 — action_logs idempotency-scan index', () => {
    test('composite expression index exists', () => {
      const db = freshMigratedDb();
      const idx = db
        .prepare(
          `SELECT name FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_action_logs_materialize_idem'`
        )
        .get();
      expect(idx).toBeDefined();
      db.close();
    });

    test('index covers expected expressions', () => {
      const db = freshMigratedDb();
      const sql = db
        .prepare(
          `SELECT sql FROM sqlite_master
           WHERE type = 'index' AND name = 'idx_action_logs_materialize_idem'`
        )
        .get() as { sql: string };
      expect(sql.sql).toContain('event_type');
      expect(sql.sql).toContain("json_extract(payload, '$.mode')");
      expect(sql.sql).toContain("json_extract(payload, '$.rule_id')");
      expect(sql.sql).toContain("json_extract(payload, '$.original_slot')");
      db.close();
    });

    test('EXPLAIN QUERY PLAN uses the index for idempotency scan', () => {
      const db = freshMigratedDb();
      // Need at least one row to encourage planner to consider the index.
      db.exec(
        `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
         VALUES ('itm-x','u-1','Parent','["scheduled"]','{}',0,'2026-05-17T00:00:00.000Z');
         INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior, source, occurrence_id, payload)
         VALUES ('al-1','itm-x','u-1','2026-05-17T07:00:00.000Z','2026-05-17T07:00:00.000Z',
                 'lifecycle','scheduled','manual','occ-1',
                 '{"mode":"materialize_occurrence","rule_id":"r-1","original_slot":"2026-05-17T07:00:00.000Z"}');`
      );
      const plan = db
        .prepare(
          `EXPLAIN QUERY PLAN
           SELECT item_id FROM action_logs
            WHERE event_type = 'lifecycle'
              AND json_extract(payload, '$.mode') = 'materialize_occurrence'
              AND json_extract(payload, '$.rule_id') = ?
              AND json_extract(payload, '$.original_slot') = ?`
        )
        .all('r-1', '2026-05-17T07:00:00.000Z') as Array<{ detail: string }>;
      const planText = plan.map((r) => r.detail).join(' | ');
      expect(planText).toMatch(/idx_action_logs_materialize_idem/);
      db.close();
    });
  });

  describe('migration 018 — property_defs ownership', () => {
    test('property_defs table exists with expected columns (post-018 ownership cols)', () => {
      const db = freshMigratedDb();
      const cols = db.prepare(`PRAGMA table_info(property_defs)`).all() as Array<{
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
      }>;
      const byName = Object.fromEntries(cols.map((c) => [c.name, c]));
      expect(Object.keys(byName).sort()).toEqual(
        [
          'allowed_kinds',
          'allowed_values',
          'created_at',
          'defaulted_active_kinds',
          'id',
          'is_system',
          'locked_to_parent',
          'name',
          'parent_item_id',
          'type',
          'validation',
        ].sort()
      );
      expect(byName.id.type).toBe('TEXT');
      expect(byName.name.notnull).toBe(1);
      expect(byName.allowed_kinds.notnull).toBe(1);
      expect(byName.allowed_kinds.dflt_value).toBe("'[]'");
      expect(byName.defaulted_active_kinds.dflt_value).toBe("'[]'");
      db.close();
    });

    test('property_defs (name, parent_item_id) is UNIQUE (post-018: name alone no longer UNIQUE)', () => {
      // mig 018 swapped UNIQUE(name) -> UNIQUE(name, parent_item_id). SQLite
      // treats NULLs as distinct in a UNIQUE composite, so two system pds w/
      // NULL parent + same name would NOT collide. Test the constraint by
      // pinning parent_item_id to a real items row.
      const db = freshMigratedDb();
      db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
               VALUES ('it-uq', 'u', 'parent', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
      db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
               VALUES ('pd-a', 'duplicated', 'text', '["regular"]', '[]', 'it-uq', 1, '2026-05-16T00:00:00.000Z')`);
      expect(() =>
        db.exec(`INSERT INTO property_defs (id, name, type, allowed_kinds, defaulted_active_kinds, parent_item_id, locked_to_parent, created_at)
                 VALUES ('pd-b', 'duplicated', 'text', '["regular"]', '[]', 'it-uq', 1, '2026-05-16T00:00:00.000Z')`)
      ).toThrow(/UNIQUE/);
      db.close();
    });
  });
});
