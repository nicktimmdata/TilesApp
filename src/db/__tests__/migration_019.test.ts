import { freshMigratedDb } from './testDbHelper';

describe('migration 019 — goals.excused_mode_enabled + pd-skip_reason seed', () => {
  test('goals gains excused_mode_enabled INTEGER NOT NULL DEFAULT 0', () => {
    const db = freshMigratedDb();
    const cols = db.prepare(`PRAGMA table_info(goals)`).all() as Array<{
      name: string; type: string; notnull: number; dflt_value: string | null;
    }>;
    const col = cols.find(c => c.name === 'excused_mode_enabled');
    expect(col).toBeDefined();
    expect(col!.type).toBe('INTEGER');
    expect(col!.notnull).toBe(1);
    expect(col!.dflt_value).toBe('0');
    db.close();
  });

  test('existing goals rows survive ALTER (count preserved)', () => {
    const db = freshMigratedDb();
    db.exec(`INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
             VALUES ('it-g', 'u', 'WG', '[]', '{}', 0, '2026-05-20T00:00:00.000Z')`);
    db.exec(`INSERT INTO goals (id, item_id, user_id, name, period, target, direction, starts_at, ends_at, is_default, excused_mode_enabled, created_at)
             VALUES ('g-1', 'it-g', 'u', 'daily', 'day', 8, 'higher', NULL, NULL, 1, 0, '2026-05-20T00:00:00.000Z')`);
    const row = db.prepare(`SELECT excused_mode_enabled FROM goals WHERE id = 'g-1'`).get() as { excused_mode_enabled: number };
    expect(row.excused_mode_enabled).toBe(0);
    db.close();
  });

  test('seeds pd-skip_reason (text, allowed_kinds=[occurrence], allowed_values=[wont_do, excused])', () => {
    const db = freshMigratedDb();
    const row = db.prepare(`SELECT * FROM property_defs WHERE id = 'pd-skip_reason'`).get() as {
      name: string; type: string; allowed_values: string; allowed_kinds: string; is_system: number;
    };
    expect(row).toBeDefined();
    expect(row.name).toBe('skip_reason');
    expect(row.type).toBe('text');
    expect(JSON.parse(row.allowed_values)).toEqual(['wont_do', 'excused']);
    expect(JSON.parse(row.allowed_kinds)).toEqual(['occurrence']);
    expect(row.is_system).toBe(1);
    db.close();
  });

  test('previous Xc seeds survive (pd-intent + pd-tracker_cadences still present)', () => {
    const db = freshMigratedDb();
    const intent = db.prepare(`SELECT id FROM property_defs WHERE id = 'pd-intent'`).get();
    const cadences = db.prepare(`SELECT id FROM property_defs WHERE id = 'pd-tracker_cadences'`).get();
    expect(intent).toBeDefined();
    expect(cadences).toBeDefined();
    db.close();
  });
});
