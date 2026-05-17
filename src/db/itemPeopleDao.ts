import type { ID, ItemPerson, RoleName } from '../types';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function db(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

interface ItemPersonRow {
  item_id: string;
  person_id: string;
  role: string;
  created_at: string;
}

function rowToItemPerson(row: ItemPersonRow): ItemPerson {
  return {
    item_id: row.item_id,
    person_id: row.person_id,
    role: row.role as RoleName,
    created_at: row.created_at,
  };
}

// Idempotent: duplicate (item, person, role) silently no-ops.
// Invalid role propagates as a thrown Error after the post-INSERT verification.
export async function assign(
  item_id: ID,
  person_id: ID,
  role: RoleName,
  at?: string
): Promise<void> {
  const handle = await db();
  const created_at = at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT OR IGNORE INTO item_people (item_id, person_id, role, created_at)
     VALUES (?, ?, ?, ?)`,
    item_id,
    person_id,
    role,
    created_at
  );
  // INSERT OR IGNORE may swallow CHECK violations in some SQLite builds;
  // confirm row exists with this role to surface CHECK failures.
  const row = await handle.getFirstAsync<{ role: string }>(
    `SELECT role FROM item_people WHERE item_id = ? AND person_id = ? AND role = ?`,
    item_id,
    person_id,
    role
  );
  if (!row) {
    throw new Error(`CHECK constraint failed: role '${role}' is not a valid RoleName`);
  }
}

export async function unassign(
  item_id: ID,
  person_id: ID,
  role: RoleName
): Promise<void> {
  const handle = await db();
  await handle.runAsync(
    `DELETE FROM item_people WHERE item_id = ? AND person_id = ? AND role = ?`,
    item_id,
    person_id,
    role
  );
}

export async function queryByItem(item_id: ID): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE item_id = ?
       ORDER BY created_at ASC, person_id ASC, role ASC`,
    item_id
  );
  return rows.map(rowToItemPerson);
}

export async function queryByPerson(person_id: ID): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE person_id = ?
       ORDER BY created_at ASC, item_id ASC, role ASC`,
    person_id
  );
  return rows.map(rowToItemPerson);
}

export async function queryByRole(role: RoleName): Promise<ItemPerson[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ItemPersonRow>(
    `SELECT item_id, person_id, role, created_at
       FROM item_people WHERE role = ?
       ORDER BY created_at ASC, item_id ASC, person_id ASC`,
    role
  );
  return rows.map(rowToItemPerson);
}
