import { freshMigratedDb } from './testDbHelper';

describe('migration_009_lt_scope_label', () => {
  test('seeds the lt-scope label_type with the expected metadata', () => {
    const db = freshMigratedDb();
    const row = db
      .prepare('SELECT * FROM label_types WHERE id = ?')
      .get('lt-scope') as
      | {
          id: string;
          name: string;
          allows_multiple: number;
          applies_to: string;
          display_context: string;
          is_system: number;
        }
      | undefined;
    expect(row).toBeDefined();
    expect(row!.name).toBe('scope');
    expect(row!.allows_multiple).toBe(0);
    expect(JSON.parse(row!.applies_to)).toEqual(['item']);
    expect(JSON.parse(row!.display_context)).toEqual(['filter_bar']);
    expect(row!.is_system).toBe(1);
    db.close();
  });

  test('seeds label-scope-internal + label-scope-external labels under lt-scope', () => {
    const db = freshMigratedDb();
    const rows = db
      .prepare('SELECT id, label_type_id, name, sort_order FROM labels WHERE label_type_id = ? ORDER BY sort_order ASC')
      .all('lt-scope') as Array<{ id: string; label_type_id: string; name: string; sort_order: number }>;
    expect(rows).toEqual([
      { id: 'label-scope-internal', label_type_id: 'lt-scope', name: 'Internal', sort_order: 0 },
      { id: 'label-scope-external', label_type_id: 'lt-scope', name: 'External', sort_order: 1 },
    ]);
    db.close();
  });
});
