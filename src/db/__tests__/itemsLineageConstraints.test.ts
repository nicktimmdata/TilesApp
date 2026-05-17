import { freshMigratedDb } from './testDbHelper';

// Each test creates its own fresh DB so a failed INSERT from one test cannot
// pollute the next. The cost is small (in-memory DB, 5 .sql files, ~10 ms).

function insertItem(
  db: ReturnType<typeof freshMigratedDb>,
  overrides: Partial<{
    id: string;
    user_id: string;
    name: string;
    kind: string;
    original_slot: string | null;
    cloned_from_id: string | null;
    origin_id: string | null;
  }> = {}
): void {
  const row = {
    id: 'item-1',
    user_id: 'local-user',
    name: 'test',
    kind: 'regular',
    original_slot: null as string | null,
    cloned_from_id: null as string | null,
    origin_id: null as string | null,
    ...overrides,
  };
  db.prepare(
    `INSERT INTO items
       (id, user_id, name, behaviors, behavior_config, is_archived, created_at,
        kind, original_slot, cloned_from_id, origin_id)
     VALUES (?, ?, ?, '[]', '{}', 0, '2026-05-16T00:00:00.000Z', ?, ?, ?, ?)`
  ).run(
    row.id,
    row.user_id,
    row.name,
    row.kind,
    row.original_slot,
    row.cloned_from_id,
    row.origin_id
  );
}

describe('items CHECK constraint — kind / original_slot pairing', () => {
  test('regular item with NULL original_slot is accepted', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, { id: 'i-reg', kind: 'regular', original_slot: null })
    ).not.toThrow();
    db.close();
  });

  test('occurrence item with a frozen slot is accepted', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, {
        id: 'i-occ',
        kind: 'occurrence',
        original_slot: '2026-05-16T08:00:00.000Z',
      })
    ).not.toThrow();
    db.close();
  });

  test('occurrence item with NULL original_slot is rejected', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, { id: 'i-bad-occ', kind: 'occurrence', original_slot: null })
    ).toThrow(/CHECK/);
    db.close();
  });

  test('regular item with a non-null original_slot is rejected', () => {
    const db = freshMigratedDb();
    expect(() =>
      insertItem(db, {
        id: 'i-bad-reg',
        kind: 'regular',
        original_slot: '2026-05-16T08:00:00.000Z',
      })
    ).toThrow(/CHECK/);
    db.close();
  });

  test('items.kind value outside enum is rejected', () => {
    const db = freshMigratedDb();
    expect(() => insertItem(db, { id: 'i-bad-kind', kind: 'template' })).toThrow(/CHECK/);
    expect(() => insertItem(db, { id: 'i-bad-kind-2', kind: 'other' })).toThrow(/CHECK/);
    db.close();
  });

  test('items.kind defaults to "regular" when omitted at insert', () => {
    const db = freshMigratedDb();
    // Insert without specifying kind — should pick up DEFAULT 'regular'.
    db.prepare(
      `INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at)
       VALUES (?, ?, ?, '[]', '{}', 0, '2026-05-16T00:00:00.000Z')`
    ).run('i-default', 'local-user', 'no-kind-specified');

    const row = db
      .prepare('SELECT kind, original_slot FROM items WHERE id = ?')
      .get('i-default') as { kind: string; original_slot: string | null };
    expect(row.kind).toBe('regular');
    expect(row.original_slot).toBeNull();
    db.close();
  });
});
