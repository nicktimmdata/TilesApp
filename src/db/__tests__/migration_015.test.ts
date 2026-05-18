import { freshMigratedDb } from './testDbHelper';

describe('migration_015_expand_pd_tap_actioned_at_kinds', () => {
  test('widens pd-tap allowed_kinds + defaulted_active_kinds to regular + occurrence', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT allowed_kinds, defaulted_active_kinds FROM property_defs WHERE id = ?')
      .get('pd-tap') as
      | { allowed_kinds: string; defaulted_active_kinds: string }
      | undefined;
    expect(row).toBeDefined();
    expect(JSON.parse(row!.allowed_kinds)).toEqual(['regular', 'occurrence']);
    expect(JSON.parse(row!.defaulted_active_kinds)).toEqual(['regular', 'occurrence']);
    db.close();
  });

  test('widens pd-actioned_at allowed_kinds + defaulted_active_kinds to regular + occurrence', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT allowed_kinds, defaulted_active_kinds FROM property_defs WHERE id = ?')
      .get('pd-actioned_at') as
      | { allowed_kinds: string; defaulted_active_kinds: string }
      | undefined;
    expect(row).toBeDefined();
    expect(JSON.parse(row!.allowed_kinds)).toEqual(['regular', 'occurrence']);
    expect(JSON.parse(row!.defaulted_active_kinds)).toEqual(['regular', 'occurrence']);
    db.close();
  });

  test('leaves occurrence-only pds untouched (pd-aura, pd-severity, pd-occurrence_color, pd-scheduled_at)', () => {
    const db = freshMigratedDb();
    const ids = ['pd-aura', 'pd-severity', 'pd-occurrence_color', 'pd-scheduled_at'];
    for (const id of ids) {
      const row = db
        .prepare('SELECT allowed_kinds, defaulted_active_kinds FROM property_defs WHERE id = ?')
        .get(id) as { allowed_kinds: string; defaulted_active_kinds: string } | undefined;
      expect(row).toBeDefined();
      expect(JSON.parse(row!.allowed_kinds)).toEqual(['occurrence']);
      expect(JSON.parse(row!.defaulted_active_kinds)).toEqual(['occurrence']);
    }
    db.close();
  });
});
